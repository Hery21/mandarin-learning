import { dateText } from "./schedule.js";

const CLIP = 30;
const SHORT_REST = 12;

/** Clips a day, about 15 minutes with the repeats. */
export const DAILY = 10;

/**
 * `pinyin`: whether there is any. For a video it is in the picture, as the makers say. For a `recording`, of which `videos`
 * are the names in recordings.js, the app shows it when a clip was not understood. `poster` is a frame of a video, and
 * `sign` stands in its place until it is there. `starts`: where each of those begins.
 */
export const SHOWS = [
  {
    id: "dashu",
    sign: "聊天",
    name: "Friends at native speed",
    about: "Two friends chatting, sound only",
    pinyin: true,
    recording: true,
    videos: ["dashu-220", "dashu-212"],
    starts: { "dashu-220": 1689.5, "dashu-212": 1151.3 },
  },
  {
    id: "friends",
    sign: "朋友",
    poster: "UDT4V80Xmhg/hq2",
    name: "Friends talking",
    about: "Real conversations and a day out",
    pinyin: true,
    videos: ["UDT4V80Xmhg", "c_Oma7KoqO0", "FxRYdtmnhdc", "ZQoiIKzAKug", "jjx3bZ5eO18"],
  },
  {
    id: "drama",
    sign: "电影",
    poster: "WE_vpxJ3gt0/hq1",
    name: "TV and film scenes",
    about: "Short scenes, some with explanations",
    pinyin: true,
    videos: ["WE_vpxJ3gt0", "aEMiG2iHp-w", "zEi0w0mNxvs", "yLg4ioCw9lQ"],
  },
  {
    id: "peppa",
    sign: "佩奇",
    poster: "VV41CLltCOU/hq2",
    name: "Peppa Pig",
    about: "Family life, slow and clear",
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
    ],
  },
  {
    id: "interviews",
    sign: "街头",
    poster: "F_9S1aPg7Gw/hq1",
    name: "Street interviews",
    about: "Work, money and love, at native speed",
    pinyin: true,
    videos: ["IxR5I3HS2T8", "BwonmOUA_Qk", "V9fbCgPQ-wc", "F_9S1aPg7Gw", "lhYViU0hG_U"],
  },
  {
    id: "spongebob",
    sign: "海绵",
    poster: "FZrLLqBEsoM/hq1",
    name: "SpongeBob",
    about: "Funny and fast",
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
 * { video, from, to, due }, days: { clips, first } by date, where first counts those understood at the first try.
 */
export function emptyWatch() {
  return { show: null, at: {}, hard: [], days: {} };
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
  };
}

export function today({ days }, now = new Date()) {
  return days[dateText(now)] ?? { clips: 0, first: 0 };
}

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

export function parseWatch(text) {
  try {
    const { show, at, hard, days } = JSON.parse(text);
    return isObject(at) && Array.isArray(hard) && hard.every(isObject) && isObject(days) ? { show, at, hard, days } : null;
  } catch {
    return null;
  }
}
