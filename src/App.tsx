import { useState } from "react";
import { About } from "./About";
import { Calendar } from "./Calendar";
import {
  acknowledgeWin, begin, currentStreak, dayNumber, logOn, longestStreak, parse, retire, status, type Data,
} from "./challenge";
import { Settings } from "./Settings";
import { Setup } from "./Setup";
import { Stats } from "./Stats";
import { isStorageAvailable, refresh, save, todayKey, useSaved, useToday } from "./storage";
import { Tasks } from "./Tasks";
import { Bar, Completions, Modal, Stat, button, type ScreenProps } from "./ui";

const TABS = [
  { name: "Tasks", Screen: Tasks },
  { name: "Calendar", Screen: Calendar },
  { name: "Stats", Screen: Stats },
  { name: "About", Screen: About },
  { name: "Settings", Screen: Settings },
] as const;

const Problem = ({ text }: { text: string }) => (
  <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
    <h1 className="text-xl font-medium text-red-500 mb-2">Storage Error</h1>
    <p className="text-gray-500">{text}</p>
  </div>
);

const Logo = () => (
  <div className="pt-16 text-center font-medium">
    <h1 className="text-[180px] md:text-[220px] font-bold leading-none tracking-tighter">75</h1>
    <p className="text-2xl md:text-3xl tracking-wide -mt-4">Smart</p>
  </div>
);

const Progress = ({ data, today }: ScreenProps) => {
  const percent = Math.round((logOn(data, today).completed.length / data.rules.length) * 100);
  return (
    <div className="mt-12 max-w-xs mx-auto text-center text-sm text-gray-500">
      <p className="tracking-widest uppercase mb-4">Progress Vector {percent}%</p>
      <Bar percent={percent} />
      <p className="mt-8 flex items-center justify-center gap-8">
        <span><b className="text-white text-2xl font-medium">{dayNumber(data, today)}</b> / 75 days</span>
        <span className="w-px h-6 bg-gray-800" />
        <span><b className="text-white text-2xl font-medium">{currentStreak(data, today)}</b> streak</span>
      </p>
    </div>
  );
};

const ResetPopUp = ({ data, today, update }: ScreenProps) => (
  <Modal icon="↻" title="Challenge Reset">
    <p>You missed 2 consecutive days. Your challenge has been reset to Day 1.</p>
    <p className="border-l-2 border-gray-700 pl-4 py-2">
      Remember: Missing one day is okay. Missing two consecutive days triggers a reset. This keeps you accountable
      while allowing flexibility.
    </p>
    <p>Your previous progress has been saved.</p>
    <button className={button.primary} onClick={() => update(begin(retire(data, "reset"), data.rules, today, today))}>
      Start Fresh
    </button>
  </Modal>
);

const VictoryPopUp = ({ data, update }: ScreenProps) => (
  <Modal icon="🎉" title="You Did It!">
    <p className="text-center">You completed the 75-day challenge!</p>
    <Completions count={data.challenge.totalCompletions + 1} />
    <div className="grid grid-cols-2 gap-4">
      <Stat label="Longest Streak" value={longestStreak(data)} unit="days" />
      <Stat label="Total Resets" value={data.challenge.totalResets} unit="times" />
    </div>
    <p className="text-white text-lg text-center">Ready for another 75?</p>
    <button className={button.primary} onClick={() => update(retire(data, "won"))}>Start New Challenge</button>
    <button className={button.outline} onClick={() => update(acknowledgeWin(data))}>Maybe Later</button>
  </Modal>
);

const Challenge = (props: ScreenProps) => {
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  const now = status(props.data, props.today);
  return (
    <>
      <header>
        <Logo />
        <Progress {...props} />
      </header>
      <nav className="mt-8 border-t border-gray-900 flex justify-center gap-8">
        {TABS.map((item) => (
          <button
            key={item.name}
            onClick={() => setTab(item)}
            className={`py-4 text-sm tracking-wide ${item === tab ? "text-white underline underline-offset-8" : "text-gray-600 hover:text-gray-400"}`}
          >
            {item.name}
          </button>
        ))}
      </nav>
      <main className="py-8"><tab.Screen key={props.today} {...props} /></main>
      {now === "failed" && <ResetPopUp {...props} />}
      {now === "victory" && <VictoryPopUp {...props} />}
    </>
  );
};

function SavedApp() {
  const today = useToday();
  const loaded = parse(useSaved(), today);
  const [saveFailed, setSaveFailed] = useState(false);

  // Just after midnight the screen may still show yesterday: move on instead of editing it
  const update = (data: Data) => {
    if (todayKey() === today) setSaveFailed(!save(data));
    else refresh();
  };

  if (loaded.kind === "unreadable") {
    return <Problem text="Your saved data could not be read. Nothing has been changed or deleted." />;
  }
  const { data } = loaded;
  return (
    <div className="max-w-lg mx-auto px-4">
      {saveFailed && (
        <p role="alert" className="pt-4 text-red-400 text-sm">
          Your last change was not saved. Free some storage on this device, then try again.
        </p>
      )}
      {data.phase === "setup" ? (
        <>
          <header><Logo /></header>
          <main className="py-8"><Setup data={data} today={today} update={update} /></main>
        </>
      ) : (
        <Challenge data={data} today={today} update={update} />
      )}
    </div>
  );
}

export default function App() {
  const [available] = useState(isStorageAvailable);
  return available ? (
    <SavedApp />
  ) : (
    <Problem text="This app requires localStorage. Please use regular browsing mode." />
  );
}
