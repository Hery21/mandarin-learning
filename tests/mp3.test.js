import assert from "node:assert/strict";
import { test } from "node:test";
import { mp3Index, mp3Slice } from "../src/core/mp3.js";

// MPEG 1 layer 3 at 44100 Hz: 1152 samples a frame. 0x90 is 128 kbit/s (417 bytes), 0x50 is 64 kbit/s (208 bytes).
const frame = (rate) => {
  const bytes = new Uint8Array(rate === 0x90 ? 417 : 208);
  bytes.set([0xff, 0xfb, rate, 0x00]);
  return bytes;
};
const file = (...parts) => new Uint8Array(parts.flatMap((part) => [...part]));
const SECONDS = 1152 / 44100;
const tag = file([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 0, 5], [0xff, 0xfb, 0x90, 0, 0]); // Looks like a frame inside.
const rates = Array.from({ length: 100 }, (_, i) => (i < 50 ? 0x90 : 0x50));
const bytes = file(tag, ...rates.map(frame));

test("every frame is found, after a tag at the start", () => {
  const { offsets, seconds } = mp3Index(bytes);
  assert.equal(offsets.length, 100);
  assert.deepEqual(offsets.slice(0, 2), [15, 432]);
  assert.equal(offsets[51] - offsets[50], 208);
  assert.ok(Math.abs(seconds - 100 * SECONDS) < 1e-9);
});

test("a slice is cut by time, not by size, and says where it begins", () => {
  const index = mp3Index(bytes);
  const { data, start } = mp3Slice(bytes, index, 60 * SECONDS, 70 * SECONDS);
  assert.equal(data[0], 0xff);
  assert.equal(data.length, 12 * 208); // Two frames before, as a frame may lean on the ones before it.
  assert.ok(Math.abs(start - 58 * SECONDS) < 1e-9);
  assert.equal(mp3Slice(bytes, index, 0, SECONDS).start, 0);
});

test("what is no MP3 has no frames", () => {
  assert.equal(mp3Index(new Uint8Array([1, 2, 3, 4, 5, 0xff])).offsets.length, 0);
});
