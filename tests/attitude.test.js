import assert from "node:assert/strict";
import { test } from "node:test";
import { attitudeIn, carriesAttitude } from "../src/core/attitude.js";

const line = (...words) => ({ words: words.map((word) => [word, ""]) });

test("the small words of a clip are listed once, with their meaning", () => {
  const found = attitudeIn([line("其实，", "我", "不", "至于"), line("其实", "反正")]);
  assert.deepEqual(found.map(({ word }) => word), ["其实", "反正", "不至于"]);
  assert.ok(found.every(({ pinyin, meaning }) => pinyin && meaning));
  assert.deepEqual(attitudeIn([line("我们", "吃饭")]), []);
});

test("such a word is known also with punctuation on it", () => {
  assert.ok(carriesAttitude("毕竟，"));
  assert.ok(!carriesAttitude("吃饭。"));
});
