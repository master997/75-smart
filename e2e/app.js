// Drives the app the way a person does: real taps only, on a controlled clock.
// The stored data is read back raw after every action.
export const KEY = "75smartrules";

export const read = (page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);

// Time of day defaults to 21:00, when people check in.
export const at = (date, time = "21:00:00") => new Date(`${date}T${time}`);

export async function open(page, date, time) {
  await page.clock.install({ time: at(date, time) });
  await page.goto("/");
}

// A later visit: move the clock, then load the page again.
export async function visit(page, date, time) {
  await page.clock.setSystemTime(at(date, time));
  await page.reload();
}

export async function start(page, startDate) {
  if (startDate) await page.locator('input[type="date"]').fill(startDate);
  await page.getByRole("button", { name: "Start Challenge" }).click();
}

const tasks = (page) => page.locator('main label input[type="checkbox"]');

export async function tickAll(page) {
  await tasks(page).first().waitFor();
  for (const box of await tasks(page).all()) {
    if (!(await box.isChecked())) await box.click();
  }
}

export const tab = (page, name) =>
  page.locator("nav").getByRole("button", { name }).click();

export async function addRule(page, text) {
  await tab(page, "Settings");
  await page.getByRole("button", { name: "Edit Rules" }).click();
  await page.getByRole("button", { name: "+ Add another rule" }).click();
  await page.getByPlaceholder("Enter rule...").last().fill(text);
  await page.getByRole("button", { name: "Save Changes" }).click();
}

export async function changeStartDate(page, date) {
  await tab(page, "Settings");
  await page.locator('input[type="date"]').fill(date);
  await page.getByRole("button", { name: "Change Date" }).click();
}

export const addDays = (date, n) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const header = (page) => page.locator("header");
