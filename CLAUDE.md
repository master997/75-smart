# 75 Smart Rules - Habit Tracker

## Project Overview

Personal habit accountability web app. Users create 3-8 custom rules for a 75-day challenge. Mohammed's 6 "Smart Rules" are the default template targeting knowledge workers.

## Tech Stack

- React 19 + Vite, strict TypeScript
- Tailwind CSS (utility-first styling)
- localStorage only (no backend, no auth)
- date-fns for date handling, valibot to check saved data
- Deploy to Vercel (static hosting)

## Architecture Decisions

### Data Storage

All data is in one localStorage key, "75smartrules". localStorage and the clock are the only state:
the day, streak, reset and victory are worked out from the daily logs and never stored.
The schema in `src/challenge.ts` is also the type:

```typescript
type Data =
  | { phase: "setup"; rules; challenge: Stats; archive }
  | { phase: "running" | "won"; rules; challenge: Stats & { startDate; trackedFrom }; dailyLogs; archive };
// Stats: longestStreak (of earlier attempts), totalResets, totalCompletions
// dailyLogs["2026-01-15"]: { completed: ruleIds, allComplete, reflection, rules } - the rules of that day
// archive: the logs of earlier attempts
```

`upgrade()` converts what the app saved before this schema. Never remove it: users' data is only on their phones.

### UI Layout

Tabs are state, NOT routes: Tasks (default), Calendar (monthly view, not a heatmap), Stats, About, Settings.

Top tabs (web style), NOT bottom tabs.

### Auto-Save Behavior

IMPORTANT: No "Save" button exists. Every checkbox onChange immediately:

1. Saves to localStorage, which the screen is drawn from
2. Shows the new streak, warning, reset or victory

This is critical - users expect instant persistence.

### Streak Logic

- Complete day = ALL rules checked
- Incomplete day = any rule unchecked
- Miss 1 day → streak breaks, challenge continues (warning)
- Miss 2 consecutive days → RESET to Day 1 (show modal)

Why: This creates accountability without being too punishing.

The full list of rules that must always hold is in docs/RULES.md.

### Edit Rules Behavior

Users can edit rules anytime and choose to keep progress or reset to Day 1.
Keeping progress never changes past days; only today is judged by the new rules.

## Code Structure

```
src/challenge.ts   types, schema and every rule; status() alone decides warning, reset or victory
src/storage.ts     reads and saves localStorage, follows the clock
src/App.tsx        header, tabs, pop-ups
src/Setup.tsx, Tasks.tsx, Calendar.tsx, Stats.tsx, About.tsx, Settings.tsx   one screen each
src/RulesForm.tsx  the rule editor, used in Setup and Settings
src/ui.tsx         shared building blocks
src/regressions/   one file per bug that was fixed; src/test/driver.tsx drives the app through the screen
e2e/               Playwright, real taps in Chromium and WebKit
```

## Default Rules (Template)

1. Deep Learning Session 1 (30-45 min)
2. Deep Learning Session 2 (30-45 min)
3. 15 min Meta-Learning
4. Create 1 Intellectual Output
5. Read 10 Pages Non-Fiction
6. No Low-Value Dopamine Before 8pm

These appear in onboarding as suggested template.

## Key Development Notes

### Date Handling

Use date-fns for all date operations. Format: "YYYY-MM-DD" for consistency.
Never use Date.toString() - it's locale-dependent and breaks comparisons.

### Responsive Design

Mobile-first. Users will check in at night on phones (9pm typical).
Ensure checkboxes are large enough for thumb taps (min 44px touch target).

### Quote System

Pick a random quote from quotes.json on each visit (Math.random(), not day-based).
Every quote needs a primary source and a link. See docs/QUOTES.md.

### Error Handling

If localStorage is blocked (private browsing), show error banner:
"This app requires localStorage. Please use regular browsing mode."

Don't let app crash silently.

## Common Pitfalls to Avoid

- Don't use React Router (we don't need routing)
- Don't make rules a separate page (edit modal is fine)
- Don't add a save button (auto-save only)
- Don't use complex state management (useState is enough)
- Don't fetch external data (everything is local)

## Commands

```bash
npm run dev
npm run lint && npx knip && npx vitest run && npm run build
npm run test:e2e       # Playwright
npm run prove          # the regression tests must fail on c938dd8
npm run test:mutation  # Stryker, about 5 minutes
```

## Fixing a Bug

Commit a failing test first (`regression(...)` if it also fails on c938dd8), then the smallest fix.
