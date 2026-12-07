// Drives the whole App in jsdom on a controlled clock, through the screen and
// localStorage only, so the same tests run against any version of the code.
import { vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { addDays as add, format, parseISO } from "date-fns";
import App from "../App";
import "../components/CalendarTab";
import "../components/StatsTab";
import "../components/SettingsTab";
import "../components/AboutTab";

export const KEY = "75smartrules";
export const START = "2026-03-20"; // the UK clocks change on 29 March
export const addDays = (date, n) => format(add(parseISO(date), n), "yyyy-MM-dd");
export const day = (n) => addDays(START, n - 1); // date of challenge day n

export const stored = () => JSON.parse(localStorage.getItem(KEY));

export const setClock = (date, time = "21:00:00") => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  vi.setSystemTime(new Date(`${date}T${time}`));
};

const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

// Open the app, or close it and open it again, on the given date.
export const visit = async (date, time) => {
  cleanup();
  setClock(date, time);
  render(<App />);
  await settle();
};

export const click = async (el) => { fireEvent.click(el); await settle(); };
export const press = (name) => click(screen.getByRole("button", { name }));
export const tab = (name) =>
  click(within(screen.getByRole("navigation")).getByRole("button", { name }));

const dateField = () => document.querySelector('input[type="date"]');

export const begin = async (startDate) => {
  if (startDate !== undefined) fireEvent.change(dateField(), { target: { value: startDate } });
  await press("Start Challenge");
};

export const boxes = () => [...document.querySelectorAll('main label input[type="checkbox"]')];
export const tickAll = async () => {
  for (let i = 0; i < boxes().length; i++) {
    if (!boxes()[i].checked) await click(boxes()[i]);
  }
};

export const completeDays = async (from, to) => {
  for (let n = from; n <= to; n++) {
    await visit(day(n));
    await tickAll();
  }
};

export const startAndComplete = async (days) => {
  await visit(START);
  await begin();
  await tickAll();
  await completeDays(2, days);
};

export const editRules = async ({ add: text, remove, reset }) => {
  await tab("Settings");
  await press("Edit Rules");
  if (remove !== undefined) await click(screen.getAllByRole("button", { name: "×" })[remove]);
  if (text) {
    await press("+ Add another rule");
    const fields = screen.getAllByPlaceholderText("Enter rule...");
    fireEvent.change(fields[fields.length - 1], { target: { value: text } });
  }
  if (reset) await click(screen.getByRole("checkbox", { name: /Reset progress/ }));
  await press("Save Changes");
  await tab("Tasks");
};

export const changeStartDate = async (date) => {
  await tab("Settings");
  fireEvent.change(dateField(), { target: { value: date } });
  const confirm = screen.queryByRole("button", { name: "Change Date" });
  if (confirm) await click(confirm);
  await tab("Tasks");
};

export const resetFromSettings = async () => {
  await tab("Settings");
  await press("Reset Challenge");
  const buttons = screen.getAllByRole("button", { name: "Reset Challenge" });
  await click(buttons[buttons.length - 1]);
};

// What the person sees.
const headerNumbers = () =>
  screen.getByRole("banner").textContent.match(/(-?\d+)\/ 75 days(-?\d+)streak/);
export const shownDay = () => Number(headerNumbers()[1]);
export const shownStreak = () => Number(headerNumbers()[2]);
export const resetShown = () => !!screen.queryByRole("heading", { name: "Challenge Reset" });
export const victoryShown = () => !!screen.queryByRole("heading", { name: "You Did It!" });
export const warningShown = () => !!screen.queryByText("You missed yesterday");

const statCard = (label) =>
  Number(screen.getByText(label).nextElementSibling.textContent.match(/\d+/)[0]);
export const shownStats = async () => {
  await tab("Stats");
  const done = screen.queryByText("75 Smarts Completed");
  const stats = {
    longest: statCard("Longest Streak"),
    resets: statCard("Total Resets"),
    completions: done ? Number(done.nextElementSibling.textContent) : 0,
  };
  await tab("Tasks");
  return stats;
};
