import { expect } from "vitest";
import { screen } from "@testing-library/react";
import {
  begin, day, editRules, regression, resetFromSettings, shownDay, shownStats, shownStreak,
  startAndComplete, visit,
} from "../test/driver";

regression("R12: Reset Challenge keeps lifetime stats and the user's own rules", async () => {
  await startAndComplete(4);
  await editRules({ add: "Stretch" });
  await visit(day(5));
  await resetFromSettings();
  expect(screen.getByDisplayValue("Stretch")).toBeInTheDocument();
  await visit(day(5)); // and a refresh during setup
  expect(screen.getByDisplayValue("Stretch")).toBeInTheDocument();
  await begin();
  expect(shownDay()).toBe(1);
  expect(shownStreak()).toBe(0);
  expect(await shownStats()).toEqual({ longest: 3, resets: 1, completions: 0 });
});
