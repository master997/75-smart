import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import * as app from "./app.js";

// Tests tagged @regression must fail on c938dd8. The others are controls.
const START = "2026-03-20"; // UK clocks go forward on 29 March 2026
const day = (n) => app.addDays(START, n - 1);

const expectHeader = async (page, dayNumber, streak) => {
  await expect(app.header(page)).toContainText(new RegExp(`${dayNumber}\\s*/ 75 days`));
  await expect(app.header(page)).toContainText(new RegExp(`(^|\\D)${streak}\\s*streak`));
};
const resetPopUp = (page) => page.getByRole("heading", { name: "Challenge Reset", exact: true });
const victoryPopUp = (page) => page.getByRole("heading", { name: "You Did It!" });
const warning = (page) => page.getByText("You missed yesterday");
const task = (page, n) => page.locator('main label input[type="checkbox"]').nth(n);

async function completeDays(page, from, to) {
  for (let n = from; n <= to; n++) {
    await app.visit(page, day(n));
    await app.tickAll(page);
  }
}
async function startAndComplete(page, days) {
  await app.open(page, START);
  await app.start(page);
  await app.tickAll(page);
  await completeDays(page, 2, days);
}

test("a real tap on Start Challenge works, and every tap is saved at once", async ({ page }) => {
  await app.open(page, START);
  const button = page.getByRole("button", { name: "Start Challenge" });
  // Below the visible screen: why a click at raw coordinates, without
  // scrolling, did nothing in an earlier session.
  expect((await button.boundingBox()).y).toBeGreaterThan(page.viewportSize().height);
  await button.click();
  expect((await app.read(page)).challenge.startDate).toBe(START);
  for (let n = 0; n < 6; n++) {
    await task(page, n).click();
    expect((await app.read(page)).dailyLogs[START].completed).toHaveLength(n + 1);
  }
  await page.getByPlaceholder("How did today go?").pressSequentially("ok");
  expect((await app.read(page)).dailyLogs[START].reflection).toBe("ok");
  await page.reload();
  await expectHeader(page, 1, 1);
});

test("R3 adding a rule and keeping progress @regression", async ({ page }) => {
  await startAndComplete(page, 5);
  await app.visit(page, day(6));
  await app.addRule(page, "Stretch");
  const logs = (await app.read(page)).dailyLogs;
  expect(Object.values(logs).every((log) => log.allComplete)).toBe(true);
  await app.visit(page, day(6));
  await expectHeader(page, 6, 5);
  await expect(resetPopUp(page)).toBeHidden();
});

test("R5 one missed day breaks the streak, not the challenge @regression", async ({ page }) => {
  await startAndComplete(page, 3);
  await app.visit(page, day(5));
  await expect(warning(page)).toBeVisible();
  await app.tickAll(page);
  await expectHeader(page, 5, 1);
  expect((await app.read(page)).challenge).toMatchObject({ currentStreak: 1, longestStreak: 3 });
});

test("R7 two missed days reset to Day 1 and save the old logs @regression", async ({ page }) => {
  await startAndComplete(page, 3);
  await app.visit(page, day(6));
  await expect(resetPopUp(page)).toBeVisible();
  await page.getByRole("button", { name: "Start Fresh" }).click();
  await expectHeader(page, 1, 0);
  const data = await app.read(page);
  expect(data.dailyLogs).toEqual({});
  expect(Object.keys(data.archive[0].dailyLogs)).toEqual([day(1), day(2), day(3)]);
});

test("R8 moving the start date back @regression", async ({ page }) => {
  await startAndComplete(page, 3);
  await app.changeStartDate(page, app.addDays(START, -5));
  await app.visit(page, day(3));
  await expectHeader(page, 8, 0);
  await expect(resetPopUp(page)).toBeHidden();
});

test("R10 a start date in the future @regression", async ({ page }) => {
  await app.open(page, START);
  await app.start(page, day(6));
  await expectHeader(page, 0, 0);
  await expect(task(page, 0)).toBeDisabled();
  await app.visit(page, day(6), "00:00:01");
  await expectHeader(page, 1, 0);
  await app.tickAll(page);
  await expectHeader(page, 1, 1);
});

test("R9 day 75 with nothing completed is not a victory @regression", async ({ page }) => {
  await app.open(page, START);
  await app.start(page);
  await app.visit(page, day(75));
  await expect(resetPopUp(page)).toBeVisible();
  await expect(victoryPopUp(page)).toBeHidden();
});

test("R9/R12 all 75 days by hand, then a refresh during setup @regression", async ({ page }) => {
  test.setTimeout(240_000);
  const MISSED = [20, 48]; // single misses are forgiven
  await app.open(page, START);
  for (let n = 0; n < 3; n++) await page.getByRole("button", { name: "×" }).first().click();
  await app.start(page);
  for (let n = 1; n <= 75; n++) {
    if (MISSED.includes(n)) continue;
    if (n > 1) await app.visit(page, day(n));
    await expect(victoryPopUp(page)).toBeHidden();
    await expect(resetPopUp(page)).toBeHidden();
    await app.tickAll(page);
    const since = Math.max(0, ...MISSED.filter((m) => m < n));
    await expectHeader(page, n, n - since);
  }
  await expect(victoryPopUp(page)).toBeVisible();

  await app.visit(page, day(80)); // away for days: still a victory, not a reset
  await expect(victoryPopUp(page)).toBeVisible();
  await expect(resetPopUp(page)).toBeHidden();

  await page.getByRole("button", { name: "Start New Challenge" }).click();
  await page.reload();
  await app.start(page);
  const data = await app.read(page);
  expect(data.challenge).toMatchObject({ totalCompletions: 1, longestStreak: 27, totalResets: 0 });
  expect(Object.keys(data.archive[0].dailyLogs)).toHaveLength(73);
  await expectHeader(page, 1, 0);
});

