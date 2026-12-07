import type { ReactNode } from "react";
import type { Active, Data } from "./challenge";

export type ScreenProps = { data: Active; today: string; update: (data: Data) => void };
type Titled = { title: string; children: ReactNode };

const BUTTON = "w-full py-3 rounded-lg font-medium transition-colors border";
export const button = {
  primary: `${BUTTON} bg-white text-black hover:bg-gray-100`,
  outline: `${BUTTON} border-gray-700 text-gray-400 hover:text-white`,
  amber: `${BUTTON} border-amber-800 text-amber-500 hover:bg-amber-950/30`,
  red: `${BUTTON} border-red-800 text-red-500 hover:bg-red-950/30`,
};
export const field = "w-full px-4 py-3 rounded-lg text-sm bg-gray-900 border border-gray-800 text-white scheme-dark";

export const Card = ({ title, children }: Titled) => (
  <section className="border border-gray-800 rounded-lg p-4 text-gray-400">
    <h3 className="text-gray-500 text-xs uppercase tracking-wider mb-3">{title}</h3>
    {children}
  </section>
);

export const Bar = ({ percent }: { percent: number }) => (
  <div className="h-[2px] bg-gray-800">
    <div className="h-full bg-white transition-all duration-500" style={{ width: `${percent}%` }} />
  </div>
);

export const Stat = ({ label, value, unit }: { label: string; value: number; unit: string }) => (
  <div className="border border-gray-800 rounded-lg p-4">
    <p className="text-xs text-gray-600 uppercase tracking-wider">{label}</p>
    <p className="text-2xl font-medium text-white mt-1">
      {value} <span className="text-sm text-gray-600">{unit}</span>
    </p>
  </div>
);

export const Modal = ({ title, icon, children }: Titled & { icon?: string }) => (
  <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
    <div className="bg-gray-950 border border-gray-800 rounded-xl max-w-md w-full max-h-full overflow-y-auto p-6 space-y-4 text-gray-400 text-sm">
      <p aria-hidden className="text-5xl text-center empty:hidden">{icon}</p>
      <h2 className="text-xl font-medium text-white not-[p:empty+*]:text-center">{title}</h2>
      {children}
    </div>
  </div>
);

export const Completions = ({ count }: { count: number }) => (
  <div className="bg-white/5 border border-white/20 rounded-xl p-6 text-center">
    <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">75 Smarts Completed</p>
    <p className="text-4xl font-bold text-white">{count}</p>
  </div>
);
