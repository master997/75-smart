import { beforeEach, expect } from "vitest";
import { screen } from "@testing-library/react";
import {
  START, addDays, changeStartDate, day, editRules, enter, press, regression, resetFromSettings,
  startAndComplete, stored, visit,
} from "../test/driver";

beforeEach(async () => {
  await startAndComplete(2);
  enter(screen.getByPlaceholderText("How did today go?"), "Good day");
});

const expectArchived = () => {
  const { archive, dailyLogs } = stored();
  expect(dailyLogs).toEqual({});
  expect(archive).toHaveLength(1);
  expect(archive[0]).toMatchObject({
    startDate: START,
    rules: { length: 6 },
    dailyLogs: { [day(1)]: { allComplete: true }, [day(2)]: { allComplete: true, reflection: "Good day" } },
  });
};

regression("R11: a two-miss reset saves the old logs, as the pop-up says", async () => {
  await visit(day(5));
  expect(screen.getByText("Your previous progress has been saved.")).toBeInTheDocument();
  await press("Start Fresh");
  expectArchived();
});

regression("R11: changing the start date saves the old logs", async () => {
  await changeStartDate(addDays(START, 1));
  expectArchived();
});

regression("R11: editing rules with a reset saves the old logs and the old rules", async () => {
  await editRules({ add: "Stretch", reset: true });
  expectArchived();
});

regression("R11: Reset Challenge saves the old logs", async () => {
  await resetFromSettings();
  expectArchived();
});
