// Drives the whole App in jsdom on a controlled clock, through the screen and
// localStorage only, so the same tests run against any version of the code.
import { it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { addDays as add, format, parseISO } from "date-fns";
import * as v from "valibot";
import App from "../App";

const Logs = v.record(
  v.string(),
  v.looseObject({ completed: v.array(v.number()), allComplete: v.boolean(), reflection: v.string() }),
);
// Loose enough to read what any version of the app saves
const Stored = v.looseObject({
  rules: v.array(v.object({ id: v.number(), text: v.string() })),
  challenge: v.looseObject({ startDate: v.optional(v.nullable(v.string())) }),
  dailyLogs: v.optional(Logs, {}),
  archive: v.optional(v.array(v.looseObject({ startDate: v.string(), dailyLogs: Logs })), []),
});

/** A test for a bug in c938dd8. scripts/prove-regressions.sh checks that it fails there. */
export const regression = process.env.BASELINE ? it.fails : it;

export const KEY = "75smartrules";
export const START = "2026-03-20"; // the UK clocks change on 29 March
export const addDays = (date: string, n: number) => format(add(parseISO(date), n), "yyyy-MM-dd");
export const day = (n: number) => addDays(START, n - 1); // date of challenge day n

export const stored = () => v.parse(Stored, JSON.parse(localStorage.getItem(KEY) ?? "null"));
/** The log of one day; fails the test if there is none. */
export const storedDay = (date: string) => v.parse(Logs.value, stored().dailyLogs[date]);

export const setClock = (date: string, time = "21:00:00") => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  vi.setSystemTime(new Date(`${date}T${time}`));
};

const settle = async () => {
  // c938dd8 loads its tabs lazily
  do await act(() => new Promise((r) => { setTimeout(r, 0); }));
  while (screen.queryByText("Loading..."));
};

/** The only element of its kind, or the test fails. */
const only = <T,>(element: T | null | undefined): T => {
  if (element == null) throw new Error("Not on screen");
  return element;
};

// Open the app, or close it and open it again, on the given date.
export const visit = async (date: string, time?: string) => {
  cleanup();
  setClock(date, time);
  render(<App />);
  await settle();
};

export const click = async (el: Element | null | undefined) => {
  fireEvent.click(only(el));
  await settle();
};
export const press = (name: string) => click(screen.getByRole("button", { name }));
export const tab = (name: string) =>
  click(within(screen.getByRole("navigation")).getByRole("button", { name }));

export const enter = (el: Element | null | undefined, value: string) => {
  fireEvent.change(only(el), { target: { value } });
};
export const dateField = () => document.querySelector('input[type="date"]');

export const begin = async (startDate?: string) => {
  if (startDate !== undefined) enter(dateField(), startDate);
  await press("Start Challenge");
};

export const boxes = () => [...document.querySelectorAll<HTMLInputElement>('main label input[type="checkbox"]')];
export const tickAll = async () => {
  for (let i = 0; i < boxes().length; i++) {
    if (!boxes()[i]?.checked) await click(boxes()[i]);
  }
};

const completeDays = async (from: number, to: number) => {
  for (let n = from; n <= to; n++) {
    await visit(day(n));
    await tickAll();
  }
};

export const startAndComplete = async (days: number) => {
  await visit(START);
  await begin();
  await tickAll();
  await completeDays(2, days);
};

export const editRules = async ({ add: text, remove, reset = false }: { add?: string; remove?: number; reset?: boolean }) => {
  await tab("Settings");
  await press("Edit Rules");
  if (remove !== undefined) await click(screen.getAllByRole("button", { name: "×" })[remove]);
  if (text) {
    await press("+ Add another rule");
    enter(screen.getAllByPlaceholderText("Enter rule...").at(-1), text);
  }
  if (reset) await click(screen.getByRole("checkbox", { name: /Reset progress/ }));
  await press("Save Changes");
  await tab("Tasks");
};

export const changeStartDate = async (date: string) => {
  await tab("Settings");
  enter(dateField(), date);
  const confirm = screen.queryByRole("button", { name: "Change Date" });
  if (confirm) await click(confirm);
  await tab("Tasks");
};

export const resetFromSettings = async () => {
  await tab("Settings");
  await press("Reset Challenge");
  await click(screen.getAllByRole("button", { name: "Reset Challenge" }).at(-1));
};

// What the person sees.
const numberIn = (text: string | null | undefined, pattern: RegExp) => Number(only(pattern.exec(text ?? ""))[1]);
const headerText = () => screen.getByRole("banner").textContent;
export const shownDay = () => numberIn(headerText(), /(-?\d+)\s*\/ 75 days/);
export const shownStreak = () => numberIn(headerText(), /(-?\d+)\s*streak/);
export const resetShown = () => !!screen.queryByRole("heading", { name: "Challenge Reset" });
export const victoryShown = () => !!screen.queryByRole("heading", { name: "You Did It!" });
export const warningShown = () => !!screen.queryByText("You missed yesterday");

const statCard = (label: string) => numberIn(screen.getByText(label).nextElementSibling?.textContent, /(-?\d+)/);
export const shownStats = async () => {
  await tab("Stats");
  const stats = {
    longest: statCard("Longest Streak"),
    resets: statCard("Total Resets"),
    completions: screen.queryByText("75 Smarts Completed") ? statCard("75 Smarts Completed") : 0,
  };
  await tab("Tasks");
  return stats;
};
