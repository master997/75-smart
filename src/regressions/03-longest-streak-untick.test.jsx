import { expect, it } from "vitest";
import { boxes, click, shownStats, startAndComplete } from "../test/driver";

it("R6: ticking by mistake and unticking does not raise the longest streak", async () => {
  await startAndComplete(3);
  expect((await shownStats()).longest).toBe(3);
  await click(boxes()[0]);
  expect((await shownStats()).longest).toBe(2);
});
