import assert from "node:assert/strict";
import { test } from "node:test";
import { answer, clipEnd, emptyWatch, parseWatch, pickClip, SHOWS, today } from "../src/core/clips.js";

const now = new Date(2026, 11, 30, 20);
const tomorrow = new Date(2026, 11, 31, 8);
const show = { id: "s", videos: ["a", "b"] };

test("a clip is half a minute, and takes in a short rest", () => {
  assert.equal(clipEnd(0, 100), 30);
  assert.equal(clipEnd(60, 100), 100);
  assert.equal(clipEnd(0, 25), 25);
});

test("a clip that was understood leads to the next one of the same video", () => {
  let state = emptyWatch();
  assert.deepEqual(pickClip(state, show, now), { video: "a", from: 0 });
  state = answer(state, { video: "a", from: 0, to: 30 }, 1, 100, now);
  assert.deepEqual(pickClip(state, show, now), { video: "a", from: 30 });
  assert.deepEqual(today(state, now), { clips: 1, first: 1 });
});

test("after the last clip comes the next video, and after the last video nothing", () => {
  let state = answer(emptyWatch(), { video: "a", from: 60, to: 100 }, 1, 100, now);
  assert.deepEqual(pickClip(state, show, now), { video: "b", from: 0 });
  state = answer(state, { video: "b", from: 0, to: 30 }, 1, 30, now);
  assert.equal(pickClip(state, show, now), null);
});

test("a clip that took more than one try comes back the next day, once", () => {
  const clip = { video: "a", from: 0, to: 30 };
  let state = answer(emptyWatch(), clip, 3, 100, now);
  assert.deepEqual(today(state, now), { clips: 1, first: 0 });
  assert.deepEqual(pickClip(state, show, now), { video: "a", from: 30 });
  assert.deepEqual(pickClip(state, show, tomorrow), { ...clip, again: true });
  assert.equal(pickClip(state, { id: "t", videos: ["c"] }, tomorrow).video, "c");
  state = answer(state, { ...clip, again: true }, 1, 100, tomorrow);
  assert.deepEqual(pickClip(state, show, tomorrow), { video: "a", from: 30 });
});

test("what was saved is read back, and anything else is refused", () => {
  const state = answer(emptyWatch(), { video: "a", from: 0, to: 30 }, 2, 100, now);
  assert.deepEqual(parseWatch(JSON.stringify(state)), state);
  for (const text of ["", "null", "[]", '{"at":1}']) assert.equal(parseWatch(text), null, text);
});

test("every show has videos of YouTube", () => {
  for (const { id, name, videos } of SHOWS) {
    assert.ok(id && name && videos.length);
    for (const video of videos) assert.match(video, /^[\w-]{11}$/);
  }
});

test("shows with pinyin in the picture come first", () => {
  const marks = SHOWS.map(({ pinyin }) => pinyin);
  assert.ok(marks.every((mark) => typeof mark === "boolean"));
  assert.deepEqual(marks, [...marks].sort((a, b) => b - a));
  assert.ok(marks[0]);
});
