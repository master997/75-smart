import { useSyncExternalStore } from "react";
import { toKey, type Data } from "./challenge";

const KEY = "75smartrules";

export const todayKey = () => toKey(new Date());

// localStorage and the clock are the only state. React re-reads both when another tab saves,
// when the app comes back into view, and every 10 seconds in case midnight has passed.
export const refresh = () => window.dispatchEvent(new Event("storage"));

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 10_000);
  window.addEventListener("storage", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    window.removeEventListener("storage", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
};

export const useToday = () => useSyncExternalStore(subscribe, todayKey);
export const useSaved = () => useSyncExternalStore(subscribe, () => localStorage.getItem(KEY));

/** Returns whether the data was saved. */
export const save = (data: Data) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    refresh();
    return true;
  } catch {
    return false;
  }
};

export const isStorageAvailable = () => {
  try {
    localStorage.setItem("__storage_test__", "");
    localStorage.removeItem("__storage_test__");
    return true;
  } catch {
    return false;
  }
};
