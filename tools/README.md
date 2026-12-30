# Pinyin from sound

How `src/watch/recordings.js` was made, on 2026-12-30. The app does not need any of this. The scripts are as they were used,
for one podcast: read them before using them for another.

Only for sound that its makers offer for download, such as a podcast's feed. Not for YouTube, whose terms do not allow it.

1. In an empty folder: `pip install sherpa-onnx numpy`, `npm install pinyin-pro@3.29.5`, and from the releases of
   k2-fsa/sherpa-onnx, in `model/`: SenseVoice (2024-07-17, int8), Paraformer zh (2025-10-07, int8) and the punctuation model.
   `silero_vad.onnx` goes beside it.
2. Save the feed as `dashu.xml`, an episode as `d13.mp3`, and `ffmpeg -i d13.mp3 -ar 16000 -ac 1 d13.wav`. Convert the
   whole episode: cutting an MP3 first shifts the times.
3. `python 1-listen.py d13` writes down each stretch of speech with two models, and how far they agree.
4. Choose about 5 minutes where they agree, and that are fit to read. Put the place in `2-cut.py`, and run it: lines and clips.
5. `node 3-pinyin.cjs` adds the pinyin and writes `recordings.js`.

The two models agreed on 94% of the characters. Lines where they did not are marked `sure: false`. Some slips were mended
by hand, in `FIX`. Nobody has checked the text against the sound.

# Pixel art

`python art.py` (needs Pillow) draws the penguin, the icons and the frames of `watch.html` into `src/watch/art`.
