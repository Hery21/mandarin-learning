import { gradeFresh, startedFresh } from "../core/fresh.js";
import { LESSONS, PODCASTS } from "../core/lessons.js";
import { dateText, gradePart, partEnd, partNumber, pickLesson } from "../core/schedule.js";
import { cueAt, cuesBetween } from "../core/subtitles.js";
import { timeText } from "../core/text.js";
import { $, element, note } from "./dom.js";
import { penguin } from "./drawings.js";
import { findEpisode, subtitles } from "./feeds.js";
import { audioPlayer, loadYouTube, youTubePlayer } from "./players.js";
import { save, store } from "./store.js";
import { onTab, showTab } from "./tabs.js";
import { clearTranscript, hasTranscript, markSentences, showTranscript } from "./transcript.js";
import { openWordForm, resetWordForm } from "./word-form.js";

const RATES = [0.75, 1, 1.25];
const STEPS = [
  {
    name: "Listen",
    guide: "Play the part once without reading. For a video, look away from the screen. Say what you caught.",
    text: false,
  },
  {
    name: "Read along",
    guide: "Play it again with the text. Save 5 to 8 words you expect to hear again.",
    text: true,
  },
  {
    name: "Speed",
    guide: "Loop a hard sentence, say it at the speaker's pace, then play the part at 1.25×.",
    text: true,
  },
  {
    name: "Retell",
    guide: "Play it once more at 1× without text. Then retell it aloud for one minute, and count what you missed.",
    text: false,
  },
];

let lesson;
let player = null;
let step = 0;
let partStart = 0;
let loop = []; // Empty, [start] or [start, end].
let cues = []; // The timed sentences of the whole lesson, if it has them.
let partCues = null; // Those of this part, once they are shown.
let recording = null; // The address of the audio, unless the lesson is a video.
let rate = 1;
let tapeMovedAt = 0;

export function openNextLesson() {
  const { prog } = store.state;
  const next = pickLesson([...LESSONS, ...startedFresh(prog)], prog);
  if (next) openLesson(next);
  return Boolean(next);
}

/** Opens one of LESSONS, or a fresh episode: { id, stage, title, source, audio }. */
export async function openLesson(newLesson) {
  player?.pause();
  player = null;
  lesson = newLesson;
  loop = [];
  cues = [];
  partCues = null;
  recording = null;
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
    showStep(step);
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
    if (wanted.subtitles) loadCues(wanted, wanted.subtitles);
    recording = wanted.audio;
    return audioPlayer(recording, partStart);
  }
  if (wanted.video) {
    $("#src").textContent = "YouTube";
    await loadYouTube();
    return lesson === wanted ? youTubePlayer(wanted.video, partStart) : null;
  }
  const episode = await findEpisode(wanted.podcast, wanted.episode);
  if (lesson !== wanted) return null;
  $("#src").textContent = `${PODCASTS[wanted.podcast].source}, ${episode.title}`;
  if (episode.subtitles) loadCues(wanted, episode.subtitles);
  else showTranscript(episode.transcript, saveWord);
  recording = episode.audio;
  return audioPlayer(recording, partStart);
}

/** Without its text a lesson can still be heard, so it does not wait for it. */
async function loadCues(wanted, url) {
  try {
    const loaded = await subtitles(url);
    if (lesson === wanted) cues = loaded;
  } catch {
    if (lesson === wanted) note("The text could not be loaded. You can still listen.");
  }
}

/** Shows the text of this part. Which that is, is known when the length of the audio is. */
function showCues(end) {
  partCues = cuesBetween(cues, partStart, end);
  if (!partCues.length) return;
  showTranscript(partCues, saveWord, (cue) => {
    const same = partCues.indexOf(cue) === loopedCue();
    loop = same ? [] : [Math.max(cue.start, partStart), Math.min(cue.end, end)];
    drawLoop();
    if (same) return;
    player.seek(loop[0]);
    if (!player.isPlaying()) play();
  });
  $("#textbox").hidden = !STEPS[step].text;
}

/** Opens the form for a word, with the sound of its sentence if its place is known: from the text or the loop. */
function saveWord(word, line) {
  const [from, to] = line?.end ? [line.start, line.end] : loop;
  openWordForm({ ...word, clip: recording && to ? { url: recording, from, to } : undefined });
}

function loopedCue() {
  return loop.length === 2 ? partCues.findIndex(({ start }) => Math.max(start, partStart) === loop[0]) : -1;
}

