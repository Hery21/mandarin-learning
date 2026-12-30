const LINK =
  /(?:^|\s|\/\/)(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/;

/** The id of the video in a link to YouTube, or in a text with one, as phones share it. Null if there is none. */
export function videoId(text) {
  return LINK.exec(text)?.[1] ?? null;
}

/** One's own videos { v: id, t: title } with this one first. */
export function addVideo(videos = [], video) {
  return [video, ...videos.filter(({ v }) => v !== video.v)];
}

export const isVideo = (video) => /^[\w-]{11}$/.test(video?.v) && typeof video.t === "string";

/** Such a video in the shape of a lesson. */
export function ownLesson({ v, t }) {
  return { id: v, stage: "Watch", video: v, title: t, source: "Your video" };
}
