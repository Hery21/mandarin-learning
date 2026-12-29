import assert from "node:assert/strict";
import { test } from "node:test";
import { LESSONS, placeOf, PODCASTS, STAGES } from "../src/core/lessons.js";

test("every lesson has its own id", () => {
  assert.equal(new Set(LESSONS.map(({ id }) => id)).size, LESSONS.length);
});

test("every lesson is an episode of a podcast in the plan or a YouTube video", () => {
  for (const { podcast, episode, video, title } of LESSONS) {
    assert.ok(title);
    assert.notEqual(episode === undefined, video === undefined, title);
    if (video) assert.match(video, /^[\w-]{11}$/, title);
    else assert.ok(Number.isInteger(episode) && PODCASTS[podcast], title);
  }
});

test("lessons follow the order of the stages", () => {
  assert.deepEqual([...new Set(LESSONS.map(({ stage }) => stage))], STAGES);
});

test("the ids people have progress with stay as they are", () => {
  const ids = LESSONS.map(({ id }) => id);
  for (const id of ["4", "c_Oma7KoqO0", "192", "g_oPAH6U4c4"]) assert.ok(ids.includes(id), id);
  assert.ok(ids.includes("teatime-88"));
});

test("a lesson knows its place in the plan", () => {
  assert.equal(placeOf(LESSONS[1]), "Stage 1 of 4, lesson 2 of 12");
  assert.equal(placeOf({ id: "x", stage: "Fresh episode", source: "Dashu Mandarin" }), "Dashu Mandarin");
});
