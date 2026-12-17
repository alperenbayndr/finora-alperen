import "dotenv/config";
if (
  !["localhost", "127.0.0.1"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error("Requires a local test database");
import { chromium } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
const db = new PrismaClient(),
  b = await chromium.launch({ headless: true, channel: "chrome" }),
  p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const root = process.env.APP_ORIGIN || "http://localhost:5173",
  email = "extra-" + randomUUID() + "@example.test",
  pass = randomUUID() + "Finora",
  errors = [];
p.on("pageerror", (e) => errors.push(e.message));
async function go(path) {
  await p.goto(root + path);
}
try {
  await go("/register");
  await p.getByLabel("Name", { exact: true }).fill("QA");
  await p.getByLabel("Email", { exact: true }).fill(email);
  await p.locator("input[type=password]").fill(pass);
  await p.getByRole("button", { name: "Create account" }).click();
  await p.waitForURL("**/app");
  await p.getByRole("heading", { name: "Overview", exact: true }).waitFor();
  await go("/app/budgets");
  await p.getByLabel("Category", { exact: true }).selectOption("food");
  await p.getByLabel("Amount (TRY)").fill("100");
  await p.getByRole("button", { name: "Save", exact: true }).click();
  await p.getByText("Saved.", { exact: true }).waitFor();
  await go("/app/entries");
  await p.getByRole("button", { name: "Add transaction" }).click();
  await p.getByLabel("Amount (TRY)").fill("85");
  await p.getByLabel("Category", { exact: true }).selectOption("food");
  await p.getByLabel("Description").fill("Budget flow");
  await p.getByRole("button", { name: "Save", exact: true }).click();
  await p.waitForSelector("dialog", { state: "detached" });
  await go("/app/budgets");
  await p.getByText(/Near limit/).waitFor();
  await go("/app/goals");
  await p.getByLabel("Goal name").fill("Trip");
  await p.getByLabel("Target (TRY)").fill("5000");
  await p.getByLabel("Target date").fill("2027-10-20");
  await p.getByRole("button", { name: "Save", exact: true }).click();
  await p.getByRole("heading", { name: "Trip" }).waitFor();
  await p.getByLabel("Amount (TRY)").fill("250");
  await p.getByRole("button", { name: "Add contribution" }).click();
  await p.getByText("Contribution history").click();
  await p
    .getByText(/250.00/)
    .first()
    .waitFor();
  await go("/app/markets");
  await p.getByRole("button", { name: "Watch USD", exact: true }).click();
  await p.getByLabel("Asset type").selectOption("watch");
  await p.getByRole("link", { name: /USD/ }).waitFor();
  await db.user.update({ where: { email }, data: { role: "admin" } });
  await go("/app/admin");
  await p.getByRole("heading", { name: "Administration" }).waitFor();
  await p.getByRole("heading", { name: "Available assets" }).waitFor();
  await go("/app/profile");
  await p.getByRole("button", { name: "Sign out" }).click();
  await go("/forgot");
  const files = new Set(await readdir(".local/mail"));
  await p.getByLabel("Email").fill(email);
  await p.getByRole("button", { name: "Send reset link" }).click();
  await p.getByText(/If an account exists/).waitFor();
  const file = (await readdir(".local/mail")).find((x) => !files.has(x));
  await p.goto(await readFile(".local/mail/" + file, "utf8"));
  await p.locator("input[type=password]").fill(pass + "X");
  await p.getByRole("button", { name: "Save password" }).click();
  await p.waitForURL("**/login");
  await p.getByLabel("Email").fill(email);
  await p.locator("input[type=password]").fill(pass + "X");
  await p.getByRole("button", { name: "Sign in" }).click();
  await p.waitForURL("**/app");
  await go("/");
  await p.locator("#simulator").scrollIntoViewIfNeeded();
  await p.getByLabel("Asset", { exact: true }).selectOption("BTC");
  await p.getByRole("button", { name: "Run simulation" }).click();
  await p.locator(".simresult").waitFor();
  await p
    .getByText(/CoinGecko ·/)
    .first()
    .waitFor();
  await p.locator(".showcase").scrollIntoViewIfNeeded();
  await p.locator(".dashboard-preview").waitFor();
  await p
    .locator(".showcase")
    .getByRole("button", { name: "Markets", exact: true })
    .click();
  await p.locator(".showcase .historychart").waitFor();
  await p.locator("footer").scrollIntoViewIfNeeded();
  await p.waitForSelector("footer .stage-model.loaded", { timeout: 60000 });
  assert.deepEqual(errors, []);
  console.log(
    "PASS production bundle: registration, budget warning, goal contribution, watchlist, admin visibility, full reset/login, public BTC replay, product tabs and footer WebGL.",
  );
} finally {
  await b.close();
  await db.user.deleteMany({ where: { email } });
  await db.$disconnect();
}
