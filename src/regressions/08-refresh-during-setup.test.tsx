import { expect } from "vitest";
import { START, addDays, begin, press, regression, shownStats, tickAll, visit } from "../test/driver";

regression("R12: a refresh during setup after victory keeps lifetime stats", async () => {
  await visit(START);
  await begin(addDays(START, -74));
  await tickAll();
  await visit(START);
  await press("Start New Challenge");
  await visit(START); // refresh on the setup screen
  await begin();
  expect(await shownStats()).toEqual({ longest: 1, resets: 0, completions: 1 });
});
