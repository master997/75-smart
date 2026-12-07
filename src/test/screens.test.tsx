import { expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import {
  KEY, START, addDays, begin, boxes, click, day, editRules, enter, press, regression, resetFromSettings,
  startAndComplete, stored, tab, tickAll, visit,
} from "./driver";

it("control: a new user sees the six template rules and today's date", async () => {
  await visit(START);
  expect(screen.getAllByPlaceholderText("Enter rule...")).toHaveLength(6);
  expect(screen.getByDisplayValue(START)).toBeInTheDocument();
});

it("control: a challenge has between 3 and 8 rules, none blank", async () => {
  await visit(START);
  for (let n = 6; n > 3; n--) await click(screen.getAllByRole("button", { name: "×" })[0]);
  expect(screen.queryByRole("button", { name: "×" })).not.toBeInTheDocument();
  for (let n = 3; n < 8; n++) {
    vi.setSystemTime(Date.now() + 1);
    await press("+ Add another rule");
  }
  expect(screen.queryByRole("button", { name: "+ Add another rule" })).not.toBeInTheDocument();
  vi.stubGlobal("alert", vi.fn());
  await begin(); // the five new rules are blank
  expect(localStorage.getItem(KEY)).toBeNull();
  for (const field of screen.getAllByPlaceholderText("Enter rule...")) enter(field, "   ");
  await begin();
  expect(localStorage.getItem(KEY)).toBeNull();
});

it("control: the calendar marks days and shows their details", async () => {
  await startAndComplete(2);
  await visit(day(4)); // day 3 missed
  await tab("Calendar");
  expect(screen.getByRole("heading", { name: "March 2026" })).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "✓" })).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: "✗" })).toHaveLength(1);
  await click(screen.getByRole("button", { name: "✗" }));
  expect(screen.getByText("✗ No tasks completed")).toBeInTheDocument();
  await press("Close");
  expect(screen.queryByText("✗ No tasks completed")).not.toBeInTheDocument();
  await press("→");
  expect(screen.getByRole("heading", { name: "April 2026" })).toBeInTheDocument();
  await press("←");
  await press("←");
  expect(screen.getByRole("heading", { name: "February 2026" })).toBeInTheDocument();
});

regression("R8: the calendar does not mark backdated days as missed", async () => {
  await visit(START);
  await begin(addDays(START, -5));
  await tab("Calendar");
  expect(screen.queryByRole("button", { name: "✗" })).not.toBeInTheDocument();
});

it("control: Stats shows how often each task was done", async () => {
  await startAndComplete(1);
  await visit(day(2));
  await click(boxes()[0]);
  await tab("Stats");
  expect(screen.getByText("1 complete days out of 2 logged")).toBeInTheDocument();
  expect(screen.getAllByText("100%")).toHaveLength(1);
  expect(screen.getAllByText("50%")).toHaveLength(6); // the completion rate and the other five tasks
});

regression("R3: Stats counts a rule only on the days it existed", async () => {
  await startAndComplete(1);
  await visit(day(2));
  await editRules({ add: "Stretch" });
  await tickAll();
  await tab("Stats");
  expect(screen.getAllByText("100%")).toHaveLength(8);
});

it("control: cancelling in Settings changes nothing", async () => {
  await startAndComplete(2);
  const before = stored();
  await tab("Settings");
  for (const name of ["Edit Rules", "Reset Challenge", "Clear All Data"]) {
    await press(name);
    await press("Cancel");
  }
  enter(screen.getByDisplayValue(START), addDays(START, 1));
  await press("Cancel");
  expect(stored()).toEqual(before);
});

it("control: Clear All Data deletes everything, including the archive", async () => {
  await startAndComplete(2);
  await resetFromSettings();
  await begin();
  await tab("Settings");
  await press("Clear All Data");
  expect(screen.getByText(/permanently delete ALL your data/)).toBeInTheDocument();
  await press("Delete Everything");
  await visit(day(2));
  expect(screen.getByText("Welcome to 75 Smart")).toBeInTheDocument();
  expect(localStorage.getItem(KEY)).not.toContain(START);
});

it("control: text left by 'Clear All Data' in the old app means a new user", async () => {
  localStorage.setItem(KEY, "null");
  await visit(START);
  expect(screen.getByText("Welcome to 75 Smart")).toBeInTheDocument();
});

regression.each(["{broken", "{}", '{"phase":"running"}'])("R11: saved data that can't be read (%s) is never replaced", async (text) => {
  localStorage.setItem(KEY, text);
  await visit(START);
  expect(within(document.body).getByText(/could not be read/)).toBeInTheDocument();
  expect(localStorage.getItem(KEY)).toBe(text);
});

it("control: blocked storage is explained", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("SecurityError"); });
  await visit(START);
  expect(screen.getByText(/requires localStorage/)).toBeInTheDocument();
});
