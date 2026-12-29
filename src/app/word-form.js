import { dateText } from "../core/schedule.js";
import { timeText } from "../core/text.js";
import { changeWord, isSaved } from "../core/words.js";
import { $, note } from "./dom.js";
import { drawDueCount } from "./due-count.js";
import { save, store } from "./store.js";

let savedInPart = { n: 0, k: 0 }; // New words, and known words that were not heard.
let clip;
let editing = null; // { word, onChange } while a saved word is changed.

export function resetWordForm() {
  savedInPart = { n: 0, k: 0 };
}

/** How many words were saved since then: new ones, and known ones that were not heard. */
export const missedWords = () => savedInPart;

/** Opens the form for a new word, with whatever is known of it. */
export function openWordForm({ w = "", p = "", m = "", s = "", clip: newClip }) {
  clip = newClip;
  const fields = $("#add").elements;
  Object.entries({ w, p, m, s }).forEach(([name, value]) => (fields[name].value = value));
  fields.w.setCustomValidity("");
  $("#dict").href = `https://www.mdbg.net/chinese/dictionary?wdqb=${encodeURIComponent(w)}`;
  $("#dict").hidden = !w;
  $("#sheettitle").textContent = editing ? "Change a word" : "Save a word";
  $("#saveword").textContent = editing ? "Save changes" : "Save word";
  $("#cliphint").textContent = clip
    ? `Saved with its sound, ${timeText(clip.from)} to ${timeText(clip.to)}, for review.`
    : "";
  $("#delete").hidden = !editing;
  $("#missed-as").hidden = Boolean(editing);
  fields.missed.value = "n";
  $("#sheet").showModal();
  if (w && !m) fields.m.focus();
}

/** Opens the form for a saved word. Calls `onChange` after it was changed or deleted. */
export function editWord(word, onChange) {
  editing = { word, onChange };
  openWordForm(word);
}

$("#cancel").onclick = () => $("#sheet").close();
$("#sheet").onclose = () => (editing = null);
$("#add").elements.w.oninput = (event) => event.target.setCustomValidity("");

$("#add").onsubmit = (event) => {
  event.preventDefault();
  const form = event.target;
  const [w, p, m, s] = ["w", "p", "m", "s"].map((name) => form.elements[name].value.trim());
  if (!w || !m) return;
  if (isSaved(store.state.words, w, editing?.word)) {
    form.elements.w.setCustomValidity(`${w} is already saved.`);
    form.reportValidity();
    return;
  }
  const fields = { w, p: p || (window.pinyinPro?.pinyin(w) ?? ""), m, s };
  if (editing) {
    finishEditing(changeWord(store.state.words, editing.word, fields), `Changed ${w}.`);
    return;
  }
  const missed = form.elements.missed.value;
  store.state.words.push({
    ...fields,
    box: 0,
    due: dateText(new Date(), 1),
    ...(clip && { clip }),
    ...(missed === "k" && { knew: true }),
  });
  save();
  drawDueCount();

  savedInPart[missed]++;
  $("#sheet").close();
  note(`Saved ${w}. Review it tomorrow.`);
};

$("#delete").onclick = () => {
  const { word } = editing;
  if (!confirm(`Delete ${word.w}? Its review is lost too.`)) return;
  finishEditing(
    store.state.words.filter((other) => other !== word),
    `Deleted ${word.w}.`,
  );
};

function finishEditing(words, message) {
  const { onChange } = editing;
  store.state.words = words;
  save();
  drawDueCount();
  $("#sheet").close();
  onChange();
  note(message);
}
