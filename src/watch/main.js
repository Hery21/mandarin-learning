import { answer, clipEnd, DAILY, emptyWatch, parseWatch, pickClip, SHOWS, today } from "../core/clips.js";
import { $, element, note } from "../app/dom.js";
import { isGone } from "../app/feeds.js";
import { audioPlayer, loadYouTube, youTubePlayer } from "../app/players.js";
import { RECORDINGS } from "./recordings.js";

const KEY = "mandarin-watch";
const RATES = [1, 0.75, 1]; // Of the first, second and third time. Then it goes on in turn.

let state = emptyWatch();
let canSave = true;
let player = null;
let playing = null; // The id of the video in the player.
let clip = null;
let tries = 0;
let running = false; // A clip is being played, and has not come to its end.
let goal = DAILY;

try {
  const saved = localStorage.getItem(KEY);
  if (saved !== null) {
    state = parseWatch(saved) ?? state;
    canSave = parseWatch(saved) !== null; // Keep what cannot be read.
  }
} catch {
  canSave = false;
}

function save() {
  if (!canSave) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    note("Your place could not be saved in this browser.");
  }
}

const show = () => SHOWS.find(({ id }) => id === state.show);

const markOf = ({ pinyin, recording }) => {
  if (!pinyin) return "Chinese text, no pinyin";
  return recording ? "Pinyin when you miss it" : "Pinyin on screen";
};

const STILL = "(prefers-reduced-motion: reduce)";

/** Changes the page with the browser's own transition, where it has one. */
function change(update) {
  if (document.startViewTransition && !matchMedia(STILL).matches) document.startViewTransition(update);
  else update();
}

/** The clip as it is in a recording, with its lines. Undefined for a video. */
const written = () => RECORDINGS[clip?.video]?.clips.find(({ from }) => from === clip.from);

/** Lines with pinyin above each word. They are for the slow round, and for looking at after it. */
function showLines(shown) {
  $("#media").hidden = Boolean(written());
  $("#cover").hidden = !written() || shown;
  $("#lines").hidden = !written() || !shown;
  $("#clip").classList.toggle("reading", Boolean(written() && shown));
  if (!shown || !written()) return;
  $("#lines").replaceChildren(
    ...written().lines.map(({ words, sure = true }) => {
      const line = element("li", null, { className: sure ? "" : "unsure" });
      line.append(
        ...words.map(([text, pinyin]) => {
          const ruby = element("ruby", text);
          ruby.append(element("rt", pinyin));
          return ruby;
        }),
      );
      return line;
    }),
  );
}

function markLine(time) {
  const now = written().lines.findLastIndex(({ at }) => at <= time);
  [...$("#lines").children].forEach((line, i) => {
    if (i === now && !line.classList.contains("now")) {
      const top = line.offsetTop - $("#lines").clientHeight * 0.3;
      $("#lines").scrollTo({ top, behavior: matchMedia(STILL).matches ? "auto" : "smooth" });
    }
    line.classList.toggle("now", i === now);
  });
}

function screen(name) {
  for (const id of ["shows", "clip", "done"]) $(`#${id}`).hidden = id !== name;
  document.body.dataset.show = name === "clip" ? state.show : "";
  $("meta[name=theme-color]").content = getComputedStyle(document.body).backgroundColor;
  scrollTo(0, 0);
}

function chooseShow() {
  player?.pause();
  running = false;
  $("#showlist").replaceChildren(...SHOWS.map(showCard));
  change(() => screen("shows"));
}

function showCard(entry) {
  const { id, name, about, sign, poster, recording } = entry;
  const card = element("button", null, {
    onclick: () => {
      state = { ...state, show: id };
      save();
      nextClip();
    },
  });
  card.dataset.show = id;
  const picture = element("span", null, { className: "picture" });
  picture.append(element("b", sign, { lang: "zh" }));
  const src = recording ? "src/watch/penguin-listen.svg" : `https://i.ytimg.com/vi/${poster}.jpg`;
  const image = element("img", null, { alt: "", src });
  image.onerror = () => image.remove(); // The sign below it remains.
  picture.append(image);
  const words = element("span", null, { className: "words" });
  words.append(element("strong", name), element("span", about), element("em", markOf(entry)));
  card.append(picture, words);
  return card;
}

/** What the panel says and offers: "wait", "ready", "playing", "paused", "ask" or "failed". */
function panel(mode, text) {
  $("#panel").dataset.mode = mode;
  if (text) $("#say").textContent = text;
  const label = { ready: "Play", playing: "Pause", paused: "Go on", failed: "Try again" }[mode] ?? "";
  $("#main").setAttribute("aria-label", label);
  $("#main").disabled = mode === "wait";
  $("#main").inert = mode === "ask";
  $("#answers").inert = mode !== "ask";
  $("#mainicon").setAttribute("href", { playing: "#i-pause", failed: "#i-again" }[mode] ?? "#i-play");
  $("#cover").classList.toggle("playing", mode === "playing");
  $("#clip").classList.toggle("asking", mode === "ask");
}

$("#main").onclick = () => {
  const { mode } = $("#panel").dataset;
  if (mode === "ready") play();
  else if (mode === "failed") nextClip();
  else if (mode === "playing") {
    player.pause();
    panel("paused");
  } else if (mode === "paused") {
    player.play();
    panel("playing");
  }
};

