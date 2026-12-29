import { gradeFresh, startedFresh } from "../core/fresh.js";
import { gapAt, gapText, slicesOf } from "../core/gaps.js";
import { LESSONS, PODCASTS } from "../core/lessons.js";
import { dateText, gradePart, partEnd, partNumber, pickLesson } from "../core/schedule.js";
import { cueAt } from "../core/subtitles.js";
import { timeText } from "../core/text.js";
import { isSaved } from "../core/words.js";
import { $, element, note, setScreen } from "./dom.js";
import { penguin } from "./drawings.js";
import { drawDueCount } from "./due-count.js";
import { findEpisode, subtitles } from "./feeds.js";
import { audioPlayer, loadYouTube, youTubePlayer } from "./players.js";
import { drawSentence, LEVELS } from "./repair.js";
import { save, store } from "./store.js";
import { onTab, showTab } from "./tabs.js";
import {
  clearTranscript,
  hasTranscript,
  isChinese,
  markSentences,
  readWords,
  showTranscript,
} from "./transcript.js";
import { missedWords, openWordForm, resetWordForm } from "./word-form.js";

const RATES = [1, 1.25, 0.75];

// What is seen in each phase of a part. #media is always there: a video may not be hidden while it plays.
const SEEN = {
  loading: ["head", "loading"],
  listen: ["head", "bars", "lost", "controls", "done"],
  repair: ["repair"],
  text: ["head", "textbox", "controls", "done"],
  result: ["result"],
};

let lesson;
let player = null;
let recording = null; // The address of the audio, unless the lesson is a video.
let partStart = 0;
let phase = "loading";
let rate = 1;
let tapeMovedAt = 0;
let wasPlaying = false;

let cues = []; // The timed sentences of the whole lesson. Null while they are being loaded.
let slices = null; // The pieces of this part, once its length is known.
let gaps = { first: new Set(), open: new Set(), round: 1 }; // Places in `slices`.
let queue = []; // The gaps that are being repaired.
let level = 0;
let piece = null; // { from, to, loop }: what is played now, if not the whole part.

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
  recording = null;
  partStart = store.state.prog[lesson.id]?.at ?? 0;
  cues = [];
  slices = null;
  piece = null;
  gaps = { first: new Set(), open: new Set(), round: 1 };
  setRate(1);
  resetWordForm();
  clearTranscript();
  $("#media").replaceChildren();
  $("#title").textContent = lesson.title;
  $("#where").textContent = lesson.stage;
  $("#src").textContent = "";
  note(store.canSave ? "" : "Saved progress could not be read. It is left as it was, and nothing new is saved.");
  showTab("lesson");
  show("loading");

  try {
    const loaded = await loadPlayer(newLesson);
    if (lesson !== newLesson) return;
    player = loaded;
    show("listen");
  } catch (error) {
    if (lesson !== newLesson) return;
    $("#media").replaceChildren();
    $("#loading").hidden = true;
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
  $("#src").textContent = PODCASTS[wanted.podcast].source;
  if (episode.subtitles) loadCues(wanted, episode.subtitles);
  else showTranscript(episode.transcript, saveWord);
  recording = episode.audio;
  return audioPlayer(recording, partStart);
}

/** Without its text a lesson can still be heard. */
async function loadCues(wanted, url) {
  cues = null;
  let loaded = [];
  try {
    loaded = await subtitles(url);
  } catch {
    if (lesson === wanted) note("The text could not be loaded. You can still listen.");
  }
  if (lesson === wanted) cues = loaded;
}

function show(newPhase) {
  phase = newPhase;
  const all = new Set(Object.values(SEEN).flat());
  for (const id of all) $(`#${id}`).hidden = !SEEN[phase].includes(id);
  $("#mascot").replaceChildren(penguin(phase === "text" ? "read" : "listen"));
  if (!$("#lesson").hidden) setScreen(phase);
  drawDone();
  scrollTo(0, 0);
}

// Listening

function drawBars() {
  const longest = Math.max(...slices.map(({ start, end }) => end - start));
  $("#bars").classList.toggle("many", slices.length > 26);
  $("#bars").style.setProperty("--rows", Math.ceil(slices.length / 2));
  $("#bars").replaceChildren(
    ...slices.map(({ start, end }) => {
      const bar = element("span", null, { className: "bar" });
      bar.style.width = `${25 + (70 * (end - start)) / longest}%`;
      return bar;
    }),
  );
  markBars(-1);
}

function markBars(now) {
  [...$("#bars").children].forEach((bar, i) => {
    bar.classList.toggle("now", i === now);
    bar.classList.toggle("heard", i < now);
    bar.classList.toggle("gap", gaps.open.has(i));
  });
}

$("#bars").onclick = ({ target }) => {
  const place = [...$("#bars").children].indexOf(target);
  if (place >= 0) player.seek(Math.max(partStart, slices[place].start));
};

