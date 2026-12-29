const TIMES = /(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/;

const seconds = ([hours, minutes, rest, thousandths]) => hours * 3600 + minutes * 60 + Number(`${rest}.${thousandths}`);

/** Reads a file of subtitles (SRT) as { start, end, text }, in seconds. */
export function parseSubtitles(file) {
  return file
    .split(/\r?\n\s*\r?\n/)
    .map((block) => {
      const lines = block.split(/\r?\n/);
      const index = lines.findIndex((line) => TIMES.test(line));
      if (index < 0) return null;
      const times = TIMES.exec(lines[index]).slice(1);
      return {
        start: seconds(times.slice(0, 4)),
        end: seconds(times.slice(4)),
        text: lines.slice(index + 1).map((line) => line.trim()).join(""),
      };
    })
    .filter((cue) => cue?.text && cue.end > cue.start);
}

export function cuesBetween(cues, start, end) {
  return cues.filter((cue) => cue.end > start && cue.start < end);
}

/** The place in the list of the sentence that is heard at `time`, or -1. */
export function cueAt(cues, time) {
  return cues.findIndex(({ start, end }) => time >= start && time < end);
}
