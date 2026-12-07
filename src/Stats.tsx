import { currentStreak, dayNumber, longestStreak, type Active } from "./challenge";
import { Bar, Card, Completions, Stat, type ScreenProps } from "./ui";

const percentOf = (part: number, whole: number) => Math.round((part / Math.max(1, whole)) * 100);

const exportData = (data: Active, today: string) => {
  const json = JSON.stringify({ exportDate: new Date().toISOString(), ...data }, null, 2);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  link.download = `75-smart-backup-${today}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
};

export function Stats({ data, today }: ScreenProps) {
  const { totalCompletions, totalResets } = data.challenge;
  const logs = Object.values(data.dailyLogs);
  const complete = logs.filter((log) => log.allComplete).length;
  const rate = percentOf(complete, logs.length);

  return (
    <div className="space-y-6">
      {totalCompletions > 0 && <Completions count={totalCompletions} />}

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Current Day" value={dayNumber(data, today)} unit="/ 75" />
        <Stat label="Current Streak" value={currentStreak(data, today)} unit="days" />
        <Stat label="Longest Streak" value={longestStreak(data)} unit="days" />
        <Stat label="Total Resets" value={totalResets} unit="times" />
      </div>

      <Card title="Completion Rate">
        <p className="text-lg font-medium text-white mb-3">{rate}%</p>
        <Bar percent={rate} />
        <p className="text-xs text-gray-600 mt-3">{complete} complete days out of {logs.length} logged</p>
      </Card>

      <Card title="Task Breakdown">
        {data.rules.map(({ id, text }, i) => {
          const asked = logs.filter((log) => log.rules.some((rule) => rule.id === id));
          const percent = percentOf(asked.filter((log) => log.completed.includes(id)).length, asked.length);
          return (
            <div key={id} className="mb-4">
              <p className="flex justify-between text-sm mb-2 text-gray-400">
                <span className="truncate pr-2">
                  <span className="text-gray-600 mr-2">{String(i + 1).padStart(2, "0")}</span>
                  {text}
                </span>
                <span className="text-white font-medium">{percent}%</span>
              </p>
              <Bar percent={percent} />
            </div>
          );
        })}
      </Card>

      <button
        onClick={() => exportData(data, today)}
        className="w-full py-3 border border-gray-800 text-gray-500 rounded-lg hover:border-gray-700 hover:text-gray-400 transition-all"
      >
        ↓ Export Data
      </button>
    </div>
  );
}
