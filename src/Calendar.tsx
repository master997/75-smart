import { useState } from "react";
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek,
} from "date-fns";
import { logOn, toKey, type Active } from "./challenge";
import { Card, Modal, button, type ScreenProps } from "./ui";

type Mark = "outside" | "today" | "future" | "complete" | "incomplete";

const STYLE: Record<Mark, string> = {
  outside: "text-gray-700 cursor-default",
  today: "ring-1 ring-white text-white",
  future: "text-gray-600",
  complete: "text-green-400 font-bold",
  incomplete: "text-red-400",
};
const SYMBOL = { complete: "✓", incomplete: "✗", future: "○" };

const markOf = (data: Active, key: string, today: string): Mark => {
  if (key < data.challenge.startDate) return "outside";
  if (key > today) return "future";
  if (key === today) return "today";
  if (logOn(data, key).allComplete) return "complete";
  return key < data.challenge.trackedFrom ? "outside" : "incomplete";
};

const DayDetail = ({ data, date, onClose }: { data: Active; date: string; onClose: () => void }) => {
  const { allComplete, completed, reflection, rules } = logOn(data, date);
  const unfinished = completed.length > 0 ? "✗ Partially complete" : "✗ No tasks completed";
  return (
    <Modal title={format(parseISO(date), "EEEE, MMMM d")}>
      <p className={`text-sm mb-6 ${allComplete ? "text-green-400" : "text-red-400"}`}>
        {allComplete ? "✓ All tasks complete" : unfinished}
      </p>
      {rules.map(({ id, text }) => (
        <p key={id} className="flex gap-3 p-3 mb-2 rounded-lg bg-gray-900 text-gray-300">
          {completed.includes(id) ? <b className="text-green-400">✓</b> : <b className="text-red-400">✗</b>}
          {text}
        </p>
      ))}
      {reflection && (
        <p className="mt-4 p-4 border-l-2 border-gray-700 text-sm text-gray-300">{reflection}</p>
      )}
      <button onClick={onClose} className={`mt-6 ${button.outline}`}>Close</button>
    </Modal>
  );
};

export function Calendar({ data, today }: ScreenProps) {
  const [month, setMonth] = useState(() => parseISO(today));
  const [selected, setSelected] = useState<string>();
  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(month)), end: endOfWeek(endOfMonth(month)) });

  return (
    <Card title="Your Progress">
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => setMonth(addMonths(month, -1))} className="p-2 text-gray-500 hover:text-white">←</button>
        <h2 className="text-sm font-medium text-white tracking-wide">{format(month, "MMMM yyyy")}</h2>
        <button onClick={() => setMonth(addMonths(month, 1))} className="p-2 text-gray-500 hover:text-white">→</button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((name) => (
          <span key={name} className="text-xs text-gray-600 py-2 font-medium">{name}</span>
        ))}
        {days.map((date) => {
          const key = toKey(date);
          const mark = isSameMonth(date, month) ? markOf(data, key, today) : "outside";
          return (
            <button
              key={key}
              disabled={mark === "outside"}
              onClick={() => setSelected(key)}
              className={`aspect-square rounded-md transition-all enabled:hover:bg-gray-900 ${STYLE[mark]}`}
            >
              {mark === "outside" || mark === "today" ? format(date, "d") : SYMBOL[mark]}
            </button>
          );
        })}
      </div>

      <p className="mt-6 pt-4 border-t border-gray-800 flex justify-between text-xs text-gray-500">
        <span><b className="text-green-400">✓</b> Complete</span>
        <span><span className="text-red-400">✗</span> Incomplete</span>
        <span>○ Future</span>
      </p>
      <p className="text-xs text-gray-600 mt-4 text-center">Click any day to see details →</p>

      {selected && <DayDetail data={data} date={selected} onClose={() => setSelected(undefined)} />}
    </Card>
  );
}
