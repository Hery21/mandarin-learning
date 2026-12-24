import assert from "node:assert/strict";
import { test } from "node:test";
import { LESSONS, STAGES } from "../src/core/lessons.js";

test("every lesson has its own id", () => {
  assert.equal(new Set(LESSONS.map(({ id }) => id)).size, LESSONS.length);
});

test("every lesson is a Slow Chinese episode or a YouTube video", () => {
  for (const { episode, video, title } of LESSONS) {
    assert.ok(title);
    assert.notEqual(episode === undefined, video === undefined, title);
    if (video) assert.match(video, /^[\w-]{11}$/, title);
    else assert.ok(Number.isInteger(episode), title);
  }
});

test("lessons follow the order of the stages", () => {
  assert.deepEqual([...new Set(LESSONS.map(({ stage }) => stage))], STAGES);
});
