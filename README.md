# Mandarin listening

A small web app for getting from basic Mandarin to following native conversation, by ear. It plays 42 lessons in order,
from podcasts and YouTube, and streams all of them: nothing is downloaded.

Each lesson goes in parts of about 5 minutes. Listen without text and tap "I missed that" when it is so. Then repair
only those sentences, first by the melody of their tones, then with pinyin and characters. Words you save come back for
review at growing intervals. A level check suggests where to start, and Today shows how much you understand.

Open it at https://hery21.github.io/mandarin-learning/

## Run it

Needs Python 3, and Node 22 or newer for the tests. There is nothing to install.

```sh
npm start     # then open http://localhost:8123
npm test
```

On Windows, `start.cmd` does the same as `npm start` and opens the browser. Opening `index.html` as a file does not work.

## Your progress

It is kept in the browser you use, and nowhere else. **Progress → Save backup** writes it to a file, and **Restore
backup** reads it on another device.

## Sources

- [Slow Chinese 慢速中文](https://github.com/kitchenknif/SlowChinese): audio and transcripts, from an archive of the podcast
- [Easy Mandarin](https://www.youtube.com/@EasyMandarin) and [Mandarin Corner](https://www.youtube.com/@MandarinCorner2),
  in YouTube's own embedded player
- [TeaTime Chinese 茶歇中文](https://www.teatimechinese.com): audio and subtitles, from its public podcast feed
- Easy Mandarin News, Chinese Around You and Dashu Mandarin, from their public podcast feeds
- Pinyin by [pinyin-pro](https://github.com/zh-lx/pinyin-pro), set in [Andika](https://software.sil.org/andika/)

## Working on it

Start with [CLAUDE.md](CLAUDE.md) and [docs/handoff.md](docs/handoff.md).
