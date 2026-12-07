import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import recorded from "../test/fixtures/recorded-c938dd8.json";
import {
  KEY, addDays, day, regression, resetShown, shownDay, shownStats, shownStreak, stored, tab, tickAll,
  victoryShown, visit, warningShown,
} from "../test/driver";

// Raw localStorage recorded from real taps on c938dd8 by scripts/record-session.mjs,
// which is in the git history at 849d597.
const load = (session: keyof typeof recorded, action: string, changes = {}) => {
  const step = recorded[session].find((s) => s.action === action);
  localStorage.setItem(KEY, JSON.stringify({ ...step?.stored, ...changes }));
  return { date: step?.date ?? "" };
};

regression("R14: past days that c938dd8 marked incomplete when a rule was added are repaired", async () => {
  load("add a rule, keep progress", "add a 7th rule, keep progress");
  await visit(day(11));
  expect(resetShown()).toBe(false);
  expect(shownDay()).toBe(11);
  // The rule was added on day 10 and not done that day, so only day 10 was missed.
  expect(warningShown()).toBe(true);
  expect(shownStreak()).toBe(0);
  await tickAll();
  const complete = Object.entries(stored().dailyLogs).filter(([, log]) => log.allComplete);
  expect(complete.map(([date]) => date)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 11].map(day));
});

regression("R14: a start date moved back on c938dd8 does not cause a reset", async () => {
  const { date } = load("move the start date back", "move start back 5 days");
  await visit(date);
  expect(resetShown()).toBe(false);
  expect(shownDay()).toBe(15);
  await tickAll();
  await visit(addDays(date, 1));
  expect(resetShown()).toBe(false);
  expect(shownStreak()).toBe(1);
});

regression("R14: a missed day recorded on c938dd8 shows the right streak", async () => {
  const { date } = load("one missed day", "complete day 12");
  await visit(date);
  expect(shownDay()).toBe(12);
  expect(shownStreak()).toBe(1);
  expect(Object.keys(stored().dailyLogs)).toHaveLength(11);
});

regression("R14: a victory put off on c938dd8 is counted", async () => {
  const { date } = load("won, then maybe later", "maybe later, then complete day 75");
  await visit(date);
  expect(victoryShown()).toBe(false);
  expect(warningShown()).toBe(false);
  expect((await shownStats()).completions).toBe(1);
});

it("control: a victory c938dd8 had not shown yet is shown", async () => {
  const { date } = load("won, then maybe later", "maybe later, then complete day 75", { victoryShown: false });
  await visit(date);
  expect(victoryShown()).toBe(true);
});

it("control: a date-only victory put off on c938dd8 is not counted", async () => {
  const { date } = load("day 75 reached by date only", "open on day 75, nothing ever ticked", { victoryShown: true });
  await visit(date);
  expect((await shownStats()).completions).toBe(0);
  expect(resetShown()).toBe(true);
});

it("control: a challenge started on c938dd8 and never ticked still resets", async () => {
  load("add a rule, keep progress", "start");
  await visit(day(3));
  expect(resetShown()).toBe(true);
});

it("control: a missed day is still missed if the clock was once put back", async () => {
  const { date } = load("one missed day", "complete day 12");
  const latestFirst = Object.entries(stored().dailyLogs).reverse();
  load("one missed day", "complete day 12", { dailyLogs: Object.fromEntries(latestFirst) });
  await visit(date);
  await tab("Calendar");
  expect(screen.getAllByRole("button", { name: "✗" })).toHaveLength(1);
});
