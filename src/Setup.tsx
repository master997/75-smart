import { useState } from "react";
import { begin, type Data, type Setup as SetupData } from "./challenge";
import { RulesForm } from "./RulesForm";
import { Card, field } from "./ui";

type Props = { data: SetupData; today: string; update: (data: Data) => void };

export function Setup({ data, today, update }: Props) {
  const [startDate, setStartDate] = useState(today);
  return (
    <div className="space-y-6 text-sm">
      <Card title="Welcome to 75 Smart">
        A 75-day mental discipline challenge. Define 3-8 daily rules and complete them every day. Miss one day and
        you get a warning. Miss two consecutive days and you reset to Day 1.
      </Card>
      <Card title="Start Date">
        <input
          type="date"
          form="rules"
          required
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className={field}
        />
        <p className="text-gray-600 text-xs mt-2">When do you want to start your 75-day journey?</p>
      </Card>
      <Card title="Your Rules">
        <RulesForm
          rules={data.rules}
          submit="Start Challenge"
          onSubmit={(rules) => update(begin(data, rules, startDate, today))}
        />
      </Card>
    </div>
  );
}
