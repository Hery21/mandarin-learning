# Handoff

Where the project stands, for whoever picks it up next. Tasks are in [plan.md](plan.md), pitfalls in
[edge-cases.md](edge-cases.md).

## Now (2026-12-29)

The app is online at https://hery21.github.io/mandarin-learning/, and every push to `main` updates it.

First published on this day: the "Lost me" way through a part, and its look. The user found it confusing: what the bars were, where
they were on opening the app, what "Lost me" meant, how they were doing, and where they should be.

The answer to that is online too: the app opens on **Today** (where you are,
your level, how much you understand, your days, your path), there is a **level check**, and the lesson screen has no bars,
says what to do, and calls the button "I missed that".
Seen in a desktop browser at 320 and 375 px wide: a real TeaTime Chinese part from start to end, and the level check with
its real clips (each only at its start and end). A YouTube video cannot be played from there.
**None of it has been seen on a real phone.**

Online since 2026-12-30: "Watch" under All lessons, with conversations, cartoons,
and videos that the user adds by their link.

**A new, much simpler app is being tried beside the old one:** `watch.html`, with `src/watch` and `src/core/clips.js`. The user
found every design so far confusing. It is one screen and one question: a clip of 30 seconds plays, "Did you get it?", yes
goes on, no plays it slower and then again. Ten clips a day, and what was hard comes back the next day. No levels, tabs
or tones, and no text but the pinyin in the picture, which the user needs: shows without it are marked and come last. It keeps its own progress (`mandarin-watch`) and does not touch the old. If the user likes it, it takes the place
of `index.html`. Its first show, Dashu Mandarin, is sound
with text that was written down by a machine (`src/watch/recordings.js`, see `tools/README.md`): the pinyin shows only in the
slow round, after "No". Seen with the real sound. Its look, "Pocket console", was chosen
by the user from five pictures: a small device of pixel art, with thick keys that go down when pressed, a dark screen and a
loudspeaker. The penguin says what to do, and walks one step for each clip of the day. `tools/art.py` draws all of it; the
frames are stretched with `border-image`. The wave of a recording is measured from its sound (`wave` in `recordings.js`):
keep it true, or leave it out. It is a web page for phone, tablet and computer: from 700 px wide the console and its type grow,
and in landscape the picture or text is to the left and the keys to the right. Seen in a desktop browser at those sizes. Since 2026-12-30 it also has
TeaTime Chinese (`src/watch/sources.js`: text and sound come from the feed, nothing of it is kept here) and the learner's own
YouTube links (`own` in `mandarin-watch`). The user is nearly a native speaker and
does not want speaking practice (2026-12-30). For speed, today's clips that were understood at once can be heard again at
1.25 times (`easy` in `mandarin-watch`). Small attitude words (`src/core/attitude.js`) are marked in the pinyin lines, with
their meaning above them. **Add nothing to it that has not been asked for.** Seen with a stand-in for the player's clock.

Published 2026-12-30: the clips page with TeaTime, own links, faster replay and attitude words.

### Start here on another computer

1. Clone the repository. `npm test` should pass, with Node 22 or newer.
2. `npm start`, then open http://localhost:8123.
3. Next task: "Online" in [plan.md](plan.md): the user goes through [checklist.md](checklist.md) on the phone.

Progress does not come along with the code. It is in the browser: move it with Progress → Save backup.

## What it is for

The learner knows pinyin, tones, and basic reading and writing, and speaks everyday Mandarin. What is missing: more
advanced words, and keeping up with native speed. So the goal is **to follow native conversation**. Speaking comes next.
Reading and writing can wait.

The method behind a lesson:

- **Comprehension comes first.** With text one tends to read instead of listen, so a part is first heard without any.
  There is one thing to do: press "I missed that" when something was not understood.
- Only what was lost is repaired, sentence by sentence, with as little help as will do: the melody of its tones, then
  pinyin, then characters. Then the part can be heard once more, whole.
- Two problems feel the same but need different work: words one does not know, and known words one does not hear at speed.
  Saving a word asks which it was, and Progress says which is bigger.
- Words are reviewed by ear, in the sentence and voice they came from. A sentence that is "Not yet" heard comes back so too.
- The order of topics roughly follows HSK 4, then HSK 5, then social issues.

## How the app works

Core (`src/core`, no browser, all tested):

- `lessons.js`: the lessons in their order, and the addresses of the feeds.
- `schedule.js`: parts of a lesson, what comes next, and the review of words.
- `state.js`: what is remembered, and whether a file or saved text is really that.
- `fresh.js`: progress of fresh episodes, which are not in the plan. `words.js`: changing saved words.
- `gaps.js`: a part in pieces, which piece was lost, and what came of it.
- `level.js`: the level check with its clips and questions, the score of a part, days in a row, and where lessons start.
- `videos.js`: finds the video in a link, and keeps the list of one's own.
- `subtitles.js`: reads timed text, and finds the sentence at a time.
- `text.js`: titles, times, sentences, advice.

