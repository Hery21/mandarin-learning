import { gradePart } from "./schedule.js";

export const FRESH_STAGE = "Fresh episode";

/** Like gradePart, but keeps what is needed to open the episode again after it has left its feed. */
export function gradeFresh({ title, source, subtitles }, progress, result, duration, now = new Date()) {
  const graded = gradePart(progress, result, duration, now);
  return graded.done ? graded : { ...graded, title, source, ...(subtitles && { subtitles }) };
}

/** Fresh episodes that were begun and not finished. Their id is the address of their audio. */
export function startedFresh(prog) {
  return Object.entries(prog)
    .filter(([id, { done }]) => id.startsWith("https:") && !done)
    .map(([id, { title, source, subtitles }]) => ({
      id,
      stage: FRESH_STAGE,
      title: String(title ?? "Fresh episode"), // Older progress has no title.
      source: String(source ?? "Podcast"),
      audio: id,
      ...(String(subtitles).startsWith("https:") && { subtitles }),
    }));
}