$("#lost").onclick = () => {
  if (!slices) return;
  const place = gapAt(slices, player.time());
  gaps.open.add(place);
  if (gaps.round === 1) gaps.first.add(place);
  navigator.vibrate?.(30);
  drawDone();
};

function drawDone() {
  const count = gaps.open.size;
  const fix = count === 1 ? "Fix 1 gap" : `Fix ${count} gaps`;
  $("#done").textContent = phase === "text" ? "Close the text" : count ? fix : "I followed all of it";
}

$("#done").onclick = () => {
  if (phase === "text") showResult();
  else finishListening();
};

function finishListening() {
  player.pause();
  if (gaps.open.size) startRepair();
  else showResult();
}

// Repairing

function startRepair() {
  queue = [...gaps.open].sort((a, b) => a - b);
  show("repair");
  openGap();
}

const gapSlice = () => slices[queue[0]];

function openGap() {
  level = 0;
  piece = null;
  const { start, end, text } = gapSlice();
  $("#gapname").textContent = queue.length === 1 ? "Last gap" : `${queue.length} gaps to go`;
  $("#gaphint").textContent = text
    ? ""
    : hasTranscript()
      ? "This text has no times. Listen again, then find it in the text below."
      : "Listen again, then slower, until you hear every word.";
  $("#levels").hidden = !text;
  $("#textbox").hidden = Boolean(text) || !hasTranscript();
  if (text) drawLevel();
  else $("#stage").replaceChildren(element("p", `${timeText(start)} to ${timeText(end)}`, { className: "span" }));
  $("#gapname").focus({ preventScroll: true });
  scrollTo(0, 0);
}

function drawLevel() {
  // Without pinyin there is no melody to show either.
  if (!window.pinyinPro) level = 2;
  $("#stage").replaceChildren(drawSentence(gapSlice().text, level, (word) => saveWord(word, gapSlice())));
  $("#gaphint").textContent = [
    "Try it with the melody alone first.",
    "Say it along with the speaker.",
    "Tap a word to save it.",
  ][level];
  $("#levels").replaceChildren(
    ...LEVELS.map((name, i) => {
      const button = element("button", name, {
        onclick: () => {
          level = i;
          drawLevel();
        },
      });
      button.setAttribute("aria-pressed", i === level);
      return button;
    }),
  );
}

function playGap(speed) {
  const { start, end } = gapSlice();
  setRate(speed);
  playPiece({ from: start, to: end });
}

$("#hearagain").onclick = () => playGap(1);
$("#slower").onclick = () => playGap(0.75);
$("#closegap").onclick = () => {
  leavePiece();
  show("listen");
};

$("#mended").onclick = () => {
  gaps.open.delete(queue[0]);
  nextGap();
};

$("#notyet").onclick = () => {
  keepSentence(gapSlice());
  nextGap();
};

function nextGap() {
  leavePiece();
  queue.shift();
  if (queue.length) openGap();
  else showResult();
}

/** A sentence that is still hard comes back among the words, in the voice of the speaker. */
function keepSentence({ start, end, text }) {
  const { words } = store.state;
  if (!text || !recording || isSaved(words, text)) return;
  const pinyin = readWords(text)
    .filter(({ segment }) => isChinese(segment))
    .map((word) => word.pinyin)
    .join(" ");
  const clip = { url: recording, from: start, to: end };
  words.push({ w: text, p: pinyin, m: "", s: "", box: 0, due: dateText(new Date(), 1), clip });
  save();
  drawDueCount();
}

// What came of it

function showResult() {
  leavePiece();
  const { first, open } = gaps;
  const better = open.size < first.size || open.size === 0;
  $("#gaptext").textContent = gapText(first.size, open.size);
  $("#cheer").replaceChildren(penguin(better ? "happy" : "rest"));
  const total = slices?.length ?? 0;
  $("#compare").replaceChildren(
    ...(first.size || open.size ? [column("First", first, total), column("Now", open, total)] : []),
  );
  const kept = [...open].some((place) => slices[place].text);
  $("#advice").textContent = open.size
    ? kept
      ? "What is still open comes back tomorrow among your words, in the speaker's voice."
      : "Listen once more, or take this part again in 2 days."
    : first.size
      ? "Listen once more without stopping, to hear it whole."
      : "Tell it aloud in a minute, then go on.";
  $("#read").hidden = !hasTranscript() && !cues?.length;
  show("result");
  $("#gaptext").focus({ preventScroll: true });
}

function column(name, lost, total) {
  const node = element("div");
  node.append(element("h3", `${name}: ${total - lost.size} of ${total}`));
  const bars = element("div", null, { className: slices.length > 26 ? "column many" : "column" });
  bars.append(
    ...slices.map((_, i) => element("span", null, { className: lost.has(i) ? "bar gap" : "bar" })),
  );
  node.append(bars);
  return node;
}

