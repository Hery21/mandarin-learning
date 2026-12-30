import assert from "node:assert/strict";
import { test } from "node:test";
import {
  answer,
  clipEnd,
  cutClips,
  easyToday,
  emptyWatch,
  ownShow,
  parseWatch,
  pickClip,
  SHOWS,
  today,
} from "../src/core/clips.js";
import { RECORDINGS } from "../src/watch/recordings.js";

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
  for (const { id, name, videos, recording } of SHOWS) {
    assert.ok(id && name && videos.length);
    for (const video of videos) assert.ok(recording ? RECORDINGS[video] || /^teatime-\d+$/.test(video) : /^[\w-]{11}$/.test(video), video);
  }
});

test("shows with pinyin in the picture come first", () => {
  const marks = SHOWS.map(({ pinyin }) => pinyin);
  assert.ok(marks.every((mark) => typeof mark === "boolean"));
  assert.deepEqual(marks, [...marks].sort((a, b) => b - a));
  assert.ok(marks[0]);
});

test("a recording starts at its first clip, and goes by its own clips", () => {
  const show = SHOWS.find(({ id }) => id === "dashu");
  const first = pickClip(emptyWatch(), show, now);
  assert.equal(first.from, show.starts[first.video]);
  const { clips } = RECORDINGS[first.video];
  assert.equal(first.from, clips[0].from);
  const state = answer(emptyWatch(), { ...first, to: clips[0].to }, 1, clips.at(-1).to, now);
  assert.equal(pickClip(state, show, now).from, clips[1].from);
});

test("the clips of a recording follow each other, with their lines in them", () => {
  for (const { url, clips } of Object.values(RECORDINGS)) {
    assert.match(url, /^https:/);
    clips.forEach(({ from, to, lines }, i) => {
      assert.ok(to - from > 15 && to - from < 45 && lines.length > 3);
      if (i) assert.equal(from, clips[i - 1].to);
      for (const { at, words } of lines) {
        assert.ok(at >= from - 0.1 && at < to);
        assert.ok(words.length && words.every(([text, pinyin]) => text && typeof pinyin === "string"));
      }
    });
  }
});

test("timed sentences are cut into clips of about half a minute, without a gap", () => {
  const cues = Array.from({ length: 11 }, (_, i) => ({ start: i * 6 + 1, end: i * 6 + 6, text: `${i}` }));
  const clips = cutClips(cues);
  assert.deepEqual(clips.map(({ from, to }) => [from, to]), [[1, 31], [31, 66]]);
  assert.deepEqual(clips[1].cues.map(({ text }) => text), ["5", "6", "7", "8", "9", "10"]);
  assert.deepEqual(cutClips([]), []);
});

test("videos of one's own make a show, and are remembered", () => {
  const own = [{ v: "aaaaaaaaaaa", t: "A" }];
  assert.deepEqual(ownShow(own).videos, ["aaaaaaaaaaa"]);
  const state = { ...emptyWatch(), own };
  assert.deepEqual(parseWatch(JSON.stringify(state)), state);
  assert.deepEqual(parseWatch(JSON.stringify({ ...state, own: [{ v: "bad", t: 1 }, null] })).own, []);
  assert.deepEqual(parseWatch('{"show":null,"at":{},"hard":[],"days":{}}'), emptyWatch());
});

test("clips that were followed at once are kept for the day, to hear faster", () => {
  const clip = (from) => ({ video: "a", from, to: from + 30 });
  let state = answer(emptyWatch(), clip(0), 1, 100, now);
  state = answer(state, clip(30), 2, 100, now);
  state = answer(state, { ...clip(0), again: true }, 1, 100, now);
  assert.deepEqual(easyToday(state, show, now), [clip(0)]);
  assert.deepEqual(easyToday(state, { videos: ["b"] }, now), []);
  assert.deepEqual(easyToday(state, show, tomorrow), []);
  assert.deepEqual(parseWatch(JSON.stringify(state)), state);
});
