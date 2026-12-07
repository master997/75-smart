import { expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import {
  boxes, click, day, resetShown, setClock, shownDay, shownStreak, startAndComplete, stored, tickAll, visit, warningShown,
} from "../test/driver";

const passTime = (date, time) => act(async () => {
  vi.setSystemTime(new Date(`${date}T${time}`));
  vi.advanceTimersByTime(60_000);
});

it("R13: the screen moves to the new day by itself", async () => {
  await startAndComplete(2);
  await passTime(day(3), "00:00:30");
  expect(shownDay()).toBe(3);
  expect(boxes().some((b) => b.checked)).toBe(false);
  await tickAll();
  expect(stored().dailyLogs[day(2)].allComplete).toBe(true);
  expect(stored().dailyLogs[day(3)].allComplete).toBe(true);
  expect(shownStreak()).toBe(3);
});

it("R13: a tap on a screen still showing yesterday never changes yesterday", async () => {
  await startAndComplete(2);
  setClock(day(3), "00:00:01"); // no timer has run yet
  await click(boxes()[0]);
  expect(stored().dailyLogs[day(2)].allComplete).toBe(true);
  expect(stored().dailyLogs[day(3)]).toBeUndefined();
  expect(shownDay()).toBe(3);
});

it("R13: typing on a screen still showing yesterday never changes yesterday", async () => {
  await startAndComplete(2);
  const box = () => screen.getByPlaceholderText("How did today go?");
  fireEvent.change(box(), { target: { value: "Good day" } });
  setClock(day(3), "00:00:01");
  fireEvent.change(box(), { target: { value: "Good day!" } });
  expect(stored().dailyLogs[day(2)].reflection).toBe("Good day");
  expect(box().value).toBe("");
});

it("R7: warning and reset appear in an app that is never reloaded", async () => {
  await startAndComplete(2);
  await passTime(day(4), "09:00:00");
  expect(warningShown()).toBe(true);
  await passTime(day(5), "09:00:00");
  expect(resetShown()).toBe(true);
});

it("R7: a warning dismissed for one miss appears again for the next", async () => {
  await startAndComplete(2);
  await visit(day(4));
  await click(screen.getByRole("button", { name: "×" }));
  await tickAll();
  await passTime(day(6), "09:00:00"); // day 5 missed
  expect(warningShown()).toBe(true);
});
