/** Whether `w` is among the saved words. While a word is being changed, pass it as `except`. */
export function isSaved(words, w, except) {
  return words.some((word) => word !== except && word.w === w);
}

/** The words with new { w, p, m, s } for one of them. Its review goes on as it was. */
export function changeWord(words, old, fields) {
  return words.map((word) => (word === old ? { ...word, ...fields } : word));
}

/** The part of a recording in which a word was said, or null. It can come from a backup, so it is checked. */
export function clipOf({ clip }) {
  const { url, from, to } = clip ?? {};
  if (!String(url).startsWith("https:") || !Number.isFinite(from) || !Number.isFinite(to) || to <= from) return null;
  const round = (seconds) => Math.round(seconds * 10) / 10;
  return { url, from: round(Math.max(0, from - 0.2)), to: round(to + 0.3) };
}
