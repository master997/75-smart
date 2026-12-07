import { expect } from "vitest";
import {
  KEY, START, addDays, begin, changeStartDate, dateField, enter, regression, startAndComplete, stored,
  visit,
} from "../test/driver";

regression("R11: clearing the date field in Settings does not restart the challenge", async () => {
  await startAndComplete(3);
  const before = stored();
  await changeStartDate("");
  expect(stored()).toEqual(before);
});

regression("R4: clearing the date field in setup does not quietly start today", async () => {
  await visit(START);
  enter(dateField(), addDays(START, 3));
  await begin("");
  expect(localStorage.getItem(KEY)).toBeNull();
});