/** How far the clip is, on the ring and on the wave. */
function drawTime(share) {
  const part = Math.min(1, Math.max(0, share));
  $("#turn").style.strokeDashoffset = 1 - part;
  [...$("#wave").children].forEach((bar, i, { length }) => bar.classList.toggle("heard", (i + 0.5) / length <= part));
}

function drawWave() {
  $("#wave").replaceChildren(
    ...(written()?.wave ?? []).map((height) => {
      const bar = element("i");
      bar.style.height = `${height}%`;
      return bar;
    }),
  );
}

function drawDots() {
  const { clips } = today(state);
  const done = clips - (goal - DAILY);
  $("#dots").replaceChildren(
    ...Array.from({ length: DAILY }, (_, i) => element("span", null, { className: i < done ? "done" : "" })),
  );
  $("#dots").setAttribute("aria-label", `${done} of ${DAILY} clips`);
}

async function nextClip() {
  if (today(state).clips >= goal) {
    finish();
    return;
  }
  clip = pickClip(state, show());
  if (!clip) {
    note("You have seen all of this show. Choose another.");
    chooseShow();
    return;
  }
  tries = 0;
  if ($("#clip").hidden) change(() => screen("clip"));
  drawDots();
  showLines(false);
  drawWave();
  drawTime(0);
  const recording = RECORDINGS[clip.video];
  $("#credit").textContent = recording ? `大叔中文 Dashu Mandarin, ${recording.title}` : "";
  if (recording && playing !== clip.video) {
    player = audioPlayer(recording.url, clip.from);
    playing = clip.video;
  } else if (playing !== clip.video) {
    panel("wait", "Loading");
    const wanted = clip;
    if (await isGone(clip.video)) {
      const hard = state.hard.filter(({ video }) => video !== wanted.video);
      state = { ...state, at: { ...state.at, [wanted.video]: null }, hard };
      save();
      nextClip();
      return;
    }
    try {
      await loadYouTube();
      if (clip !== wanted) return;
      player = await youTubePlayer(clip.video, clip.from);
      playing = wanted.video;
    } catch {
      panel("failed", "YouTube could not be reached");
      return;
    }
    if (clip !== wanted) return;
  }
  const task = recording ? "What are they saying?" : "Watch: what are they saying?";
  panel("ready", clip.again ? "This was hard yesterday" : task);
}

function play() {
  player.setRate(RATES[tries % RATES.length]);
  player.seek(clip.from);
  player.play();
  started();
  const mine = clip;
  // Phones may refuse to start a video from a button outside it.
  setTimeout(() => {
    if (running && clip === mine && !player.isPlaying() && player.time() <= clip.from + 0.5) {
      $("#say").textContent = written() ? "Not playing. Check the connection." : "Tap the video once to start it";
    }
  }, 3500);
}

function started() {
  tries++;
  running = true;
  const slow = RATES[(tries - 1) % RATES.length] < 1;
  showLines(slow);
  if (written() && !slow) drawWave();
  const first = written() ? "Just listen" : "Just watch";
  panel("playing", tries === 1 ? first : slow ? "Slower" : "Normal speed again");
}

function ask() {
  running = false;
  player.pause();
  drawTime(1);
  $("#no span").textContent = noText();
  panel("ask", "Did you get it?");
}

function noText() {
  if (RATES[tries % RATES.length] >= 1) return written() ? "Again, no text" : "Again";
  return written() ? "Slower, with pinyin" : "Slower";
}

const lengthOf = () => RECORDINGS[clip.video]?.clips.at(-1).to ?? player.duration();

function understood() {
  navigator.vibrate?.(15);
  state = answer(state, { ...clip, to: clipTo() }, tries, lengthOf());
  save();
  nextClip().then(() => {
    // The next clip of the same video follows by itself.
    if (tries === 0 && player && clip && !$("#clip").hidden && playing === clip.video) play();
  });
}

const clipTo = () => clip.to ?? written()?.to ?? clipEnd(clip.from, player.duration());

function finish() {
  player?.pause();
  const { clips, first } = today(state);
  $("#donetext").textContent =
    `You got ${first} of ${clips} clips the first time. ` +
    (first < clips ? "What was hard comes back tomorrow." : "Try a harder show next time.");
  change(() => screen("done"));
}

$("#more").onclick = () => {
  goal += DAILY;
  nextClip();
};
$("#yes").onclick = understood;
$("#no").onclick = play;
$("#change").onclick = chooseShow;
$("#change2").onclick = chooseShow;

setInterval(() => {
  // It can also be started on the video itself.
  if (!running && tries === 0 && clip?.video === playing && player?.isPlaying()) started();
  if (!$("#lines").hidden && player && running) markLine(player.time());
  if (!running || !player?.duration()) return;
  const [time, from, to] = [player.time(), clip.from, clipTo()];
  if (time >= to - 0.2) {
    ask();
    return;
  }
  drawTime((time - from) / (to - from));
  // It can also be paused on the video itself.
  const { mode } = $("#panel").dataset;
  if (mode === "paused" && player.isPlaying()) panel("playing");
}, 150);

while (today(state).clips > goal) goal += DAILY;
if (show()) nextClip();
else chooseShow();
