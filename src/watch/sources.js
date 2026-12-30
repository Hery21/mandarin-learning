import { cutClips } from "../core/clips.js";
import { mp3Index, mp3Slice } from "../core/mp3.js";
import { isChinese, readWords } from "../app/reading.js";
import { element } from "../app/dom.js";
import { findEpisode, subtitles } from "../app/feeds.js";
import { RECORDINGS } from "./recordings.js";

const loaded = new Map(); // By name: { url, credit, clips, exact? }.

/** A recording that was loaded, or undefined. */
export const recording = (name) => loaded.get(name);

/** A sentence as the [characters, pinyin] of its words, punctuation staying with the word before. */
function words(text) {
  const out = [];
  for (const { segment, pinyin } of readWords(text)) {
    if (isChinese(segment)) out.push([segment, pinyin]);
    else if (segment.trim()) {
      if (out.length && /^[，。？！、：…,.?!]/.test(segment)) out.at(-1)[0] += segment;
      else out.push([segment, ""]);
    }
  }
  return out;
}

/**
 * Loads a recording, once a visit. One of TeaTime Chinese comes from its feed, with its sentences. Its sound is
 * fetched whole and cut here (`exact`), as a browser cannot find a time in it: see core/mp3.js.
 */
export async function loadRecording(name) {
  if (loaded.has(name)) return loaded.get(name);
  const [, number] = /^teatime-(\d+)$/.exec(name) ?? [];
  if (!number) {
    const { url, title, clips } = RECORDINGS[name];
    loaded.set(name, { url, credit: `大叔中文 Dashu Mandarin, ${title}`, clips });
    return loaded.get(name);
  }
  const episode = await findEpisode("teatime", Number(number));
  if (!episode.subtitles) throw new Error("no text");
  const [cues, response] = await Promise.all([subtitles(episode.subtitles), fetch(episode.audio)]);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const clips = cutClips(cues).map(({ from, to, cues: held }) => ({
    from,
    to,
    lines: held.map(({ start, text }) => ({ at: start, words: words(text) })),
  }));
  loaded.set(name, { credit: `茶歇中文 TeaTime Chinese, ${episode.title}`, clips, exact: { bytes, index: mp3Index(bytes) } });
  return loaded.get(name);
}

let piece; // The address of the piece that was cut last.

/** A player for one clip of a recording whose sound is at hand. Its times are those of the whole recording. */
export function cutPlayer({ bytes, index }, { from, to }, place) {
  const { data, start } = mp3Slice(bytes, index, from, to + 0.3);
  if (piece) URL.revokeObjectURL(piece);
  piece = URL.createObjectURL(new Blob([data], { type: "audio/mpeg" }));
  const audio = element("audio", null, { src: piece, preload: "auto" });
  place.replaceChildren(audio);
  return {
    time: () => start + audio.currentTime,
    duration: () => index.seconds,
    seek: (seconds) => (audio.currentTime = Math.max(0, seconds - start)),
    isPlaying: () => !audio.paused,
    play: () => audio.play().catch(() => {}),
    pause: () => audio.pause(),
    setRate: (rate) => (audio.defaultPlaybackRate = audio.playbackRate = rate),
  };
}
