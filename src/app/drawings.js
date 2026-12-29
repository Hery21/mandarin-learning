import { tones } from "../core/text.js";
import { $, element } from "./dom.js";

function shape(tag, attributes, ...children) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

/** The mascot, a penguin (企鹅): "listen", "read", "speed", "retell", "happy" or "rest". */
export function penguin(pose) {
  const drawing = $("#penguin").content.firstElementChild.cloneNode(true);
  drawing.dataset.pose = pose;
  return drawing;
}

// How each tone moves, from left to right, on a scale from 1 (low) to 5 (high).
const TONE_PATHS = {
  1: [[0, 5], [10, 5]],
  2: [[0, 3], [10, 5]],
  3: [[0, 2.5], [3, 1], [7, 1], [10, 3]],
  4: [[0, 5], [10, 1]],
};

/** The melody of a word: one line for each syllable, and a dot for a light one. Null if there are no tone marks. */
export function melody(pinyin) {
  const list = tones(pinyin);
  if (!list.some(Boolean)) return null;
  const width = list.length * 40;
  const range = shape("path", { d: `M0 8H${width}M0 32H${width}` });
  const label = `Tones: ${list.map((tone) => tone || "light").join(", ")}`;
  const lines = list.map((tone, i) => toneLine(tone, i * 40, i * 0.3));
  return shape(
    "svg",
    { class: "melody", viewBox: `0 0 ${width} 40`, width, height: 40, role: "img", "aria-label": label },
    range,
    ...lines,
  );
}

/** One tone in a square of 40, starting at `left`. It is drawn after `delay` seconds. */
export function toneLine(tone, left = 0, delay = 0) {
  const x = (step) => left + 8 + step * 2.4;
  const y = (height) => 38 - height * 6;
  if (!tone) return shape("circle", { cx: x(5), cy: y(3), r: 3.5 });
  return shape("polyline", {
    points: TONE_PATHS[tone].map(([step, height]) => `${x(step)},${y(height)}`).join(" "),
    pathLength: 1,
    style: `animation-delay: ${delay}s`,
  });
}

/** The melody of one syllable, as a drawing of its own. */
export function toneMark(tone, delay) {
  return shape("svg", { class: "melody", viewBox: "0 5 40 30", "aria-hidden": "true" }, toneLine(tone, 0, delay));
}

/** Lessons as beads on one wire for each stage, with the penguin on the next lesson. */
export function wires(stages, lessons, isDone, next) {
  return stages.map((stage) => {
    const own = lessons.filter((lesson) => lesson.stage === stage);
    const wire = element("div", null, { className: "wire" });
    wire.append(
      ...own.map((lesson) => {
        const bead = element("span", null, { className: isDone(lesson) ? "bead full" : "bead" });
        if (lesson === next) bead.append(penguin("rest"));
        return bead;
      }),
    );
    wire.setAttribute("aria-hidden", "true");
    const row = element("div", null, { className: "stage" });
    row.append(wire, element("p", `${stage}: ${own.filter(isDone).length} of ${own.length}`, { className: "mute" }));
    return row;
  });
}

/** Two columns for each entry { label, first, second }. Choosing one tells what it says. */
export function columns(entries, tell) {
  const highest = Math.max(4, ...entries.flatMap(({ first, second }) => [first, second]));
  const top = Math.ceil(highest / 2) * 2;
  const plot = element("div", null, { className: "plot" });
  for (const value of [top, top / 2, 0]) {
    const line = element("span", value, { className: "gridline" });
    line.style.bottom = `${(value / top) * 100}%`;
    plot.append(line);
  }
  for (const { label, first, second } of entries) {
    const show = () => tell(label);
    const group = element("button", null, { type: "button", onclick: show, onfocus: show, onpointerenter: show });
    group.setAttribute("aria-label", label);
    group.append(
      ...[first, second].map((value, i) => {
        const bar = element("span", null, { className: i ? "bar second" : "bar" });
        bar.style.height = `${(value / top) * 100}%`;
        return bar;
      }),
    );
    plot.append(group);
  }
  return plot;
}
