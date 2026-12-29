export function timeText(seconds) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-07" as "7 Dec". */
export function shortDate(date) {
  const [, month, day] = /^\d{4}-(\d\d)-(\d\d)$/.exec(date) ?? [];
  return month ? `${Number(day)} ${MONTHS[month - 1]}` : date;
}

/** Whether a title, such as "4 - 中国人准时吗？" or "第88集: 中国学生…", belongs to episode `number`. */
export function isEpisode(title, number) {
  return new RegExp(`^(${number}\\s*[-：: ]|第${number}集|.*\\bEP${number}:)`).test(title);
}

/** The feeds give some addresses as http, which a page on https may not load. */
export function secureURL(url) {
  return url.replace(/^http:/, "https:");
}

export function splitSentences(line) {
  return line.split(/(?<=[。！？])/);
}

const OPENING = /^[“‘「『（《〈【]$/;
const CLOSING = /^[，。！？；：、…”’」』）》〉】]+$/;

/** Groups the { segment } items of a line that may not be parted at its end: a word and its punctuation. */
export function keepTogether(items) {
  const groups = [];
  let open = false;
  for (const item of items) {
    if (groups.length && (open || CLOSING.test(item.segment))) groups.at(-1).push(item);
    else groups.push([item]);
    open = OPENING.test(item.segment);
  }
  return groups;
}

const TONE_MARKS = ["\u0304", "\u0301", "\u030c", "\u0300"];

/** The tones that pinyin is marked with, 1 to 4, and 0 for a syllable without a mark. */
export function tones(pinyin) {
  if (/\d/.test(pinyin)) return [];
  return pinyin
    .normalize("NFD")
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((syllable) => {
      const marked = [...syllable].map((letter) => TONE_MARKS.indexOf(letter) + 1).filter(Boolean);
      return marked.length ? marked : [0];
    });
}

/** Which of the two listening problems is bigger: new words (n), or known words that were not heard (k). */
export function advice(log) {
  const recent = log.slice(-10);
  const sum = (key) => recent.reduce((total, entry) => total + (entry[key] || 0), 0);
  const newWords = sum("n");
  const notHeard = sum("k");
  if (newWords + notHeard === 0) return "Finish a part to see which problem is bigger.";
  if (newWords > notHeard) return "Recently you miss more new words: save them, and review them by ear.";
  if (notHeard > newWords) return "Recently you miss more words you already know: stay longer with the melody before you look at the text.";
  return "New words and speed are giving you equal trouble.";
}
