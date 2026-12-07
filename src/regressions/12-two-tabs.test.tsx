import { expect } from "vitest";
import { act, screen } from "@testing-library/react";
import { KEY, START, boxes, click, press, regression, startAndComplete, stored, storedDay, tab } from "../test/driver";

// Another tab saved: change storage behind this tab's back.
const otherTabUnticksAllButTwo = () => {
  const data = stored();
  const log = { ...storedDay(START), completed: [1, 2], allComplete: false, reflection: "from tab B" };
  localStorage.setItem(KEY, JSON.stringify({ ...data, dailyLogs: { [START]: log } }));
};

regression("R13: a change made in another tab is shown here and not overwritten", async () => {
  await startAndComplete(1);
  otherTabUnticksAllButTwo();
  act(() => { window.dispatchEvent(new StorageEvent("storage", { key: KEY })); });
  expect(boxes().filter((b) => b.checked)).toHaveLength(2);
  await click(boxes()[2]);
  expect(storedDay(START)).toMatchObject({ completed: [1, 2, 3], reflection: "from tab B" });
});

regression("R13: coming back to a tab that slept through a change shows the newer data", async () => {
  await startAndComplete(1);
  otherTabUnticksAllButTwo();
  act(() => { document.dispatchEvent(new Event("visibilitychange")); });
  expect(boxes().filter((b) => b.checked)).toHaveLength(2);
});

regression("R13: confirming a reset archives what another tab saved while the question was open", async () => {
  await startAndComplete(1);
  await tab("Settings");
  await press("Reset Challenge");
  otherTabUnticksAllButTwo();
  act(() => { window.dispatchEvent(new StorageEvent("storage", { key: KEY })); });
  await click(screen.getAllByRole("button", { name: "Reset Challenge" }).at(-1));
  expect(stored().archive[0]?.dailyLogs[START]).toMatchObject({ reflection: "from tab B" });
});
