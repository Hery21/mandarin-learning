import assert from "node:assert/strict";
import { test } from "node:test";
import { gapAt, gapText, slicesOf } from "../src/core/gaps.js";

const cues = [
  { start: 0, end: 6, text: "一" },
  { start: 6, end: 9, text: "二" },
  { start: 12, end: 20, text: "三" },
  { start: 299, end: 304, text: "四" },
];

test("a part with timed text is cut into its sentences", () => {
  assert.deepEqual(slicesOf(cues, 0, 300), cues);
  assert.deepEqual(slicesOf(cues, 6, 20), [cues[1], cues[2]]);
});

test("a part without it is cut into pieces of 8 seconds", () => {
  assert.deepEqual(slicesOf([], 300, 320), [
    { start: 300, end: 308 },
    { start: 308, end: 316 },
    { start: 316, end: 320 },
  ]);
});

test("a very short last piece belongs to the one before it", () => {
  assert.deepEqual(slicesOf([], 0, 18), [
    { start: 0, end: 8 },
    { start: 8, end: 18 },
  ]);
});

test("pressing takes a moment, so what was lost may be the sentence before", () => {
  assert.equal(gapAt(cues, 0.4), 0);
  assert.equal(gapAt(cues, 6.5), 0);
  assert.equal(gapAt(cues, 8), 1);
  assert.equal(gapAt(cues, 11), 1); // In the silence after it.
  assert.equal(gapAt(cues, 15), 2);
});

test("what is said about the gaps at the end", () => {
  assert.equal(gapText(0, 0), "You followed all of it");
  assert.equal(gapText(1, 0), "You closed your gap");
  assert.equal(gapText(5, 0), "You closed all 5 gaps");
  assert.equal(gapText(5, 1), "You closed 4 of 5 gaps");
  assert.equal(gapText(2, 2), "2 gaps are still open");
  assert.equal(gapText(0, 1), "1 gap is still open");
});
