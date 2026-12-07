import { expect, it } from "vitest";
import { START, addDays, begin, changeStartDate, startAndComplete, stored, visit } from "../test/driver";

it("R11: clearing the date field in Settings does not restart the challenge", async () => {
  await startAndComplete(3);
  const before = stored();
  await changeStartDate("");
  expect(stored()).toEqual(before);
});

it("R4: clearing the date field in setup keeps the date on screen", async () => {
  const chosen = addDays(START, 3);
  await visit(START);
  const field = document.querySelector('input[type="date"]');
  const { fireEvent } = await import("@testing-library/react");
  fireEvent.change(field, { target: { value: chosen } });
  await begin("");
  expect(stored().challenge.startDate).toBe(chosen);
});
