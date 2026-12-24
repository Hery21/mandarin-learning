/** Feed with audio and transcripts of the podcast Slow Chinese (慢速中文), which ended in 2018. */
export const SLOW_CHINESE = "https://kitchenknif.github.io/SlowChinese/podcast.rss";

/** Podcasts whose newest episodes are offered besides the lessons. */
export const FRESH_FEEDS = [
  { source: "Easy Mandarin News", url: "https://rss.buzzsprout.com/2509414.rss" },
  { source: "Chinese Around You", url: "https://feeds.redcircle.com/3b2e32f8-b4a2-4572-b48b-206b50742899" },
];

// A number is an episode of Slow Chinese; text is the id of a YouTube video.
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
};

export const STAGES = Object.keys(PLAN);

export const LESSONS = Object.entries(PLAN).flatMap(([stage, lessons]) =>
  lessons.map(([ref, title]) => ({
    id: String(ref),
    stage,
    title,
    ...(typeof ref === "number" ? { episode: ref } : { video: ref }),
  })),
);
