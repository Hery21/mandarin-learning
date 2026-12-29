# Edge cases and lessons

Each has its proof: **seen** in a browser, **tested** in Node, **read** in documentation, or **expected**, which means not
proven at all. Add a line when you learn something new.

## YouTube

- From a `file://` page it gives error 153 (read). Serve the app, also while developing.
- It wants to know who embeds it: the page sends `origin` and has a referrer policy (read).
- Nothing may cover its player (read). That is why our controls are below it, and why for a video neither they nor the
  messages stay in place while scrolling (seen, with a stand-in).
- Phones may refuse to start a video from a button outside the player (expected). The app then says to tap the video.
- Its API gives no subtitles. In the Easy Mandarin videos the text is part of the picture (seen).
- A video can take several seconds to start after our button is pressed: once it was still at 0:00 after 6 (seen).
- Videos can disappear or lose permission to be embedded. All 17 existed on 2026-12-24.

## Podcasts

- A feed can only be read here if it sends `Access-Control-Allow-Origin` (seen: all three do).
- Slow Chinese gives addresses with `http:`, which a page on `https:` may not load (tested: changed to `https:`).
- Its titles are written in several ways: "4 - …", "194 …", "198：…". Another series in the same feed is called "中文天天读 4"
  (tested).
- Its archive is kept by a volunteer, and could go away.

## Progress

- A fresh episode leaves its feed after a while. Its title and source are kept with its progress, so that a hard one can
  come back (tested, seen with a stand-in). If its audio address changes or disappears, it cannot be played (expected).
- While a word is changed its review goes on as it was, and it cannot take the name of another word (tested, seen).
- Saved text that cannot be read is left alone, and nothing is saved that time (seen).
- A backup is checked before it replaces anything (tested, seen).
- Browsers may clear a site's data, iOS after some weeks without a visit (read). Hence the backup.
- `localhost:8123` and the published address have separate progress. Move it with a backup.
- Dates are local, so that a review is due when the user's own day begins (tested).

## The page

- Pinyin is made by a program, word by word. Characters with several readings can be wrong (expected).
- Reviewing by ear needs a Mandarin voice on the device. Without one, the app says so (seen).
- Old browsers, such as the iPad 3's, cannot run it (expected): it needs modules and `Intl.Segmenter`.
- Every word is a button, and a line could break between it and its full stop (seen). `keepTogether` prevents that
  (tested).
- The drawn tones are the written ones: 你好 shows two third tones, though the first is said as a second. Pinyin typed
  with numbers, such as "ni3 hao3", gets no drawing (tested).
- A stream may give its length as infinite: it then counts as one part (tested).
- After opening a lesson the page has to scroll to the top (seen).
- A lesson may finish loading after another was opened. `lesson.js` checks for that.
- A screen whose module nobody imports stays empty without any error (seen): `main.js` has to import each of them.
