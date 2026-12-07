import { NEW_USER } from "./challenge";
import { Card } from "./ui";

// Each line is a point: "Title | explanation", or just text
const SECTIONS = {
  "The Rules": `
    Complete ALL your daily tasks | You define 3-8 personal rules. Every single one must be completed each day for the day to count.
    75 days | Complete day 75 without a reset to win. A single missed day breaks your streak, but not the challenge.
    Miss 1 day = Warning | Life happens. Miss one day and you get a warning, but you can continue the next day.
    Miss 2 days = Reset | Miss two consecutive days and your challenge resets to Day 1. This creates real accountability.
    Edit rules = Your choice | You can change your rules anytime and keep your progress or reset. Past days are never re-judged; the new rules count from today.`,
  "Mohammed's Smart Rules": NEW_USER.rules.map((rule) => rule.text).join("\n"),
  "Why It Works": `
    Accountability without punishment. | One missed day won't derail you, but consistent neglect will.
    Customizable to your goals. | Your rules, your challenge. Whether it's coding, writing, or learning a language.
    75 days builds habits. | Research suggests 66+ days to form lasting habits. 75 gives you buffer and builds real discipline.`,
  "Tips for Success": `
    Start with rules you can realistically complete daily
    Check in at the same time each day (evening works well)
    Use the reflection feature to track what's working
    If you reset, analyze why and adjust your rules`,
};

export const About = () => (
  <div className="space-y-6 text-sm">
    <Card title="What is 75 Smart?">
      75 Smart is a 75-day mental discipline challenge designed for knowledge workers. Unlike fitness-focused
      challenges, 75 Smart targets intellectual growth and productivity habits.
    </Card>
    {Object.entries(SECTIONS).map(([title, text]) => (
      <Card key={title} title={title}>
        <ol className="list-decimal pl-4 space-y-3 marker:text-gray-600 marker:text-xs">
          {text.trim().split("\n").map((line) => {
            const [point, detail] = line.split(" | ");
            return (
              <li key={line}>
                <p className="text-gray-200">{point}</p>
                <p className="text-gray-500 text-xs mt-1">{detail}</p>
              </li>
            );
          })}
        </ol>
      </Card>
    ))}
  </div>
);
