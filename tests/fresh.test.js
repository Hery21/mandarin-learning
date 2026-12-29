import assert from "node:assert/strict";
import { test } from "node:test";
import { gradeFresh, startedFresh } from "../src/core/fresh.js";
import { pickLesson } from "../src/core/schedule.js";

const now = new Date(2026, 11, 29);
const twoDaysOn = new Date(2026, 11, 31);
const url = "https://feed.example/1.mp3";
const episode = { id: url, title: "Snow in Harbin", source: "Easy Mandarin News", audio: url, stage: "Fresh episode" };
const plan = [{ id: "4" }];

test("a hard fresh episode comes back when it is due, without its feed", () => {
  const prog = { [url]: gradeFresh(episode, undefined, "hard", 200, now) };
  assert.deepEqual(startedFresh(prog), [episode]);
  assert.equal(pickLesson([...plan, ...startedFresh(prog)], prog, now).id, "4");
  assert.deepEqual(pickLesson([...plan, ...startedFresh(prog)], prog, twoDaysOn), episode);
});

test("a finished fresh episode is gone", () => {
  assert.deepEqual(startedFresh({ [url]: gradeFresh(episode, { at: 0, due: "2026-12-29" }, "ok", 200, now) }), []);
});

test("episodes from before titles were kept can still come back", () => {
  assert.deepEqual(startedFresh({ 4: { at: 300 }, [url]: { at: 0, due: "2026-12-29" } }), [
    { ...episode, title: "Fresh episode", source: "Podcast" },
  ]);
});

test("a fresh episode keeps the address of its subtitles, if that is one", () => {
  const subtitles = "https://feed.example/1.srt";
  const prog = { [url]: gradeFresh({ ...episode, subtitles }, undefined, "hard", 200, now) };
  assert.deepEqual(startedFresh(prog), [{ ...episode, subtitles }]);
  prog[url].subtitles = "javascript:1";
  assert.deepEqual(startedFresh(prog), [episode]);
});
