import assert from "node:assert/strict";
import { test } from "node:test";
import { cueAt, cuesBetween, parseSubtitles } from "../src/core/subtitles.js";

const file = "\uFEFF1\r\n00:00:00,000 --> 00:00:06,840\r\n茶歇中文\r\n\r\n2\r\n00:00:08,360 --> 00:01:02,400\r\n朋友们，\r\n你们好。\r\n\r\n3\r\n01:00:00,500 --> 01:00:02,000\r\n再见。";
const cues = parseSubtitles(file);

test("subtitles become sentences with their times in seconds", () => {
  assert.deepEqual(cues, [
    { start: 0, end: 6.84, text: "茶歇中文" },
    { start: 8.36, end: 62.4, text: "朋友们，你们好。" },
    { start: 3600.5, end: 3602, text: "再见。" },
  ]);
});

test("a file that is not subtitles gives none", () => {
  assert.deepEqual(parseSubtitles("<html>Not found</html>"), []);
  assert.deepEqual(parseSubtitles("1\n00:00:05,000 --> 00:00:05,000\n空\n\n2\n00:00:05,000 --> 00:00:06,000\n\n"), []);
});

test("a part has the sentences that are heard in it, also those cut by its ends", () => {
  assert.deepEqual(cuesBetween(cues, 0, 8.36), [cues[0]]);
  assert.deepEqual(cuesBetween(cues, 30, 300), [cues[1]]);
});

test("the sentence at a time, or -1 in a silence", () => {
  assert.equal(cueAt(cues, 8.36), 1);
  assert.equal(cueAt(cues, 7), -1);
});
