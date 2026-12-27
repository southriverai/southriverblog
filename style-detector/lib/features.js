// Splits text into passages and measures how each one is written.
// Runs in Node and in the browser. It looks at grammar words, punctuation and rhythm,
// never at topic words, so it can't learn that one writer likes paragliding.

const WORDS = `a an the this that these those some any every each no all both many most more much few such other another
i me my you your we us our he she it its they them their who which what when where how why
is are was were be been being am do does did have has had can could will would should may might must
and or but so because if than as while though although however yet instead perhaps maybe
of to in on at by for with from into over through between about after before under around up down out off across against without within
not never always often usually sometimes still just only even also too very quite rather pretty really actually simply probably certainly
there here then now again once one two first last same own enough less least far well
something anything nothing everything someone anyone`.trim().split(/\s+/);

const count = (s, re) => (s.match(re) || []).length;

// Straight and curly quotes, and dash styles, come from the editor and not the writer.
export const normalize = (s) =>
  s.replace(/[‘’‛]/g, "'").replace(/[“”„]/g, '"').replace(/…/g, "...").replace(/\s+/g, " ").trim();

export const wordsOf = (s) => normalize(s).toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g) || [];

const sentencesOf = (s) =>
  normalize(s).split(/(?<=[.!?]["')]*)\s+(?=["'(]*[A-Z0-9])/).filter((x) => /[a-z]/i.test(x));

export const plainText = (md) =>
  md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/<(figure|script|style)\b[\s\S]*?<\/\1>/g, "")
    .replace(/\$\$[\s\S]*?\$\$/g, "")
    .replace(/\$[^$\n]+\$/g, "X")
    .replace(/^\[[^\]]+\]:.*$/gm, "")
    .replace(/\[?!\[[^\]]*\](\[[^\]]*\]|\([^)]*\))\]?(\([^)]*\))?/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/<[^>\n]+>/g, "")
    .replace(/\\([^\w\s])/g, "$1")
    .replace(/[*_`]+/g, "");

export const paragraphsOf = (md) =>
  plainText(md)
    .split(/\n+/)
    .map((p) => p.replace(/^\s*(>|[-+•]|\d+\.)\s+/, "").trim())
    .filter((p) => p && !/^(#|\||:?-{3,})/.test(p));

// Joins neighbouring paragraphs until a passage has at least `min` words.
export function passagesOf(md, min = 60) {
  const out = [];
  let held = [];
  let n = 0;
  for (const p of paragraphsOf(md)) {
    held.push(p);
    n += wordsOf(p).length;
    if (n >= min) {
      out.push(held);
      held = [];
      n = 0;
    }
  }
  if (held.length) out.length && n < min ? out[out.length - 1].push(...held) : out.push(held);
  return out.map((paragraphs) => paragraphs.join("\n"));
}

export const featureNames = [
  ...WORDS.map((w) => `word: ${w}`),
  "commas", "full stops", "question marks", "exclamation marks", "colons", "semicolons", "brackets", "quotation marks", "dashes",
  "contractions", "words ending in -ly", "long words", "average word length",
  "average sentence length", "variation in sentence length", "very short sentences", "very long sentences",
  "sentences with no comma", "sentences opening with an early comma", "sentences opening with And/But/So",
  "comma before and/or", "comma before but/which",
];

export function features(text) {
  const s = normalize(text);
  const words = wordsOf(text);
  const n = Math.max(words.length, 1);
  const tally = new Map();
  for (const w of words) tally.set(w, (tally.get(w) || 0) + 1);
  const sentences = sentencesOf(text);
  const m = Math.max(sentences.length, 1);
  const lengths = sentences.map((x) => wordsOf(x).length);
  const mean = lengths.reduce((a, b) => a + b, 0) / m;
  const sd = Math.sqrt(lengths.reduce((a, b) => a + (b - mean) ** 2, 0) / m);
  const share = (test) => sentences.filter(test).length / m;
  // Square roots stop one repeated word in a short passage from dominating.
  const rate = (c) => Math.sqrt((100 * c) / n);
  return [
    ...WORDS.map((w) => rate(tally.get(w) || 0)),
    rate(count(s, /,/g)), rate(count(s, /\.(?!\d)/g)), rate(count(s, /\?/g)), rate(count(s, /!/g)), rate(count(s, /:/g)),
    rate(count(s, /;/g)), rate(count(s, /\(/g)), rate(count(s, /"/g)), rate(count(s, /[–—]| - /g)),
    rate(count(s, /[a-z]'(?:s|t|re|ve|ll|d|m)\b/gi)), rate(words.filter((w) => w.length > 4 && w.endsWith("ly")).length),
    rate(words.filter((w) => w.length > 8).length), words.reduce((a, w) => a + w.length, 0) / n,
    mean, sd, share((x) => wordsOf(x).length <= 6), share((x) => wordsOf(x).length >= 30),
    share((x) => !x.includes(",")), share((x) => /^\W*(?:[\w'-]+\s+){0,5}[\w'-]+,/.test(x)), share((x) => /^\W*(And|But|So)\b/.test(x)),
    rate(count(s, /, (and|or)\b/g)), rate(count(s, /, (but|which)\b/g)),
  ];
}
