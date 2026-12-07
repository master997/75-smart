import { expect } from "vitest";
import {
  day, regression, resetShown, shownDay, shownStats, shownStreak, startAndComplete, tickAll, visit,
  warningShown,
} from "../test/driver";

regression("R5: one missed day breaks the streak while the challenge carries on", async () => {
  await startAndComplete(10);
  await visit(day(12)); // day 11 missed
  expect(resetShown()).toBe(false);
  expect(warningShown()).toBe(true);
  expect(shownDay()).toBe(12);
  expect(shownStreak()).toBe(0);
  await tickAll();
  expect(shownStreak()).toBe(1);
  expect((await shownStats()).longest).toBe(10);
});
