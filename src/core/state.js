import { isVideo } from "./videos.js";

/**
 * Everything the app remembers:
 * - prog: by lesson id, { at: seconds, done?: true, due?: "YYYY-MM-DD" }
 *   A fresh episode has its audio address as id, and also { title, source, subtitles? } until it is done
 * - log: finished parts, { d: date, t: title, n: new words, k: known but not heard, r: result,
 *   g?: gaps at the first listening, o?: gaps still open, s?: pieces it was heard in, if it was heard nearly whole }
 * - words: { w: word, p: pinyin, m: meaning, s: sentence, box: interval, due: date,
 *   clip?: { url, from, to } where it is said, knew?: true if it was known but not heard }
 * - level?: the last level check, { d: date, right, of: answers, start: stage to begin with, from 0, limit }
 * - videos?: one's own videos to watch, { v: YouTube id, t: title }, newest first
 *
 * The short names are in people's saved progress: do not rename them without converting it.
 */
export function emptyState() {
  return { prog: {}, log: [], words: [] };
}

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const isLevel = (level) => isObject(level) && Number.isInteger(level.start) && level.start >= 0;
const isWord = (word) =>
  isObject(word) && typeof word.w === "string" && typeof word.due === "string" && Number.isInteger(word.box);

/** Reads saved progress or a backup. Null if it is something else, so that nothing gets overwritten by it. */
export function parseState(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data) || !isObject(data.prog) || !Array.isArray(data.log) || !Array.isArray(data.words)) return null;
  if (!Object.values(data.prog).every(isObject) || !data.log.every(isObject) || !data.words.every(isWord)) return null;
  const { prog, log, words, level } = data;
  const videos = Array.isArray(data.videos) ? data.videos.filter(isVideo) : [];
  return { prog, log, words, ...(isLevel(level) && { level }), ...(videos.length && { videos }) };
}
