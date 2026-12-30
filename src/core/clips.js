import { dateText } from "./schedule.js";

const CLIP = 30;
const SHORT_REST = 12;

/** Clips a day, about 15 minutes with the repeats. */
export const DAILY = 10;

export const SHOWS = [
  {
    id: "spongebob",
    name: "海绵宝宝 SpongeBob",
    about: "Funny, fast, easy to follow with your eyes",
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
  {
    id: "friends",
    name: "Friends and street talk",
    about: "Real people, with pinyin on screen",
    videos: ["UDT4V80Xmhg", "c_Oma7KoqO0", "ZQoiIKzAKug", "jjx3bZ5eO18", "i_Xw-kjNdU0", "HpiYcejvU9A"],
  },
  {
    id: "peppa",
    name: "小猪佩奇 Peppa Pig",
    about: "Family life, slow and clear",
    videos: ["TMH_AbWko2M", "R6uIPlEy-8E", "8tZp3BDWOd8", "bVV52zJqFCc"],
  },
  {
    id: "interviews",
    name: "Street interviews",
    about: "Work, money and love, at native speed",
    videos: ["IxR5I3HS2T8", "BwonmOUA_Qk", "V9fbCgPQ-wc", "F_9S1aPg7Gw", "lhYViU0hG_U"],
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
export function pickClip({ at, hard }, { videos }, now = new Date()) {
  const due = hard.find(({ video, due }) => videos.includes(video) && due <= dateText(now));
  if (due) return { video: due.video, from: due.from, to: due.to, again: true };
  const video = videos.find((id) => at[id] !== null);
  return video ? { video, from: at[video] ?? 0 } : null;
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
