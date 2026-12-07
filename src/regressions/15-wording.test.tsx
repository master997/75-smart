import { expect } from "vitest";
import { screen } from "@testing-library/react";
import { START, begin, day, regression, startAndComplete, tab, visit } from "../test/driver";

regression("R7: nothing on screen says a reset goes to Day 0", async () => {
  await visit(START);
  expect(document.body).not.toHaveTextContent(/Day 0/);
  await begin();
  await tab("About");
  expect(document.body).not.toHaveTextContent(/Day 0/);
  localStorage.clear();
  await startAndComplete(2);
  await visit(day(4));
  expect(screen.getByText(/Miss another day/)).not.toHaveTextContent(/Day 0/);
  await visit(day(5));
  expect(screen.getByText(/Your challenge has been reset/)).not.toHaveTextContent(/Day 0/);
});

regression("R3: About does not claim that every rule edit resets progress", async () => {
  await visit(START);
  await begin();
  await tab("About");
  expect(screen.queryByText("Edit rules = Reset")).not.toBeInTheDocument();
});
