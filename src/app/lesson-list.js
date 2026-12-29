import { FRESH_STAGE, startedFresh } from "../core/fresh.js";
import { FRESH_FEEDS, LESSONS, STAGES } from "../core/lessons.js";
import { dueText } from "../core/schedule.js";
import { timeText } from "../core/text.js";
import { $, element } from "./dom.js";
import { episodes } from "./feeds.js";
import { openLesson } from "./lesson.js";
import { store } from "./store.js";
import { onTab } from "./tabs.js";

const FRESH_PER_FEED = 8;

function statusText(lesson) {
  const progress = store.state.prog[lesson.id];
  if (progress?.done) return "Done";
  if (progress?.due) return `Repeat ${dueText(progress.due)}`;
  if (progress?.at) return `From ${timeText(progress.at)}`;
  if (lesson.audio) return lesson.source;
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

function drawStages() {
  $("#stages").replaceChildren(
    ...STAGES.flatMap((stage) => {
      const list = element("ol", null, { className: "list" });
      list.append(...LESSONS.filter((lesson) => lesson.stage === stage).map(listItem));
      return [element("h3", stage), list];
    }),
  );
}

async function freshLessons({ source, url }) {
  const newest = (await episodes(url)).slice(0, FRESH_PER_FEED);
  return newest.map(({ title, audio }) => ({ id: audio, stage: FRESH_STAGE, title, audio, source }));
}

async function drawFresh() {
  const results = await Promise.allSettled(FRESH_FEEDS.map(freshLessons));
  const newest = results.flatMap(({ value }) => value ?? []);
  // Those that were begun come first, also when their feed no longer has them.
  const started = startedFresh(store.state.prog);
  const lessons = [...started, ...newest.filter(({ id }) => !started.some((lesson) => lesson.id === id))];
  $("#fresh").replaceChildren(
    ...(lessons.length ? lessons.map(listItem) : [element("li", "These feeds can't be reached right now.")]),
  );
}

onTab((name) => {
  if (name !== "path") return;
  drawStages();
  drawFresh();
});
