import { CHECK, judge, NATIVE_ANSWERS } from "../core/level.js";
import { PODCASTS, STAGES } from "../core/lessons.js";
import { dateText } from "../core/schedule.js";
import { $, element, note } from "./dom.js";
import { penguin } from "./drawings.js";
import { findEpisode } from "./feeds.js";
import { playClip, stopClip } from "./players.js";
import { save, store } from "./store.js";
import { onTab, showTab } from "./tabs.js";

let right = []; // The number of right answers for each clip so far.
let run = 0; // Says whether the check was left while a clip was loading.

export function openCheck() {
  right = [];
  run++;
  showTab("check");
  screen("Before you start", "Find your level", [
    "You hear 5 short clips, each harder than the one before. Each plays once, without text.",
    "Then you answer 2 questions about it. If you did not catch something, say so. Guessing makes your level too hard.",
  ]);
  $("#checkbody").replaceChildren(button("Play the first clip", () => play(0), "go"));
  // So that the first clip does not wait for the feed.
  for (const podcast of new Set(CHECK.map((clip) => clip.podcast))) findEpisode(podcast, 100).catch(() => {});
}

function screen(step, title, lines, pose = "listen") {
  $("#checkstep").textContent = step;
  $("#checktitle").textContent = title;
  $("#checktext").replaceChildren(...lines.map((line) => element("span", line)));
  $("#checkmascot").replaceChildren(penguin(pose));
  $("#checkmascot").classList.remove("playing");
  $("#checkbody").replaceChildren();
  $("#checktitle").focus({ preventScroll: true });
  scrollTo(0, 0);
}

const button = (text, onclick, className = "") => element("button", text, { onclick, className });

async function play(place) {
  const mine = run;
  const { name, podcast, episode, from, to, rate } = CHECK[place];
  screen(`Clip ${place + 1} of ${CHECK.length}`, name, ["Loading…"]);
  try {
    const { audio } = await findEpisode(podcast, episode);
    if (mine !== run) return;
    await playClip({ url: audio, from, to, rate }, () => mine === run && ask(place, 0, 0));
    if (mine !== run) return;
    $("#checktext").replaceChildren(element("span", `Just listen. ${PODCASTS[podcast].source}`));
    $("#checkmascot").classList.add("playing");
  } catch {
    if (mine !== run) return;
    screen(`Clip ${place + 1} of ${CHECK.length}`, "This clip could not be played", ["Check the connection."], "rest");
    $("#checkbody").replaceChildren(button("Try again", () => play(place), "go"));
  }
}

function ask(place, number, sum) {
  const { questions } = CHECK[place];
  const step = `Clip ${place + 1} of ${CHECK.length}`;
  if (!questions) {
    screen(step, "How much of that did you follow?", [], "read");
    $("#checkbody").replaceChildren(...NATIVE_ANSWERS.map((text, i) => button(text, () => finish(i))));
    return;
  }
  const { ask: question, options, right: answer } = questions[number];
  screen(`${step}, question ${number + 1} of ${questions.length}`, question, [], "read");
  const choose = (choice) => {
    const total = sum + (choice === answer ? 1 : 0);
    if (number + 1 < questions.length) {
      ask(place, number + 1, total);
      return;
    }
    right.push(total);
    play(place + 1);
  };
  $("#checkbody").replaceChildren(
    ...options.map((text, i) => button(text, () => choose(i))),
    button("I didn't catch it", () => choose(-1), "plain"),
  );
}

function finish(native) {
  const { start, limit } = judge(right, native);
  const sum = right.reduce((total, count) => total + count, 0);
  const of = right.length * 2;
  const level = { d: dateText(new Date()), right: sum, of, start, limit };
  const why = {
    words: "You lost the thread where the words got harder, so new words should help you most.",
    speed: "You followed the slower clips and lost some at speed, so training your ear for speed should help most.",
    none: "You followed all of it, also at native speed.",
  };
  const advice = "This is a suggestion from a short check. You can change it any time under Today.";
  screen(`${sum} of ${of} right`, `Start at ${STAGES[start]}`, [why[limit], advice], "happy");
  const now = store.state.level?.start ?? 0;
  const choose = (stage) => () => {
    store.state.level = { ...level, start: stage };
    save();
    note("");
    showTab("today");
  };
  $("#checkbody").replaceChildren(
    button(`Start at stage ${start + 1}`, choose(start), "go"),
    ...(now === start ? [] : [button(`Stay at stage ${now + 1}`, choose(now))]),
  );
}

$("#leavecheck").onclick = () => showTab("today");

onTab((name) => {
  if (name === "check") return;
  run++;
  stopClip();
});
