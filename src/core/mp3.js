/**
 * Where the frames of an MP3 file are. A browser can only guess where a time is in a file with a changing bit rate:
 * in TeaTime Chinese it lands up to 5 seconds off. With this a piece can be cut out of the file exactly.
 */

const BIT_RATES = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const SAMPLE_RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

/** The frame of layer 3 that begins at `at`: its size in bytes and its length in seconds. Null if none does. */
function frameAt(bytes, at) {
  if (bytes[at] !== 0xff || (bytes[at + 1] & 0xe6) !== 0xe2) return null;
  const version = (bytes[at + 1] >> 3) & 3;
  const bitRate = BIT_RATES[version === 3 ? 1 : 2][bytes[at + 2] >> 4] * 1000;
  const sampleRate = SAMPLE_RATES[version]?.[(bytes[at + 2] >> 2) & 3];
  if (!bitRate || !sampleRate) return null;
  const samples = version === 3 ? 1152 : 576;
  const padding = (bytes[at + 2] >> 1) & 1;
  return { size: Math.floor(((samples / 8) * bitRate) / sampleRate) + padding, seconds: samples / sampleRate };
}

/** { offsets, times, seconds }: the place and the time of every frame, and how long the whole file is. */
export function mp3Index(bytes) {
  const offsets = [];
  const times = [];
  let seconds = 0;
  // A tag at the start, with a picture perhaps, gives its own length in four bytes of 7 bits.
  const tag = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
  let at = tag ? 10 + bytes.slice(6, 10).reduce((size, byte) => size * 128 + byte, 0) : 0;
  while (at + 4 <= bytes.length) {
    const frame = frameAt(bytes, at);
    if (!frame) {
      at++;
      continue;
    }
    offsets.push(at);
    times.push(seconds);
    seconds += frame.seconds;
    at += frame.size;
  }
  return { offsets, times, seconds };
}

/** The bytes from `from` to `to` in seconds, and the time they begin at, a little before `from`. */
export function mp3Slice(bytes, { offsets, times }, from, to) {
  const first = Math.max(0, times.findLastIndex((time) => time <= from + 1e-6) - 2);
  const after = times.findIndex((time) => time >= to - 1e-6);
  return { data: bytes.subarray(offsets[first], after < 0 ? bytes.length : offsets[after]), start: times[first] };
}
