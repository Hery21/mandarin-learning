import { fitText, streak, understanding, understood, weekOf } from "../core/level.js";
import { LESSONS, placeOf, STAGES } from "../core/lessons.js";
import { dateText } from "../core/schedule.js";
import { parseState } from "../core/state.js";
import { advice, shortDate, timeText } from "../core/text.js";
import { openCheck } from "./check.js";
import { $, element, note, tableRow } from "./dom.js";
import { drawDueCount, dueWords } from "./due-count.js";
import { columns, wires } from "./drawings.js";
import { nextLesson, openLesson } from "./lesson.js";
import { replaceState, save, store } from "./store.js";
import { onTab, showTab } from "./tabs.js";

const LOG_LENGTH = 30;
const CHART_LENGTH = 10;
const LIMITS = {
  words: "New words seem to be what you need most.",
  speed: "Speed seems to hold you back more than words.",
  none: "You are ready for native talk: try Dashu Mandarin under All lessons.",
};

function drawToday() {
  const { prog, log, words } = store.state;
  const next = nextLesson();
  drawNext(next);

  const due = dueWords().length;
  $("#reviewdue").hidden = !due;
  $("#reviewdue").textContent = due === 1 ? "Review 1 word by ear" : `Review ${due} words by ear`;

  drawLevel();
  drawScores(log);

  const days = streak(log);
  $("#streak").textContent = days > 1 ? `${days} days in a row` : "This week";
  $("#week").replaceChildren(
    ...weekOf(log).map(({ day, done }) => {
      const item = element("li", day, { className: done ? "done" : "" });
      item.setAttribute("aria-label", `${day}: ${done ? "listened" : "nothing yet"}`);
      return item;
    }),
  );

  const done = LESSONS.filter(({ id }) => prog[id]?.done).length;
  $("#summary").textContent =
    `${done} of ${LESSONS.length} lessons done, ${words.length} ${words.length === 1 ? "word" : "words"} saved. ${advice(log)}`;
  $("#wires").replaceChildren(...wires(STAGES, LESSONS, ({ id }) => prog[id]?.done, next));
  drawChart(log.slice(-CHART_LENGTH));
  $("#log").replaceChildren(
    tableRow(["Date", "Lesson", "Understood", "Result"], "th"),
    ...log
      .slice(-LOG_LENGTH)
      .reverse()
      .map((entry) => {
        const score = understood(entry);
        const result = entry.r === "hard" ? "Hard" : "OK";
        return tableRow([shortDate(entry.d), entry.t, score === null ? "" : `${score}%`, result]);
      }),
  );
}

function drawNext(next) {
  $("#continue").hidden = !next;
  if (!next) {
    $("#here").textContent = "";
    $("#nextup").textContent = "You finished every lesson";
    $("#nextpart").textContent = "Go on with the fresh episodes under All lessons.";
    return;
  }
  const progress = store.state.prog[next.id];
  // Breaks only at a comma or colon.
  $("#here").textContent = `You are here: ${placeOf(next).replace(/(?<!,) /g, "\u00a0")}`;
  $("#nextup").textContent = next.title;
  $("#nextpart").textContent = progress?.due
    ? "Time to repeat this one."
    : progress?.at
      ? `You are at ${timeText(progress.at)}.`
      : "A new lesson. One part takes 5 minutes, plus the repairs.";
  $("#continue").textContent = progress?.at || progress?.due ? "Continue" : "Start";
}

function drawLevel() {
  const { level } = store.state;
  $("#levelnow").textContent = level?.d
    ? `Your check on ${shortDate(level.d)}: ${level.right} of ${level.of} right. ${LIMITS[level.limit] ?? ""}`
    : "Not checked yet. Listen to 5 short clips and answer a few questions, and the app suggests where to start.";
  $("#startstage").replaceChildren(...STAGES.map((stage, i) => element("option", stage, { value: i })));
  $("#startstage").value = level?.start ?? 0;
  $("#takecheck").textContent = level?.d ? "Check again" : "Check my level";
}

function drawScores(log) {
  const percent = understanding(log);
  $("#score").hidden = percent === null;
  $("#score").textContent = `${percent}%`;
  $("#scoretext").textContent =
    percent === null
      ? "After your first part you see here how much of it you understood without text."
      : `understood at the first listening, in your last parts. ${fitText(percent)}`;
  const scores = log.map(understood).filter((score) => score !== null).slice(-CHART_LENGTH);
  $("#scores").hidden = scores.length < 2;
  $("#scores").replaceChildren(
    ...scores.map((score) => {
      const column = element("div");
      const bar = element("span", null, { className: "bar" });
      bar.style.height = `${score}%`;
      column.append(bar, element("span", score));
      return column;
    }),
  );
}

$("#continue").onclick = () => openLesson(nextLesson());
$("#reviewdue").onclick = () => showTab("words");
$("#takecheck").onclick = openCheck;
$("#startstage").onchange = ({ target }) => {
  store.state.level = { ...store.state.level, start: Number(target.value) };
  save();
  drawToday();
};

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
  const what = `${words.length} words, ${log.length} finished parts`;
  if (!confirm(`Replace the progress on this device with the backup (${what})?`)) return;
  replaceState(backup);
  drawDueCount();
  drawToday();
  note("Backup restored.");
};

onTab((name) => {
  if (name === "today") drawToday();
});