function showStep(index) {
  step = index;
  const last = index === STEPS.length - 1;
  $("#steps").replaceChildren(
    ...STEPS.map(({ name }, i) => {
      const button = element("button", null, { onclick: () => showStep(i) });
      const number = element("b");
      number.append(element("i", i + 1));
      button.append(number, name);
      if (i === index) button.setAttribute("aria-current", "step");
      return button;
    }),
  );
  $("#coachpenguin").replaceChildren(penguin(["listen", "read", "speed", "retell"][index]));
  $("#guide").textContent = STEPS[index].guide;
  $("#textbox").hidden = !STEPS[index].text || !hasTranscript();
  $("#addword").hidden = !STEPS[index].text;
  $("#finish").hidden = !last;
  $("#next").hidden = last;
  if (!last) $("#next").textContent = `Next step: ${STEPS[index + 1].name}`;
}

$("#next").onclick = () => {
  showStep(step + 1);
  scrollTo(0, 0);
  $("#steps [aria-current]").focus({ preventScroll: true });
};
$("#addword").onclick = () => saveWord();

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
  $("#loop").textContent = ["Set loop start", "Set loop end", "Stop loop"][loop.length];
  $("#loop").classList.toggle("looping", loop.length > 0);
}

$("#play").onclick = () => {
  if (!player) return;
  if (player.isPlaying()) {
    player.pause();
    return;
  }
  play();
};

function play() {
  const started = player;
  const time = started.time();
  started.setRate(rate);
  started.play();
  // Phones may refuse to start a video from a button outside it.
  setTimeout(() => {
    if (player === started && !started.isPlaying() && started.time() === time) {
      note(
        started.isVideo
          ? "If nothing plays, tap the video itself once."
          : "Nothing is playing yet. Check the connection, then press Play again.",
      );
    }
  }, 4000);
}

$("#back").onclick = () => player?.seek(Math.max(0, player.time() - 5));
$("#restart").onclick = () => player?.seek(partStart);

$("#loop").onclick = () => {
  if (!player) return;
  const time = player.time();
  if (loop.length === 2) loop = [];
  else if (loop.length === 0 || time > loop[0] + 0.3) loop.push(time);
  drawLoop();
};

$("#tape").oninput = ({ target }) => {
  tapeMovedAt = Date.now();
  player?.seek(Number(target.value));
};

function drawTape(time, end) {
  const tape = $("#tape");
  tape.min = partStart;
  tape.max = end;
  // A video goes on giving its old time for a moment after the tape was moved.
  if (Date.now() - tapeMovedAt > 1000) tape.value = time;
  const share = (seconds) => Math.min(1, Math.max(0, (seconds - partStart) / (end - partStart)));
  tape.style.setProperty("--at", share(tape.value));
  tape.style.setProperty("--from", share(loop[0] ?? partStart));
  tape.style.setProperty("--to", share(loop[1] ?? (loop.length ? time : partStart)));
  tape.setAttribute("aria-valuetext", timeText(tape.value));
}

function tick() {
  const playText = player?.isPlaying() ? "Pause" : "Play";
  if ($("#play").textContent !== playText) $("#play").textContent = playText;
  $("#coach").classList.toggle("playing", playText === "Pause");
  const duration = player?.duration();
  $("#controls").hidden = !player;
  if (!duration) return;
  const time = player.time();
  const end = partEnd(partStart, duration);
  drawTape(time, end);
  $("#clock").textContent = `${timeText(time)} of ${timeText(end)}`;
  const { number, count } = partNumber(partStart, duration);
  const where = count > 1 ? `${lesson.stage}, part ${number} of ${count}` : lesson.stage;
  if ($("#where").textContent !== where) $("#where").textContent = where;
  if (cues.length && !partCues) showCues(end);
  if (partCues?.length) markSentences(cueAt(partCues, time), loopedCue());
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
  prog[lesson.id] = lesson.audio
    ? gradeFresh(lesson, prog[lesson.id], result, duration)
    : gradePart(prog[lesson.id], result, duration);
  if (result !== "skip") {
    log.push({ d: dateText(new Date()), t: lesson.title, n: Number(n.value), k: Number(k.value), r: result });
  }
  save();

  // A fresh episode is not in the plan: stay with it until its last part, or until it is hard.
  if (lesson.audio && result === "ok" && !prog[lesson.id].done) {
    openLesson({ ...lesson });
  } else if (!openNextLesson()) {
    note("You have finished every lesson. Try the fresh episodes.");
    showTab("path");
  }
};

onTab((name) => {
  if (name !== "lesson") player?.pause();
});
