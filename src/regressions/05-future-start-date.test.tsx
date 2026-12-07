import { expect } from "vitest";
import {
  START, addDays, begin, boxes, click, regression, resetShown, shownDay, stored, storedDay, tickAll, visit,
  warningShown,
} from "../test/driver";

regression.each([1, 2, 5])("R4/R10: %i day(s) before the start it is Day 0 and nothing can be ticked", async (n) => {
  const startDate = addDays(START, n);
  await visit(START);
  await begin(startDate);
  expect(shownDay()).toBe(0);
  if (!boxes()[0]?.disabled) await click(boxes()[0]);
  expect(stored().dailyLogs).toEqual({});
  await visit(startDate, "00:00:01");
  expect(shownDay()).toBe(1);
  expect(resetShown()).toBe(false);
  expect(warningShown()).toBe(false);
  await tickAll();
  expect(storedDay(startDate).allComplete).toBe(true);
});
