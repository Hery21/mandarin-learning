# Handoff

Where the project stands, for whoever picks it up next. Tasks are in [plan.md](plan.md), pitfalls in
[edge-cases.md](edge-cases.md).

## Now (2026-12-29)

The app is online at https://hery21.github.io/mandarin-learning/, and every push to `main` updates it. Published on this
day: the new design with the penguin, TeaTime Chinese with timed text, Dashu Mandarin, better pinyin, hard fresh episodes
that come back, saved words that can be changed, larger pinyin, and review in the voice of the speaker.

Seen in a desktop browser at phone size: real audio from four of the five podcasts, and real text. The other sizes and
dark mode were seen with stand-ins. Not seen: a YouTube video playing since the new design, and audio from Easy Mandarin
News (see the edge cases). **It has not been seen on a real phone.**

### Start here on another computer

1. Clone the repository. `npm test` should pass, with Node 22 or newer.
2. `npm start`, then open http://localhost:8123.
3. Next task: "Online" in [plan.md](plan.md): the user goes through [checklist.md](checklist.md) on the phone.

Progress does not come along with the code. It is in the browser: move it with Progress → Save backup.

## What it is for

The learner knows pinyin, tones, and basic reading and writing, and speaks everyday Mandarin. What is missing: more
advanced words, and keeping up with native speed. So the goal is **to follow native conversation**. Speaking comes next.
Reading and writing can wait.

The method behind the four steps of a lesson:

- Text in characters and pinyin helps to pick up words, but one tends to read instead of listen. So the first listening is
  always without text, and the text comes second.
- Two problems feel the same but need different work: words one does not know (step 2), and known words one does not
  hear at speed (step 3). The form at the end counts both, and Progress says which is bigger.
- **Comprehension comes first.** Words are reviewed by ear, in the sentence and voice they came from. Each saved word is
  marked as new, or as known but not heard. A part always ends by listening once more without text.
- The order of topics roughly follows HSK 4, then HSK 5, then social issues.

## How the app works

Core (`src/core`, no browser, all tested):

- `lessons.js`: the lessons in their order, and the addresses of the feeds.
- `schedule.js`: parts of a lesson, what comes next, and the review of words.
- `state.js`: what is remembered, and whether a file or saved text is really that.
- `fresh.js`: progress of fresh episodes, which are not in the plan. `words.js`: changing saved words.
- `subtitles.js`: reads timed text, and finds the sentence at a time.
- `text.js`: titles, times, sentences, advice.

App (`src/app`):

- `main.js` starts it. `tabs.js` switches between the four screens and tells the others.
- `lesson.js`: the lesson screen, from opening a lesson to finishing its part. `transcript.js` and `word-form.js` are parts
  of that screen.
- `players.js`: `<audio>` and YouTube behind the same eight functions. A new kind of player goes here.
- `feeds.js`: reads podcasts live. `store.js`: the only one that touches `localStorage`.
- `drawings.js`: the mascot, the melody of a word, and the chart and beads in Progress.
- `words.js`, `lesson-list.js`, `progress.js`: the other three screens. `dom.js`: small helpers.

A lesson, step by step: `openLesson` → `findEpisode` or `loadYouTube` → a player → `tick` five times a second
(clock, loop, end of the part) → the form → `gradePart` → `openNextLesson`.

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
| 12-24 | Spotify and other sources later | The user's wish. See the plan |

## Design

- **The player is a blackboard**, fixed at the bottom within reach of a thumb. Yellow chalk is where you are, pink chalk
  is the loop: beyond that, only the count of due words and the penguin wear them. In dark mode the page is a board too.
- **Each step shows only what it needs:** no text in steps 1 and 4, and the form that ends a part only in step 4.
- **Selecting a word opens a sheet** at the top, clear of the keyboard, so that the place in the text is not lost.
- **The mascot is a penguin**, 企鹅 (qǐ'é), by the user's wish: penguins find each other in a crowd by voice. It is one
  drawing in `index.html` with a pose for each step, and sways only while something plays. It has its own place in the
  page: it never stands on a video. It wears no scarf, so as not to look like the penguin of Tencent's QQ.
- **Drawings show something true** (`drawings.js`): the melody of a word's tones, the lessons as beads on three wires,
  and the missed words of the last 10 parts. There is no moving sound wave, because the sound itself is not measured.
  The chart's blue and pink were computed to be apart for any colour vision; green and pink were not.
- **Andika** (`fonts/`, SIL Open Font License) has the a and g that Chinese textbooks use for pinyin. Characters come
  from the device's own font. Keep the files as they are: the licence reserves the name for unchanged ones.

## Sessions

- **2026-12-24**: chose lessons and method, built the app as one page, adapted it to a phone, then turned it into this
  repository with a tested core.
- **2026-12-29**: new design, with a mascot and drawings. The audio has its own tape in place of the browser's controls.
  Then: hard fresh episodes come back, and saved words can be changed and deleted.
  Then: TeaTime Chinese and Dashu Mandarin, timed text, and pinyin from the whole sentence.
  Then, from the first plan for the method: review in the speaker's voice, the two kinds of missed words, larger pinyin.
- **2026-12-24, later**: published it. In a desktop browser the live page played a podcast and a video, and listed the
  fresh episodes.
