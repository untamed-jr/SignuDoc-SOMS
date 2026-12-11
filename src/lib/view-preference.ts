// How someone likes documents opened from the envelope page: in a new
// browser window or a new tab. Kept in this browser only (a convenience,
// not an account setting), and a new window unless they chose otherwise.

export type ViewPreference = "tab" | "window";

const STORAGE_KEY = "signudoc.view-documents-in";

export function readViewPreference(): ViewPreference {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "tab"
      ? "tab"
      : "window";
  } catch {
    return "window";
  }
}

export function saveViewPreference(preference: ViewPreference): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // Private browsing or blocked storage: the default stays in place.
  }
}

/**
 * Opens a link as a separate window when that is the preference. Returns
 * whether it did, so the caller lets a tab open otherwise. A Ctrl, Cmd,
 * Shift or middle click keeps the browser's own behaviour.
 */
export function openInWindowIfPreferred(
  href: string,
  event: {
    button: number;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
  },
): boolean {
  if (
    readViewPreference() !== "window" ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return false;
  }

  const width = Math.min(1100, window.screen.availWidth);
  const height = window.screen.availHeight;
  // With noopener the browser returns null even when the window opened, and
  // a browser that blocks it shows its own notice, so there is no fallback.
  window.open(
    href,
    "_blank",
    `popup,noopener,noreferrer,width=${String(width)},height=${String(height)}`,
  );

  return true;
}
