import { Router } from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { z } from "zod";
import { Decimal } from "decimal.js";
import { db } from "../models/db";
import { auth, admin, fail, optionalAuth } from "../middleware/access";
import { history, iso, quotes } from "../services/markets";
import { executeTrade } from "../controllers/portfolio";
import { performance } from "../services/performance";
import { askAssistant } from "../services/assistant";
import { nextMonth, postRecurringEntries } from "../services/recurring";
export const api = Router();
const money = z
  .string()
  .regex(/^\d{1,12}(\.\d{1,2})?$/)
  .refine((n) => new Decimal(n).gt(0));
const date = z.string().date();
const entry = z.object({
  kind: z.enum(["income", "expense"]),
  amount: money,
  categoryId: z.string().max(80),
  note: z.string().trim().max(256),
  date: date.transform((v) => new Date(v)),
});
api.get("/markets", async (_, res) => {
  res.json(await quotes());
});
api.get("/markets/:symbol", async (req, res) => {
  res.json(await history(req.params.symbol));
});
const invest = z.object({ amount: money, date });
async function simulate(
  symbol: string,
  flows: { amount: string; date: string }[],
) {
  if (!flows.length) return fail(400, "noEntries");
  const { points, stale, source } = await history(symbol);
  const ordered = [...flows].sort((a, b) => a.date.localeCompare(b.date));
  let paid = new Decimal(0),
    units = new Decimal(0),
    index = 0;
  const series = points
    .map((p, i) => {
      while (index < ordered.length && ordered[index].date <= p.date) {
        const f = ordered[index++],
          fill = f.date === p.date ? p : points[i - 1];
        if (!fill) return fail(422, "history");
        paid = paid.plus(f.amount);
        units = units.plus(new Decimal(f.amount).div(fill.price));
      }
      return {
        date: p.date,
        value: units.times(p.price).toFixed(2),
        initial: paid.toFixed(2),
      };
    })
    .filter((p) => Number(p.initial) > 0);
  const latest = (await quotes()).find((a) => a.symbol === symbol)?.quote;
  if (!latest) return fail(503, "marketUnavailable");
  while (index < ordered.length) {
    const f = ordered[index++];
    if (f.date > iso(new Date()) || f.date > latest.time.slice(0, 10))
      return fail(422, "history");
    const fill = points.at(-1)!;
    paid = paid.plus(f.amount);
    units = units.plus(
      new Decimal(f.amount).div(
        f.date === latest.time.slice(0, 10) ? latest.price : fill.price,
      ),
    );
  }
  const value = units.times(latest.price),
    gain = value.minus(paid);
  const last = {
    date: latest.time.slice(0, 10),
    value: value.toFixed(2),
    initial: paid.toFixed(2),
  };
  if (series.at(-1)?.date === last.date) series.pop();
  series.push(last);
  return {
    initial: paid.toFixed(2),
    value: value.toFixed(2),
    gain: gain.toFixed(2),
    percent: gain.div(paid).times(100).toFixed(2),
    series,
    source,
    stale: stale || latest.stale,
    asOf: latest.time,
  };
}
api.post("/simulations", async (req, res) => {
  const v = invest.extend({ symbol: z.string().max(8) }).parse(req.body);
  res.json(await simulate(v.symbol, [v]));
});
api.post("/simulations/compare", async (req, res) => {
  const { symbols, amount, date } = invest
    .extend({
      symbols: z
        .array(z.string().regex(/^[A-Z0-9]{1,8}$/))
        .min(2)
        .max(3)
        .refine((values) => new Set(values).size === values.length),
    })
    .parse(req.body);
  const start = new Date(date);
  const now = new Date(iso(new Date()));
  if (start > now || start.valueOf() < now.valueOf() - 364 * 86400e3) {
    return fail(422, "history");
  }
  const marketQuotes = await quotes();
  const lastDates = marketQuotes
    .filter((asset) => symbols.includes(asset.symbol) && asset.quote)
    .map((asset) => asset.quote!.time.slice(0, 10))
    .sort();
  if (!lastDates.length) return fail(503, "marketUnavailable");
  const through = new Date(lastDates[0]);
  if (start > through) return fail(422, "history");
  const flows: { date: string; amount: string }[] = [];
  for (
    let day = start;
    day <= through;
    day = nextMonth(day, start.getUTCDate())
  ) {
    flows.push({ date: iso(day), amount });
  }
  const settled = await Promise.allSettled(
    symbols.map((symbol) => simulate(symbol, flows)),
  );
  res.json(
    settled.map((result, index) => ({
      symbol: symbols[index],
      result: result.status === "fulfilled" ? result.value : null,
    })),
  );
});
api.post(
  "/assistant",
  optionalAuth,
  rateLimit({
    windowMs: 60_000,
    limit: 5,
    keyGenerator: (req) =>
      req.uid ?? (req.ip ? ipKeyGenerator(req.ip) : "anon"),
    message: { error: "rate" },
  }),
  async (req, res) => {
    const { question, language, includeAccount } = z
      .object({
        question: z.string().trim().min(1).max(800),
        includeAccount: z.boolean().default(false),
        language: z.enum(["en", "tr"]),
      })
      .parse(req.body);

    if (includeAccount && !req.uid) return fail(401, "session");
    res.json({
      answer: await askAssistant(
        question,
        language,
        includeAccount ? req.uid : undefined,
      ),
    });
  },
);
api.use(auth);
api.get("/workspace", async (req, res) => {
  const userId = req.uid;
  await postRecurringEntries(userId);
  const [
    account,
    categories,
    entries,
    budgets,
    goals,
    holdings,
    trades,
    watches,
    recurringEntries,
  ] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { name: true, email: true, role: true, cash: true },
    }),
    db.category.findMany({ orderBy: { en: "asc" } }),
    db.entry.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { id: "desc" }],
    }),
    db.budget.findMany({ where: { userId } }),
    db.goal.findMany({
      where: { userId },
      include: { contributions: { orderBy: { createdAt: "desc" } } },
    }),
    db.holding.findMany({ where: { userId } }),
    db.trade.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
    db.watch.findMany({ where: { userId } }),
    db.recurringEntry.findMany({
      where: { userId },
      orderBy: { nextDate: "asc" },
    }),
  ]);
  res.json({
    account,
    categories,
    entries,
    budgets,
    goals,
    holdings,
    trades,
    watches,
    recurringEntries,
  });
});
api.post("/recurring-entries", async (req, res) => {
  const { date, ...values } = entry.parse(req.body);
  if (iso(date) < iso(new Date())) return fail(400, "invalid");
  res.status(201).json(
    await db.recurringEntry.create({
      data: {
        ...values,
        userId: req.uid,
        day: date.getUTCDate(),
        nextDate: date,
      },
    }),
  );
});
api.delete("/recurring-entries/:id", async (req, res) => {
  const userId = req.uid;
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM finora."User" WHERE id=${userId} FOR UPDATE`;
    const deleted = await tx.recurringEntry.deleteMany({
      where: { id: req.params.id, userId },
    });
    if (!deleted.count) fail(404, "missing");
  });
  res.json({ ok: true });
});
api.post("/entries/import", async (req, res) => {
  const rows = z.array(entry).min(1).max(200).parse(req.body);
  const userId = req.uid;
  const fingerprint = (row: {
    date: Date;
    kind: string;
    amount: unknown;
    categoryId: string;
    note: string;
  }) =>
    JSON.stringify([
      iso(row.date),
      row.kind,
      new Decimal(String(row.amount)).toFixed(2),
      row.categoryId,
      row.note.trim(),
    ]);
  const imported = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM finora."User" WHERE id=${userId} FOR UPDATE`;
    const existing = await tx.entry.findMany({
      where: { userId, date: { in: rows.map((row) => row.date) } },
    });
    const seen = new Set(existing.map(fingerprint));
    const data = rows
      .filter((row) => {
        const key = fingerprint(row);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((row) => ({ ...row, userId }));
    return data.length ? (await tx.entry.createMany({ data })).count : 0;
  });
  res.json({ imported, skipped: rows.length - imported });
});
api.post("/entries", async (req, res) =>
  res.status(201).json(
    await db.entry.create({
      data: { ...entry.parse(req.body), userId: req.uid },
    }),
  ),
);
api.put("/entries/:id", async (req, res) =>
  res.json(
    await db.entry.update({
      where: { id: req.params.id, userId: req.uid },
      data: entry.parse(req.body),
    }),
  ),
);
api.delete("/entries/:id", async (req, res) => {
  await db.entry.delete({ where: { id: req.params.id, userId: req.uid } });
  res.json({ ok: true });
});
api.post("/budgets", async (req, res) => {
  const v = z
    .object({
      month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
      categoryId: z.string(),
      amount: money,
    })
    .parse(req.body);
  res.json(
    await db.budget.upsert({
      where: {
        userId_categoryId_month: {
          userId: req.uid,
          categoryId: v.categoryId,
          month: v.month,
        },
      },
      update: { amount: v.amount },
      create: { ...v, userId: req.uid },
    }),
  );
});
api.delete("/budgets/:id", async (req, res) =>
  res.json(
    await db.budget.delete({ where: { id: req.params.id, userId: req.uid } }),
  ),
);
api.put("/budgets/:id", async (req, res) =>
  res.json(
    await db.budget.update({
      where: { id: req.params.id, userId: req.uid },
      data: { amount: money.parse(req.body.amount) },
    }),
  ),
);
const goal = z.object({
  name: z.string().trim().min(1).max(80),
  target: money,
  date: date.transform((v) => new Date(v)),
});
api.post("/goals", async (req, res) => {
  const v = goal.parse(req.body);
  res
    .status(201)
    .json(await db.goal.create({ data: { ...v, userId: req.uid } }));
});
api.put("/goals/:id", async (req, res) =>
  res.json(
    await db.goal.update({
      where: { id: req.params.id, userId: req.uid },
      data: goal.parse(req.body),
    }),
  ),
);
api.delete("/goals/:id", async (req, res) => {
  await db.goal.delete({ where: { id: req.params.id, userId: req.uid } });
  res.json({ ok: true });
});
api.post("/goals/:id/contributions", async (req, res) => {
  const amount = money.parse(req.body.amount);
  res.json(
    await db.goal.update({
      where: { id: req.params.id, userId: req.uid },
      data: { contributions: { create: { amount } } },
    }),
  );
});
api.post("/watch", async (req, res) => {
  const { symbol, enabled } = z
    .object({ symbol: z.string(), enabled: z.boolean() })
    .parse(req.body);
  const row = { userId: req.uid, symbol };
  if (enabled)
    await db.watch.upsert({
      where: { userId_symbol: row },
      update: {},
      create: row,
    });
  else await db.watch.deleteMany({ where: row });
  res.json({ ok: true });
});
api.post("/trades", executeTrade);
api.get("/portfolio/performance", async (req, res) =>
  res.json(await performance(req.uid)),
);
api.post("/simulations/entries", async (req, res) => {
  const v = z
    .object({ symbol: z.string(), ids: z.array(z.string()).min(1).max(1000) })
    .parse(req.body);
  const rows = await db.entry.findMany({
    where: { id: { in: v.ids }, userId: req.uid },
  });
  if (rows.length !== new Set(v.ids).size) return fail(404, "missing");
  res.json(
    await simulate(
      v.symbol,
      rows.map((r) => ({ amount: r.amount.toString(), date: iso(r.date) })),
    ),
  );
});
api.use("/admin", admin);
api.get("/admin", async (_, res) => {
  const [users, assets, transactions, trades] = await Promise.all([
    db.user.findMany({
      select: { id: true, email: true, name: true, active: true, role: true },
    }),
    db.asset.findMany(),
    db.entry.count(),
    db.trade.count(),
  ]);
  res.json({ users, assets, transactions, trades });
});
api.patch("/admin/users/:id", async (req, res) => {
  const data = z
    .object({
      active: z.boolean().optional(),
      role: z.enum(["admin", "user"]).optional(),
    })
    .strict()
    .parse(req.body);
  if (req.params.id === req.uid) return fail(409, "self");
  await db.user.update({
    where: { id: req.params.id },
    data: { ...data, version: { increment: 1 } },
  });
  res.json({ ok: true });
});
api.patch("/admin/assets/:id", async (req, res) =>
  res.json(
    await db.asset.update({
      where: { symbol: req.params.id },
      data: z.object({ enabled: z.boolean() }).parse(req.body),
    }),
  ),
);
api.post("/admin/categories", async (req, res) => {
  const v = z
    .object({
      id: z.string().regex(/^[a-z0-9-]{1,60}$/),
      en: z.string().trim().min(1).max(50),
      tr: z.string().trim().min(1).max(50),
    })
    .parse(req.body);
  res.json(
    await db.category.upsert({
      where: { id: v.id },
      update: { en: v.en, tr: v.tr },
      create: v,
    }),
  );
});
