/** Small words that say how a speaker sees things. They go by fast, and change what a sentence means. */
const WORDS = [
  ["其实", "qí shí", "actually"],
  ["反正", "fǎn zhèng", "anyway"],
  ["毕竟", "bì jìng", "after all"],
  ["既然", "jì rán", "since, given that"],
  ["难怪", "nán guài", "no wonder"],
  ["何况", "hé kuàng", "let alone"],
  ["不至于", "bú zhì yú", "not that bad, wouldn't go so far"],
  ["居然", "jū rán", "surprisingly"],
  ["竟然", "jìng rán", "unexpectedly"],
  ["干脆", "gān cuì", "might as well"],
  ["到底", "dào dǐ", "really, after all (in questions)"],
  ["本来", "běn lái", "was meant to, to begin with"],
  ["原来", "yuán lái", "so that's it; originally"],
  ["简直", "jiǎn zhí", "simply, practically"],
];

const bare = (text) => text.replace(/[^\p{Script=Han}]/gu, "");

export const carriesAttitude = (text) => WORDS.some(([word]) => word === bare(text));

/** Those that are said in these lines { words: [characters, pinyin] }, as { word, pinyin, meaning }. */
export function attitudeIn(lines) {
  const said = lines.map(({ words }) => words.map(([text]) => bare(text)).join("")).join("\n");
  return WORDS.filter(([word]) => said.includes(word)).map(([word, pinyin, meaning]) => ({ word, pinyin, meaning }));
}
