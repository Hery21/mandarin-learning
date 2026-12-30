import { dateText } from "./schedule.js";
import { isVideo } from "./videos.js";

const CLIP = 30;
const SHORT_REST = 12;

/** Clips a day, about 15 minutes with the repeats. */
export const DAILY = 10;

/**
 * `pinyin`: whether there is any. For a video it is in the picture, as the makers say. For a `recording`, of which `videos`
 * are the names in recordings.js, the app shows it when a clip was not understood. `starts`: where each of those begins.
 */
export const SHOWS = [
  {
    id: "dashu",
    name: "Fast friends",
    pinyin: true,
    recording: true,
    videos: ["dashu-220", "dashu-212"],
    starts: { "dashu-220": 1689.5, "dashu-212": 1151.3 },
  },
  {
    // Its sentences and their times are in its feed, so nothing of it is kept here.
    id: "teatime",
    name: "TeaTime stories",
    pinyin: true,
    recording: true,
    videos: ["teatime-88", "teatime-96", "teatime-92", "teatime-93", "teatime-87", "teatime-91", "teatime-98", "teatime-94"],
  },
  {
    id: "friends",
    name: "Friends talking",
    pinyin: true,
    videos: [
      "UDT4V80Xmhg",
      "c_Oma7KoqO0",
      "FxRYdtmnhdc",
      "ZQoiIKzAKug",
      "jjx3bZ5eO18",
      "qq2ogs3TM6Y",
      "unmCwK_9El8",
      "xlMBzIwAOlI",
      "sEzhUHgm6y0",
      "Tna6wwl8bhU",
    ],
  },
  {
    id: "drama",
    name: "TV scenes",
    pinyin: true,
    videos: ["WE_vpxJ3gt0", "aEMiG2iHp-w", "zEi0w0mNxvs", "yLg4ioCw9lQ"],
  },
  {
    id: "peppa",
    name: "Peppa Pig",
    pinyin: true,
    videos: [
      "2SsikzkGgcM",
      "aw6oz_WuEHg",
      "07WUoq0rLcI",
      "j4ZKr6FKhMw",
      "VV41CLltCOU",
      "wH5wpFPh-T0",
      "LeUTQ8UsG-Y",
      "S5h6jXobMWc",
      "ep1yvmiLSGE",
      "WTJCNP9GZEU",
      "LeTURIXYxe0",
      "zTqCTOLTAgY",
      "h5bQAJqno-g",
      "xfDG28ypZGI",
      "Nl1_vdWKRd8",
    ],
  },
  {
    id: "interviews",
    name: "Street interviews",
    pinyin: true,
    videos: [
      "IxR5I3HS2T8",
      "BwonmOUA_Qk",
      "V9fbCgPQ-wc",
      "F_9S1aPg7Gw",
      "lhYViU0hG_U",
      "Ao4DU5yfCco",
      "I_E38TJpU6Q",
    ],
  },
  {
    id: "spongebob",
    name: "SpongeBob",
    pinyin: false,
    videos: [
      "HVtToEtbLTM",
      "sPvDpLGLINI",
      "PDGnYOuinOQ",
      "6Rg0aAQS9Zc",
      "RfNJ1KVYYHE",
      "a5G0PIOpUbM",
      "8et77wKMdrg",
      "FZrLLqBEsoM",
    ],
  },
];

/**
 * What is remembered: show: id, at: seconds seen by video (null when it is finished), hard: clips that come back
 * { video, from, to, due }, days: { clips, first } by date, where first counts those understood at the first try,
 * own: the learner's own videos { v, t }, newest first, easy: clips of today that were understood at once
 * { video, from, to, date }.
 */
export function emptyWatch() {
  return { show: null, at: {}, hard: [], days: {}, own: [], easy: [] };
}

/** The learner's own videos as a show. Whether they have pinyin is not known. */
export function ownShow(own) {
  return { id: "own", name: "Your videos", videos: own.map(({ v }) => v) };
}

/** Sentences { start, end, text } in clips { from, to, cues } of about half a minute that follow each other. */
export function cutClips(cues) {
  const clips = [];
  let held = [];
  cues.forEach((cue, i) => {
    held.push(cue);
    const next = cues[i + 1];
    if (next && next.start - held[0].start < CLIP) return;
    clips.push({ from: held[0].start, to: next?.start ?? cue.end, cues: held });
    held = [];
  });
  const last = clips.at(-1);
  if (clips.length > 1 && last.to - last.from < SHORT_REST) {
    clips.pop();
    clips.at(-1).to = last.to;
    clips.at(-1).cues.push(...last.cues);
  }
  return clips;
}

export function clipEnd(from, duration) {
  return duration - from < CLIP + SHORT_REST ? duration : from + CLIP;
}

/** The next clip of a show: first one that was hard on another day, then where it was left. Null after the last. */
export function pickClip({ at, hard }, { videos, starts }, now = new Date()) {
  const due = hard.find(({ video, due }) => videos.includes(video) && due <= dateText(now));
  if (due) return { video: due.video, from: due.from, to: due.to, again: true };
  const video = videos.find((id) => at[id] !== null);
  return video ? { video, from: at[video] ?? starts?.[video] ?? 0 } : null;
}

/** After a clip was understood at try number `tries`. */
export function answer(state, { video, from, to, again }, tries, duration, now = new Date()) {
  const date = dateText(now);
  const { clips, first } = today(state, now);
  const others = state.hard.filter((clip) => clip.video !== video || clip.from !== from);
  return {
    ...state,
    at: again ? state.at : { ...state.at, [video]: to >= duration ? null : to },
    hard: tries > 1 ? [...others, { video, from, to, due: dateText(now, 1) }] : others,
    days: { ...state.days, [date]: { clips: clips + 1, first: first + (tries === 1 ? 1 : 0) } },
    easy: [
      ...state.easy.filter((clip) => clip.date === date),
      ...(tries === 1 && !again ? [{ video, from, to, date }] : []),
    ],
  };
}

/** Today's clips of a show that were understood at once, to hear again, faster. */
export function easyToday({ easy }, { videos }, now = new Date()) {
  return easy
    .filter(({ video, date }) => date === dateText(now) && videos.includes(video))
    .map(({ video, from, to }) => ({ video, from, to }));
}

export function today({ days }, now = new Date()) {
  return days[dateText(now)] ?? { clips: 0, first: 0 };
}

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

export function parseWatch(text) {
  try {
    const { show, at, hard, days, own, easy } = JSON.parse(text);
    if (!isObject(at) || !Array.isArray(hard) || !hard.every(isObject) || !isObject(days)) return null;
    const list = (value, fits) => (Array.isArray(value) ? value.filter(fits) : []);
    return { show, at, hard, days, own: list(own, isVideo), easy: list(easy, isObject) };
  } catch {
    return null;
  }
}
