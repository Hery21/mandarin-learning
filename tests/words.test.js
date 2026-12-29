import assert from "node:assert/strict";
import { test } from "node:test";
import { changeWord, isSaved } from "../src/core/words.js";

const late = { w: "迟到", p: "chí dào", m: "be late", s: "", box: 3, due: "2027-01-04" };
const jam = { w: "堵车", p: "dǔ chē", m: "traffic jam", s: "", box: 0, due: "2026-12-30" };

test("a word is saved once, but may keep its own name while it is changed", () => {
  assert.equal(isSaved([late, jam], "迟到"), true);
  assert.equal(isSaved([late, jam], "准时"), false);
  assert.equal(isSaved([late, jam], "迟到", late), false);
  assert.equal(isSaved([late, jam], "堵车", late), true);
});

test("changing a word keeps its place and its review", () => {
  const changed = changeWord([late, jam], late, { w: "迟到", p: "chí dào", m: "to be late", s: "他迟到了。" });
  assert.deepEqual(changed, [{ ...late, m: "to be late", s: "他迟到了。" }, jam]);
});
