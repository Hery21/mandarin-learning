import { LESSONS } from "../core/lessons.js";
import { dateText, gradePart, partEnd, pickLesson } from "../core/schedule.js";
import { timeText } from "../core/text.js";
import { $, element, note } from "./dom.js";
import { slowChineseEpisode } from "./feeds.js";
import { audioPlayer, loadYouTube, youTubePlayer } from "./players.js";
import { save, store } from "./store.js";
import { onTab, showTab } from "./tabs.js";
import { clearTranscript, hasTranscript, showTranscript } from "./transcript.js";
import { resetWordForm } from "./word-form.js";

const RATES = [0.75, 1, 1.25];
const STEPS = [
  {
    name: "1 Listen",
    guide: "Play the part once without reading. For a video, look away from the screen. Say what you caught.",
    text: false,
  },
  {
    name: "2 Read along",
    guide: "Play it again with the text. Save 5 to 8 words you expect to hear again.",
    text: true,
  },
  {
    name: "3 Speed",
    guide: "Loop a hard sentence, say it at the speaker's pace, then play the part at 1.25× and finish at 1×.",
    text: true,
  },
  {
    name: "4 Retell",
    guide: "Stop the audio. Retell the part aloud for one minute, then fill in the form below.",
    text: false,
  },
];

let lesson;
let player = null;
let partStart = 0;
let loop = []; // Empty, [start] or [start, end].
let rate = 1;

export function openNextLesson() {
  const next = pickLesson(LESSONS, store.state.prog);
  if (next) openLesson(next);
  return Boolean(next);
}

/** Opens one of LESSONS, or a fresh episode: { id, stage, title, source, audio }. */
export async function openLesson(newLesson) {
  player?.pause();
  player = null;
  lesson = newLesson;
  loop = [];
  partStart = store.state.prog[lesson.id]?.at ?? 0;
  setRate(1);
  drawLoop();
  $("#finish").reset();
  resetWordForm();
  clearTranscript();
  $("#media").replaceChildren(element("p", "Loading…"));
  $("#clock").textContent = "";
  $("#title").textContent = lesson.title;
  $("#where").textContent = lesson.stage;
  $("#src").textContent = "";
  note(store.canSave ? "" : "Saved progress could not be read. It is left as it was, and nothing new is saved.");
  showStep(0);
  showTab("lesson");
  scrollTo(0, 0);

  try {
    const loaded = await loadPlayer(newLesson);
    if (lesson !== newLesson) return;
    player = loaded;
    showStep(0);
  } catch (error) {
    if (lesson !== newLesson) return;
    $("#media").replaceChildren();
    note(`Could not load this lesson (${error.message}). Check the connection or choose another.`);
  }
}

/** Null if another lesson was opened in the meantime. */
async function loadPlayer(wanted) {
  if (wanted.audio) {
    $("#src").textContent = wanted.source;
    return audioPlayer(wanted.audio, partStart);
  }
  if (wanted.video) {
    $("#src").textContent = "YouTube";
    await loadYouTube();
    return lesson === wanted ? youTubePlayer(wanted.video, partStart) : null;
  }
  const episode = await slowChineseEpisode(wanted.episode);
  if (lesson !== wanted) return null;
  $("#src").textContent = `${episode.title} · Slow Chinese 慢速中文`;
  showTranscript(episode.transcript);
  return audioPlayer(episode.audio, partStart);
}

function showStep(index) {
  $("#steps").replaceChildren(
    ...STEPS.map(({ name }, i) => {
      const button = element("button", name, { onclick: () => showStep(i) });
      if (i === index) button.setAttribute("aria-current", "step");
      return button;
    }),
  );
  $("#guide").textContent = STEPS[index].guide;
  $("#textbox").hidden = !STEPS[index].text || !hasTranscript();
}

function setRate(newRate) {
  rate = newRate;
  player?.setRate(rate);
  $("#speeds").replaceChildren(
    ...RATES.map((value) => {
      const button = element("button", `${value}×`, { onclick: () => setRate(value) });
      button.setAttribute("aria-pressed", value === rate);
      return button;
    }),
  );
}

function drawLoop() {
  $("#loop").textContent = ["Loop: set start", "Loop: set end", "Stop loop"][loop.length];
}

$("#play").onclick = () => {
  if (!player) return;
  if (player.isPlaying()) {
    player.pause();
    return;
  }
  const started = player;
  const time = started.time();
  started.setRate(rate);
  started.play();
  // Phones may refuse to start a video from a button outside it.
  setTimeout(() => {
    if (player === started && !started.isPlaying() && started.time() === time) {
      note("If nothing plays, tap the video or player itself once.");
    }
  }, 4000);
};

$("#back").onclick = () => player?.seek(Math.max(0, player.time() - 5));
$("#restart").onclick = () => player?.seek(partStart);

$("#loop").onclick = () => {
  if (!player) return;
  const time = player.time();
  if (loop.length === 2) loop = [];
  else if (loop.length === 0 || time > loop[0] + 0.3) loop.push(time);
  drawLoop();
};

function tick() {
  const duration = player?.duration();
  if (!duration) return;
  const time = player.time();
  const end = partEnd(partStart, duration);
  $("#clock").textContent =
    `${timeText(time)} · this part ${timeText(partStart)}–${timeText(end)} of ${timeText(duration)}`;
  if (loop.length === 2 && time >= loop[1]) {
    player.seek(loop[0]);
  } else if (end < duration && time >= end && time < end + 1 && player.isPlaying()) {
    player.pause();
    player.seek(partStart);
    note("End of this part.");
  }
}
setInterval(tick, 200);

$("#finish").onsubmit = (event) => {
  event.preventDefault();
  const result = event.submitter?.value ?? "ok";
  const duration = player?.duration() ?? 0;
  if (result === "ok" && !duration) {
    note("Play the lesson first, so the app knows how long it is.");
    return;
  }
  const { n, k } = event.target.elements;
  const { prog, log } = store.state;
  prog[lesson.id] = gradePart(prog[lesson.id], result, duration);
  if (result !== "skip") {
    log.push({ d: dateText(new Date()), t: lesson.title, n: Number(n.value), k: Number(k.value), r: result });
  }
  save();

  // A fresh episode is not in the plan: stay with it until its last part.
  if (lesson.audio && prog[lesson.id].at) {
    openLesson({ ...lesson });
  } else if (!openNextLesson()) {
    note("You have finished every lesson. Try the fresh episodes.");
    showTab("path");
  }
};

onTab((name) => {
  if (name !== "lesson") player?.pause();
});
