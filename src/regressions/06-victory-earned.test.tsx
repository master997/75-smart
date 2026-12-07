import { expect } from "vitest";
import { START, addDays, begin, regression, resetShown, tickAll, victoryShown, visit } from "../test/driver";

const DAY_75 = START;
const DAY_74 = addDays(DAY_75, -1);
const FIRST = addDays(DAY_75, -74);

regression("R9: reaching day 75 with nothing completed is a reset, not a victory", async () => {
  await visit(FIRST);
  await begin();
  await visit(DAY_75);
  expect(victoryShown()).toBe(false);
  expect(resetShown()).toBe(true);
});

regression("R9: victory comes when day 75 is completed, not when it is opened", async () => {
  await visit(DAY_74);
  await begin(FIRST);
  await tickAll();
  await visit(DAY_75);
  expect(victoryShown()).toBe(false);
  await tickAll();
  expect(victoryShown()).toBe(true);
});

regression("R9: staying away after earning victory does not turn it into a reset", async () => {
  await visit(DAY_75);
  await begin(FIRST);
  await tickAll();
  await visit(addDays(DAY_75, 5));
  expect(victoryShown()).toBe(true);
  expect(resetShown()).toBe(false);
});
