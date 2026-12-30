import { attitudeIn, carriesAttitude } from "../core/attitude.js";
import {
  answer,
  clipEnd,
  DAILY,
  easyToday,
  emptyWatch,
  ownShow,
  parseWatch,
  pickClip,
  SHOWS,
  today,
} from "../core/clips.js";
import { addVideo, videoId } from "../core/videos.js";
import { $, element, note } from "../app/dom.js";
import { isGone, videoTitle } from "../app/feeds.js";
import { audioPlayer, loadYouTube, youTubePlayer } from "../app/players.js";
import { cutPlayer, loadRecording, recording } from "./sources.js";

const KEY = "mandarin-watch";
const RATES = [1, 0.75, 1]; // Of the first, second and third time. Then it goes on in turn.
const FAST = [1.25];

let state = emptyWatch();
let canSave = true;
let player = null;
let playing = null; // The id of the video in the player.
let clip = null;
let tries = 0;
let running = false; // A clip is being played, and has not come to its end.
let goal = DAILY;
let fast = null; // Clips that are being heard again, faster.

const rates = () => (fast ? FAST : RATES);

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

const shows = () => (state.own.length ? [...SHOWS, ownShow(state.own)] : SHOWS);
const show = () => shows().find(({ id }) => id === state.show);

const markOf = ({ id, pinyin, recording: heard }) => {
  if (id === "own") return "Videos you added";
  if (!pinyin) return "No pinyin";
  return heard ? "Pinyin if you need it" : "Pinyin on screen";
};

const STILL = "(prefers-reduced-motion: reduce)";

/** Changes the page with the browser's own transition, where it has one. */
function change(update) {
  if (document.startViewTransition && !matchMedia(STILL).matches) document.startViewTransition(update);
  else update();
}

/** The clip as it is in a recording, with its lines. Undefined for a video. */
const written = () => recording(clip?.video)?.clips.find(({ from }) => from === clip.from);

