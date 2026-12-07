import { expect, it } from "vitest";
import { act, screen } from "@testing-library/react";
import { boxes, click, startAndComplete, stored } from "../test/driver";

it("R1: if a tick cannot be saved, the app says so and recovers on the next save", async () => {
  await startAndComplete(1);
  const works = localStorage.setItem.getMockImplementation();
  localStorage.setItem.mockImplementation(() => { throw new Error("QuotaExceededError"); });
  await click(boxes()[0]);
  expect(screen.getByRole("alert")).toHaveTextContent(/not saved/i);
  // Switching away and back must not throw the unsaved tick away.
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  expect(boxes()[0].checked).toBe(false);

  localStorage.setItem.mockImplementation(works);
  await click(boxes()[1]);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(Object.values(stored().dailyLogs)[0].completed).toEqual([3, 4, 5, 6]);
});
