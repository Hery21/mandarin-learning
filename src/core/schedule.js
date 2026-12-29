import { shortDate } from "./text.js";

const PART_SECONDS = 300;
const SHORT_REMAINDER = 120;
const REVIEW_DAYS = [1, 2, 4, 8, 16, 32];

/** A local date as "YYYY-MM-DD", so that dates compare as text. */
export function dateText(now, daysLater = 0) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysLater);
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Where the part that starts at `start` ends, in seconds. */
export function partEnd(start, duration) {
  return duration - start < PART_SECONDS + SHORT_REMAINDER ? duration : start + PART_SECONDS;
}

/** Which part starts at `start`, and how many the lesson has. */
export function partNumber(start, duration) {
  if (!Number.isFinite(duration)) return { number: 1, count: 1 }; // A stream of unknown length.
  let number = 1;
  let count = 1;
  for (let end = partEnd(0, duration); end < duration; end = partEnd(end, duration)) {
    count++;
    if (end <= start) number++;
  }
  return { number, count };
}

/** A lesson's progress after its present part was "ok", "hard" or "skip". */
export function gradePart(progress, result, duration, now = new Date()) {
  const at = progress?.at ?? 0;
  if (result === "skip") return { at: 0, done: true };
  if (result === "hard") return { at, due: dateText(now, 2) };
  const end = partEnd(at, duration);
  return end >= duration ? { at: 0, done: true } : { at: end };
}

/** What to study next: a repeat that is due, then the first new part, then whatever is left. */
export function pickLesson(lessons, progress, now = new Date()) {
  const open = lessons.filter(({ id }) => !progress[id]?.done);
  return (
    open.find(({ id }) => progress[id]?.due && isDue(progress[id], now)) ??
    open.find(({ id }) => !progress[id]?.due) ??
    open[0]
  );
}

export function reviewWord(word, knewIt, now = new Date()) {
  const box = knewIt ? Math.min(word.box + 1, REVIEW_DAYS.length - 1) : 0;
  return { ...word, box, due: dateText(now, REVIEW_DAYS[box]) };
}

export function isDue({ due }, now = new Date()) {
  return due <= dateText(now);
}

/** When something is due, to follow "due" or "repeat". */
export function dueText(due, now = new Date()) {
  if (isDue({ due }, now)) return "today";
  return due === dateText(now, 1) ? "tomorrow" : shortDate(due);
}
