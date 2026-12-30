import assert from "node:assert/strict";
import { test } from "node:test";
import { addVideo, ownLesson, videoId } from "../src/core/videos.js";

test("the id of a video is found in every kind of YouTube link", () => {
  for (const link of [
    "https://www.youtube.com/watch?v=FZrLLqBEsoM",
    "https://m.youtube.com/watch?app=desktop&v=FZrLLqBEsoM&t=30s",
    "https://youtu.be/FZrLLqBEsoM?si=abc",
    "youtube.com/shorts/FZrLLqBEsoM",
    "https://www.youtube.com/live/FZrLLqBEsoM",
    "https://www.youtube.com/embed/FZrLLqBEsoM",
    "  看这个 https://youtu.be/FZrLLqBEsoM  ",
  ]) assert.equal(videoId(link), "FZrLLqBEsoM", link);
});

test("anything else is no video", () => {
  for (const text of ["", "海绵宝宝", "https://www.youtube.com/@EasyMandarin", "https://vimeo.com/watch?v=FZrLLqBEsoM", "https://evil.example/youtu.be/x"])
    assert.equal(videoId(text), null, text);
});

test("the newest video comes first, and none is there twice", () => {
  const [a, b] = [{ v: "aaaaaaaaaaa", t: "A" }, { v: "bbbbbbbbbbb", t: "B" }];
  assert.deepEqual(addVideo([a, b], { ...b, t: "B2" }), [{ ...b, t: "B2" }, a]);
  assert.deepEqual(addVideo(undefined, a), [a]);
});

test("a video of one's own opens like a lesson", () => {
  assert.deepEqual(ownLesson({ v: "aaaaaaaaaaa", t: "A" }), {
    id: "aaaaaaaaaaa", stage: "Watch", video: "aaaaaaaaaaa", title: "A", source: "Your video",
  });
});
