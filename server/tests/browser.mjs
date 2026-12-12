import "dotenv/config";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { writeFile, mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
  ],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const issues = [];
page.on("pageerror", (e) => issues.push(e.message));
const root = process.env.APP_ORIGIN || "http://localhost:5173",
  dir = ".local/qa/",
  docs = dir;
await mkdir(dir, { recursive: true });
async function get(path) {
  await page.goto(root + path);
  await page.evaluate(() => document.fonts.ready);
}
async function noOverflow(tag) {
  const width = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    innerWidth,
  ]);
  assert.ok(width[0] <= width[1] + 1, tag + " overflow " + width.join("/"));
}
async function lang(l) {
  const now = await page.locator("html").getAttribute("lang");
  if (now !== l) await page.locator("button.lang").first().click();
  await page.waitForFunction((l) => document.documentElement.lang === l, l);
}
try {
  await get("/");
  await page.waitForSelector(".stage-model.loaded", { timeout: 60000 });
  await page.waitForTimeout(1300);
  for (const [w, h] of [
    [1920, 1080],
    [1440, 900],
    [1280, 800],
    [768, 1024],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => scrollTo(0, 0));
    for (const l of ["en", "tr"]) {
      await lang(l);
      await noOverflow("landing " + w + l);
      await page.screenshot({ path: dir + "landing-" + w + "-" + l + ".png" });
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await lang("en");
  await page.mouse.move(110, 300);
  await page.waitForTimeout(800);
  await page.screenshot({ path: dir + "look-left.png" });
  await page.mouse.move(1360, 360);
  await page.waitForTimeout(800);
  await page.screenshot({ path: dir + "look-right.png" });
  await page.mouse.move(720, 390);
  await page.waitForTimeout(800);
  await page.screenshot({ path: docs + "landing.png" });
  await page.evaluate(() => scrollTo(0, window.innerHeight * 1.25));
  await page.waitForTimeout(750);
  await page.screenshot({ path: docs + "particles.png" });
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Explore demo" }).first().click();
  await page.waitForURL("**/app");
  await page.getByRole("heading", { name: "Overview", exact: true }).waitFor();
  await page.waitForTimeout(700);
  await page.screenshot({ path: docs + "dashboard.png" });
  for (const [w, h] of [
    [1920, 1080],
    [1440, 900],
    [1280, 800],
    [768, 1024],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    for (const l of ["en", "tr"]) {
      await lang(l);
      await noOverflow("dashboard " + w + l);
      await page.screenshot({
        path: dir + "workspace-" + w + "-" + l + ".png",
      });
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await lang("en");
  await get("/app/entries");
  await page.getByRole("button", { name: "Add transaction" }).click();
  await page.getByLabel("Amount (TRY)").fill("210.15");
  await page.getByLabel("Description").fill("Browser coffee");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForSelector("dialog", { state: "detached" });
  await page.getByPlaceholder("Search transactions").fill("Browser coffee");
  await page.getByText("Browser coffee", { exact: true }).waitFor();
  await page
    .getByRole("row")
    .filter({ hasText: "Browser coffee" })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await page.getByLabel("Amount (TRY)").fill("219.17");
  await page.getByRole("button", { name: "Confirm changes" }).click();
  await page
    .getByText(/219.17/)
    .first()
    .waitFor();
  await page.waitForSelector("dialog", { state: "detached" });
  await page
    .getByRole("row")
    .filter({ hasText: "Browser coffee" })
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirm deletion" }).click();
  await page.getByText("No records yet.").waitFor();
  await get("/app/markets/USD");
  await page.getByLabel("Quantity").fill("0.25");
  await page.getByRole("button", { name: "Review trade" }).click();
  await page.getByRole("button", { name: "Confirm trade" }).click();
  await page.waitForSelector("dialog", { state: "detached", timeout: 15000 });
  await get("/app/portfolio");
  await page.getByText(/USD · 0.25/).waitFor();
  await get("/app/simulator");
  await page.getByLabel("Asset", { exact: true }).selectOption("USD");
  await page.getByRole("button", { name: "Run simulation" }).click();
  await page.locator(".simresult .metrics strong").nth(1).waitFor();
  await page.screenshot({ path: docs + "simulator.png" });
  await get("/app/reports");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  assert.match((await download).suggestedFilename(), /\.csv$/);
  await page.pdf({
    path: dir + "exported-report.pdf",
    format: "A4",
    printBackground: true,
  });
  await get("/app/profile");
  await page.getByLabel("Name", { exact: true }).fill("Studio Demo");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText("Saved.", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await page.waitForSelector(".workspace.day");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(root + "/");
  await get("/app");
  await page.waitForURL("**/login");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await get("/");
  assert.equal(await page.locator(".stage-model canvas").count(), 0);
  await writeFile(
    dir + "ui-results.json",
    JSON.stringify({ viewports: 5, languages: 2, issues }, null, 2),
  );
  assert.deepEqual(issues, []);
  console.log(
    "PASS: five viewports in EN/TR, WebGL and reduced motion, demo, ledger CRUD, trade, simulation, CSV and print, profile, theme, logout and route guard.",
  );
} finally {
  await browser.close();
}
