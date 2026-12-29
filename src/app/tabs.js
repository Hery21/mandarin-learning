import { $, setScreen } from "./dom.js";

const buttons = [...document.querySelectorAll("[data-tab]")];
const listeners = [];

/** Calls `listener` with a tab's name whenever it is shown. */
export function onTab(listener) {
  listeners.push(listener);
}

export function showTab(name) {
  for (const button of buttons) {
    const shown = button.dataset.tab === name;
    $(`#${button.dataset.tab}`).hidden = !shown;
    if (shown) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  setScreen(name);
  for (const listener of listeners) listener(name);
}

for (const button of buttons) button.onclick = () => showTab(button.dataset.tab);
