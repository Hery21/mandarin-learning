import { isDue } from "../core/schedule.js";
import { $ } from "./dom.js";
import { store } from "./store.js";

export const dueWords = () => store.state.words.filter((word) => isDue(word));

export function drawDueCount() {
  $("#due").textContent = dueWords().length || "";
}
