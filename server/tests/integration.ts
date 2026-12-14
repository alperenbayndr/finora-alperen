import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { db } from "../src/models/db";
import { env } from "../src/config/env";
import { nextMonth } from "../src/services/recurring";
import { readCsv } from "../../client/src/workspace/entryCsv";
const root = "http://127.0.0.1:" + env.PORT + "/api",
  origin = env.APP_ORIGIN;
if (!["localhost", "127.0.0.1"].includes(new URL(env.DATABASE_URL).hostname))
  throw Error("Integration tests require a local test database");
const emails: string[] = [];
const make = () => {
  let cookie = "";
  return async (path: string, method = "GET", v?: unknown, status = 200) => {
    const r = await fetch(root + path, {
      method,
      headers: {
        origin,
        "x-finora-request": "1",
        "content-type": "application/json",
        cookie,
      },
      body: v === undefined ? undefined : JSON.stringify(v),
    });
    if (r.headers.get("set-cookie"))
      cookie = r.headers.get("set-cookie")!.split(";")[0];
    const body = await r.json();
    assert.equal(
      r.status,
      status,
      path + " " + JSON.stringify(body).slice(0, 100),
    );
    return body;
  };
};
const a = make(),
  b = make(),
  anon = make(),
  key = randomUUID(),
  pass = randomUUID() + "aA";
