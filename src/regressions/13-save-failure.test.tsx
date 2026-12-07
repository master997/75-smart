import { expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { START, boxes, click, regression, startAndComplete, storedDay } from "../test/driver";

regression("R1: if a tap cannot be saved, the app says so and never shows it as saved", async () => {
  await startAndComplete(1);
  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("QuotaExceededError");
  });
  await click(boxes()[0]);
  expect(screen.getByRole("alert")).toHaveTextContent(/not saved/i);
  expect(boxes()[0]).toBeChecked(); // what is on screen is what is stored

  full.mockRestore();
  await click(boxes()[0]);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(storedDay(START).completed).toEqual([2, 3, 4, 5, 6]);
});
