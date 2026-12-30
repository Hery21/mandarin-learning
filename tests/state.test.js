import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyState, parseState } from "../src/core/state.js";

const word = { w: "其实", p: "qíshí", m: "actually", s: "", box: 0, due: "2026-12-25" };

test("saved progress survives a round trip", () => {
  const state = { prog: { 4: { at: 0, done: true } }, log: [{ d: "2026-12-24", t: "Meals", n: 1, k: 2, r: "ok" }], words: [word] };
  assert.deepEqual(parseState(JSON.stringify(state)), state);
});

test("a new learner starts with nothing", () => {
  assert.deepEqual(parseState(JSON.stringify(emptyState())), { prog: {}, log: [], words: [] });
});

test("anything that is not our progress is refused", () => {
  const bad = ["", "junk", "null", "[]", "{}", '{"prog":[],"log":[],"words":[]}', '{"prog":{},"log":[],"words":[{}]}', '{"prog":{"4":null},"log":[],"words":[]}', '{"prog":{},"log":[null],"words":[]}'];
  for (const text of bad) assert.equal(parseState(text), null, text);
});

test("unknown fields are left out", () => {
  assert.deepEqual(parseState('{"prog":{},"log":[],"words":[],"extra":1}'), emptyState());
});

test("the result of the level check is kept, and a wrong one is left out", () => {
  const level = { d: "2026-12-29", right: 6, of: 8, start: 2, limit: "speed" };
  assert.deepEqual(parseState(JSON.stringify({ ...emptyState(), level })), { ...emptyState(), level });
  assert.deepEqual(parseState(JSON.stringify({ ...emptyState(), level: { start: "2" } })), emptyState());
});

test("videos of one's own are kept, and wrong ones left out", () => {
  const videos = [{ v: "FZrLLqBEsoM", t: "海绵宝宝" }];
  const read = parseState(JSON.stringify({ ...emptyState(), videos: [...videos, { v: "../x", t: "" }, null] }));
  assert.deepEqual(read, { ...emptyState(), videos });
});
