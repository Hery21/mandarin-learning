import { dueText, reviewWord } from "../core/schedule.js";
import { clipOf } from "../core/words.js";
import { $, element, note } from "./dom.js";
import { drawDueCount, dueWords } from "./due-count.js";
import { penguin, melody } from "./drawings.js";
import { playClip, stopClip } from "./players.js";
import { save, store } from "./store.js";
import { onTab } from "./tabs.js";
import { editWord } from "./word-form.js";

let card;

function showNextCard(pose = "listen") {
  card = dueWords()[0];
  drawDueCount();
  $("#cardbtns").hidden = !card;
  showAnswer(false);
  $("#card").replaceChildren(
    penguin(card ? pose : "rest"),
    element("p", card ? "Hear it, say the meaning, then check." : "No words to review today. Save some from a lesson."),
  );
  $("#wordhint").textContent = store.state.words.length ? "Tap a word to change or delete it." : "None yet.";
  $("#wordlist").replaceChildren(
    ...store.state.words.map((word) => {
      const { w, p, m, due } = word;
      const button = element("button", null, { onclick: () => editWord(word, () => showNextCard()) });
      const meaning = element("span", sizeOf(w) === "whole" ? "" : `${p} `, { className: "meaning" });
      meaning.append(element("span", m, { className: "mute" }));
      button.append(element("b", w, { lang: "zh" }), meaning, element("span", `Due ${dueText(due)}`));
      const item = element("li");
      item.append(button);
      return item;
    }),
  );
}

function showAnswer(shown) {
  $("#show").hidden = shown;
  $("#knew").hidden = !shown;
  $("#forgot").hidden = !shown;
  if (!shown) return;
  $("#card").replaceChildren(
    element("p", card.w, { className: `word ${sizeOf(card.w)}`, lang: "zh" }),
    element("p", card.p, { className: "pinyin" }),
    card.w.length > 6 ? "" : (melody(card.p) ?? ""),
    element("p", card.m, { className: "answer" }),
    element("p", card.s, { className: "sentence", lang: "zh" }),
  );
}

/** Two characters can be huge, a whole sentence cannot. */
const sizeOf = (text) => (text.length > 6 ? "whole" : text.length > 2 ? "long" : "");

function mark(knewIt) {
  stopClip();
  const { words } = store.state;
  words[words.indexOf(card)] = reviewWord(card, knewIt);
  save();
  showNextCard(knewIt ? "happy" : "listen");
}

function speak(text) {
  const voice = speechSynthesis.getVoices().find(({ lang }) => /^zh[-_]CN/i.test(lang));
  if (!voice) {
    note("This browser has no Mandarin voice. Add Chinese speech in your device's settings, or use Edge on a PC.");
    return;
  }
  speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(text);
  speech.voice = voice;
  speech.lang = voice.lang;
  speechSynthesis.speak(speech);
}

/** The speaker's own voice if the word has it, else the device's. */
$("#hear").onclick = async () => {
  const text = card.s || card.w;
  const clip = clipOf(card);
  if (!clip) {
    speak(text);
    return;
  }
  try {
    await playClip(clip);
  } catch (error) {
    if (error.name === "AbortError") return; // Pressed again, or gone on, before it was loaded.
    note("The recording could not be played. This is your device's voice.");
    speak(text);
  }
};
$("#show").onclick = () => showAnswer(true);
$("#knew").onclick = () => mark(true);
$("#forgot").onclick = () => mark(false);

onTab((name) => {
  stopClip();
  if (name === "words") showNextCard();
});
