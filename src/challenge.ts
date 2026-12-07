import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import * as v from "valibot";

// Dates are "yyyy-MM-dd" strings on the device's own calendar, so they compare with < and >.
export const toKey = (date: Date) => format(date, "yyyy-MM-dd");
const shift = (key: string, days: number) => toKey(addDays(parseISO(key), days));

const Rules = v.array(v.object({ id: v.number(), text: v.string() }));
const day = { completed: v.array(v.number()), allComplete: v.boolean(), reflection: v.string() };
const Logs = v.record(v.string(), v.object({ ...day, rules: Rules }));
const stats = {
  longestStreak: v.number(), // of earlier attempts; the current one is worked out from its logs
  totalResets: v.number(),
  totalCompletions: v.optional(v.number(), 0),
};
const Archive = v.array(v.object({ startDate: v.string(), rules: Rules, dailyLogs: Logs }));

const Current = v.variant("phase", [
  v.object({ phase: v.literal("setup"), rules: Rules, challenge: v.object(stats), archive: Archive }),
  v.object({
    phase: v.picklist(["running", "won"]),
    rules: Rules,
    // Days between a backdated start and trackedFrom are neither done nor missed
    challenge: v.object({ ...stats, startDate: v.string(), trackedFrom: v.string() }),
    dailyLogs: Logs,
    archive: Archive,
  }),
]);

// What the app saved up to c938dd8
const Old = v.object({
  rules: Rules,
  challenge: v.object({ ...stats, startDate: v.string(), currentStreak: v.number() }),
  dailyLogs: v.record(v.string(), v.object(day)),
  victoryShown: v.optional(v.boolean(), false),
});

export type Rule = v.InferOutput<typeof Rules>[number];
export type Data = v.InferOutput<typeof Current>;
export type Setup = Extract<Data, { phase: "setup" }>;
export type Active = Exclude<Data, Setup>;
type Day = Active["dailyLogs"][string];

const TEMPLATE = [
  "Deep Learning Session 1 (30-45 min)",
  "Deep Learning Session 2 (30-45 min)",
  "15 min Meta-Learning",
  "Create 1 Intellectual Output",
  "Read 10 Pages Non-Fiction",
  "No Low-Value Dopamine Before 8pm",
].map((text, i) => ({ id: i + 1, text }));

export const NEW_USER: Setup = {
  phase: "setup",
  rules: TEMPLATE,
  challenge: { longestStreak: 0, totalResets: 0, totalCompletions: 0 },
  archive: [],
};

const EMPTY_DAY: Day = { completed: [], allComplete: false, reflection: "", rules: [] };
export const logOn = (data: Active, key: string) => data.dailyLogs[key] ?? EMPTY_DAY;

const judge = (log: Day): Day => {
  const completed = log.rules.map((r) => r.id).filter((id) => log.completed.includes(id));
  return { ...log, completed, allComplete: completed.length > 0 && completed.length === log.rules.length };
};

/** Change today's log. Past days keep the rules they were judged by. */
export const setDay = (data: Active, today: string, change: Partial<Day>): Active => ({
  ...data,
  dailyLogs: { ...data.dailyLogs, [today]: judge({ ...logOn(data, today), ...change, rules: data.rules }) },
});

export const editRules = (data: Active, rules: Rule[], today: string): Active =>
  today in data.dailyLogs ? setDay({ ...data, rules }, today, {}) : { ...data, rules };

/** Start an attempt. */
export const begin = (data: Setup, rules: Rule[], startDate: string, today: string): Active => ({
  phase: "running",
  rules,
  challenge: { ...data.challenge, startDate, trackedFrom: startDate > today ? startDate : today },
  dailyLogs: {},
  archive: data.archive,
});

/** End an attempt, keeping its logs in the archive. */
export const retire = (data: Active, end: "reset" | "won" | "rescheduled"): Setup => ({
  phase: "setup",
  rules: data.rules,
  challenge: {
    longestStreak: longestStreak(data),
    totalResets: data.challenge.totalResets + Number(end === "reset"),
    totalCompletions: data.challenge.totalCompletions + Number(end === "won"),
  },
  archive: [
    ...data.archive,
    { startDate: data.challenge.startDate, rules: data.rules, dailyLogs: data.dailyLogs },
  ],
});

/** Count a victory but stay in the finished challenge. */
export const acknowledgeWin = (data: Active): Active => ({
  ...data,
  phase: "won",
  challenge: { ...data.challenge, totalCompletions: data.challenge.totalCompletions + 1 },
});

/** 0 before the start date, then 1 to 75. */
export const dayNumber = ({ challenge }: Active, today: string) =>
  Math.min(75, Math.max(0, differenceInCalendarDays(parseISO(today), parseISO(challenge.startDate)) + 1));

const streakEndingOn = (logs: Active["dailyLogs"], key: string): number =>
  logs[key]?.allComplete ? 1 + streakEndingOn(logs, shift(key, -1)) : 0;

export const currentStreak = ({ dailyLogs }: Active, today: string) =>
  streakEndingOn(dailyLogs, today) || streakEndingOn(dailyLogs, shift(today, -1));

export const longestStreak = ({ challenge, dailyLogs }: Active) =>
  Math.max(challenge.longestStreak, ...Object.keys(dailyLogs).map((key) => streakEndingOn(dailyLogs, key)));

type Status = "upcoming" | "onTrack" | "missedYesterday" | "failed" | "victory" | "won";

/** The only place that decides between warning, reset and victory. */
export const status = ({ phase, challenge, dailyLogs }: Active, today: string): Status => {
  const day75 = shift(challenge.startDate, 74);
  const missed = (key: string) => key >= challenge.trackedFrom && !dailyLogs[key]?.allComplete;

  if (phase === "won") return "won";
  if (Object.entries(dailyLogs).some(([key, log]) => log.allComplete && key >= day75)) return "victory";
  if (today < challenge.startDate) return "upcoming";
  if (!missed(shift(today, -1))) return "onTrack";
  return missed(shift(today, -2)) ? "failed" : "missedYesterday";
};

const upgrade = (old: v.InferOutput<typeof Old>, today: string): Active => {
  const { currentStreak: oldStreak, ...challenge } = old.challenge;
  // An added rule's id is the time it was added, so past days can be judged by the rules they had
  const dailyLogs = Object.fromEntries(
    Object.entries(old.dailyLogs).map(([key, log]) => [
      key,
      judge({ ...log, rules: old.rules.filter((rule) => toKey(new Date(rule.id)) <= key) }),
    ]),
  );
  // A streak without logs means that changing the start date cleared them
  const trackedFrom = Object.keys(dailyLogs).sort()[0] ?? (oldStreak > 0 ? today : challenge.startDate);
  const data: Active = {
    phase: "running",
    rules: old.rules,
    challenge: { ...challenge, trackedFrom },
    dailyLogs,
    archive: [],
  };
  // "Maybe Later" used to set a flag without counting the victory
  return old.victoryShown && status(data, today) === "victory" ? acknowledgeWin(data) : data;
};

type Loaded = { kind: "ok"; data: Data } | { kind: "unreadable" };

export const parse = (saved: string | null, today: string): Loaded => {
  try {
    const json: unknown = JSON.parse(saved ?? "null");
    if (json === null) return { kind: "ok", data: NEW_USER };
    const current = v.safeParse(Current, json);
    return { kind: "ok", data: current.success ? current.output : upgrade(v.parse(Old, json), today) };
  } catch {
    return { kind: "unreadable" };
  }
};
