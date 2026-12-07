// Records raw localStorage after every action in a real browser session.
// Usage: node scripts/record-session.mjs <app url> <output.json>
// The committed fixture was recorded from a build of c938dd8.
import { writeFileSync } from "node:fs";
import { chromium, devices } from "@playwright/test";
import * as app from "../e2e/app.js";

const [url, out] = process.argv.slice(2);
const browser = await chromium.launch();
const START = "2026-03-20"; // crosses the UK clock change on 29 March
const sessions = {};

async function session(name, run) {
  const context = await browser.newContext({
    ...devices["Pixel 7"], baseURL: url, timezoneId: "Europe/London", serviceWorkers: "block",
  });
  const page = await context.newPage();
  const steps = [];
  const log = async (action, date) => {
    const raw = await page.evaluate((k) => localStorage.getItem(k), app.KEY);
    steps.push({
      action, date,
      header: (await app.header(page).innerText()).replace(/\s+/g, " "),
      resetShown: await page.getByRole("heading", { name: "Challenge Reset", exact: true }).isVisible(),
      victoryShown: await page.getByRole("heading", { name: "You Did It!" }).isVisible(),
      stored: raw === null ? null : JSON.parse(raw),
    });
  };
  await run(page, log);
  sessions[name] = steps;
  await context.close();
}

async function days(page, log, n) {
  await app.open(page, START);
  await app.start(page);
  await log("start", START);
  for (let i = 0; i < n; i++) {
    const date = app.addDays(START, i);
    if (i > 0) await app.visit(page, date);
    await app.tickAll(page);
    await log(`complete day ${i + 1}`, date);
  }
}

await session("add a rule, keep progress", async (page, log) => {
  await days(page, log, 10);
  const today = app.addDays(START, 9);
  await app.addRule(page, "Stretch");
  await log("add a 7th rule, keep progress", today);
  await app.visit(page, app.addDays(START, 10));
  await log("open next day", app.addDays(START, 10));
});

await session("move the start date back", async (page, log) => {
  await days(page, log, 10);
  const today = app.addDays(START, 9);
  await app.changeStartDate(page, app.addDays(START, -5));
  await log("move start back 5 days", today);
  await app.visit(page, today, "21:05:00");
  await log("reload", today);
});

await session("one missed day", async (page, log) => {
  await days(page, log, 10);
  const later = app.addDays(START, 11);
  await app.visit(page, later);
  await log("open after missing day 11", later);
  await app.tickAll(page);
  await log("complete day 12", later);
});

await session("day 75 reached by date only", async (page, log) => {
  await app.open(page, START);
  await app.start(page);
  await log("start", START);
  await app.visit(page, app.addDays(START, 74));
  await log("open on day 75, nothing ever ticked", app.addDays(START, 74));
});

await session("future start date", async (page, log) => {
  await app.open(page, START);
  await app.start(page, app.addDays(START, 5));
  await log("start 5 days ahead", START);
});

await session("won, then maybe later", async (page, log) => {
  await app.open(page, START);
  await app.start(page, app.addDays(START, -73));
  await app.tickAll(page);
  await log("complete day 74", START);
  await app.visit(page, app.addDays(START, 1));
  await log("open on day 75", app.addDays(START, 1));
  await page.getByRole("button", { name: "Maybe Later" }).click();
  await app.tickAll(page);
  await log("maybe later, then complete day 75", app.addDays(START, 1));
});

writeFileSync(out, JSON.stringify(sessions, null, 1) + "\n");
await browser.close();
for (const [name, steps] of Object.entries(sessions)) {
  console.log(`\n# ${name}`);
  for (const s of steps.slice(-3)) {
    console.log(`  ${s.date} ${s.action}\n    screen: ${s.header} | reset:${s.resetShown} victory:${s.victoryShown}`);
    const c = s.stored?.challenge;
    if (c) console.log(`    stored: start ${c.startDate} streak ${c.currentStreak} longest ${c.longestStreak} completeDays ${Object.values(s.stored.dailyLogs).filter((l) => l.allComplete).length}/${Object.keys(s.stored.dailyLogs).length}`);
  }
}
