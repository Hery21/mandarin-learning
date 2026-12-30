import { PODCASTS } from "../core/lessons.js";
import { parseSubtitles } from "../core/subtitles.js";
import { isEpisode, secureURL } from "../core/text.js";

const requests = new Map();

async function request(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const feed = new DOMParser().parseFromString(await response.text(), "text/xml");
  return [...feed.querySelectorAll("item")].map(readEpisode);
}

function readEpisode(item) {
  const text = (tag) => item.getElementsByTagName(tag)[0]?.textContent.trim() ?? "";
  return {
    title: text("title"),
    description: text("description"),
    audio: secureURL(item.querySelector("enclosure")?.getAttribute("url") ?? ""),
    subtitles: subtitlesAddress(item),
  };
}

function subtitlesAddress(item) {
  const files = [...item.getElementsByTagName("podcast:transcript")];
  const file = files.find((node) => /srt/.test(node.getAttribute("type")));
  return file && secureURL(file.getAttribute("url"));
}

/** The sentences of a file of subtitles, with their times. */
export async function subtitles(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseSubtitles(await response.text());
}

/** The episodes of a podcast. Asked for once per visit, and again after a failure. */
export function episodes(url) {
  if (!requests.has(url)) {
    const result = request(url);
    result.catch(() => requests.delete(url));
    requests.set(url, result);
  }
  return requests.get(url);
}

/** An episode of one of PODCASTS. Without subtitles, its description is its transcript: lines of text. */
export async function findEpisode(podcast, number) {
  const episode = (await episodes(PODCASTS[podcast].url)).find(({ title }) => isEpisode(title, number));
  if (!episode) throw new Error("episode not found");
  return episode.subtitles ? episode : { ...episode, transcript: textLines(episode.description) };
}

function textLines(html) {
  const page = new DOMParser().parseFromString(html, "text/html");
  for (const node of page.querySelectorAll("br, p")) node.after("\n");
  return page.body.textContent
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

const askYouTube = (id) => {
  const link = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  return fetch(`https://www.youtube.com/oembed?format=json&url=${link}`);
};

/** Whether YouTube says that a video is gone or may not be played here. Not if YouTube cannot be asked. */
export async function isGone(id) {
  try {
    return [400, 401, 403, 404].includes((await askYouTube(id)).status);
  } catch {
    return false;
  }
}

/** The title of a YouTube video. Fails, with something to tell, if it cannot be played here. */
export async function videoTitle(id) {
  let response;
  try {
    response = await askYouTube(id);
  } catch {
    throw new Error("YouTube could not be reached. Check the connection.");
  }
  if (!response.ok) throw new Error("YouTube does not let this video play in other apps, or it is gone. Try another.");
  return (await response.json()).title;
}
