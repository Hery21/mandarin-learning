import { emptyState, parseState } from "../core/state.js";
import { note } from "./dom.js";

const KEY = "mandarin-listening";

export const store = { state: emptyState(), canSave: true };

export function load() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === null) return;
    const state = parseState(saved);
    if (!state) throw new Error("damaged");
    store.state = state;
  } catch {
    // Keep what is stored: it may still be rescued by hand.
    store.canSave = false;
  }
}

export function save() {
  if (!store.canSave) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(store.state));
  } catch {
    note("Progress could not be saved in this browser.");
  }
}

/** Puts a backup in place of the present progress. */
export function replaceState(state) {
  store.state = state;
  store.canSave = true;
  save();
}
