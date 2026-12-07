import { useState, type ReactNode } from "react";
import type { Rule } from "./challenge";
import { button, field } from "./ui";

type Props = { rules: Rule[]; submit: string; onSubmit: (rules: Rule[]) => void; children?: ReactNode };

/** Used in setup and in Settings. The browser checks that nothing is blank. */
export function RulesForm({ rules: initial, submit, onSubmit, children }: Props) {
  const [rules, setRules] = useState(initial);
  const rename = (id: number, text: string) => setRules(rules.map((r) => (r.id === id ? { id, text } : r)));

  return (
    <form
      id="rules"
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(rules);
      }}
    >
      {rules.map(({ id, text }) => (
        <div key={id} className="flex gap-3">
          <input
            required
            pattern=".*\S.*"
            placeholder="Enter rule..."
            value={text}
            onChange={(e) => rename(id, e.target.value)}
            className={field}
          />
          <button
            type="button"
            hidden={rules.length <= 3}
            onClick={() => setRules(rules.filter((r) => r.id !== id))}
            className="text-gray-600 px-2 text-lg"
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        hidden={rules.length >= 8}
        onClick={() => setRules([...rules, { id: Date.now(), text: "" }])}
        className="text-gray-500 text-sm"
      >
        + Add another rule
      </button>
      {children}
      <button className={button.primary}>{submit}</button>
    </form>
  );
}
