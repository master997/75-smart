# Rules that must always hold

"Day" means a calendar day on the device's own clock. Where the sources
disagreed, Mohammed chose on 2026-12-07; both sides are quoted below.

| # | Rule |
|---|------|
| R1 | **Saved at once.** Every tick and every reflection keystroke is in localStorage immediately and survives a reload. If a save fails, the app says so and does not show the change as made. |
| R2 | **Complete day** = every rule in force on that day was ticked. |
| R3 | **The past is fixed.** "Keep progress" edits never change a past day. Only today is re-judged against the new list. |
| R4 | **Day number** = calendar days since the start date, plus 1. Never negative; 0 before the start date. Shown as at most 75. |
| R5 | **Current streak** = complete days in a row, ending today, or yesterday if today isn't finished yet. One missed day breaks it; the challenge carries on. |
| R6 | **Longest streak** never drops because of a miss or a reset. If today stops being complete (a box is unticked, or a rule is added), today stops counting towards it. |
| R7 | **Reset** is demanded when, and only when, yesterday and the day before were both missed. One miss gives a warning. The restart day is Day 1. |
| R8 | **Missed** = a finished day, on or after the start date, that was not complete. Days before the date was entered (a backdated start) are neither done nor missed. |
| R9 | **Victory** is earned by completing day 75 or later without a reset. Date alone never earns it. Once earned, absence can't turn it into a reset, it is counted exactly once, and a later attempt can earn another. |
| R10 | **Future start:** Day 0, and nothing can be ticked until the start date. |
| R11 | **Nothing is thrown away** except by "Clear All Data". Anything that clears the daily logs moves them to `archive` in the saved data, which Export includes. |
| R12 | **"Reset Challenge" and "Start New Challenge"** keep the longest streak, completions, total resets and the user's own rules, even if the page is refreshed during setup. Reset Challenge adds 1 to total resets. |
| R13 | **What is on screen is today.** An app left open past midnight, or open in two tabs, never writes to the wrong day or overwrites newer data. |
| R14 | **Old saved data still loads** without losing a log. Data that can't be read is reported and never overwritten. |

## Where the sources disagreed

| Question | One source | The other | Decision |
|---|---|---|---|
| Does editing rules reset? | CLAUDE.md: "Users can edit rules anytime BUT it resets challenge to Day 0." About: "Edit rules = Reset" | Settings: "You can choose to keep your progress or reset the challenge." | Keep the choice; past days fixed (R3) |
| Does one miss break the streak? | README: "Complete all tasks each day to maintain your streak" | CLAUDE.md: "Miss 1 day → continue (no penalty)". The code counted straight through a miss | The streak breaks; the challenge continues (R5) |
| What earns victory? | README: "Complete all 75 days to win!" About: "75 consecutive days" | CLAUDE.md forgives one miss. The code checked only `day >= 75` | Complete day 75 or later with no reset (R9) |
| What does Reset Challenge keep? | Settings: "This will clear your progress and take you back to setup" | Only Clear All Data says "including rules, logs, and statistics", but both deleted everything | Keep stats and rules (R12) |
| Past or future start dates? | Setup: "When do you want to start your 75-day journey?" | Settings: "Adjust when your 75-day challenge began." | Both; backdated days are trusted (R8, R10) |
| Does a reset keep history? | Reset pop-up: "Your previous progress has been saved." Commit 3b16641: "preserves history" | Since 853cd3b: `dailyLogs: {}` | Really save it (R11) |
| Day 0 or Day 1? | CLAUDE.md, About, reset pop-up: "reset to Day 0" | README: "Challenge resets to Day 1". The header shows 1 | Day 1 (R7) |

## Accepted consequences

- Backdating is trusted, so a start date 74 days ago plus one complete day earns victory.
- Crossing time zones or changing the device clock can skip or repeat a calendar
  day. A skipped day counts as one missed day.
