import { dueText, isDue, reviewWord } from "../core/schedule.js";
import { $, element, note } from "./dom.js";
import { penguin, melody } from "./drawings.js";
import { save, store } from "./store.js";
import { onTab } from "./tabs.js";

let card;

const dueWords = () => store.state.words.filter((word) => isDue(word));

export function drawDueCount() {
  const count = dueWords().length;
  $("#due").textContent = count || "";
}

function showNextCard(pose = "listen") {
  card = dueWords()[0];
  drawDueCount();
  $("#cardbtns").hidden = !card;
  showAnswer(false);
  $("#card").replaceChildren(
    penguin(card ? pose : "rest"),
    element("p", card ? "Hear it, say the meaning, then check." : "No words to review today. Save some from a lesson."),
  );
  $("#wordlist").replaceChildren(
    ...store.state.words.map(({ w, p, m, due }) => {
      const item = element("li");
      const meaning = element("span", `${p} `, { className: "meaning" });
      meaning.append(element("span", m, { className: "mute" }));
      item.append(element("b", w, { lang: "zh" }), meaning, element("span", `Due ${dueText(due)}`));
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
    element("p", card.w, { className: "word", lang: "zh" }),
    element("p", card.p),
    melody(card.p) ?? "",
    element("p", card.m, { className: "answer" }),
    element("p", card.s, { className: "sentence", lang: "zh" }),
  );
}

function mark(knewIt) {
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

$("#hear").onclick = () => speak(card.s || card.w);
$("#show").onclick = () => showAnswer(true);
$("#knew").onclick = () => mark(true);
$("#forgot").onclick = () => mark(false);

onTab((name) => {
  if (name === "words") showNextCard();
});
