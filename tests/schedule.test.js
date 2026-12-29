import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dateText,
  dueText,
  gradePart,
  isDue,
  partEnd,
  partNumber,
  pickLesson,
  reviewWord,
} from "../src/core/schedule.js";

const now = new Date(2026, 11, 31, 23, 30); // New Year's Eve, late: dates must roll over in local time.
const lessons = [{ id: "a" }, { id: "b" }];

test("dates are local and roll over months and years", () => {
  assert.equal(dateText(now), "2026-12-31");
  assert.equal(dateText(now, 2), "2027-01-02");
});

test("a long lesson is split into 5-minute parts", () => {
  assert.equal(partEnd(0, 900), 300);
  assert.equal(partEnd(300, 900), 600);
});

test("a part takes in a short remainder", () => {
  assert.equal(partEnd(0, 419), 419);
  assert.equal(partEnd(0, 420), 300);
});

test("following a part moves on, and finishes at the end", () => {
  assert.deepEqual(gradePart(undefined, "ok", 900, now), { at: 300 });
  assert.deepEqual(gradePart({ at: 600 }, "ok", 900, now), { at: 0, done: true });
});

test("a hard part keeps its place and returns in two days", () => {
  assert.deepEqual(gradePart({ at: 300 }, "hard", 900, now), { at: 300, due: "2027-01-02" });
});

test("skipping finishes a lesson without knowing its length", () => {
  assert.equal(gradePart(undefined, "skip", 0, now).done, true);
});

test("the next lesson is the first unfinished one", () => {
  assert.equal(pickLesson(lessons, {}, now).id, "a");
  assert.equal(pickLesson(lessons, { a: { done: true } }, now).id, "b");
});

test("a repeat that is due comes before new lessons", () => {
  assert.equal(pickLesson(lessons, { b: { due: "2026-12-31" } }, now).id, "b");
});

test("a repeat that is not due yet waits, unless nothing else is left", () => {
  assert.equal(pickLesson(lessons, { a: { due: "2027-01-01" } }, now).id, "b");
  assert.equal(pickLesson(lessons, { a: { due: "2027-01-01" }, b: { done: true } }, now).id, "a");
});

test("there is no next lesson once all are finished", () => {
  assert.equal(pickLesson(lessons, { a: { done: true }, b: { done: true } }, now), undefined);
});

test("known words come back at growing intervals, up to a limit", () => {
  assert.deepEqual(reviewWord({ w: "其实", box: 0 }, true, now), { w: "其实", box: 1, due: "2027-01-02" });
  assert.equal(reviewWord({ box: 5 }, true, now).box, 5);
});

test("a forgotten word starts again tomorrow", () => {
  assert.deepEqual(reviewWord({ box: 4 }, false, now), { box: 0, due: "2027-01-01" });
});

test("a word is due on its day and after", () => {
  assert.equal(isDue({ due: "2026-12-31" }, now), true);
  assert.equal(isDue({ due: "2027-01-01" }, now), false);
});

test("a part knows its number and how many there are", () => {
  assert.deepEqual(partNumber(0, 200), { number: 1, count: 1 });
  assert.deepEqual(partNumber(0, 900), { number: 1, count: 3 });
  assert.deepEqual(partNumber(600, 900), { number: 3, count: 3 });
  assert.deepEqual(partNumber(300, 719), { number: 2, count: 2 });
  assert.deepEqual(partNumber(0, Infinity), { number: 1, count: 1 }); // Streams may not say how long they are.
});

test("a due date is said in words when it is near", () => {
  assert.equal(dueText("2026-12-30", now), "today");
  assert.equal(dueText("2026-12-31", now), "today");
  assert.equal(dueText("2027-01-01", now), "tomorrow");
  assert.equal(dueText("2027-01-04", now), "4 Jan");
});
