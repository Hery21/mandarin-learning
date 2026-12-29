import { dateText } from "../core/schedule.js";
import { $, note } from "./dom.js";
import { save, store } from "./store.js";
import { drawDueCount } from "./words.js";

let savedInPart = 0;

export function resetWordForm() {
  savedInPart = 0;
  $("#add").reset();
  $("#dict").hidden = true;
}

export function openWordForm() {
  $("#sheet").showModal();
}

/** Fills in all but the meaning, and offers a dictionary for that. */
export function fillWordForm(word, pinyin, sentence) {
  const { w, p, m, s } = $("#add").elements;
  w.value = word;
  p.value = pinyin;
  m.value = "";
  s.value = sentence;
  $("#dict").href = `https://www.mdbg.net/chinese/dictionary?wdqb=${encodeURIComponent(word)}`;
  $("#dict").hidden = false;
  w.setCustomValidity("");
  openWordForm();
  m.focus();
}

$("#cancel").onclick = () => $("#sheet").close();
// Not to see an old word when the form is opened empty.
$("#sheet").onclose = () => {
  $("#add").reset();
  $("#dict").hidden = true;
};
$("#add").elements.w.oninput = (event) => event.target.setCustomValidity("");

$("#add").onsubmit = (event) => {
  event.preventDefault();
  const form = event.target;
  const [w, p, m, s] = ["w", "p", "m", "s"].map((name) => form.elements[name].value.trim());
  if (!w || !m) return;
  if (store.state.words.some((word) => word.w === w)) {
    form.elements.w.setCustomValidity(`${w} is already saved.`);
    form.reportValidity();
    return;
  }
  const pinyin = p || (window.pinyinPro?.pinyin(w) ?? "");
  store.state.words.push({ w, p: pinyin, m, s, box: 0, due: dateText(new Date(), 1) });
  save();
  drawDueCount();

  savedInPart++;
  const newWords = $("#finish").elements.n;
  newWords.value = Math.max(savedInPart, Number(newWords.value));
  $("#sheet").close();
  note(`Saved ${w}. Review it tomorrow.`);
};