App (`src/app`):

- `main.js` starts it. `tabs.js` switches between the four screens and tells the others.
- `lesson.js`: the lesson screen, from opening a lesson to finishing its part. `repair.js` draws a sentence with its
  melody. `transcript.js` and `word-form.js` are parts of that screen too.
- `players.js`: `<audio>` and YouTube behind the same eight functions. A new kind of player goes here.
- `feeds.js`: reads podcasts live. `store.js`: the only one that touches `localStorage`.
- `drawings.js`: the mascot, the melody of a word, and the chart and beads in Progress.
- `today.js`, `words.js`, `lesson-list.js`: the other three screens. `check.js`: the level check. `dom.js`: small helpers.

A part, step by step (`phase` in `lesson.js`): `listen` → "I missed that" marks a piece (`gapAt`) → `repair`, one gap at a time →
`result` → again, `text`, or `gradePart` → Today, which offers `nextLesson`. `SEEN` says what is on the screen in each phase. `tick` looks
at the player five times a second.

## Decisions

| Date | Decision | Why |
|---|---|---|
| 12-24 | Its own web app, apart from OldTube | The user wants it separate. OldTube is a native app for an iPad 3 |
| 12-24 | Phone first | The user will mostly study on the phone, and perhaps on an iPad |
| 12-24 | YouTube's embedded player, no private API | It is the way YouTube permits, and works without a server |
| 12-24 | No framework, build step or packages | The whole app is small, and works on any computer at once |
| 12-24 | Progress in the browser, with a backup file | No server or account needed. Moving between devices is by hand |
| 12-24 | Public repository, GitHub Pages from `main` | The user agreed. The phone can open it, and there is no server to run |
| 12-29 | The position bar covers the present part only | A tap is precise enough to find a sentence, also in a long episode |
| 12-29 | "Lost me" and repairing gaps, in place of four steps | The user found the design dull. It also finds the weak sentences by itself |
| 12-24 | Spotify and other sources later | The user's wish. See the plan |

## Design

- **Each screen is one strong colour:** listening is orange, repairing is blue, words are pink, the rest is white, or dark
  in dark mode. `setScreen` names the screen, and `styles.css` gives it its colours at the top.
- **One big thing on each screen:** the button, the sentence, the word.
- **Say it in words.** The user could not read a picture of bars, nor "Lost me". A screen says where one is and what to do,
  and a new picture needs a line that explains it.
- **The score is the share of sentences without a tap at the first listening,** or of pieces of 8 seconds without timed text.
  It counts only if 80% of the part was heard. From 95% a level is easy, under 70% hard: rules of thumb, not measured.
- **The level check** has two questions for each of four clips, written from the subtitles, and a last clip at native speed
  that one judges oneself. `judge` turns it into a stage. That is a suggestion, and can be changed under Today.
- **Selecting a word opens a sheet** at the top, clear of the keyboard, so that the place in the text is not lost.
- The three directions this was chosen from are on a design canvas of the user's.
- **The mascot is a penguin**, 企鹅 (qǐ'é), by the user's wish: penguins find each other in a crowd by voice. It is one
  drawing in `index.html` with a pose for each step, and sways only while something plays. It has its own place in the
  page: it never stands on a video. It wears no scarf, so as not to look like the penguin of Tencent's QQ.
- **Drawings show something true** (`drawings.js`): the melody of a word's tones, the lessons as beads on three wires,
  and the missed words of the last 10 parts. There is no moving sound wave, because the sound itself is not measured.
  The chart's blue and pink were computed to be apart for any colour vision; green and pink were not.
- **Bricolage Grotesque** for everything Latin, and **Andika** for pinyin (`fonts/`, SIL Open Font License): it has the a and g that Chinese textbooks use for pinyin. Characters come
  from the device's own font. Keep the files as they are: the licence reserves the name for unchanged ones.

## Sessions

- **2026-12-24**: chose lessons and method, built the app as one page, adapted it to a phone, then turned it into this
  repository with a tested core.
- **2026-12-29**: new design, with a mascot and drawings. The audio has its own tape in place of the browser's controls.
  Then: hard fresh episodes come back, and saved words can be changed and deleted.
  Then: TeaTime Chinese and Dashu Mandarin, timed text, and pinyin from the whole sentence.
  Then, from the first plan for the method: review in the speaker's voice, the two kinds of missed words, larger pinyin.
  Then: "Lost me" in place of the four steps, and a new look, chosen by the user from three directions.
  Then: Today, the level check, scores, and plainer words, because that was confusing.
- **2026-12-24, later**: published it. In a desktop browser the live page played a podcast and a video, and listed the
  fresh episodes.
