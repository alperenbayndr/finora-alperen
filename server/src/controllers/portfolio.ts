import type { Request, Response } from "express";
import { Decimal } from "decimal.js";
import { z } from "zod";
import { db } from "../models/db";
import { fail } from "../middleware/access";
import { quotes } from "../services/markets";
export async function executeTrade(req: Request, res: Response) {
  const order = z
    .object({
      symbol: z.string().max(8),
      side: z.enum(["buy", "sell"]),
      quantity: z
        .string()
        .regex(/^\d{1,12}(\.\d{1,12})?$/)
        .refine((x) => new Decimal(x).gt(0)),
      requestId: z.string().uuid(),
    })
    .strict()
    .parse(req.body);
  const userId = req.uid;
  function replay(row: {
    symbol: string;
    side: string;
    quantity: { toString(): string };
  }) {
    if (
      row.symbol !== order.symbol ||
      row.side !== order.side ||
      !new Decimal(row.quantity.toString()).eq(order.quantity)
    )
      fail(409, "conflict");
    return row;
  }
  const key = { userId_requestId: { userId, requestId: order.requestId } };
  const filled = await db.trade.findUnique({ where: key });
  if (filled) {
    res.json(replay(filled));
    return;
  }
  const asset = (await quotes()).find((a) => a.symbol === order.symbol);
  if (!asset?.quote || asset.quote.stale) return fail(503, "staleQuote");
  const price = new Decimal(asset.quote.price).toDecimalPlaces(8),
    amount = new Decimal(order.quantity),
    total = price.times(amount).toDecimalPlaces(8);
  if (total.lt("0.00000001")) return fail(400, "tiny");
  const result = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM finora."User" WHERE id=${userId} FOR UPDATE`;
    const existing = await tx.trade.findUnique({ where: key });
    if (existing) return replay(existing);
    const account = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    if (
      !account.active ||
      !(await tx.asset.findUniqueOrThrow({ where: { symbol: order.symbol } }))
        .enabled
    )
      return fail(403, "forbidden");
    const where = { userId_symbol: { userId, symbol: order.symbol } },
      holding = await tx.holding.findUnique({ where });
    const units = new Decimal(holding?.quantity.toString() ?? 0),
      basis = new Decimal(holding?.cost.toString() ?? 0),
      buy = order.side === "buy";
    if (buy && new Decimal(account.cash.toString()).lt(total))
      return fail(409, "cash");
    if (!buy && units.lt(amount)) return fail(409, "units");
    const next = buy ? units.plus(amount) : units.minus(amount);
    const removed = buy
      ? new Decimal(0)
      : basis.times(amount).div(units).toDecimalPlaces(8);
    const cost = buy ? basis.plus(total) : basis.minus(removed);
    if (next.isZero()) await tx.holding.delete({ where });
    else
      await tx.holding.upsert({
        where,
        update: { quantity: next.toString(), cost: cost.toString() },
        create: {
          userId,
          symbol: order.symbol,
          quantity: next.toString(),
          cost: cost.toString(),
        },
      });
    await tx.user.update({
      where: { id: userId },
      data: {
        cash: buy
          ? { decrement: total.toString() }
          : { increment: total.toString() },
      },
    });
    return tx.trade.create({
      data: {
        ...order,
        userId,
        price: price.toString(),
        total: total.toString(),
        realized: buy ? "0" : total.minus(removed).toString(),
      },
    });
  });
  res.json(result);
}
