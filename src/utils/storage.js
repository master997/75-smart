import { addDays, format, differenceInCalendarDays, parseISO, subDays } from "date-fns";

const STORAGE_KEY = "75smartrules";
const DATE_FORMAT = "yyyy-MM-dd";

export const DEFAULT_RULES = [
  { id: 1, text: "Deep Learning Session 1 (30-45 min)" },
  { id: 2, text: "Deep Learning Session 2 (30-45 min)" },
  { id: 3, text: "15 min Meta-Learning" },
  { id: 4, text: "Create 1 Intellectual Output" },
  { id: 5, text: "Read 10 Pages Non-Fiction" },
  { id: 6, text: "No Low-Value Dopamine Before 8pm" },
];

// Helper to format date consistently
const formatDate = (date) => {
  if (!date) return format(new Date(), DATE_FORMAT);
  if (typeof date === "string") return date;
  return format(date, DATE_FORMAT);
};

// A challenge can start in the past. Days before the date was entered were never
// tracked, so they are neither done nor missed.
const startOn = (date) => {
  const startDate = formatDate(date);
  const today = formatDate();
  return { startDate, trackedFrom: startDate > today ? startDate : today };
};

// Helper to get day log for a specific date
const getDayLog = (data, date) => {
  const key = format(date, DATE_FORMAT);
  return data.dailyLogs[key];
};

// ============================================
// LOCAL STORAGE OPERATIONS
// ============================================

export const loadData = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? migrateVictory(migrateLogs(JSON.parse(stored))) : null;
  } catch {
    return null;
  }
};

export const saveData = (data) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
};

export const clearAllData = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
};

