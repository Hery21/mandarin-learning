/** Whether `w` is among the saved words. While a word is being changed, pass it as `except`. */
export function isSaved(words, w, except) {
  return words.some((word) => word !== except && word.w === w);
}

/** The words with new { w, p, m, s } for one of them. Its review goes on as it was. */
export function changeWord(words, old, fields) {
  return words.map((word) => (word === old ? { ...word, ...fields } : word));
}
