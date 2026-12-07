import { expect, it } from "vitest";
import {
  day, resetShown, shownDay, shownStats, shownStreak, startAndComplete, stored, tickAll, visit, warningShown,
} from "../test/driver";

it("R5: one missed day breaks the streak while the challenge carries on", async () => {
  await startAndComplete(10);
  await visit(day(12)); // day 11 missed
  expect(resetShown()).toBe(false);
  expect(warningShown()).toBe(true);
  expect(shownDay()).toBe(12);
  expect(shownStreak()).toBe(0);
  await tickAll();
  expect(shownStreak()).toBe(1);
  expect(stored().challenge.currentStreak).toBe(1);
  expect((await shownStats()).longest).toBe(10);
});