export const isStorageAvailable = () => {
  try {
    const test = "__storage_test__";
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
};

// ============================================
// DATE UTILITIES
// ============================================

export const getTodayKey = () => format(new Date(), DATE_FORMAT);

export const calculateCurrentDay = (startDate) => {
  if (!startDate) return 0;
  // Day 0 until the start date
  return Math.max(0, differenceInCalendarDays(new Date(), parseISO(startDate)) + 1);
};

// Complete days in a row, ending today, or yesterday if today isn't finished
export const calculateStreak = (data) => {
  const today = new Date();
  const isComplete = (date) =>
    format(date, DATE_FORMAT) >= data.challenge.startDate &&
    !!getDayLog(data, date)?.allComplete;

  let day = isComplete(today) ? today : subDays(today, 1);
  let streak = 0;
  while (isComplete(day)) {
    streak += 1;
    day = subDays(day, 1);
  }
  return streak;
};

// The stored day and streak go stale when a day passes without a check-in,
// so they are always worked out again from the logs
export const withCurrentNumbers = (data) => {
  if (!data?.challenge?.startDate) return data;
  return {
    ...data,
    challenge: {
      ...data.challenge,
      currentDay: calculateCurrentDay(data.challenge.startDate),
      currentStreak: calculateStreak(data),
    },
  };
};

// ============================================
// CHALLENGE OPERATIONS
// ============================================

export const initializeData = (rules = DEFAULT_RULES, startDate = null, previous = null) => {
  const data = {
    rules,
    challenge: {
      ...startOn(startDate),
      currentDay: 1,
      currentStreak: 0,
      longestStreak: previous?.challenge?.longestStreak || 0,
      totalResets: previous?.challenge?.totalResets || 0,
      totalCompletions: previous?.challenge?.totalCompletions || 0,
      failureFund: 0,
    },
    archive: previous?.archive || [],
    dailyLogs: {},
  };
  saveData(data);
  return data;
};

// Judge today against the current rules and update both streaks. The previous
// longest streak is kept in today's log so that unticking can restore it.
export const setTodayCompleted = (data, completed) => {
  const today = getTodayKey();
  const { longestBefore, rules: _rules, ...todayLog } = data.dailyLogs[today] || { reflection: "" };
  const allComplete = data.rules.every((rule) => completed.includes(rule.id));

  const newData = withCurrentNumbers({
    ...data,
    dailyLogs: { ...data.dailyLogs, [today]: { ...todayLog, completed, allComplete } },
  });
  const { challenge, dailyLogs } = newData;
  const longest = longestBefore ?? challenge.longestStreak;
  challenge.longestStreak = Math.max(longest, challenge.currentStreak);
  if (allComplete && challenge.currentStreak > longest) {
    dailyLogs[today].longestBefore = longest;
  }
  return newData;
};

// Earned by completing day 75, or a later day if day 75 itself was missed
export const hasEarnedVictory = (data) => {
  if (!data?.challenge?.startDate) return false;
  if (isVictoryCounted(data)) return true;
  const day75 = format(addDays(parseISO(data.challenge.startDate), 74), DATE_FORMAT);
  return Object.entries(data.dailyLogs).some(
    ([dateKey, log]) => log.allComplete && dateKey >= day75
  );
};

// victoryShown holds the start date of the attempt whose victory was counted
export const isVictoryCounted = (data) =>
  data.victoryShown === data.challenge.startDate;

export const countVictory = (data) => ({
  ...data,
  victoryShown: data.challenge.startDate,
  challenge: {
    ...data.challenge,
    totalCompletions: (data.challenge.totalCompletions || 0) + 1,
  },
});

// Older versions stored victoryShown: true, never counted the completion, and
// kept the flag through resets
const migrateVictory = (data) => {
  if (data?.victoryShown !== true) return data;
  const unflagged = { ...data, victoryShown: null };
  return hasEarnedVictory(unflagged) ? countVictory(unflagged) : unflagged;
};

// Older versions added 1 to currentStreak for every completed day. If the logs
// show fewer complete days than that, a later edit damaged them: either adding a
// rule marked past days incomplete, or changing the start date cleared the logs.
const migrateLogs = (data) => {
  const { startDate, trackedFrom, currentStreak } = data?.challenge || {};
  if (!startDate || trackedFrom) return data;

  const countComplete = (logs) => Object.values(logs).filter((log) => log.allComplete).length;
  if (countComplete(data.dailyLogs) >= currentStreak) return data;

  // An added rule's id is the time it was added; template rules have ids 1-6
  const existedOn = (dateKey) => (rule) =>
    format(new Date(rule.id), DATE_FORMAT) <= dateKey;
  const repaired = {};
  for (const [dateKey, log] of Object.entries(data.dailyLogs)) {
    const rules = data.rules.filter(existedOn(dateKey));
    const wasComplete = rules.length > 0 && rules.every((r) => log.completed.includes(r.id));
    repaired[dateKey] = wasComplete && !log.allComplete ? { ...log, rules, allComplete: true } : log;
  }

  return {
    ...data,
    challenge: {
      ...data.challenge,
      trackedFrom: Object.keys(data.dailyLogs).sort()[0] || getTodayKey(),
    },
    dailyLogs: countComplete(repaired) <= currentStreak ? repaired : data.dailyLogs,
  };
};

// Only meaningful for days that are over
const wasMissed = (data, date) => {
  const { startDate, trackedFrom = startDate } = data.challenge;
  return format(date, DATE_FORMAT) >= trackedFrom && !getDayLog(data, date)?.allComplete;
};

export const checkForReset = (data) => {
  if (!data?.challenge?.startDate || hasEarnedVictory(data)) return { needsReset: false };

  const today = new Date();
  return wasMissed(data, subDays(today, 1)) && wasMissed(data, subDays(today, 2))
    ? { needsReset: true, missedDays: 2 }
    : { needsReset: false };
};

export const checkForWarning = (data) => {
  if (!data?.challenge?.startDate || hasEarnedVictory(data)) return { showWarning: false };

  const today = new Date();
  return wasMissed(data, subDays(today, 1)) && !wasMissed(data, subDays(today, 2))
    ? { showWarning: true, missedYesterday: true }
    : { showWarning: false };
};

// Empty the logs for a new attempt, keeping the old ones in the saved data
const archiveLogs = ({ archive = [], challenge, rules, dailyLogs }) => ({
  dailyLogs: {},
  archive:
    Object.keys(dailyLogs).length === 0
      ? archive
      : [...archive, { startDate: challenge.startDate, endedOn: getTodayKey(), rules, dailyLogs }],
});

export const resetChallenge = (data) => {
  const newData = {
    ...data,
    challenge: {
      ...data.challenge,
      ...startOn(),
      currentDay: 1,
      currentStreak: 0,
      totalResets: data.challenge.totalResets + 1,
    },
    victoryShown: null,
    ...archiveLogs(data),
  };
  saveData(newData);
  return newData;
};

export const updateStartDate = (data, newDate) => {
  const newData = {
    ...data,
    challenge: {
      ...data.challenge,
      ...startOn(newDate),
    },
    victoryShown: null,
    ...archiveLogs(data),
  };
  saveData(newData);
  return newData;
};

export const updateRules = (data, newRules) => {
  const newData = {
    ...data,
    rules: newRules,
    challenge: {
      ...data.challenge,
      ...startOn(),
      currentDay: 1,
      currentStreak: 0,
      totalResets: data.challenge.totalResets + 1,
    },
    victoryShown: null,
    ...archiveLogs(data),
  };
  saveData(newData);
  return newData;
};

export const updateRulesWithoutReset = (data, newRules) => {
  const today = getTodayKey();

  // Past days keep their result and remember the rules they were judged by
  const dailyLogs = {};
  for (const [dateKey, log] of Object.entries(data.dailyLogs)) {
    dailyLogs[dateKey] =
      dateKey === today || log.rules ? log : { ...log, rules: data.rules };
  }

  // Today is still open, so it is judged by the new rules
  let newData = { ...data, rules: newRules, dailyLogs };
  if (dailyLogs[today]) {
    const kept = dailyLogs[today].completed.filter((id) => newRules.some((r) => r.id === id));
    newData = setTodayCompleted(newData, kept);
  }

  saveData(newData);
  return newData;
};

// Back to the setup screen. A null start date marks setup in the saved data, so
// a refresh there loses nothing.
export const returnToSetup = (data) => {
  const newData = {
    ...data,
    challenge: {
      ...data.challenge,
      startDate: null,
      trackedFrom: null,
      currentDay: 0,
      currentStreak: 0,
    },
    victoryShown: null,
    ...archiveLogs(data),
  };
  saveData(newData);
  return newData;
};
