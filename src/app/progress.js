import { LESSONS, STAGES } from "../core/lessons.js";
import { dateText, pickLesson } from "../core/schedule.js";
import { parseState } from "../core/state.js";
import { advice, shortDate } from "../core/text.js";
import { $, element, note, tableRow } from "./dom.js";
import { drawDueCount } from "./due-count.js";
import { columns, wires } from "./drawings.js";
import { replaceState, store } from "./store.js";
import { onTab } from "./tabs.js";

const LOG_LENGTH = 30;
const CHART_LENGTH = 10;

function drawProgress() {
  const { prog, log, words } = store.state;
  const done = LESSONS.filter(({ id }) => prog[id]?.done).length;
  $("#summary").textContent =
    `${done} of ${LESSONS.length} lessons done, ${words.length} words saved. ${advice(log)}`;
  $("#wires").replaceChildren(...wires(STAGES, LESSONS, ({ id }) => prog[id]?.done, pickLesson(LESSONS, prog)));
  drawChart(log.slice(-CHART_LENGTH));
  $("#log").replaceChildren(
    tableRow(["Date", "Lesson", "Gaps", "Still open", "Result"], "th"),
    ...log
      .slice(-LOG_LENGTH)
      .reverse()
      .map(({ d, t, g = "", o = "", r }) => tableRow([shortDate(d), t, g, o, r === "hard" ? "Hard" : "OK"])),
  );
}

function drawChart(parts) {
  $("#missed").hidden = !parts.length;
  $("#told").textContent = "Oldest on the left. Tap a part to see its lesson.";
  const entries = parts.map(({ d, t, n, k }) => {
    const [first, second] = [Number(n) || 0, Number(k) || 0];
    return { first, second, label: `${shortDate(d)}, ${t}: ${first} new, ${second} not heard` };
  });
  $("#chart").replaceChildren(columns(entries, (label) => ($("#told").textContent = label)));
}

$("#export").onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(store.state)], { type: "application/json" }));
  element("a", null, { href: url, download: `mandarin-backup-${dateText(new Date())}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

$("#import").onclick = () => $("#file").click();

$("#file").onchange = async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  const backup = parseState(await file.text());
  event.target.value = ""; // So that the same file can be chosen again.
  if (!backup) {
    note("That file is not a backup from this app. Nothing was changed.");
    return;
  }
  const { words, log } = backup;
  const question = `Replace the progress on this device with the backup (${words.length} words, ${log.length} finished parts)?`;
  if (!confirm(question)) return;
  replaceState(backup);
  drawDueCount();
  drawProgress();
  note("Backup restored.");
};

onTab((name) => {
  if (name === "progress") drawProgress();
});
