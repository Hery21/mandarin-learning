import { answer, clipEnd, DAILY, emptyWatch, parseWatch, pickClip, SHOWS, today } from "../core/clips.js";
import { $, element, note } from "../app/dom.js";
import { isGone } from "../app/feeds.js";
import { loadYouTube, youTubePlayer } from "../app/players.js";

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

function screen(name) {
  for (const id of ["shows", "clip", "done"]) $(`#${id}`).hidden = id !== name;
  scrollTo(0, 0);
}

function chooseShow() {
  player?.pause();
  running = false;
  $("#showlist").replaceChildren(
    ...SHOWS.map(({ id, name, about, pinyin }) => {
      const button = element("button", null, {
        onclick: () => {
          state = { ...state, show: id };
          save();
          nextClip();
        },
      });
      const mark = element("em", pinyin ? "Pinyin on screen" : "No pinyin", { className: pinyin ? "yes" : "" });
      button.append(element("strong", name), element("span", about), mark);
      return button;
    }),
  );
  screen("shows");
}

const button = (text, onclick, className = "") => element("button", text, { onclick, className });

function say(text, ...buttons) {
  $("#say").textContent = text;
  $("#actions").replaceChildren(...buttons);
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
  screen("clip");
  drawDots();
  if (playing !== clip.video) {
    say("Loading…");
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
      say("YouTube could not be reached.", button("Try again", nextClip, "main"));
      return;
    }
    if (clip !== wanted) return;
  }
  say(clip.again ? "This one was hard yesterday. Try it again." : "Watch. What are they saying?", button("Play", play, "main"));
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
      $("#say").textContent = "Tap the video once to start it";
    }
  }, 3500);
}

function started() {
  tries++;
  running = true;
  say(
    tries === 1 ? "Just watch" : RATES[(tries - 1) % RATES.length] < 1 ? "Again, slower" : "Again, at normal speed",
    button("Pause", (event) => {
      if (player.isPlaying()) player.pause();
      else player.play();
      event.target.textContent = event.target.textContent === "Pause" ? "Go on" : "Pause";
    }),
  );
}

function ask() {
  running = false;
  player.pause();
  say(
    "Did you get it?",
    button("Yes, next", understood, "main"),
    button(RATES[tries % RATES.length] < 1 ? "No, play it slower" : "No, play it again", play),
  );
}

function understood() {
  state = answer(state, { ...clip, to: clipTo() }, tries, player.duration());
  save();
  nextClip().then(() => {
    // The next clip of the same video follows by itself.
    if (tries === 0 && player && clip && !$("#clip").hidden && playing === clip.video) play();
  });
}

const clipTo = () => clip.to ?? clipEnd(clip.from, player.duration());

function finish() {
  player?.pause();
  const { clips, first } = today(state);
  $("#donetitle").textContent = "Done for today";
  $("#donetext").textContent =
    `You got ${first} of ${clips} clips the first time. ` +
    (first < clips ? "What was hard comes back tomorrow." : "Try a harder show next time.");
  screen("done");
}

$("#more").onclick = () => {
  goal += DAILY;
  nextClip();
};
$("#change").onclick = chooseShow;
$("#change2").onclick = chooseShow;

setInterval(() => {
  // It can also be started on the video itself.
  if (!running && tries === 0 && clip?.video === playing && player?.isPlaying()) started();
  if (running && player?.duration() && player.time() >= clipTo() - 0.2) ask();
}, 150);

while (today(state).clips > goal) goal += DAILY;
if (show()) nextClip();
else chooseShow();
