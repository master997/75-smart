import { expect, it } from "vitest";
import { act } from "@testing-library/react";
import { KEY, boxes, click, startAndComplete, stored } from "../test/driver";

// Another tab saved: change storage behind this tab's back.
const otherTabUnticks = (ids) => {
  const data = stored();
  const key = Object.keys(data.dailyLogs)[0];
  data.dailyLogs[key] = { ...data.dailyLogs[key], completed: ids, allComplete: false, reflection: "from tab B" };
  localStorage.setItem(KEY, JSON.stringify(data));
};

it("R13: a change made in another tab is shown here and not overwritten", async () => {
  await startAndComplete(1);
  otherTabUnticks([1, 2]);
  await act(async () => window.dispatchEvent(new StorageEvent("storage", { key: KEY })));
  expect(boxes().filter((b) => b.checked)).toHaveLength(2);
  await click(boxes()[2]);
  const [log] = Object.values(stored().dailyLogs);
  expect(log).toMatchObject({ completed: [1, 2, 3], reflection: "from tab B" });
});

it("R13: coming back to a tab that slept through a change shows the newer data", async () => {
  await startAndComplete(1);
  otherTabUnticks([1, 2]);
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  expect(boxes().filter((b) => b.checked)).toHaveLength(2);
});
