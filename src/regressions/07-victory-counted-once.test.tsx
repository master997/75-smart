import { expect } from "vitest";
import {
  START, addDays, begin, boxes, changeStartDate, click, press, regression, shownStats, tab, tickAll,
  victoryShown, visit,
} from "../test/driver";

const win = async () => {
  await visit(START);
  await begin(addDays(START, -74));
  await tickAll();
  await visit(START);
  await press("Maybe Later");
};

regression("R9: 'Maybe Later' still counts the completed challenge, once", async () => {
  await win();
  expect((await shownStats()).completions).toBe(1);
  await click(boxes()[0]);
  await click(boxes()[0]);
  await visit(START);
  expect(victoryShown()).toBe(false);
  expect((await shownStats()).completions).toBe(1);
});

regression("R9: a second attempt can earn its own victory after 'Maybe Later'", async () => {
  await win();
  const later = addDays(START, 1);
  await visit(later);
  await changeStartDate(addDays(later, -80));
  await tab("Tasks");
  await tickAll();
  await visit(later);
  expect(victoryShown()).toBe(true);
});
