import { Decimal } from "decimal.js";
import { db } from "../models/db";
import { history, iso } from "./markets";
import { fail } from "../middleware/access";
export async function performance(userId: string) {
  const trades = await db.trade.findMany({
    where: { userId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const end = iso(new Date()),
    cut = new Date(Date.now() - 364 * 86400_000);
  const start = trades.length
    ? new Date(
        Math.max(cut.getTime(), new Date(iso(trades[0].createdAt)).getTime()),
      )
    : new Date(end);
  const symbols = [...new Set(trades.map((t) => t.symbol))];
  const prices = new Map(
    await Promise.all(
      symbols.map(async (s) => [s, (await history(s)).points] as const),
    ),
  );
  const positions = new Map<string, Decimal>(),
    indices = new Map<string, number>();
  const out: { date: string; price: string }[] = [];
  let cash = new Decimal(100000),
    idx = 0;
  for (
    let date = new Date(iso(start));
    iso(date) <= end;
    date.setUTCDate(date.getUTCDate() + 1)
  ) {
    const day = iso(date);
    while (idx < trades.length && iso(trades[idx].createdAt) <= day) {
      const trade = trades[idx++],
        buy = trade.side === "buy",
        held = positions.get(trade.symbol) ?? new Decimal(0);
      cash = buy
        ? cash.minus(trade.total.toString())
        : cash.plus(trade.total.toString());
      positions.set(
        trade.symbol,
        buy
          ? held.plus(trade.quantity.toString())
          : held.minus(trade.quantity.toString()),
      );
    }
    let value = cash;
    for (const [symbol, qty] of positions) {
      if (qty.isZero()) continue;
      const series = prices.get(symbol)!,
        last = series.length - 1;
      let pos = indices.get(symbol) ?? 0;
      while (pos < last && series[pos + 1].date <= day) pos++;
      if (series[pos].date > day) return fail(422, "history");
      indices.set(symbol, pos);
      value = value.plus(qty.times(series[pos].price));
    }
    out.push({ date: day, price: value.toFixed(2) });
  }
  return out;
}
