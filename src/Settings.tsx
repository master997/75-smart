import { useState } from "react";
import { NEW_USER, begin, editRules, retire, type Active, type Data } from "./challenge";
import { RulesForm } from "./RulesForm";
import { Card, Modal, button, field, type ScreenProps } from "./ui";

type Dialog =
  | { kind: "closed" }
  | { kind: "rules"; reset: boolean }
  // Worked out on confirming, as another tab may save while the question is open
  | { kind: "confirm"; title: string; message: string; action: string; style: string; result: (data: Active) => Data };

export function Settings({ data, today, update }: ScreenProps) {
  const [dialog, setDialog] = useState<Dialog>({ kind: "closed" });
  const close = () => setDialog({ kind: "closed" });
  const finish = (result: Data) => {
    update(result);
    close();
  };
  const reschedule = (date: string) =>
    setDialog({
      kind: "confirm",
      title: "Change Start Date?",
      message: `This will set your challenge start date to ${date} and clear your daily logs. You'll restart tracking from this date.`,
      action: "Change Date",
      style: button.primary,
      result: (latest) => begin(retire(latest, "rescheduled"), latest.rules, date, today),
    });
  const cancel = <button type="button" onClick={close} className={button.outline}>Cancel</button>;

  return (
    <div className="space-y-6 text-sm">
      <Card title="Change Start Date">
        <p className="mb-4">
          Adjust when your 75-day challenge began. This will recalculate your current day and reset your daily logs.
        </p>
        {/* The phone's date picker has a Clear button, which gives an empty value */}
        <input
          type="date"
          className={field}
          value={data.challenge.startDate}
          onChange={(e) => e.target.value && reschedule(e.target.value)}
        />
      </Card>
      <Card title="Edit Rules">
        <p className="mb-4">Modify your daily rules. You can choose to keep your progress or reset the challenge.</p>
        <button className={button.outline} onClick={() => setDialog({ kind: "rules", reset: false })}>Edit Rules</button>
      </Card>
      <Card title="Reset Challenge">
        <p className="mb-4">Start fresh from setup, where you can pick a new start date.</p>
        <button
          className={button.amber}
          onClick={() =>
            setDialog({
              kind: "confirm",
              title: "Reset Challenge?",
              message: "This will clear your progress and take you back to setup. Your rules and lifetime stats are kept.",
              action: "Reset Challenge",
              style: button.amber,
              result: (latest) => retire(latest, "reset"),
            })
          }
        >
          Reset Challenge
        </button>
      </Card>
      <Card title="Danger Zone">
        <p className="mb-4">Permanently delete all your data and start completely over. This cannot be undone.</p>
        <button
          className={button.red}
          onClick={() =>
            setDialog({
              kind: "confirm",
              title: "Clear All Data?",
              message: "This will permanently delete ALL your data including rules, logs, and statistics. This action cannot be undone.",
              action: "Delete Everything",
              style: button.red,
              result: () => NEW_USER,
            })
          }
        >
          Clear All Data
        </button>
      </Card>

      {dialog.kind === "confirm" && (
        <Modal title={dialog.title}>
          <p>{dialog.message}</p>
          <button className={dialog.style} onClick={() => finish(dialog.result(data))}>{dialog.action}</button>
          {cancel}
        </Modal>
      )}
      {dialog.kind === "rules" && (
        <Modal title="Edit Rules">
          <RulesForm
            rules={data.rules}
            submit="Save Changes"
            onSubmit={(rules) =>
              finish(dialog.reset ? begin(retire(data, "reset"), rules, today, today) : editRules(data, rules, today))
            }
          >
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={dialog.reset}
                onChange={(e) => setDialog({ kind: "rules", reset: e.target.checked })}
              />
              Reset progress when saving and restart from Day 1
            </label>
          </RulesForm>
          {cancel}
        </Modal>
      )}
    </div>
  );
}
