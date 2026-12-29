import assert from "node:assert/strict";
import { test } from "node:test";
import { CHECK, fitText, fromStage, judge, understanding, understood, weekOf, streak } from "../src/core/level.js";

const entry = (g, s, d = "2026-12-29") => ({ g, s, d });
const now = new Date(2026, 11, 29, 9);

test("how much was understood is the share of pieces without a gap", () => {
  assert.equal(understood(entry(3, 48)), 94);
  assert.equal(understood(entry(0, 10)), 100);
  assert.equal(understood({ n: 1, k: 2 }), null); // Before gaps were counted.
});

test("the level comes from the last 5 parts that have a score", () => {
  assert.equal(understanding([]), null);
  assert.equal(understanding([entry(10, 10), ...Array(5).fill(entry(1, 10)), { n: 1 }]), 90);
});

test("a level is too easy, right, or too hard", () => {
  assert.match(fitText(97), /easy/);
  assert.match(fitText(85), /right/);
  assert.match(fitText(50), /hard/);
});

test("days in a row count until today or yesterday", () => {
  const log = ["2026-12-25", "2026-12-27", "2026-12-28", "2026-12-28"].map((d) => entry(0, 1, d));
  assert.equal(streak(log, now), 2);
  assert.equal(streak([...log, entry(0, 1)], now), 3);
  assert.equal(streak([entry(0, 1, "2026-12-26")], now), 0);
});

test("the last 7 days end today, and know whether something was finished", () => {
  const week = weekOf([entry(0, 1, "2026-12-28")], now);
  assert.equal(week.length, 7);
  assert.deepEqual(week.at(-1), { date: "2026-12-29", day: "Tue", done: false });
  assert.deepEqual(week.at(-2), { date: "2026-12-28", day: "Mon", done: true });
});

test("lessons start at the chosen stage, and the skipped ones come last", () => {
  const lessons = ["A", "A", "B", "C"].map((stage, id) => ({ id, stage }));
  assert.deepEqual(fromStage(lessons, ["A", "B", "C"], 1).map(({ id }) => id), [2, 3, 0, 1]);
  assert.deepEqual(fromStage(lessons, ["A", "B", "C"], undefined), lessons);
});

test("the check has two questions a clip, each with one right answer", () => {
  for (const { questions } of CHECK.filter(({ questions }) => questions)) {
    assert.equal(questions.length, 2);
    for (const { options, right } of questions) assert.ok(options[right]);
  }
});

test("the check suggests where to start, and what is in the way", () => {
  assert.deepEqual(judge([1, 2, 2, 2], 0), { start: 0, limit: "words" });
  assert.deepEqual(judge([2, 2, 1, 0], 0), { start: 1, limit: "words" });
  assert.deepEqual(judge([2, 2, 2, 1], 1), { start: 2, limit: "speed" });
  assert.deepEqual(judge([2, 2, 2, 2], 1), { start: 3, limit: "speed" });
  assert.deepEqual(judge([2, 2, 2, 2], 3), { start: 3, limit: "none" });
});
