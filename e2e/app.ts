// Drives the app the way a person does: real taps only, on a controlled clock.
// The stored data is read back raw after every action.
import type { Page } from "@playwright/test";
import * as v from "valibot";

const KEY = "75smartrules";

const Logs = v.record(v.string(), v.looseObject({ completed: v.array(v.number()), allComplete: v.boolean(), reflection: v.string() }));
const Stored = v.looseObject({
  challenge: v.looseObject({ startDate: v.nullable(v.string()) }),
  dailyLogs: Logs,
  archive: v.optional(v.array(v.looseObject({ dailyLogs: Logs })), []),
});

export const readRaw = async (page: Page): Promise<unknown> =>
  JSON.parse((await page.evaluate((k) => localStorage.getItem(k), KEY)) ?? "null");
export const read = async (page: Page) => v.parse(Stored, await readRaw(page));

// Time of day defaults to 21:00, when people check in.
export const at = (date: string, time = "21:00:00") => new Date(`${date}T${time}`);

export async function open(page: Page, date: string, time?: string) {
  await page.clock.install({ time: at(date, time) });
  await page.goto("/");
}

// A later visit: move the clock, then load the page again.
export async function visit(page: Page, date: string, time?: string) {
  await page.clock.setSystemTime(at(date, time));
  await page.reload();
}

export async function start(page: Page, startDate?: string) {
  if (startDate) await page.locator('input[type="date"]').fill(startDate);
  await page.getByRole("button", { name: "Start Challenge" }).click();
}

const tasks = (page: Page) => page.locator('main label input[type="checkbox"]');

export async function tickAll(page: Page) {
  await tasks(page).first().waitFor();
  for (const box of await tasks(page).all()) {
    if (!(await box.isChecked())) await box.click();
  }
}

export const tab = (page: Page, name: string) =>
  page.locator("nav").getByRole("button", { name }).click();

export async function addRule(page: Page, text: string) {
  await tab(page, "Settings");
  await page.getByRole("button", { name: "Edit Rules" }).click();
  await page.getByRole("button", { name: "+ Add another rule" }).click();
  await page.getByPlaceholder("Enter rule...").last().fill(text);
  await page.getByRole("button", { name: "Save Changes" }).click();
}

export async function changeStartDate(page: Page, date: string) {
  await tab(page, "Settings");
  await page.locator('input[type="date"]').fill(date);
  await page.getByRole("button", { name: "Change Date" }).click();
}

export const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const header = (page: Page) => page.locator("header");
