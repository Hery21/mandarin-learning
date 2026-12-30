import { splitSentences } from "../core/text.js";

const segmenter = new Intl.Segmenter("zh", { granularity: "word" });

export const isChinese = (text) => /\p{Script=Han}/u.test(text);

/** The words of a line, with what is between them: { segment, sentence, pinyin }. */
export function readWords(line) {
  return splitSentences(line).flatMap((sentence) => {
    const readings = readSentence(sentence);
    return [...segmenter.segment(sentence)].map(({ segment }) => ({
      segment,
      sentence: sentence.trim(),
      pinyin: readings.splice(0, [...segment].length).join(" "),
    }));
  });
}

/** Pinyin for each character, from the whole sentence: 了 or 还 can only be read right with what is around them. */
function readSentence(sentence) {
  return window.pinyinPro?.pinyin(sentence, { type: "array" }) ?? [];
}