$("#again").onclick = () => {
  gaps.round++;
  setRate(1);
  player.seek(partStart);
  show("listen");
  play();
};

$("#read").onclick = () => {
  if (cues?.length) {
    showTranscript(slices, saveWord, (line) => {
      const same = piece?.from === line.start;
      if (same) leavePiece();
      else playPiece({ from: line.start, to: line.end, loop: true });
    });
  }
  show("text");
};

$("#finish").onsubmit = (event) => {
  event.preventDefault();
  const result = event.submitter?.value ?? "ok";
  const duration = player?.duration() ?? 0;
  if (result === "ok" && !duration) {
    note("Play the lesson first, so the app knows how long it is.");
    return;
  }
  const { prog, log } = store.state;
  prog[lesson.id] = lesson.audio
    ? gradeFresh(lesson, prog[lesson.id], result, duration)
    : gradePart(prog[lesson.id], result, duration);
  if (result !== "skip") {
    const { first, open } = gaps;
    log.push({ d: dateText(new Date()), t: lesson.title, ...missedWords(), r: result, g: first.size, o: open.size });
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

/** Opens the form for a word, with the sound of its sentence if that is known. */
function saveWord(word, line) {
  const place = line?.end ? line : phase === "repair" ? gapSlice() : null;
  const clip = recording && place ? { url: recording, from: place.start, to: place.end } : undefined;
  openWordForm({ ...word, clip });
}
$("#addword").onclick = () => saveWord();

// Playing

function setRate(newRate) {
  rate = newRate;
  player?.setRate(rate);
  $("#speed").textContent = `${rate}×`;
  $("#speed").setAttribute("aria-label", `Speed ${rate}×`);
}
$("#speed").onclick = () => setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length]);

function playPiece(newPiece) {
  piece = newPiece;
  player.seek(piece.from);
  play();
}

/** Stops a piece. The part goes on from where the piece was. */
function leavePiece() {
  if (piece || phase === "repair") player?.pause();
  piece = null;
  setRate(1);
}

function play() {
  if (!player) return;
  const started = player;
  const time = started.time();
  started.setRate(rate);
  started.play();
  // Phones may refuse to start a video from a button outside it.
  setTimeout(() => {
    if (player === started && !started.isPlaying() && Math.abs(started.time() - time) < 0.1 && !piece) {
      note(
        started.isVideo
          ? "If nothing plays, tap the video itself once."
          : "Nothing is playing yet. Check the connection, then press Play again.",
      );
    }
  }, 4000);
}

$("#play").onclick = () => {
  if (player?.isPlaying()) player.pause();
  else play();
};
$("#back").onclick = () => {
  piece = null;
  player?.seek(Math.max(0, player.time() - 5));
};

$("#tape").oninput = ({ target }) => {
  tapeMovedAt = Date.now();
  piece = null;
  player?.seek(Number(target.value));
};

function drawTape(time, end) {
  const tape = $("#tape");
  tape.min = partStart;
  tape.max = end;
  // A video goes on giving its old time for a moment after the tape was moved.
  if (Date.now() - tapeMovedAt > 1000) tape.value = time;
  tape.style.setProperty("--at", Math.min(1, Math.max(0, (tape.value - partStart) / (end - partStart))));
  tape.setAttribute("aria-valuetext", `${timeText(tape.value)} of ${timeText(end)}`);
}

function tick() {
  const playing = Boolean(player?.isPlaying());
  const playText = playing ? "Pause" : "Play";
  if ($("#play").textContent !== playText) $("#play").textContent = playText;
  $("#lesson").classList.toggle("playing", playing);
  const duration = player?.duration();
  if (!duration || cues === null) return;

  const time = player.time();
  const end = partEnd(partStart, duration);
  if (!slices) {
    slices = slicesOf(cues, partStart, end);
    drawBars();
  }
  drawTape(time, end);
  const { number, count } = partNumber(partStart, duration);
  const where = count > 1 ? `Part ${number} of ${count}` : lesson.stage;
  if ($("#where").textContent !== where) $("#where").textContent = where;
  if (phase === "listen") markBars(slices.findLastIndex(({ start }) => start <= time));
  if (phase === "text") markSentences(cueAt(slices, time), slices.findIndex(({ start }) => start === piece?.from));

  const ended = wasPlaying && time >= end - 0.25;
  if (piece && (time >= piece.to || ended)) {
    if (piece.loop) {
      player.seek(piece.from);
      if (!playing) play();
    } else {
      player.pause();
      piece = null;
    }
  } else if (ended && !piece) {
    player.pause();
    player.seek(partStart);
    if (phase === "listen") finishListening();
    else note("End of this part.");
  }
  wasPlaying = playing;
}
setInterval(tick, 200);

onTab((name) => {
  if (name === "lesson") setScreen(phase);
  else player?.pause();
});
