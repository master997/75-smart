import { beforeEach, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import {
  START, addDays, changeStartDate, day, editRules, press, resetFromSettings, startAndComplete, stored, visit,
} from "../test/driver";

beforeEach(async () => {
  await startAndComplete(2);
  fireEvent.change(screen.getByPlaceholderText("How did today go?"), { target: { value: "Good day" } });
});

const expectArchived = () => {
  const { archive, dailyLogs } = stored();
  expect(dailyLogs).toEqual({});
  expect(archive).toHaveLength(1);
  expect(archive[0].startDate).toBe(START);
  expect(archive[0].rules).toHaveLength(6);
  expect(Object.keys(archive[0].dailyLogs)).toEqual([day(1), day(2)]);
  expect(archive[0].dailyLogs[day(2)]).toMatchObject({ allComplete: true, reflection: "Good day" });
};

it("R11: a two-miss reset saves the old logs, as the pop-up says", async () => {
  await visit(day(5));
  expect(screen.getByText("Your previous progress has been saved.")).toBeInTheDocument();
  await press("Start Fresh");
  expectArchived();
});

it("R11: changing the start date saves the old logs", async () => {
  await changeStartDate(addDays(START, 1));
  expectArchived();
});

it("R11: editing rules with a reset saves the old logs and the old rules", async () => {
  await editRules({ add: "Stretch", reset: true });
  expectArchived();
});

it("R11: Reset Challenge saves the old logs", async () => {
  await resetFromSettings();
  expectArchived();
});
