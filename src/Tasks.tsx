import { useState } from "react";
import { format, parseISO } from "date-fns";
import quotes from "../quotes.json";
import { logOn, setDay, status } from "./challenge";
import { Card, field, type ScreenProps } from "./ui";

const Quote = () => {
  const [quote] = useState(() => quotes[Math.floor(Math.random() * quotes.length)]);
  return (
    <div className="border-l-2 border-gray-800 pl-4 py-2">
      <p className="text-gray-400 text-sm italic leading-relaxed">"{quote?.text}"</p>
      <p className="text-gray-600 text-xs mt-2">— {quote?.author}</p>
    </div>
  );
};

const Warning = ({ onDismiss }: { onDismiss: () => void }) => (
  <div className="bg-amber-950/30 border border-amber-800 rounded-lg p-4 flex items-start gap-3">
    <span className="text-amber-500 text-lg">⚠</span>
    <div className="flex-1">
      <p className="text-amber-200 text-sm font-medium">You missed yesterday</p>
      <p className="text-amber-400/80 text-xs mt-1">Miss another day and your challenge resets to Day 1.</p>
    </div>
    <button onClick={onDismiss} className="text-amber-600 hover:text-amber-400 text-lg leading-none">×</button>
  </div>
);

export function Tasks({ data, today, update }: ScreenProps) {
  const [dismissed, setDismissed] = useState(false);
  const { completed, allComplete, reflection } = logOn(data, today);
  const now = status(data, today);
  const disabled = now === "upcoming";

  return (
    <div className="space-y-8">
      {now === "missedYesterday" && !dismissed && <Warning onDismiss={() => setDismissed(true)} />}

      <Quote />

      {disabled && (
        <p className="text-gray-400 text-sm">
          Your challenge starts on {format(parseISO(data.challenge.startDate), "d MMMM yyyy")}.
        </p>
      )}

      <div className="space-y-3">
        {data.rules.map(({ id, text }, i) => (
          <label
            key={id}
            className="group flex items-center gap-4 p-4 rounded-lg border border-gray-800 hover:border-gray-700 has-checked:border-gray-700 has-checked:bg-gray-900/50 cursor-pointer transition-all"
          >
            <input
              type="checkbox"
              className="flex-shrink-0"
              disabled={disabled}
              checked={completed.includes(id)}
              onChange={(e) => {
                const others = completed.filter((other) => other !== id);
                update(setDay(data, today, { completed: e.target.checked ? [...others, id] : others }));
              }}
            />
            <span className="flex-1 min-w-0 text-sm text-gray-200 group-has-checked:text-gray-500">
              <span className="text-gray-600 text-xs mr-2">{String(i + 1).padStart(2, "0")}</span>
              <span className="group-has-checked:line-through">{text}</span>
            </span>
          </label>
        ))}
      </div>

      {allComplete && (
        <div className="text-center py-6 border border-gray-800 rounded-lg">
          <p className="text-white font-medium">All tasks complete</p>
          <p className="text-gray-600 text-sm mt-1">Great work today.</p>
        </div>
      )}

      <Card title="Daily Reflection">
        <textarea
          value={reflection}
          onChange={(e) => update(setDay(data, today, { reflection: e.target.value }))}
          disabled={disabled}
          placeholder="How did today go?"
          rows={3}
          className={field}
        />
      </Card>
    </div>
  );
}
