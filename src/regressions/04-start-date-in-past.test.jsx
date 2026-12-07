import { expect, it } from "vitest";
import {
  START, addDays, begin, changeStartDate, day, resetShown, shownDay, shownStreak, startAndComplete, tickAll, visit, warningShown,
} from "../test/driver";

it("R8: moving the start date back does not cause a reset", async () => {
  await startAndComplete(10);
  await changeStartDate(addDays(START, -5));
  expect(shownDay()).toBe(15);
  expect(shownStreak()).toBe(0); // the logs were cleared, as the dialog says
  await visit(day(10));
  expect(resetShown()).toBe(false);
  expect(warningShown()).toBe(false);
  await tickAll();
  await visit(day(11));
  expect(resetShown()).toBe(false);
  expect(shownStreak()).toBe(1);
});

it("R8: setting up with a past start date does not cause a reset", async () => {
  await visit(START);
  await begin(addDays(START, -5));
  await visit(START);
  expect(shownDay()).toBe(6);
  expect(resetShown()).toBe(false);
  expect(warningShown()).toBe(false);
});
