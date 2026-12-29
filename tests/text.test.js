import assert from "node:assert/strict";
import { test } from "node:test";
import { advice, isEpisode, keepTogether, secureURL, shortDate, splitSentences, timeText, tones } from "../src/core/text.js";

test("times are minutes and seconds", () => {
  assert.equal(timeText(0), "0:00");
  assert.equal(timeText(65.9), "1:05");
  assert.equal(timeText(2600), "43:20");
});

test("an episode is found by its whole number, however the title is written", () => {
  assert.equal(isEpisode("第88集: 中国学生为什么出国留学?", 88), true);
  assert.equal(isEpisode("Chinese Podcast EP223: Uncle Ben's Trip", 223), true);
  assert.equal(isEpisode("Chinese Podcast EP223: Uncle Ben's Trip", 23), false);
  assert.equal(isEpisode("第94集 : 一起读", 94), true);
  assert.equal(isEpisode("第88集: 中国学生为什么出国留学?", 8), false);
  assert.equal(isEpisode("4 - 中国人准时吗？", 4), true);
  assert.equal(isEpisode("194 共享经济时代", 194), true);
  assert.equal(isEpisode("198：和“手”有关的表达", 198), true);
  assert.equal(isEpisode("42 - 出去吃饭", 4), false);
  assert.equal(isEpisode("中文天天读 4 - 盘子是这样打碎的", 4), false);
});

test("audio is loaded over https", () => {
  assert.equal(secureURL("http://archive.org/a.mp3"), "https://archive.org/a.mp3");
  assert.equal(secureURL("https://archive.org/a.mp3"), "https://archive.org/a.mp3");
});

test("sentences keep their punctuation", () => {
  assert.deepEqual(splitSentences("你好！你准时吗？要看情况"), ["你好！", "你准时吗？", "要看情况"]);
});

test("advice names the bigger problem", () => {
  assert.match(advice([{ n: 5, k: 1 }]), /review them/);
  assert.match(advice([{ n: 1, k: 5 }]), /melody/);
  assert.match(advice([{ n: 2, k: 2 }]), /equal/);
  assert.match(advice([]), /Finish a part/);
});

test("advice looks at the last 10 parts only", () => {
  const old = Array(10).fill({ n: 9, k: 0 });
  const recent = Array(10).fill({ n: 0, k: 1 });
  assert.match(advice([...old, ...recent]), /melody/);
});

test("dates are shown short, and anything else as it is", () => {
  assert.equal(shortDate("2026-12-07"), "7 Dec");
  assert.equal(shortDate("soon"), "soon");
});

test("punctuation stays with its word, so that no line starts with a full stop", () => {
  const groups = (...segments) =>
    keepTogether(segments.map((segment) => ({ segment }))).map((group) => group.map(({ segment }) => segment).join(""));
  assert.deepEqual(groups("路上", "堵车", "了", "。", "”"), ["路上", "堵车", "了。”"]);
  assert.deepEqual(groups("说", "：", "“", "对不起", "，", "我"), ["说：", "“对不起，", "我"]);
  assert.deepEqual(groups("用", " ", "WeChat"), ["用", " ", "WeChat"]);
});

test("the tones of a word are read from its pinyin, 0 for a light one", () => {
  assert.deepEqual(tones("zhǔn shí"), [3, 2]);
  assert.deepEqual(tones("mā má mǎ mà ma"), [1, 2, 3, 4, 0]);
  assert.deepEqual(tones("nǚ ér lǜ"), [3, 2, 4]);
  assert.deepEqual(tones("zhǔnshí"), [3, 2]);
  assert.deepEqual(tones(""), []);
  assert.deepEqual(tones("zhun3 shi2"), []); // Not written with marks: better none than wrong ones.
});
