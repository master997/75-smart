import { expect, vi } from "vitest";
import fc from "fast-check";
import { act } from "@testing-library/react";
import {
  addDays, begin, boxes, changeStartDate, click, editRules, press, regression, resetFromSettings,
  resetShown, shownDay, shownStats, shownStreak, stored, tab, tickAll, victoryShown, visit, warningShown,
} from "../test/driver";

const RUNS = Number(process.env.FC_RUNS ?? 60);

// The oracle. Days are whole numbers counted from a base date. It is written
// from docs/RULES.md and shares no code with the app.
type Days = Map<number, { ticked: number[]; complete: boolean }>;
type Model = {
  today: number; start: number; trackedFrom: number; rules: number; days: Days;
  past: { start: number; days: Days }[]; resets: number; completions: number; counted: boolean;
};

const done = (m: Model, d: number) => !!m.days.get(d)?.complete;
const missed = (m: Model, d: number) => d >= m.trackedFrom && d < m.today && !done(m, d);
const won = (m: Model) => m.counted || [...m.days.keys()].some((d) => done(m, d) && d - m.start + 1 >= 75);
const needsReset = (m: Model) => !won(m) && missed(m, m.today - 1) && missed(m, m.today - 2);
const streak = (m: Model) => {
  let n = 0;
  for (let d = done(m, m.today) ? m.today : m.today - 1; done(m, d); d--) n++;
  return n;
};
const bestRun = (days: Days) => {
  let best = 0;
  for (const d of days.keys()) {
    let n = 0;
    while (days.get(d + n)?.complete) n++;
    best = Math.max(best, n);
  }
  return best;
};
const longest = (m: Model) => Math.max(0, ...[...m.past.map((p) => p.days), m.days].map(bestRun));
const newAttempt = (m: Model, start: number) => {
  m.past.push({ start: m.start, days: m.days });
  Object.assign(m, { days: new Map(), counted: false, start, trackedFrom: Math.max(start, m.today) });
};
const judge = (m: Model, ticked: number[]) => m.days.set(m.today, { ticked, complete: ticked.length === m.rules });

const startOffset = fc.oneof(fc.integer({ min: -3, max: 4 }), fc.integer({ min: -78, max: -70 }));
const action = fc.oneof(
  { weight: 6, arbitrary: fc.constant({ do: "finish the day" } as const) },
  { weight: 4, arbitrary: fc.record({ do: fc.constant("tap a box" as const), box: fc.nat(7) }) },
  { weight: 6, arbitrary: fc.record({ do: fc.constant("come back later" as const), days: fc.constantFrom(1, 1, 1, 1, 2, 3) }) },
  { weight: 3, arbitrary: fc.record({ do: fc.constant("leave it open" as const), days: fc.constantFrom(1, 1, 2, 3) }) },
  { weight: 2, arbitrary: fc.constant({ do: "reload" } as const) },
  { weight: 2, arbitrary: fc.record({ do: fc.constant("add a rule" as const), reset: fc.boolean() }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constant("remove a rule" as const), box: fc.nat(7), reset: fc.boolean() }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant("change start date" as const), offset: startOffset }) },
  { weight: 1, arbitrary: fc.record({ do: fc.constant("reset challenge" as const), offset: startOffset, refresh: fc.boolean() }) },
);

