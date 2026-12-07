import { useEffect, useState, lazy, Suspense } from "react";
import {
  loadData,
  saveData,
  initializeData,
  isStorageAvailable,
  calculateCurrentDay,
  checkForReset,
  resetChallenge,
  getTodayKey,
  returnToSetup,
  countVictory,
  hasEarnedVictory,
  isVictoryCounted,
  withCurrentNumbers,
} from "./utils/storage";
import TasksTab from "./components/TasksTab";
import ResetModal from "./components/ResetModal";
import VictoryModal from "./components/VictoryModal";

const CalendarTab = lazy(() => import("./components/CalendarTab"));
const StatsTab = lazy(() => import("./components/StatsTab"));
const AboutTab = lazy(() => import("./components/AboutTab"));
const SettingsTab = lazy(() => import("./components/SettingsTab"));

const TABS = [
  { id: "tasks", label: "Tasks" },
  { id: "calendar", label: "Calendar" },
  { id: "stats", label: "Stats" },
  { id: "about", label: "About" },
  { id: "settings", label: "Settings" },
];

function App() {
  const [storageError] = useState(() => !isStorageAvailable());
  const [activeTab, setActiveTab] = useState("tasks");
  const [savedData, setData] = useState(loadData);
  const [saveFailed, setSaveFailed] = useState(false);
  const [today, setToday] = useState(getTodayKey);
  const refreshToday = () => setToday(getTodayKey());
  const data = withCurrentNumbers(savedData);
  const { needsReset, missedDays } = checkForReset(data);
  const showVictoryModal = hasEarnedVictory(data) && !isVictoryCounted(data);

  // Phones keep the app open for days, so notice when the date changes, and when
  // another tab has saved newer data
  useEffect(() => {
    const sync = () => {
      refreshToday();
      // After a failed save, the only copy of the latest change is on screen
      if (!saveFailed) setData(loadData());
    };
    const timer = setInterval(refreshToday, 10_000);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("storage", sync);
    };
  }, [saveFailed]);

  const handleSetData = (newData) => {
    setData(newData);
    setSaveFailed(!saveData(newData));
  };

  const handleStartChallenge = (rules, startDate) => {
    handleSetData(initializeData(rules, startDate, data));
  };

  const handleResetAcknowledge = () => {
    handleSetData(resetChallenge(data));
  };

  const handleVictoryClose = () => {
    handleSetData(countVictory(data));
  };

  const handleVictoryStartNew = () => {
    handleSetData(returnToSetup(countVictory(data)));
  };

  if (storageError) {
    return <StorageError />;
  }

  const inSetup = !data?.challenge?.startDate;
  const currentDay = inSetup ? 0 : calculateCurrentDay(data.challenge.startDate);

  const progressPercent = calculateProgress(data);

  return (
    <div className="min-h-screen bg-black">
      <Header
        data={inSetup ? null : data}
        currentDay={currentDay}
        progressPercent={progressPercent}
      />

      {!inSetup && (
        <TabNavigation
          tabs={TABS}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      )}

      {saveFailed && (
        <p role="alert" className="max-w-lg mx-auto px-4 pt-4 text-red-400 text-sm">
          Your last change was not saved. Keep this page open, free some storage
          on this device, then make any change to try again.
        </p>
      )}

      <main className="max-w-lg mx-auto px-4 py-8">
        {inSetup ? (
          <TasksTab
            data={data}
            setData={handleSetData}
            onStartChallenge={handleStartChallenge}
          />
        ) : (
          <TabContent
            activeTab={activeTab}
            data={data}
            setData={handleSetData}
            today={today}
            onDayChange={refreshToday}
          />
        )}
      </main>

      {needsReset && (
        <ResetModal
          missedDays={missedDays}
          onAcknowledge={handleResetAcknowledge}
        />
      )}

      {showVictoryModal && (
        <VictoryModal
          data={data}
          onClose={handleVictoryClose}
          onStartNew={handleVictoryStartNew}
        />
      )}
    </div>
  );
}

// Helper function
function calculateProgress(data) {
  if (!data) return 0;
  const todayKey = getTodayKey();
  const todayLog = data.dailyLogs?.[todayKey] || { completed: [] };
  const totalRules = data.rules?.length || 0;
  const completedToday = todayLog.completed?.length || 0;
  return totalRules > 0 ? Math.round((completedToday / totalRules) * 100) : 0;
}

// Sub-components
function StorageError() {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-xl font-medium text-red-500 mb-2">Storage Error</h1>
        <p className="text-gray-500">
          This app requires localStorage. Please use regular browsing mode.
        </p>
      </div>
    </div>
  );
}

function Header({ data, currentDay, progressPercent }) {
  return (
    <header className="pt-16 pb-8 px-4">
      <div className="max-w-lg mx-auto text-center">
        {/* Logo */}
        <div className="relative">
          <h1 className="text-[180px] md:text-[220px] font-bold leading-none tracking-tighter text-white">
            75
          </h1>
          <p className="text-2xl md:text-3xl font-medium tracking-wide text-white -mt-4">
            Smart
          </p>
        </div>

        {/* Progress */}
        {data && (
          <>
            <div className="mt-12">
              <p className="text-gray-500 text-sm tracking-widest uppercase mb-4">
                Progress Vector {progressPercent}%
              </p>
              <div className="relative h-[2px] bg-gray-800 w-full max-w-xs mx-auto">
                <div
                  className="absolute left-0 top-0 h-full bg-white transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-8 flex items-center justify-center gap-8 text-gray-500">
              <div>
                <span className="text-white text-2xl font-medium">
                  {Math.min(currentDay, 75)}
                </span>
                <span className="text-sm ml-1">/ 75 days</span>
              </div>
              <div className="w-px h-6 bg-gray-800" />
              <div>
                <span className="text-white text-2xl font-medium">
                  {data.challenge.currentStreak}
                </span>
                <span className="text-sm ml-1">streak</span>
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}

function TabNavigation({ tabs, activeTab, onTabChange }) {
  return (
    <nav className="border-t border-gray-900">
      <div className="max-w-lg mx-auto px-4">
        <div className="flex justify-center gap-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`py-4 text-sm tracking-wide transition-all ${
                activeTab === tab.id
                  ? "text-white"
                  : "text-gray-600 hover:text-gray-400"
              }`}
            >
              {tab.label}
              {activeTab === tab.id && <div className="h-px bg-white mt-2" />}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

function TabContent({ activeTab, data, setData, today, onDayChange }) {
  let content;
  switch (activeTab) {
    case "tasks":
      content = <TasksTab key={today} data={data} setData={setData} onDayChange={onDayChange} />;
      break;
    case "calendar":
      content = <CalendarTab data={data} />;
      break;
    case "stats":
      content = <StatsTab data={data} />;
      break;
    case "about":
      content = <AboutTab />;
      break;
    case "settings":
      content = <SettingsTab data={data} setData={setData} />;
      break;
    default:
      return null;
  }
  return (
    <Suspense fallback={<div className="py-12 text-center text-gray-700 text-sm">Loading...</div>}>
      {content}
    </Suspense>
  );
}

export default App;
