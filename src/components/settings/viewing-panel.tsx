"use client";

import { useSyncExternalStore } from "react";

import {
  readViewPreference,
  saveViewPreference,
  type ViewPreference,
} from "@/lib/view-preference";

// Where View document and View signed PDF open: a new window or a new tab.
// Saved in this browser, so each person and computer has their own.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function ViewingPanel() {
  // The server cannot see the browser's choice, so it renders the default.
  const preference = useSyncExternalStore(
    subscribe,
    readViewPreference,
    () => "window" as const,
  );

  function choose(next: ViewPreference) {
    saveViewPreference(next);
    listeners.forEach((listener) => listener());
  }

  return (
    <div className="panel p-6 sm:p-8">
      <fieldset className="space-y-4">
        <legend className="text-xl font-extrabold tracking-[-0.02em] text-(--fg)">
          Opening documents
        </legend>
        <p className="max-w-2xl text-sm leading-6 text-(--secondary)">
          Where View document and View signed PDF open. Saved in this browser.
        </p>
        {(
          [
            ["window", "In a new window"],
            ["tab", "In a new tab"],
          ] as const
        ).map(([value, label]) => (
          <label
            className="flex items-center gap-3 text-sm text-(--fg)"
            key={value}
          >
            <input
              checked={preference === value}
              name="view-documents-in"
              onChange={() => choose(value)}
              type="radio"
              value={value}
            />
            {label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
