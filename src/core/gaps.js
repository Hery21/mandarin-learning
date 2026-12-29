import { cuesBetween } from "./subtitles.js";

const PIECE = 8;
const SHORTEST = 3;
const REACTION = 1.2;

/** A part as pieces with { start, end }: its sentences if their times are known, else 8 seconds each. */
export function slicesOf(cues, start, end) {
  const sentences = cuesBetween(cues, start, end);
  if (sentences.length) return sentences;
  const pieces = [];
  for (let from = start; from < end; from += PIECE) pieces.push({ start: from, end: Math.min(from + PIECE, end) });
  const last = pieces.at(-1);
  if (pieces.length > 1 && last.end - last.start < SHORTEST) {
    pieces.pop();
    pieces.at(-1).end = last.end;
  }
  return pieces;
}

/** The place of the piece that someone lost who says so at `time`. */
export function gapAt(slices, time) {
  return Math.max(0, slices.findLastIndex(({ start }) => start <= time - REACTION));
}

/** What came of the gaps: how many there were at first, and how many are left. */
export function gapText(first, open) {
  if (first === 0 && open === 0) return "You followed all of it";
  if (open >= first) return open === 1 ? "1 gap is still open" : `${open} gaps are still open`;
  if (open > 0) return `You closed ${first - open} of ${first} gaps`;
  return first === 1 ? "You closed your gap" : `You closed all ${first} gaps`;
}
