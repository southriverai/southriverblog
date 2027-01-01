// Compares the detectors on posts they were not trained on, then trains detector 3 for the box in the
// post. Writes results.json and model.json.
import { readdirSync, writeFileSync } from "node:fs";
import { featureNames, paragraphsOf, passagesOf } from "./lib/features.js";
import { MIN_WORDS, imitations, read, samples, topics, versions, versionText } from "./lib/corpus.js";
import { commas, models } from "./lib/models.js";
import { score, train } from "./lib/model.js";

const round = (x) => Math.round(x * 1000) / 1000;
const average = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const folder = (dir) => readdirSync(new URL(`data/${dir}/`, import.meta.url)).sort().map((f) => `${dir}/${f}`);
const nameOf = (path) => path.replace(/.*\/|\.md/g, "");
const passages = (path) => passagesOf(read(path), MIN_WORDS).map((text) => ({ text }));

const all = samples();
const names = topics.map((t) => t.topic);

// Leave one topic out: all texts on a topic are hidden while the detector for that topic trains.
const fakes = imitations();
const heldOut = (fit) => {
  const rows = [];
  const fooled = [];
  for (const t of names) {
    const f = fit(all.filter((s) => s.topic !== t));
    const go = (texts) => texts.filter((s) => s.topic === t).map((s) => ({ topic: t, ai: s.ai, z: f(s) }));
    rows.push(...go(all));
    fooled.push(...go(fakes));
  }
  return { rows, fooled };
};

// The two writers count equally here, because there is far more text by Jaap.
const balanced = (rows) => {
  const right = (ai) => {
    const own = rows.filter((r) => r.ai === ai);
    return own.filter((r) => r.z > 0 === ai).length / own.length;
  };
  return (right(true) + right(false)) / 2;
};

// Passages from one post resemble each other, so the uncertainty comes from redrawing whole topics.
let seed = 1;
const random = () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;
const draws = Array.from({ length: 2000 }, () => names.map(() => names[Math.floor(random() * names.length)]));
const redraw = (rows) => {
  const by = Object.fromEntries(names.map((t) => [t, rows.filter((r) => r.topic === t)]));
  return draws.map((d) => balanced(d.flatMap((t) => by[t])));
};
const range = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return [round(s[Math.floor(0.025 * s.length)]), round(s[Math.ceil(0.975 * s.length) - 1])];
};

let baseline;
const comparison = models.map(({ id, name, fit }, i) => {
  const { rows, fooled } = heldOut(fit);
  const drawn = redraw(rows);
  baseline ??= drawn;
  const right = (test) => rows.filter((r) => test(r) && r.z > 0 === r.ai).length;
  const final = fit(all);
  const called = (path, text = read(path)) => {
    const z = passagesOf(text, MIN_WORDS).map((t) => final({ text: t }));
    return { calledAI: z.filter((v) => v > 0).length, passages: z.length };
  };
  const ai = rows.filter((r) => r.ai);
  const jaap = rows.filter((r) => !r.ai);
  return {
    number: i + 1, id, name,
    jaapRight: right((r) => !r.ai), jaapTotal: jaap.length,
    claudeRight: right((r) => r.ai), claudeTotal: ai.length,
    imitationRight: fooled.filter((r) => r.z > 0).length, imitationTotal: fooled.length,
    right: right(() => true), total: rows.length,
    balanced: round(balanced(rows)), range: range(drawn),
    minusCommas: range(drawn.map((v, k) => v - baseline[k])),
    auc: round(average(jaap.flatMap((j) => ai.map((c) => (c.z > j.z ? 1 : c.z === j.z ? 0.5 : 0))))),
    byTopic: Object.fromEntries(names.map((t) => [t, { jaap: `${right((r) => r.topic === t && !r.ai)}/${jaap.filter((r) => r.topic === t).length}`, claude: `${right((r) => r.topic === t && r.ai)}/${ai.filter((r) => r.topic === t).length}` }])),
    unseen: Object.fromEntries(folder("test").map((p) => [nameOf(p), called(p)])),
    rewrite: Object.fromEntries(["rewrite/before.md", "rewrite/after.md"].map((p) => [nameOf(p), called(p)])),
    versions: Object.fromEntries(versions.map((v) => [v.id, called(v.path, versionText(v.path))])),
    others: Object.fromEntries(folder("others").map((p) => [nameOf(p), called(p)])),
  };
});

// Detector 3 in detail: it is the one in the box, and the one whose reasons can be read.
const grammar = models.find((m) => m.id === "grammar");
const { l2 } = grammar.fit(all);
const model = train(all, { l2 });
const summary = (scores) => ({ passages: scores.length, calledAI: scores.filter((p) => p > 0.5).length, mean: round(average(scores)) });
const box = {
  l2,
  edited: Object.fromEntries(
    topics.map((t) => {
      const f = grammar.fit(all.filter((s) => s.topic !== t.topic));
      const go = (path) => summary(passages(path).map((s) => sigmoid(f(s))));
      return [t.topic, { before: go(t.jaap), after: go(t.edited) }];
    }),
  ),
  rewrite: Object.fromEntries(folder("rewrite").map((p) => [nameOf(p), summary(passages(p).map((s) => score(model, s.text)))])),
};
const ranked = model.w.map((w, i) => ({ name: featureNames[i], weight: round(w) })).sort((a, b) => a.weight - b.weight);

const commaRate = (paths) => round(commas(paths.flatMap((p) => paragraphsOf(read(p))).join("\n")));
const results = {
  passageWords: MIN_WORDS,
  comparison, box,
  tells: { jaap: ranked.slice(0, 20), ai: ranked.slice(-20).reverse() },
  commasPer100: {
    "Jaap's six posts": commaRate(folder("spelling")),
    "Claude on the same six topics": commaRate(folder("claude")),
    ...Object.fromEntries([...folder("test"), ...folder("others")].map((p) => [nameOf(p), commaRate([p])])),
  },
};
writeFileSync(new URL("results.json", import.meta.url), JSON.stringify(results, null, 1) + "\n");
writeFileSync(new URL("model.json", import.meta.url), JSON.stringify({ ...model, features: featureNames }) + "\n");

const show = (o) => Object.values(o).map((v) => `${v.calledAI}/${v.passages}`).join(" ");
console.table(comparison.map((m) => ({ detector: `${m.number}. ${m.name}`, jaap: `${m.jaapRight}/${m.jaapTotal}`, claude: `${m.claudeRight}/${m.claudeTotal}`, imitations: `${m.imitationRight}/${m.imitationTotal}`, right: m.right, balanced: m.balanced, range: m.range.join(" to "), "minus commas": m.minusCommas.join(" to "), auc: m.auc, "CCC, Christmas": show(m.unseen), "rewrite": show(m.rewrite), "Alice, Emma, Moby": show(m.others), desk: m.byTopic["The desk"].jaap })));
console.table(Object.fromEntries(versions.map((v) => [v.name, { ...Object.fromEntries(comparison.map((m) => [m.id, `${m.versions[v.id].calledAI}/${m.versions[v.id].passages}`])), "commas per 100": round(commas(paragraphsOf(versionText(v.path)).join("\n"))) }])));
console.log(JSON.stringify(box), results.commasPer100);
