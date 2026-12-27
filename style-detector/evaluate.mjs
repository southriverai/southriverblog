// Tests the detector on text it was not trained on, then trains the final model.
// Writes results.json and model.json.
import { writeFileSync, readdirSync } from "node:fs";
import { featureNames, paragraphsOf, passagesOf, wordsOf } from "./lib/features.js";
import { MIN_WORDS, L2, read, samples, topics } from "./lib/corpus.js";
import { score, train } from "./lib/model.js";

const round = (x) => Math.round(x * 1000) / 1000;
const summary = (scores) => ({
  passages: scores.length,
  calledAI: scores.filter((p) => p > 0.5).length,
  mean: round(scores.reduce((a, b) => a + b, 0) / scores.length),
  scores: scores.map(round),
});
const scoreFile = (model, path) => summary(passagesOf(read(path), MIN_WORDS).map((t) => score(model, t)));

const all = samples();

// Leave one topic out: both texts on a topic are hidden while the model for that topic trains.
const held = [];
const byTopic = topics.map((t) => {
  const model = train(all.filter((s) => s.topic !== t.topic), { l2: L2 });
  const own = all.filter((s) => s.topic === t.topic).map((s) => ({ ...s, p: score(model, s.text) }));
  held.push(...own);
  return {
    topic: t.topic,
    jaap: summary(own.filter((s) => !s.ai).map((s) => s.p)),
    claude: summary(own.filter((s) => s.ai).map((s) => s.p)),
    edited: scoreFile(model, t.edited),
  };
});
const jaap = held.filter((s) => !s.ai);
const claude = held.filter((s) => s.ai);
const pairs = jaap.flatMap((j) => claude.map((c) => (c.p > j.p ? 1 : c.p === j.p ? 0.5 : 0)));

const model = train(all, { l2: L2 });
const scoreFolder = (dir) =>
  Object.fromEntries(readdirSync(new URL(`data/${dir}/`, import.meta.url)).sort().map((f) => [f.replace(".md", ""), scoreFile(model, `${dir}/${f}`)]));
const unseen = scoreFolder("test"); // written by AI, never trained on
const rewrite = scoreFolder("rewrite"); // the CCC post before and after Claude rewrote it to read less like AI
const others = scoreFolder("others"); // human, but not Jaap

// How far does one rule get: count the commas? The cut-off is the midpoint between the two
// writers, set without the topic being tested.
const commas = (text) => (100 * (text.match(/,/g) || []).length) / wordsOf(text).length;
const average = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const commaRight = { jaap: 0, claude: 0 };
for (const t of topics) {
  const rest = all.filter((s) => s.topic !== t.topic);
  const cut = (average(rest.filter((s) => s.ai).map((s) => commas(s.text))) + average(rest.filter((s) => !s.ai).map((s) => commas(s.text)))) / 2;
  for (const s of all.filter((x) => x.topic === t.topic)) if (commas(s.text) > cut === s.ai) commaRight[s.ai ? "claude" : "jaap"]++;
}
const commaRate = (paths) => round(commas(paths.flatMap((p) => paragraphsOf(read(p))).join("\n")));
const folder = (dir) => readdirSync(new URL(`data/${dir}/`, import.meta.url)).map((f) => `${dir}/${f}`);
const commaCalls = (path) => {
  const cut = (average(all.filter((s) => s.ai).map((s) => commas(s.text))) + average(all.filter((s) => !s.ai).map((s) => commas(s.text)))) / 2;
  const texts = passagesOf(read(path), MIN_WORDS);
  return { cut: round(cut), calledAI: texts.filter((t) => commas(t) > cut).length, passages: texts.length };
};
const commasOnUnseen = Object.fromEntries(folder("test").map((p) => [p.replace(/.*\/|\.md/g, ""), commaCalls(p)]));
const commasPer100 = {
  "Jaap's six posts": commaRate(folder("jaap")),
  "Claude on the same six topics": commaRate(folder("claude")),
  ...Object.fromEntries([...folder("test"), ...folder("others")].map((p) => [p.replace(/.*\/|\.md/g, ""), commaRate([p])])),
};

const ranked = model.w.map((w, i) => ({ name: featureNames[i], weight: round(w) })).sort((a, b) => a.weight - b.weight);
const results = {
  passageWords: MIN_WORDS,
  heldOut: {
    jaapRight: jaap.filter((s) => s.p <= 0.5).length, jaapTotal: jaap.length,
    claudeRight: claude.filter((s) => s.p > 0.5).length, claudeTotal: claude.length,
    auc: round(pairs.reduce((a, b) => a + b, 0) / pairs.length),
  },
  byTopic, unseen, rewrite, others, commaRight, commasOnUnseen, commasPer100,
  tells: { jaap: ranked.slice(0, 20), ai: ranked.slice(-20).reverse() },
};
writeFileSync(new URL("results.json", import.meta.url), JSON.stringify(results, null, 1) + "\n");
writeFileSync(new URL("model.json", import.meta.url), JSON.stringify({ ...model, features: featureNames }) + "\n");

console.log("Held out:", results.heldOut);
for (const t of byTopic) console.log(t.topic.padEnd(20), ...["jaap", "claude", "edited"].map((k) => `${k} ${t[k].calledAI}/${t[k].passages} AI (mean ${t[k].mean})`.padEnd(30)));
for (const [k, v] of Object.entries({ ...unseen, ...rewrite, ...others })) console.log(k.padEnd(32), `${v.calledAI}/${v.passages} AI, mean ${v.mean}`);
console.log("Commas only:", commaRight, commasOnUnseen, commasPer100);
const clear = held.filter((s) => Math.abs(s.p - 0.5) > 0.1);
console.log("Outside 0.4 to 0.6:", clear.filter((s) => s.p > 0.5 === s.ai).length, "of", clear.length);
console.log("Jaap:", ranked.slice(0, 20).map((x) => x.name + " " + x.weight).join(", "));
console.log("AI:", ranked.slice(-20).reverse().map((x) => x.name + " " + x.weight).join(", "));
