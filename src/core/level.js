import { dateText } from "./schedule.js";

const RECENT_PARTS = 5;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * The level check: real clips, from easy to native speed. Each is heard once. The last has no known text, so there the
 * learner says how much it was. `podcast` is a name in PODCASTS, `episode` a number in the title.
 */
export const CHECK = [
  {
    name: "Everyday talk",
    podcast: "teatime",
    episode: 100,
    from: 64.9,
    to: 85.2,
    questions: [
      { ask: "Where is the speaker?", options: ["At home", "In a shopping mall", "On a train", "At a university"], right: 1 },
      {
        ask: "What do listeners write to him?",
        options: ["That he speaks too fast", "That they want to visit him", "That the podcast helps them", "That it is too long"],
        right: 2,
      },
    ],
  },
  {
    name: "A story",
    podcast: "teatime",
    episode: 101,
    from: 312.4,
    to: 341.6,
    questions: [
      { ask: "What did the father do?", options: ["He was a farmer", "He was a teacher", "He sold rice", "He was a doctor"], right: 0 },
      {
        ask: "Why did the family not eat rice?",
        options: ["They did not like it", "They sold it all", "The harvest was bad", "It was too expensive"],
        right: 3,
      },
    ],
  },
  {
    name: "A harder topic",
    podcast: "teatime",
    episode: 100,
    from: 1018.3,
    to: 1063.4,
    questions: [
      {
        ask: "Why do these parents give their children phones?",
        options: [
          "The school asks for it",
          "To call them after school",
          "They have no time to play with them",
          "All the other children have one",
        ],
        right: 2,
      },
      {
        ask: "What do these children rarely do?",
        options: ["Their homework", "Play with other children", "Watch short videos", "Talk to their teachers"],
        right: 1,
      },
    ],
  },
  {
    name: "The same speaker, faster",
    podcast: "teatime",
    episode: 99,
    from: 1067.8,
    to: 1115,
    rate: 1.5,
    questions: [
      {
        ask: "Why does China not have enough people, he says?",
        options: ["Fewer children are born", "Many move abroad", "Many live in the countryside", "People stop working early"],
        right: 0,
      },
      {
        ask: "How many Chinese people may there be in 2100?",
        options: ["1.4 billion", "1 billion", "60 million", "600 million"],
        right: 3,
      },
    ],
  },
  { name: "Friends at native speed", podcast: "dashu", episode: 223, from: 600, to: 635 },
];

export const NATIVE_ANSWERS = ["Almost nothing", "Some words", "The main idea", "Almost everything"];

/**
 * Where to start, from the right answers for each clip and the place in NATIVE_ANSWERS. A rule of thumb: the clip that
 * was not followed whole says the stage, and whether words or speed are in the way.
 */
export function judge([talk, story, topic, fast], native) {
  if (talk < 2 || story < 2) return { start: 0, limit: "words" };
  if (topic < 2) return { start: 1, limit: "words" };
  if (fast < 2) return { start: 2, limit: "speed" };
  return { start: 3, limit: native < 2 ? "speed" : "none" };
}

/** The lessons from stage `start` on, and then the ones before it. */
export function fromStage(lessons, stages, start = 0) {
  const isBefore = ({ stage }) => stages.indexOf(stage) < start;
  return [...lessons.filter((lesson) => !isBefore(lesson)), ...lessons.filter(isBefore)];
}

/** How much of a finished part was understood at the first listening, in percent. Null if it was not measured. */
export function understood({ g, s }) {
  return s > 0 ? Math.round((1 - g / s) * 100) : null;
}

/** The same for the last parts together. */
export function understanding(log) {
  const scores = log.map(understood).filter((score) => score !== null);
  const recent = scores.slice(-RECENT_PARTS);
  return recent.length ? Math.round(recent.reduce((sum, score) => sum + score, 0) / recent.length) : null;
}

/** What that says about the level. The limits are a rule of thumb. */
export function fitText(percent) {
  if (percent >= 95) return "That is easy for you. Try the next stage.";
  if (percent >= 70) return "That is the right level: mostly clear, with something to learn.";
  return "That is hard. An easier stage will teach you more.";
}

/** Days in a row with a finished part, up to today, or up to yesterday if today has none yet. */
export function streak(log, now = new Date()) {
  const days = new Set(log.map(({ d }) => d));
  let back = days.has(dateText(now)) ? 0 : 1;
  const first = back;
  while (days.has(dateText(now, -back))) back++;
  return back - first;
}

/** The last 7 days: { date, day, done }. */
export function weekOf(log, now = new Date()) {
  const days = new Set(log.map(({ d }) => d));
  return Array.from({ length: 7 }, (_, i) => {
    const date = dateText(now, i - 6);
    const day = DAYS[new Date(now.getFullYear(), now.getMonth(), now.getDate() + i - 6).getDay()];
    return { date, day, done: days.has(date) };
  });
}
