import { expect } from "vitest";
import { boxes, click, regression, shownStats, startAndComplete } from "../test/driver";

regression("R6: ticking by mistake and unticking does not raise the longest streak", async () => {
  await startAndComplete(3);
  expect((await shownStats()).longest).toBe(3);
  await click(boxes()[0]);
  expect((await shownStats()).longest).toBe(2);
});