regression("R1-R13: random sequences of actions never break the rules", { timeout: 600_000 }, async () => {
  let checks = 0;
  const reached = { reset: 0, victory: 0, warning: 0, future: 0 };

  await fc.assert(
    fc.asyncProperty(
      fc.constantFrom("2026-03-24", "2026-10-21", "2027-12-27", "2028-02-25"), // clock changes, new year, leap day
      fc.constantFrom("00:00:05", "01:30:00", "12:00:00", "23:59:40"),
      startOffset,
      fc.array(action, { minLength: 5, maxLength: 30 }),
      fc.boolean(),
      async (base, time, firstOffset, actions, startNew) => {
        localStorage.clear();
        const m: Model = {
          today: 0, start: firstOffset, trackedFrom: Math.max(0, firstOffset), rules: 6, days: new Map(),
          past: [], resets: 0, completions: 0, counted: false,
        };
        let added = 0;
        const date = (d: number) => addDays(base, d);
        const open = () => visit(date(m.today), time);

        const check = async (step: string) => {
          const at = `after "${step}" on day ${m.today}`;
          expect(resetShown(), `reset pop-up ${at}`).toBe(needsReset(m));
          expect(victoryShown(), `victory pop-up ${at}`).toBe(won(m) && !m.counted);
          expect(warningShown(), `warning ${at}`).toBe(
            !won(m) && missed(m, m.today - 1) && !missed(m, m.today - 2));
          expect(shownDay(), `day ${at}`).toBe(Math.min(75, Math.max(0, m.today - m.start + 1)));
          expect(shownStreak(), `streak ${at}`).toBe(streak(m));

          const data = stored();
          expect(data.challenge.startDate, `start date ${at}`).toBe(date(m.start));
          const summary = (logs: typeof data.dailyLogs) =>
            Object.entries(logs).map(([k, l]) => [k, l.completed.length, l.allComplete]).sort();
          const expected = (days: Days) => [...days].map(([d, l]) => [date(d), l.ticked.length, l.complete]).sort();
          expect(summary(data.dailyLogs), `logs ${at}`).toEqual(expected(m.days));
          expect(data.archive.map((a) => [a.startDate, summary(a.dailyLogs)]), `archive ${at}`)
            .toEqual(m.past.map((p) => [date(p.start), expected(p.days)]));

          if (!victoryShown()) {
            expect(await shownStats(), `stats ${at}`).toEqual({
              longest: longest(m), resets: m.resets, completions: m.completions,
            });
          }

          checks++;
          reached.reset += Number(needsReset(m));
          reached.victory += Number(won(m) && !m.counted);
          reached.warning += Number(warningShown());
          reached.future += Number(m.today < m.start);
        };

        // Answer whichever pop-up is showing, as a person would have to
        const answerPopUps = async () => {
          if (needsReset(m)) {
            await press("Start Fresh");
            newAttempt(m, m.today);
            m.resets++;
            await check("start fresh");
          } else if (won(m) && !m.counted) {
            m.completions++;
            if (startNew) {
              await press("Start New Challenge");
              await open(); // refresh during setup
              await begin(date(m.today));
              newAttempt(m, m.today);
            } else {
              await press("Maybe Later");
              m.counted = true;
            }
            await check("answer victory");
          }
        };

        await open();
        await begin(date(firstOffset));
        await check("begin");

        for (const a of actions) {
          await answerPopUps();
          const ticked = m.days.get(m.today)?.ticked || [];
          const started = m.today >= m.start;
          const ids = () => stored().rules.map((r) => r.id);

          if (a.do === "finish the day" && started) {
            await tickAll();
            judge(m, ids());
          } else if (a.do === "tap a box" && started) {
            const i = a.box % m.rules;
            await click(boxes()[i]);
            const id = ids()[i] ?? 0;
            judge(m, ticked.includes(id) ? ticked.filter((x) => x !== id) : [...ticked, id]);
          } else if (a.do === "come back later") {
            m.today += a.days;
            await open();
          } else if (a.do === "leave it open") {
            m.today += a.days;
            act(() => {
              vi.setSystemTime(new Date(`${date(m.today)}T${time}`));
              vi.advanceTimersByTime(10_000);
            });
          } else if (a.do === "reload") {
            await open();
          } else if (a.do === "add a rule" && m.rules < 8) {
            // A rule's id is the millisecond it was added. Reloading puts this test's
            // clock back, so give each added rule a millisecond of its own.
            vi.setSystemTime(new Date(`${date(m.today)}T${time}`).getTime() + ++added);
            await editRules({ add: "Extra", reset: a.reset });
            if (a.reset) { newAttempt(m, m.today); m.resets++; }
            m.rules++;
            if (!a.reset && m.days.has(m.today)) judge(m, ticked);
          } else if (a.do === "remove a rule" && m.rules > 3) {
            const i = a.box % m.rules;
            const id = ids()[i];
            await editRules({ remove: i, reset: a.reset });
            if (a.reset) { newAttempt(m, m.today); m.resets++; }
            m.rules--;
            if (!a.reset && m.days.has(m.today)) judge(m, ticked.filter((x) => x !== id));
          } else if (a.do === "change start date" && m.start !== m.today + a.offset) {
            await changeStartDate(date(m.today + a.offset));
            newAttempt(m, m.today + a.offset);
          } else if (a.do === "reset challenge") {
            await resetFromSettings();
            if (a.refresh) await open();
            await begin(date(m.today + a.offset));
            newAttempt(m, m.today + a.offset);
            m.resets++;
            await tab("Tasks");
          } else {
            continue;
          }
          await check(a.do);
        }
      }
    ),
    { numRuns: RUNS }
  );

  // The attack is worthless if it never got to the interesting places
  expect(checks).toBeGreaterThan(RUNS * 5);
  for (const [place, times] of Object.entries(reached)) expect(times, place).toBeGreaterThan(0);
  console.log(`${RUNS} sequences, ${checks} states checked, reached: ${JSON.stringify(reached)}`);
});
