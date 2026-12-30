/** Podcasts whose episodes are lessons, by the name used in PLAN. */
export const PODCASTS = {
  // It ended in 2018. Its transcripts are in the feed.
  slow: { source: "Slow Chinese 慢速中文", url: "https://kitchenknif.github.io/SlowChinese/podcast.rss" },
  // Has subtitles since episode 87.
  teatime: { source: "TeaTime Chinese 茶歇中文", url: "https://feeds.libsyn.com/330782" },
  // No text. Not in the plan, but in the level check.
  dashu: { source: "Dashu Mandarin", url: "https://anchor.fm/s/88ca316c/podcast/rss" },
};

/** Podcasts whose newest episodes are offered besides the lessons, from easy to native. */
export const FRESH_FEEDS = [
  {
    source: "Easy Mandarin News",
    url: "https://rss.buzzsprout.com/2509414.rss",
    about: "The news of the day, in 2 minutes.",
  },
  {
    source: "Chinese Around You",
    url: "https://feeds.redcircle.com/3b2e32f8-b4a2-4572-b48b-206b50742899",
    about: "Daily life, with its HSK level in the title.",
  },
  { ...PODCASTS.teatime, about: "History and culture in simple words, with text that follows the audio." },
  {
    ...PODCASTS.dashu,
    about: "Friends talking at full speed, for about 50 minutes. The hardest of the four.",
  },
];

// A number is an episode of Slow Chinese, "teatime-88" one of TeaTime Chinese; other text is the id of a YouTube video.
// Ids are the keys of people's progress: add lessons freely, but do not change a lesson's id.
const PLAN = {
  "Stage 1: Everyday life, more words": [
    [4, "Are Chinese people punctual?"],
    ["c_Oma7KoqO0", "Small talk"],
    [126, "Treating people to a meal"],
    ["i_Xw-kjNdU0", "Daily routines"],
    [182, "Do you like chocolate?"],
    ["ZQoiIKzAKug", "Renting an apartment"],
    [147, "Phone addiction"],
    ["HpiYcejvU9A", "What's your job?"],
    [143, "Instant noodles"],
    ["jjx3bZ5eO18", "Being scammed"],
    [113, "Buying train tickets"],
    ["UDT4V80Xmhg", "Two friends chatting"],
  ],
  "Stage 2: Opinions, work and relationships": [
    [104, "Finding a job in China"],
    ["IxR5I3HS2T8", "Love, money or health?"],
    [111, "Saving face"],
    ["pzdnuEa8a20", "Does money matter in love?"],
    [151, "Chinese-style education"],
    ["V9fbCgPQ-wc", "A university student's life"],
    [166, "Being single is a choice"],
    ["F_9S1aPg7Gw", "Why couples divorce"],
    [78, "The cost of dating"],
    ["BwonmOUA_Qk", "Men or women: who has it harder?"],
    [174, "Being a teacher in China"],
    ["aX-qaYy2TU4", "A TV anchor's midlife crisis"],
  ],
  "Stage 3: Society and the economy": [
    [192, "Mobile payments"],
    ["vTVuuJ5xBco", "How people feel about the economy"],
    [194, "The sharing economy"],
    ["Ncy0iuOTn0E", "Why young people 'let it rot'"],
    [176, "Beijing house prices"],
    ["fXh1TSKPMm8", "The three-child policy"],
    [83, "Smog"],
    ["lhYViU0hG_U", "Behaviour people find annoying"],
    [146, "Children left behind in villages"],
    ["g_oPAH6U4c4", "Beauty and white skin"],
  ],
  "Stage 4: Longer talks": [
    ["teatime-88", "Why students go abroad"],
    ["teatime-96", "What I saw in China"],
    ["teatime-92", "The success of Black Myth: Wukong"],
    ["teatime-93", "Zhang Qian and the Silk Road"],
    ["teatime-87", "China's space program"],
    ["teatime-91", "Assassinations in Chinese history"],
    ["teatime-98", "Xiang Yu, a hero's tragedy"],
    ["teatime-94", "Reading The Stranger by Chiung Yao"],
  ],
};

function recording(ref) {
  if (typeof ref === "number") return { podcast: "slow", episode: ref };
  const [, number] = /^teatime-(\d+)$/.exec(ref) ?? [];
  return number ? { podcast: "teatime", episode: Number(number) } : { video: ref };
}

export const STAGES = Object.keys(PLAN);

export const LESSONS = Object.entries(PLAN).flatMap(([stage, lessons]) =>
  lessons.map(([ref, title]) => ({
    id: String(ref),
    stage,
    title,
    ...recording(ref),
  })),
);

/** "Stage 1 of 4, lesson 3 of 12", or the podcast of a fresh episode. */
export function placeOf(lesson) {
  const own = LESSONS.filter(({ stage }) => stage === lesson.stage);
  const place = own.findIndex(({ id }) => id === lesson.id);
  if (place < 0) return lesson.source ?? "";
  return `Stage ${STAGES.indexOf(lesson.stage) + 1} of ${STAGES.length}, lesson ${place + 1} of ${own.length}`;
}

const watch = (source, pinyin) => (video, title) => ({ id: video, stage: "Watch", video, title, source, pinyin });
const easyMandarin = watch("Easy Mandarin", true);
const peppa = watch("小猪佩奇 Peppa Pig", false);
const spongeBob = watch("海绵宝宝 SpongeBob", false);
const littleFox = watch("Little Fox Chinese", false);

/** Videos to choose freely. The app hides those that are gone. `pinyin` says whether it is known to be in the picture. */
export const WATCH = [
  {
    name: "Real conversations",
    about: "People talking, with characters and pinyin in the picture.",
    videos: [
      easyMandarin("UDT4V80Xmhg", "Two friends chatting"),
      easyMandarin("c_Oma7KoqO0", "Small talk"),
      easyMandarin("ZQoiIKzAKug", "Renting an apartment"),
      easyMandarin("jjx3bZ5eO18", "Being scammed"),
    ],
  },
  {
    name: "Cartoons",
    about: "Everyday talk where you see what happens. They may have no pinyin.",
    videos: [
      spongeBob("FZrLLqBEsoM", "SpongeBob: Squidward's best moments"),
      spongeBob("HVtToEtbLTM", "SpongeBob: the pie"),
      spongeBob("sPvDpLGLINI", "SpongeBob: at the beach"),
      spongeBob("PDGnYOuinOQ", "SpongeBob: go ask my mum"),
      spongeBob("6Rg0aAQS9Zc", "SpongeBob: just breathe"),
      spongeBob("a5G0PIOpUbM", "SpongeBob: the milkshake licence, 1"),
      spongeBob("8et77wKMdrg", "SpongeBob: the milkshake licence, 2"),
      spongeBob("RfNJ1KVYYHE", "SpongeBob: I am not a girl"),
      peppa("R6uIPlEy-8E", "Painting with Daddy Pig"),
      peppa("TMH_AbWko2M", "The lighthouse"),
      peppa("8tZp3BDWOd8", "School camping, and more"),
      peppa("bVV52zJqFCc", "Mummy Pig's birthday, and more"),
      littleFox("-apWkjdWv50", "The magic marker, 1 to 12"),
    ],
  },
];
