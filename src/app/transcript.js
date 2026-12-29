import { keepTogether, splitSentences } from "../core/text.js";
import { $, element, note } from "./dom.js";
import { openWordForm } from "./word-form.js";

const segmenter = new Intl.Segmenter("zh", { granularity: "word" });

export function clearTranscript() {
  $("#text").replaceChildren();
}

export function hasTranscript() {
  return $("#text").childElementCount > 0;
}

/** Shows Chinese text with pinyin above it. Each word can be selected to save it. */
export function showTranscript(lines) {
  if (!window.pinyinPro) note("Pinyin could not be loaded. Characters still work.");
  $("#text").replaceChildren(
    ...lines.map((line) => {
      const paragraph = element("p");
      const segments = splitSentences(line).flatMap((sentence) =>
        [...segmenter.segment(sentence)].map(({ segment }) => ({ segment, sentence: sentence.trim() })),
      );
      for (const group of keepTogether(segments)) {
        const nodes = group.map(({ segment, sentence }) =>
          /\p{Script=Han}/u.test(segment) ? wordButton(segment, sentence) : segment,
        );
        if (nodes.length === 1) paragraph.append(...nodes);
        else {
          const together = element("span", null, { className: "together" });
          together.append(...nodes);
          paragraph.append(together);
        }
      }
      return paragraph;
    }),
  );
}

function wordButton(word, sentence) {
  const pinyin = window.pinyinPro?.pinyin(word) ?? "";
  const ruby = element("ruby", word);
  ruby.append(element("rt", pinyin));
  const button = element("button", null, {
    className: "w",
    type: "button",
    onclick: () => openWordForm({ w: word, p: pinyin, s: sentence }),
  });
  button.append(ruby);
  return button;
}

$("#py").onclick = (event) => {
  const hidden = $("#text").classList.toggle("nopy");
  event.currentTarget.textContent = hidden ? "Show pinyin" : "Hide pinyin";
};
