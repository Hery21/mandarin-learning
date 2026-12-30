import { FRESH_STAGE, startedFresh } from "../core/fresh.js";
import { FRESH_FEEDS, LESSONS, STAGES, WATCH } from "../core/lessons.js";
import { dueText } from "../core/schedule.js";
import { timeText } from "../core/text.js";
import { $, element } from "./dom.js";
import { episodes } from "./feeds.js";
import { openLesson } from "./lesson.js";
import { store } from "./store.js";
import { onTab } from "./tabs.js";

const FRESH_PER_FEED = 5;

function statusText(lesson) {
  const progress = store.state.prog[lesson.id];
  if (progress?.done) return "Done";
  if (progress?.due) return `Repeat ${dueText(progress.due)}`;
  if (progress?.at) return `From ${timeText(progress.at)}`;
  if (lesson.audio) return "";
  if (lesson.pinyin) return "Pinyin on screen";
  return lesson.video ? "Video" : "Audio + text";
}

function listItem(lesson) {
  const button = element("button", null, { onclick: () => openLesson(lesson) });
  button.classList.toggle("done", Boolean(store.state.prog[lesson.id]?.done));
  button.append(element("span", lesson.title), element("span", statusText(lesson)));
  const item = element("li");
  item.append(button);
  return item;
}

function listOf(lessons) {
  const list = element("ol", null, { className: "list" });
  list.append(...lessons.map(listItem));
  return list;
}

function drawStages() {
  $("#watch").replaceChildren(
    ...WATCH.flatMap(({ name, about, videos }) => [
      element("h4", name),
      element("p", about, { className: "mute" }),
      listOf(videos),
    ]),
  );
  $("#stages").replaceChildren(
    ...STAGES.flatMap((stage) => [
      element("h3", stage),
      listOf(LESSONS.filter((lesson) => lesson.stage === stage)),
    ]),
  );
}

async function freshLessons({ source, url }) {
  const newest = (await episodes(url)).slice(0, FRESH_PER_FEED);
  return newest.map(({ title, audio, subtitles }) => ({
    id: audio,
    stage: FRESH_STAGE,
    title,
    audio,
    source,
    subtitles,
  }));
}

async function drawFresh() {
  const results = await Promise.allSettled(FRESH_FEEDS.map(freshLessons));
  // Those that were begun come first, also when their feed no longer has them.
  const started = startedFresh(store.state.prog);
  const isNew = ({ id }) => !started.some((lesson) => lesson.id === id);
  $("#fresh").replaceChildren(
    ...(started.length ? [element("h4", "Started"), listOf(started)] : []),
    ...FRESH_FEEDS.flatMap(({ source, about }, i) => [
      element("h4", source),
      element("p", results[i].value ? about : "This podcast can't be reached right now.", { className: "mute" }),
      listOf((results[i].value ?? []).filter(isNew)),
    ]),
  );
}

onTab((name) => {
  if (name !== "path") return;
  drawStages();
  drawFresh();
});
