import assert from "node:assert/strict";
import test from "node:test";

import {
  openInWindowIfPreferred,
  readViewPreference,
  saveViewPreference,
} from "./view-preference.ts";

const plainClick = {
  button: 0,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
};

function fakeBrowser() {
  const stored = new Map<string, string>();
  const opened: { features: string; href: string }[] = [];

  Object.assign(globalThis, {
    window: {
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      },
      open: (href: string, _target: string, features: string) => {
        opened.push({ features, href });
        return null;
      },
      screen: { availHeight: 900, availWidth: 1440 },
    },
  });

  return opened;
}

test("documents open in a new window unless a tab was chosen", () => {
  const opened = fakeBrowser();

  assert.equal(readViewPreference(), "window");
  assert.equal(openInWindowIfPreferred("/doc.pdf", plainClick), true);
  assert.equal(opened[0]?.href, "/doc.pdf");
  assert.match(opened[0]!.features, /popup/);

  saveViewPreference("tab");
  assert.equal(readViewPreference(), "tab");
  assert.equal(openInWindowIfPreferred("/doc.pdf", plainClick), false);
  assert.equal(opened.length, 1);
});

test("a Ctrl, Cmd, Shift or middle click keeps the browser's own behaviour", () => {
  const opened = fakeBrowser();

  for (const click of [
    { ...plainClick, ctrlKey: true },
    { ...plainClick, metaKey: true },
    { ...plainClick, shiftKey: true },
    { ...plainClick, button: 1 },
  ]) {
    assert.equal(openInWindowIfPreferred("/doc.pdf", click), false);
  }

  assert.equal(opened.length, 0);
});

test("blocked storage falls back to a new window", () => {
  Object.assign(globalThis, {
    window: {
      localStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
      },
    },
  });

  assert.equal(readViewPreference(), "window");
});
