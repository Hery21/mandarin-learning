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
- Cartoons under "Watch": Peppa Pig and Little Fox are from the makers' own channels, in Mandarin. Each was seen to
  load with its length, not to play. Whether pinyin is in their picture is not known. SpongeBob in Mandarin is official on
  Bilibili and CCTV (search results), and no official copy was found on YouTube. The SpongeBob videos in the list are
  uploads by fans, linked at the user's wish, and can disappear. The app asks YouTube about each video in the list when it
  is shown, and hides those that are gone (seen, with a stand-in). Any other video can be added by its link.
- A link is checked with YouTube's public oEmbed, which gives the title, and refuses a video that is gone or may not be
  embedded (seen). A video can still disappear later.
- That all four "Real conversations" have pinyin in the picture is taken from one Easy Mandarin video that was looked at.
- All 17 videos existed and could be embedded on 2026-12-29 (seen: YouTube's oEmbed). Only the player was seen to load.
- Videos can disappear or lose permission to be embedded. All 17 existed on 2026-12-24.

- Pinyin can only be shown if it is in the picture of the video: YouTube gives no text. For the shows of `watch.html` it was
  seen in frames of Easy Mandarin, Mandarin Corner, the vlog, Kung Fu Panda and two Peppa Pig videos, and in the title
  pictures of the others. 14 more were added on 2026-12-30 by the same check. Videos that only have word cards, or captions that
  are not part of the picture, were left out. SpongeBob with pinyin exists, from FluentU and Popi Fun Chinese: the user sent the first, on
  2026-12-30 (seen in frames). They stop for word cards. The fan uploads without pinyin left `watch.html`.

## Podcasts

- TeaTime Chinese has a changing bit rate, and a browser can only guess where a time is in it: after a jump Chromium was
  from 4.6 seconds late to 0.4 early (seen, against the sound decoded by ffmpeg). Its `currentTime` does not show this.
  `watch.html` fetches the whole episode (about 30 MB) and cuts each clip out of it, right to 0.05 seconds (seen). **The old
  app still jumps: its sentence loop, marked sentence and saved sounds of TeaTime are off.** Slow Chinese was not checked.
- The text of Dashu Mandarin in `watch.html` comes from speech recognition: the two models agree on 94% (seen), and the text
  is not checked. Its place in the sound was right to a quarter of a second in Chromium (seen). It is the podcast's words:
  keep it to a small part, and name the show. If an episode is replaced by a new file, the text no longer fits (expected).
- A feed can only be read here if it sends `Access-Control-Allow-Origin` (seen: all five do).
- Slow Chinese gives addresses with `http:`, which a page on `https:` may not load (tested: changed to `https:`).
- Its titles are written in several ways: "4 - …", "194 …", "198：…". Another series in the same feed is called "中文天天读 4"
  (tested).
- Its archive is kept by a volunteer, and could go away.
- TeaTime Chinese has subtitles (`podcast:transcript`, SRT) since episode 87, with a time for each sentence (seen: all 17
  files end within 11 seconds of the end of the audio). Its feed holds the newest 100 episodes only: a lesson from it
  disappears one day.
- Easy Mandarin News: its host answered 403 "Request blocked" for the audio, to a cloud machine and to `curl` on the
  user's computer, on 2026-12-29 (seen). It may only refuse programs. Its transcripts are on a site that other pages
  may not read (seen).
- Dashu Mandarin has no text. Its episodes take 40 to 55 minutes, 10 parts.
- Without its subtitles a lesson still plays, and says that the text is missing.

## Gaps

- "Lost me" is pressed a little late. Up to 1.2 seconds into a sentence, the one before it is meant (tested; the time is a
  guess, to be checked with the user).
- Moving along the line counts as not heard: the score needs the part to be played (seen).
- The level check uses episodes 99, 100 and 101 of TeaTime Chinese and 223 of Dashu Mandarin. If one leaves its feed, that
  clip says that it cannot be played, and the check cannot be finished (expected).
- Gaps are not kept: leaving the lesson or reloading forgets them (expected). What was finished is kept.
- A long sentence is drawn smaller, by its length (seen up to 20 characters).

## Progress

- A fresh episode leaves its feed after a while. Its title and source are kept with its progress, so that a hard one can
  come back (tested, seen with a stand-in). If its audio address changes or disappears, it cannot be played (expected).
- A word keeps the address and times of its sentence, not the sound itself: review needs a connection, and falls back to
  the device's voice if the recording is gone (expected). Older words and those from videos always use that voice.
- In Slow Chinese, whose text has no times, a word gets the sound of the 8 seconds that are being repaired. The sheet says
  which those are, because the word can be from elsewhere.
- While a word is changed its review goes on as it was, and it cannot take the name of another word (tested, seen).
- Saved text that cannot be read is left alone, and nothing is saved that time (seen).
- A backup is checked before it replaces anything (tested, seen).
- Browsers may clear a site's data, iOS after some weeks without a visit (read). Hence the backup.
- `localhost:8123` and the published address have separate progress. Move it with a backup.
- Dates are local, so that a review is due when the user's own day begins (tested).

## The page

- Pinyin is made by a program from the whole sentence. Word by word it gave 了 as liǎo (seen). Some readings can still be
  wrong, as 还 in 还钱 (seen). It writes 一 and 不 with the tone they are said with: yí cì.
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
