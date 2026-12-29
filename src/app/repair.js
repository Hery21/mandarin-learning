import { tones } from "../core/text.js";
import { element } from "./dom.js";
import { toneMark } from "./drawings.js";
import { isChinese, readWords } from "./transcript.js";

export const LEVELS = ["Melody", "Pinyin", "汉字"];

/**
 * A sentence whose syllables stand as high as their tones. `level` says how much of it is shown: only the melody,
 * the pinyin too, or also the characters. Then each word is a button that calls `onWord` with { w, p, s }.
 */
export function drawSentence(text, level, onWord) {
  const words = readWords(text);
  const stage = element("div", null, { className: "sentence" });
  stage.dataset.level = level;
  stage.dataset.size = [...text].length > 24 ? "small" : [...text].length > 10 ? "medium" : "large";
  let place = 0;
  let word = null;
  for (const { segment, sentence, pinyin } of words) {
    if (!isChinese(segment)) {
      // Within the word before it, so that it does not stand alone on a line.
      if (level === 2 && segment.trim()) (word ?? stage).append(element("span", segment, { className: "between" }));
      continue;
    }
    const readings = pinyin.split(" ");
    const syllables = [...segment].map((character, i) => syllable(character, readings[i] ?? "", level, place++));
    word = element(level === 2 ? "button" : "span", null, { className: "word" });
    if (level === 2) word.onclick = () => onWord({ w: segment, p: pinyin, s: sentence });
    word.append(...syllables);
    stage.append(word);
  }
  return stage;
}

function syllable(character, reading, level, place) {
  const [tone = 0] = tones(reading);
  const node = element("span", null, { className: "syllable" });
  node.dataset.tone = tone;
  node.append(
    toneMark(tone, Math.min(place * 0.08, 1.6)),
    element("span", level > 0 ? reading : "", { className: "reading", lang: "zh-Latn" }),
    element("span", level > 1 ? character : "", { className: "character" }),
  );
  return node;
}