async function register(call: ReturnType<typeof make>, n: string) {
  const email = "qa-" + key + n + "@example.test";
  emails.push(email);
  return call("/auth/register", "POST", {
    name: "QA " + n,
    email,
    password: pass,
  });
}
try {
  assert.equal(
    nextMonth(new Date("2024-01-31"), 31).toISOString().slice(0, 10),
    "2024-02-29",
  );
  assert.equal(
    nextMonth(new Date("2024-02-29"), 31).toISOString().slice(0, 10),
    "2024-03-31",
  );
  assert.equal(
    readCsv(
      'date;kind;amount;categoryId;note\r\n2026-01-01;expense;8,50;food;"A; B"',
    )[0].note,
    "A; B",
  );
  assert.throws(() =>
    readCsv("date,kind,amount,categoryId,note\n2026-02-30,expense,1,food,bad"),
  );
  await anon("/workspace", "GET", undefined, 401);
  const u = await register(a, "a");
  await register(b, "b");
  assert.equal((await a("/workspace")).account.cash, "100000");
  const day = new Date().toISOString().slice(0, 10),
    entry = {
      date: day,
      amount: "120.25",
      categoryId: "food",
      kind: "expense",
      note: "QA coffee",
    };
  const r = await a("/entries", "POST", entry, 201);
  await b("/entries/" + r.id, "DELETE", undefined, 404);
  await a("/entries/" + r.id, "PUT", { ...entry, amount: "124.10" });
  assert.equal((await a("/workspace")).entries[0].amount, "124.1");
  await a("/budgets", "POST", {
    month: day.slice(0, 7),
    amount: "150",
    categoryId: "food",
  });
  const g = await a(
    "/goals",
    "POST",
    { name: "Travel", target: "5000", date: day },
    201,
  );
  await a("/goals/" + g.id + "/contributions", "POST", { amount: "250.25" });
  await a("/watch", "POST", { symbol: "USD", enabled: true });
  const market = await a("/markets");
  assert.equal(market.length, 16);
  assert.ok(market.find((v: any) => v.symbol === "USD")?.quote);
  const order = {
    symbol: "USD",
    side: "buy",
    quantity: "0.5",
    requestId: randomUUID(),
  };
  const fills = await Promise.all([
    a("/trades", "POST", order),
    a("/trades", "POST", order),
  ]);
  assert.equal(fills[0].id, fills[1].id);
  assert.equal((await a("/workspace")).holdings[0].quantity, "0.5");
  await a(
    "/trades",
    "POST",
    { ...order, side: "sell", quantity: "1", requestId: randomUUID() },
    409,
  );
  await a(
    "/trades",
    "POST",
    { ...order, quantity: "900000000", requestId: randomUUID() },
    409,
  );
  await a(
    "/trades",
    "POST",
    { ...order, price: "0.001", requestId: randomUUID() },
    400,
  );
  await a("/trades", "POST", {
    ...order,
    quantity: "0.25",
    side: "sell",
    requestId: randomUUID(),
  });
  assert.equal((await a("/workspace")).holdings[0].quantity, "0.25");
  assert.ok((await a("/portfolio/performance")).length);
  const initial = "10000",
    past = new Date(Date.now() - 90 * 86400e3).toISOString().slice(0, 10);
  const sim = await anon("/simulations", "POST", {
    amount: initial,
    date: past,
    symbol: "USD",
  });
  assert.equal(sim.initial, "10000.00");
  assert.ok(sim.series.length > 40);
  await a("/entries/" + r.id, "PUT", { ...entry, date: past });
  const replay = await a("/simulations/entries", "POST", {
    ids: [r.id],
    symbol: "USD",
  });
  assert.equal(replay.initial, "120.25");
  await a("/entries/" + r.id, "DELETE");
  assert.equal((await a("/workspace")).entries.length, 0);
  const csvEntry = { ...entry, amount: "8.50", note: "CSV QA" };
  await anon("/entries/import", "POST", [csvEntry], 401);
  const imports = await Promise.all([
    a("/entries/import", "POST", [csvEntry, csvEntry]),
    a("/entries/import", "POST", [{ ...csvEntry, amount: "8.5" }]),
  ]);
  assert.equal(
    imports.reduce((total, result) => total + result.imported, 0),
    1,
  );
  assert.equal(
    imports.reduce((total, result) => total + result.skipped, 0),
    2,
  );
  assert.equal((await b("/workspace")).entries.length, 0);
  const rule = await a(
    "/recurring-entries",
    "POST",
    { ...entry, note: "Monthly QA" },
    201,
  );
  await b("/recurring-entries/" + rule.id, "DELETE", undefined, 404);
  for (const workspace of await Promise.all([
    a("/workspace"),
    a("/workspace"),
  ])) {
    assert.equal(
      workspace.entries.filter(
        (item: { note: string }) => item.note === "Monthly QA",
      ).length,
      1,
    );
    assert.equal(
      workspace.recurringEntries[0].nextDate,
      nextMonth(new Date(day), Number(day.slice(8))).toISOString(),
    );
  }
  await a("/recurring-entries/" + rule.id, "DELETE");
  const afterStop = await a("/workspace");
  assert.equal(afterStop.recurringEntries.length, 0);
  assert.equal(afterStop.entries.length, 2);
  const comparison = await anon("/simulations/compare", "POST", {
    symbols: ["USD", "NOASSET"],
    date: past,
    amount: "1000",
  });
  assert.equal(comparison[0].symbol, "USD");
  assert.ok(Number(comparison[0].result.initial) >= 3000);
  assert.deepEqual(comparison[1], { symbol: "NOASSET", result: null });
  await a("/admin", "GET", undefined, 403);
  await db.user.update({ where: { id: u.id }, data: { role: "admin" } });
  assert.ok((await a("/admin")).users.length >= 2);
  await a("/admin/users/" + u.id, "PATCH", { role: "user" }, 409);
  const foreign = await fetch(root + "/auth/logout", {
    method: "POST",
    headers: { origin: "https://example.test" },
  });
  assert.equal(foreign.status, 403);
  await a("/auth/me", "PATCH", { name: "Updated name" });
  const before = new Set(await readdir(".local/mail").catch(() => []));
  await anon("/auth/forgot", "POST", { email: emails[0] });
  const file = (await readdir(".local/mail")).find((v) => !before.has(v))!;
  const token = (await readFile(".local/mail/" + file, "utf8")).split("#")[1];
  await anon("/auth/reset", "POST", { token, password: pass + "x" });
  await a("/workspace", "GET", undefined, 401);
  await anon("/auth/reset", "POST", { token, password: pass }, 400);
  await a("/auth/login", "POST", { email: emails[0], password: pass + "x" });
  await a("/auth/logout", "POST");
  await a("/workspace", "GET", undefined, 401);
  console.log(
    "PASS: auth and reset, session revocation, ledger CRUD and isolation, CSV import, recurring transactions, budget, contribution, watchlist, live prices, trade replay and balances, history, personal simulation, scenario comparison, admin and origin checks.",
  );
} finally {
  await db.user.deleteMany({ where: { email: { in: emails } } });
  await db.$disconnect();
}
