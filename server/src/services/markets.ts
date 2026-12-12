import { Decimal } from "decimal.js";
import type { Asset } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { env } from "../config/env";
import { db } from "../models/db";
import { fail } from "../middleware/access";
type Point = { date: string; price: string };
export type Quote = {
  price: string;
  time: string;
  source: string;
  change: number | null;
  stale: boolean;
};
const pending = new Map<string, Promise<any>>();
const day = 86400_000;
export const iso = (d: Date) => d.toISOString().slice(0, 10);
async function cached<T>(
  key: string,
  ttl: number,
  fetcher: () => Promise<T>,
): Promise<{ value: T; stale: boolean }> {
  const before = await db.priceCache.findUnique({ where: { key } });
  if (before && Date.now() - before.at.getTime() < ttl)
    return { value: before.value as T, stale: false };
  if (pending.has(key)) return pending.get(key)!;
  const task = (async () => {
    try {
      const value = await fetcher();
      const update = { value: value as Prisma.InputJsonValue, at: new Date() };
      await db.priceCache.upsert({
        where: { key },
        update,
        create: { key, ...update },
      });
      return { value, stale: false };
    } catch (err) {
      if (before) return { value: before.value as T, stale: true };
      throw err;
    }
  })();
  pending.set(key, task);
  try {
    return await task;
  } finally {
    pending.delete(key);
  }
}
async function remote(url: string, cg = false) {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (cg) {
      const month = iso(new Date()).slice(0, 7);
      const reserved = await db.$queryRaw<
        { used: number }[]
      >`INSERT INTO finora."ProviderQuota" ("month","used") VALUES (${month},1) ON CONFLICT ("month") DO UPDATE SET "used"="ProviderQuota"."used"+1 WHERE "ProviderQuota"."used"<${env.COINGECKO_MONTHLY_LIMIT} RETURNING "used"`;
      if (!reserved.length) fail(503, "quota");
    }
    let res: Response;
    try {
      res = await fetch(url, {
        headers:
          cg && env.COINGECKO_API_KEY
            ? { "x-cg-demo-api-key": env.COINGECKO_API_KEY }
            : {},
        signal: AbortSignal.timeout(9000),
      });
    } catch {
      if (attempt === 1) break;
      await new Promise((r) => setTimeout(r, 450));
      continue;
    }
    if (res.ok) return res.json();
    if (res.status === 429 || res.status < 500) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  return fail(503, "marketUnavailable");
}
const positive = (v: unknown) =>
  v != null && Number.isFinite(Number(v)) && Number(v) > 0;
function inverse(rate: number, symbol: string) {
  return new Decimal(1)
    .div(rate)
    .div(symbol === "GAU" ? "31.1034768" : 1)
    .toSignificantDigits(15)
    .toString();
}
async function family(
  assets: Asset[],
  cg: boolean,
): Promise<Record<string, Quote>> {
  if (!assets.length) return {};
  const ids = [...new Set(assets.map((a) => a.providerId))].sort().join(",");
  const { value, stale } = await cached(
    "spot-" + ids,
    cg ? 180000 : 3600000,
    async () => {
      const out: Record<string, Quote> = {};
      if (cg) {
        const feed = await remote(
          env.COINGECKO_BASE_URL +
            "/simple/price?vs_currencies=try&include_24hr_change=true&include_last_updated_at=true&ids=" +
            ids,
          true,
        );
        for (const a of assets) {
          const q = feed[a.providerId];
          if (positive(q?.try) && q.last_updated_at)
            out[a.symbol] = {
              price: String(q.try),
              time: new Date(q.last_updated_at * 1000).toISOString(),
              source: "CoinGecko",
              change: q.try_24h_change ?? null,
              stale: false,
            };
        }
      } else {
        const rows = await remote(
          "https://api.frankfurter.dev/v2/rates?base=TRY&quotes=" +
            ids +
            "&from=" +
            iso(new Date(Date.now() - day * 9)),
        );
        for (const a of assets) {
          const all = rows
            .filter((v: any) => v.quote === a.providerId && positive(v.rate))
            .sort((a: any, b: any) => a.date.localeCompare(b.date));
          const q = all.at(-1),
            prev = all.at(-2);
          if (q)
            out[a.symbol] = {
              price: inverse(q.rate, a.symbol),
              time: q.date + "T00:00:00Z",
              source: "Frankfurter",
              change: prev ? (prev.rate / q.rate - 1) * 100 : null,
              stale: false,
            };
        }
      }
      if (!Object.keys(out).length) fail(503, "marketUnavailable");
      return out;
    },
  );
  return Object.fromEntries(
    Object.entries(value).map(([s, q]) => [
      s,
      {
        ...q,
        stale:
          stale || Date.now() - Date.parse(q.time) > (cg ? 900000 : 5 * day),
      },
    ]),
  );
}
export async function quotes() {
  const assets = await db.asset.findMany({
    where: { enabled: true },
    orderBy: { symbol: "asc" },
  });
  const result = await Promise.allSettled([
    family(
      assets.filter((a) => a.kind === "crypto"),
      true,
    ),
    family(
      assets.filter((a) => a.kind !== "crypto"),
      false,
    ),
  ]);
  const map = Object.assign(
    {},
    ...result.map((r) => (r.status === "fulfilled" ? r.value : {})),
  ) as Record<string, Quote>;
  return assets.map((a) => ({ ...a, quote: map[a.symbol] ?? null }));
}
export async function history(
  symbol: string,
): Promise<{ points: Point[]; stale: boolean; source: string }> {
  const asset = await db.asset.findFirst({ where: { symbol, enabled: true } });
  if (!asset) return fail(404, "missing");
  const cg = asset.kind === "crypto";
  const result = await cached("year-" + symbol, 6 * 3600000, async () => {
    let points: Point[];
    if (cg) {
      const data = await remote(
        env.COINGECKO_BASE_URL +
          "/coins/" +
          asset.providerId +
          "/market_chart?vs_currency=try&days=365&interval=daily",
        true,
      );
      points = data.prices
        .filter((p: number[]) => positive(p[1]))
        .map(([t, p]: number[]) => ({
          date: iso(new Date(t)),
          price: String(p),
        }));
    } else {
      const data = await remote(
        "https://api.frankfurter.dev/v2/rates?base=TRY&quotes=" +
          asset.providerId +
          "&from=" +
          iso(new Date(Date.now() - 365 * day)),
      );
      points = data
        .filter((p: any) => positive(p.rate))
        .map((p: any) => ({ date: p.date, price: inverse(p.rate, symbol) }));
    }
    if (!points.length) fail(503, "history");
    return [...new Map(points.map((p) => [p.date, p])).values()].sort((a, b) =>
      a.date.localeCompare(b.date),
    );
  });
  return {
    points: result.value,
    stale: result.stale,
    source: cg ? "CoinGecko" : "Frankfurter",
  };
}
