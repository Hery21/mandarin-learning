export const $ = (selector) => document.querySelector(selector);

/** A new element with text and properties. Text is never read as HTML. */
export function element(tag, text, properties = {}) {
  const node = Object.assign(document.createElement(tag), properties);
  if (text != null) node.textContent = text;
  return node;
}

export function tableRow(cells, tag = "td") {
  const row = element("tr");
  row.append(...cells.map((text) => element(tag, text)));
  return row;
}

/** Shows a message at the top of the page, and to screen readers. */
export function note(text) {
  $("#note p").textContent = text;
}

$("#note button").onclick = () => note("");

/** Each screen has its own colours, also in the bar of the phone above it. */
export function setScreen(name) {
  document.body.dataset.screen = name;
  $("meta[name=theme-color]").content = getComputedStyle(document.body).getPropertyValue("--page").trim();
}
