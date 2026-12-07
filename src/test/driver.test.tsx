import { expect, it } from "vitest";
import { begin, resetShown, shownDay, shownStreak, startAndComplete, stored, visit, day, START } from "./driver";

// Controls: these pass on c938dd8 too, which shows the driver itself works there.
it("control: starting a challenge shows Day 1", async () => {
  await visit(START);
  await begin();
  expect(shownDay()).toBe(1);
  expect(stored().challenge.startDate).toBe(START);
});

it("control: five complete days give a streak of five", async () => {
  await startAndComplete(5);
  expect(shownDay()).toBe(5);
  expect(shownStreak()).toBe(5);
});

it("control: two missed days bring up the reset", async () => {
  await startAndComplete(2);
  await visit(day(5));
  expect(resetShown()).toBe(true);
});
