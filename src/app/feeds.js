import { SLOW_CHINESE } from "../core/lessons.js";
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
  };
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

/** An episode of Slow Chinese, with its transcript as lines of text. */
export async function slowChineseEpisode(number) {
  const episode = (await episodes(SLOW_CHINESE)).find(({ title }) => isEpisode(title, number));
  if (!episode) throw new Error("episode not found");
  return { ...episode, transcript: textLines(episode.description) };
}

function textLines(html) {
  const page = new DOMParser().parseFromString(html, "text/html");
  for (const node of page.querySelectorAll("br, p")) node.after("\n");
  return page.body.textContent
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
