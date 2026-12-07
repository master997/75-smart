import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import {
  click, day, editRules, resetShown, shownStreak, startAndComplete, stored, tab, visit, warningShown,
} from "../test/driver";

it("R3: adding a rule with 'keep progress' leaves past days complete and causes no reset", async () => {
  await startAndComplete(10);
  const before = stored().dailyLogs;
  await visit(day(11));
  await editRules({ add: "Stretch" });
  for (const [date, log] of Object.entries(before)) {
    expect(stored().dailyLogs[date]).toMatchObject(log);
  }
  await visit(day(11));
  expect(resetShown()).toBe(false);
  expect(warningShown()).toBe(false);
  expect(shownStreak()).toBe(10);
});

it("R3: removing a rule does not turn a missed past day into a complete one", async () => {
  await startAndComplete(2);
  await visit(day(3));
  const boxes = [...document.querySelectorAll('main label input[type="checkbox"]')];
  for (const box of boxes.slice(0, 5)) await click(box); // the 6th is left undone
  await visit(day(4));
  await editRules({ remove: 5 });
  expect(stored().dailyLogs[day(3)].allComplete).toBe(false);
});

it("R3: the calendar shows a past day with the rules it had, not a rule added later", async () => {
  await startAndComplete(2);
  await visit(day(3));
  await editRules({ add: "Stretch" });
  await tab("Calendar");
  await click(screen.getAllByRole("button", { name: "✓" })[0]);
  expect(screen.getByText("✓ All tasks complete")).toBeInTheDocument();
  expect(screen.queryByText("Stretch")).not.toBeInTheDocument();
});