test("R12 Reset Challenge keeps lifetime stats @regression", async ({ page }) => {
  await startAndComplete(page, 3);
  await app.tab(page, "Settings");
  await page.getByRole("button", { name: "Reset Challenge" }).click();
  await page.getByRole("button", { name: "Reset Challenge" }).last().click();
  await page.reload();
  await app.start(page);
  expect((await app.read(page)).challenge).toMatchObject({ longestStreak: 3, totalResets: 1, currentStreak: 0 });
});

test("R13 the app left open past midnight @regression", async ({ page }) => {
  await app.open(page, START, "23:50:00");
  await app.start(page);
  await app.tickAll(page);
  await page.clock.fastForward("20:00"); // 20 minutes
  await expectHeader(page, 2, 1);
  await expect(task(page, 0)).not.toBeChecked();
  await task(page, 0).click();
  const logs = (await app.read(page)).dailyLogs;
  expect(logs[day(1)].allComplete).toBe(true);
  expect(logs[day(2)].completed).toHaveLength(1);
});

test("R13 a tap just after midnight, before the screen has changed @regression", async ({ page }) => {
  await app.open(page, START, "23:59:50");
  await app.start(page);
  await app.tickAll(page);
  await page.clock.setSystemTime(app.at(day(2), "00:00:01"));
  await task(page, 0).click();
  expect((await app.read(page)).dailyLogs[day(1)].allComplete).toBe(true);
  await expectHeader(page, 2, 1);
});

test("R13 two tabs open at once @regression", async ({ page, context }) => {
  await app.open(page, START);
  await app.start(page);
  const other = await context.newPage();
  await app.open(other, START);
  await task(page, 0).click();
  await expect(task(other, 0)).toBeChecked();
  await task(other, 1).click();
  await expect(task(page, 1)).toBeChecked();
  await task(page, 2).click();
  expect((await app.read(page)).dailyLogs[START].completed).toEqual([1, 2, 3]);
});

for (const [name, first] of [["spring", "2026-03-27"], ["autumn", "2026-10-23"]]) {
  for (const time of ["00:05:00", "01:30:00", "23:55:00"]) {
    test(`R4/R5 the ${name} clock change, checking in at ${time}`, async ({ page }) => {
      await app.open(page, first, time);
      await app.start(page);
      for (let n = 1; n <= 5; n++) {
        if (n > 1) await app.visit(page, app.addDays(first, n - 1), time);
        await app.tickAll(page);
        await expectHeader(page, n, n);
        await expect(resetPopUp(page)).toBeHidden();
      }
      expect(Object.keys((await app.read(page)).dailyLogs)).toHaveLength(5);
    });
  }
}

test("R4/R5 flying from London to Honolulu and back loses nothing", async ({ page, browser, baseURL }) => {
  await startAndComplete(page, 3);
  const storageState = await page.context().storageState();
  // 06:00 on day 4 in London is still the evening of day 3 in Honolulu
  const away = await browser.newContext({ storageState, baseURL, timezoneId: "Pacific/Honolulu", serviceWorkers: "block" });
  const there = await away.newPage();
  await there.clock.install({ time: new Date(`${day(4)}T06:00:00Z`) });
  await there.goto("/");
  await expectHeader(there, 3, 3);
  await there.clock.setSystemTime(new Date(`${day(5)}T06:00:00Z`));
  await there.reload();
  await app.tickAll(there);
  await expectHeader(there, 4, 4);
  const back = await browser.newContext({ storageState: await away.storageState(), baseURL, timezoneId: "Europe/London", serviceWorkers: "block" });
  const home = await back.newPage();
  await home.clock.install({ time: new Date(`${day(5)}T12:00:00Z`) });
  await home.goto("/");
  await expectHeader(home, 5, 4);
  await expect(resetPopUp(home)).toBeHidden();
  await away.close();
  await back.close();
});

test("a device clock set wrong and then corrected changes nothing until a pop-up is answered", async ({ page }) => {
  await startAndComplete(page, 3);
  const before = await app.read(page);
  await app.visit(page, "2027-01-01");
  await expect(resetPopUp(page)).toBeVisible();
  await app.visit(page, day(3));
  await expect(resetPopUp(page)).toBeHidden();
  await expectHeader(page, 3, 3);
  expect(await app.read(page)).toEqual(before);
});

test("R11 Export contains everything that is stored", async ({ page }) => {
  await startAndComplete(page, 2);
  await app.tab(page, "Stats");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Data" }).click();
  const exported = JSON.parse(await readFile(await (await download).path(), "utf8"));
  // Only exportDate is added, and the day number is brought up to date
  const { exportDate, ...data } = exported;
  expect(exportDate).toBeTruthy();
  expect(data).toEqual(await app.read(page));
});