/** Lines with pinyin above each word. They are for the slow round, and for looking at after it. */
function showLines(shown) {
  $("#media").hidden = Boolean(written());
  $("#wave").hidden = !written() || shown;
  $("#lines").hidden = !written() || !shown;
  $("#clip").classList.toggle("reading", Boolean(written() && shown));
  if (!shown || !written()) return;
  const small = attitudeIn(written().lines).map(({ word, pinyin, meaning }) => {
    const item = element("li", null, { className: "small" });
    item.append(element("b", word), element("span", `${pinyin}: ${meaning}`, { lang: "en" }));
    return item;
  });
  $("#lines").scrollTop = 0;
  $("#lines").replaceChildren(
    ...small,
    ...written().lines.map(({ words, sure = true }) => {
      const line = element("li", null, { className: sure ? "said" : "said unsure" });
      line.append(
        ...words.map(([text, pinyin]) => {
          const ruby = element("ruby", text, { className: carriesAttitude(text) ? "attitude" : "" });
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
  [...$("#lines").querySelectorAll(".said")].forEach((line, i) => {
    if (i === now && !line.classList.contains("now")) {
      const top = line.offsetTop - $("#lines").clientHeight * 0.3;
      $("#lines").scrollTo({ top, behavior: matchMedia(STILL).matches ? "auto" : "smooth" });
    }
    line.classList.toggle("now", i === now);
  });
}

function screen(name) {
  for (const id of ["shows", "clip", "done"]) $(`#${id}`).hidden = id !== name;
  scrollTo(0, 0);
}

function chooseShow() {
  player?.pause();
  running = false;
  fast = null;
  const add = element("button", null, { className: "key", onclick: openOwn });
  add.dataset.show = "add";
  add.append(element("i"), element("strong", "Add a video"), element("span", "From a YouTube link"));
  $("#showlist").replaceChildren(...shows().map(showCard), add);
  change(() => screen("shows"));
}

function showCard(entry) {
  const { id, name } = entry;
  const card = element("button", null, {
    className: id === state.show ? "key pick" : "key",
    onclick: () => {
      state = { ...state, show: id };
      save();
      nextClip();
    },
  });
  card.dataset.show = id;
  card.append(element("i"), element("strong", name), element("span", markOf(entry)));
  return card;
}

/** What the penguin says, and the keys below: "wait", "ready", "playing", "paused", "ask" or "failed". */
function panel(mode, text) {
  $("#clip").dataset.mode = mode;
  if (text) $("#say").textContent = text;
  const label = { ready: "Play", playing: "Pause", paused: "Go on", failed: "Try again" }[mode] ?? "";
  $("#main").setAttribute("aria-label", label);
  $("#main").disabled = mode === "wait";
  $("#controls").hidden = mode === "ask";
  $("#answers").hidden = mode !== "ask";
  $("#mainicon").setAttribute("href", { playing: "#i-pause", failed: "#i-again" }[mode] ?? "#i-play");
}

$("#main").onclick = () => {
  const { mode } = $("#clip").dataset;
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

const BLOCKS = 10;

/** How far the clip is: on the wave, on the blocks, and what is left in seconds. */
function drawTime(share, left) {
  const part = Math.min(1, Math.max(0, share));
  for (const id of ["wave", "blocks"]) {
    [...$(`#${id}`).children].forEach((bar, i, { length }) => bar.classList.toggle("heard", (i + 0.5) / length <= part));
  }
  $("#time").textContent = left === undefined ? "" : `0:${String(Math.max(0, Math.round(left))).padStart(2, "0")}`;
}
$("#blocks").append(...Array.from({ length: BLOCKS }, () => element("i")));

function drawWave() {
  // Where the loudness was not measured, the penguin is on the screen instead.
  $("#wave").classList.toggle("quiet", !written()?.wave);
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
  $("#clip").style.setProperty("--at", Math.min(done, DAILY - 1));
}

async function nextClip() {
  if (fast ? !fast.length : today(state).clips >= goal) {
    finish();
    return;
  }
  clip = fast ? fast[0] : pickClip(state, show());
  if (!clip) {
    note("You have seen all of this show. Choose another.");
    chooseShow();
    return;
  }
  tries = 0;
  if ($("#clip").hidden) change(() => screen("clip"));
  drawDots();
  player?.pause();
  const sound = Boolean(show().recording);
  let heard;
  if (sound) {
    $("#media").hidden = true;
    $("#lines").hidden = true;
    $("#wave").hidden = true;
    $("#credit").textContent = "";
    panel("wait", recording(clip.video) ? "Loading" : "Loading the episode");
    const wanted = clip;
    try {
      heard = await loadRecording(clip.video);
    } catch {
      if (clip === wanted) panel("failed", "This episode could not be loaded");
      return;
    }
    if (clip !== wanted) return;
    // A saved place need not be where a clip begins: take the clip that it is in.
    const found = heard.clips.find(({ to }) => to > clip.from + 0.05) ?? heard.clips.at(-1);
    clip = { ...clip, from: found.from, to: found.to };
  }
  showLines(false);
  drawWave();
  drawTime(0, written() ? written().to - written().from : 30);
  $("#credit").textContent = heard?.credit ?? "";
  if (heard?.exact) {
    player = cutPlayer(heard.exact, clip, $("#media"));
    playing = null;
  } else if (heard && playing !== clip.video) {
    player = audioPlayer(heard.url, clip.from);
    playing = clip.video;
  } else if (!heard && playing !== clip.video) {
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
  const task = heard ? "What are they saying?" : "Watch: what are they saying?";
  panel("ready", fast ? "Now faster" : clip.again ? "This was hard yesterday" : task);
}

function play() {
  player.setRate(rates()[tries % rates().length]);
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
  const rate = rates()[(tries - 1) % rates().length];
  const slow = rate < 1;
  showLines(slow);
  if (written() && !slow) drawWave();
  const first = written() ? "Just listen" : "Just watch";
  const again = slow ? "Slower" : "Normal speed again";
  panel("playing", rate > 1 ? "Faster" : tries === 1 ? first : again);
}

function ask() {
  running = false;
  player.pause();
  drawTime(1, 0);
  $("#no").textContent = noText();
  panel("ask", "Did you get it?");
}

function noText() {
  if (fast) return "Again";
  if (RATES[tries % RATES.length] >= 1) return written() ? "Again, no text" : "Again";
  return written() ? "Slower, with pinyin" : "Slower";
}

const lengthOf = () => recording(clip.video)?.clips.at(-1).to ?? player.duration();

function understood() {
  navigator.vibrate?.(15);
  if (fast) {
    fast.shift();
  } else {
    state = answer(state, { ...clip, to: clipTo() }, tries, lengthOf());
    save();
  }
  nextClip().then(() => {
    // The next clip of the same video follows by itself.
    if (tries === 0 && player && clip && !$("#clip").hidden && $("#clip").dataset.mode === "ready") play();
  });
}

const clipTo = () => clip.to ?? written()?.to ?? clipEnd(clip.from, player.duration());

function finish() {
  player?.pause();
  const { clips, first } = today(state);
  const easy = show() ? easyToday(state, show()) : [];
  // Speed is trained on what was already followed.
  $("#faster").hidden = Boolean(fast) || !easy.length;
  $("#faster").textContent = easy.length === 1 ? "Hear 1 clip faster" : `Hear ${easy.length} clips faster`;
  $("#donetext").textContent = fast
    ? "That was 1.25 times as fast."
    : `You got ${first} of ${clips} clips the first time. ` +
      (first < clips ? "What was hard comes back tomorrow." : "Try a harder show next time.");
  fast = null;
  change(() => screen("done"));
}

$("#faster").onclick = () => {
  fast = easyToday(state, show());
  nextClip();
};
$("#more").onclick = () => {
  goal += DAILY;
  nextClip();
};
function drawOwn() {
  $("#own").replaceChildren(
    ...state.own.map((video) => {
      const item = element("li");
      const remove = element("button", "Remove", { type: "button" });
      remove.onclick = () => {
        state = { ...state, own: state.own.filter(({ v }) => v !== video.v) };
        save();
        drawOwn();
        chooseShow();
      };
      item.append(element("span", video.t), remove);
      return item;
    }),
  );
}

function openOwn() {
  $("#wrong").textContent = "";
  drawOwn();
  $("#add").showModal();
}

$("#addform").onsubmit = async (event) => {
  event.preventDefault();
  const form = event.target;
  const v = videoId(form.elements.link.value);
  if (!v) {
    $("#wrong").textContent = "That is not a YouTube video link. In YouTube, tap Share, then Copy link.";
    return;
  }
  const submit = form.querySelector("[type=submit]");
  submit.disabled = true;
  $("#wrong").textContent = "";
  try {
    const t = await videoTitle(v);
    const at = { ...state.at };
    delete at[v]; // Added again, it starts again.
    state = { ...state, own: addVideo(state.own, { v, t }), at, show: "own" };
    save();
    form.reset();
    $("#add").close();
    chooseShow();
  } catch (error) {
    $("#wrong").textContent = error.message;
  } finally {
    submit.disabled = false;
  }
};
$("#closeadd").onclick = () => $("#add").close();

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
  drawTime((time - from) / (to - from), to - time);
  // It can also be paused on the video itself.
  const { mode } = $("#clip").dataset;
  if (mode === "paused" && player.isPlaying()) panel("playing");
}, 150);

while (today(state).clips > goal) goal += DAILY;
if (show()) nextClip();
else chooseShow();
