import { expect, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import {
  boxes, click, day, enter, regression, resetShown, setClock, shownDay, shownStreak, startAndComplete,
  stored, storedDay, tickAll, visit, warningShown,
} from "../test/driver";

const passTime = (date: string, time: string) => {
  act(() => {
    vi.setSystemTime(new Date(`${date}T${time}`));
    vi.advanceTimersByTime(60_000);
  });
};

regression("R13: the screen moves to the new day by itself", async () => {
  await startAndComplete(2);
  passTime(day(3), "00:00:30");
  expect(shownDay()).toBe(3);
  expect(boxes().some((b) => b.checked)).toBe(false);
  await tickAll();
  expect(storedDay(day(2)).allComplete).toBe(true);
  expect(storedDay(day(3)).allComplete).toBe(true);
  expect(shownStreak()).toBe(3);
});

regression("R13: a tap on a screen still showing yesterday never changes yesterday", async () => {
  await startAndComplete(2);
  setClock(day(3), "00:00:01"); // no timer has run yet
  await click(boxes()[0]);
  expect(storedDay(day(2)).allComplete).toBe(true);
  expect(stored().dailyLogs[day(3)]).toBeUndefined();
  expect(shownDay()).toBe(3);
});

regression("R13: typing on a screen still showing yesterday never changes yesterday", async () => {
  await startAndComplete(2);
  const box = () => screen.getByPlaceholderText("How did today go?");
  enter(box(), "Good day");
  setClock(day(3), "00:00:01");
  enter(box(), "Good day!");
  expect(storedDay(day(2)).reflection).toBe("Good day");
  expect(box()).toHaveValue("");
});

regression("R7: warning and reset appear in an app that is never reloaded", async () => {
  await startAndComplete(2);
  passTime(day(4), "09:00:00");
  expect(warningShown()).toBe(true);
  passTime(day(5), "09:00:00");
  expect(resetShown()).toBe(true);
});

regression("R7: a warning dismissed for one miss appears again for the next", async () => {
  await startAndComplete(2);
  await visit(day(4));
  await click(screen.getByRole("button", { name: "×" }));
  await tickAll();
  passTime(day(6), "09:00:00"); // day 5 missed
  expect(warningShown()).toBe(true);
});
