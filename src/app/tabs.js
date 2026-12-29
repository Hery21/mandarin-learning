import { $, setScreen } from "./dom.js";

// The level check has no button of its own.
const sections = ["today", "lesson", "words", "path", "check"];
const buttons = [...document.querySelectorAll("[data-tab]")];
const listeners = [];

/** Calls `listener` with a tab's name whenever it is shown. */
export function onTab(listener) {
  listeners.push(listener);
}

export function showTab(name) {
  for (const button of buttons) {
    if (button.dataset.tab === name) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  for (const section of sections) $(`#${section}`).hidden = section !== name;
  setScreen(name);
  scrollTo(0, 0);
  for (const listener of listeners) listener(name);
}

for (const button of buttons) button.onclick = () => showTab(button.dataset.tab);
