import { isDue, reviewWord } from "../core/schedule.js";
import { $, note, tableRow } from "./dom.js";
import { save, store } from "./store.js";
import { onTab } from "./tabs.js";

let card;

const dueWords = () => store.state.words.filter((word) => isDue(word));

export function drawDueCount() {
  const count = dueWords().length;
  $("#due").textContent = count ? `(${count})` : "";
}

function showNextCard() {
  card = dueWords()[0];
  drawDueCount();
  $("#cardbtns").hidden = !card;
  showAnswer(false);
  $("#card").textContent = card ? "🔊" : "No words due today.";
  $("#wordlist").replaceChildren(
    ...store.state.words.map(({ w, p, m, due }) => {
      const row = tableRow([w, p, m, `due ${due}`]);
      row.cells[0].lang = "zh";
      return row;
    }),
  );
}

function showAnswer(shown) {
  $("#show").hidden = shown;
  $("#knew").hidden = !shown;
  $("#forgot").hidden = !shown;
  if (shown) $("#card").textContent = `${card.w} ${card.p}: ${card.m}${card.s ? ` · ${card.s}` : ""}`;
}

function mark(knewIt) {
  const { words } = store.state;
  words[words.indexOf(card)] = reviewWord(card, knewIt);
  save();
  showNextCard();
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
