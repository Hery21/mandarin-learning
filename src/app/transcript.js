import { keepTogether, timeText } from "../core/text.js";
import { $, element, note } from "./dom.js";
import { isChinese, readWords } from "./reading.js";

export function clearTranscript() {
  $("#text").replaceChildren();
}

export function hasTranscript() {
  return $("#text").childElementCount > 0;
}

/**
 * Shows Chinese text with pinyin above it. Each word is a button that calls `onWord` with { w, p, s } and its line.
 * A line is text, or { start, text }: then its time is a button that calls `onTime` with it.
 */
export function showTranscript(lines, onWord, onTime) {
  if (!window.pinyinPro) note("Pinyin could not be loaded. Characters still work.");
  $("#texthint").textContent = onTime ? "Tap a word to save it, or a time to loop it." : "Tap a word to save it.";
  $("#text").classList.toggle("timed", Boolean(onTime));
  $("#text").replaceChildren(
    ...lines.map((line) => {
      const paragraph = element("p");
      for (const group of keepTogether(readWords(line.text ?? line))) {
        const nodes = group.map(({ segment, sentence, pinyin }) =>
          isChinese(segment)
            ? wordButton(segment, pinyin, () => onWord({ w: segment, p: pinyin, s: sentence }, line))
            : segment,
        );
        if (nodes.length === 1) paragraph.append(...nodes);
        else {
          const together = element("span", null, { className: "together" });
          together.append(...nodes);
          paragraph.append(together);
        }
      }
      if (!onTime) return paragraph;
      const row = element("div", null, { className: "cue" });
      const time = element("button", timeText(line.start), { className: "time", type: "button", lang: "en" });
      time.onclick = () => onTime(line);
      time.setAttribute("aria-label", `Loop the sentence at ${timeText(line.start)}`);
      row.append(time, paragraph);
      return row;
    }),
  );
}

/** Marks the sentences, by their place in the lines, that is heard and that is looped. -1 is none. */
export function markSentences(heard, looped) {
  [...$("#text.timed")?.children ?? []].forEach((row, i) => {
    row.classList.toggle("heard", i === heard);
    row.firstChild.setAttribute("aria-pressed", i === looped);
  });
}

function wordButton(word, pinyin, onclick) {
  const ruby = element("ruby", word);
  ruby.append(element("rt", pinyin));
  const button = element("button", null, {
    className: "w",
    type: "button",
    onclick,
  });
  button.append(ruby);
  return button;
}

$("#py").onclick = (event) => {
  const hidden = $("#text").classList.toggle("nopy");
  event.currentTarget.textContent = hidden ? "Show pinyin" : "Hide pinyin";
};
