// The detectors, simplest first. Each has fit(samples) -> (sample) => score,
// where a score above 0 means AI and below 0 means Jaap.
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { imitations } from "./corpus.js";
import { features, normalize, wordsOf } from "./features.js";

const average = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

// Remembers the vector of each text, because every fold asks again.
const cached = (f) => {
  const seen = new Map();
  return (text) => {
    if (!seen.has(text)) seen.set(text, f(text));
    return seen.get(text);
  };
};

export const commas = (text) => (100 * (text.match(/,/g) || []).length) / wordsOf(text).length;

function fitCommas(samples) {
  const cut = (average(samples.filter((s) => s.ai).map((s) => commas(s.text))) + average(samples.filter((s) => !s.ai).map((s) => commas(s.text)))) / 2;
  return (s) => commas(s.text) - cut;
}

// Mean 0 and spread 1 on the training passages, limited to 4 spreads.
function scaler(X) {
  const d = X[0].length;
  const mean = new Float64Array(d);
  const sd = new Float64Array(d);
  for (const x of X) for (let j = 0; j < d; j++) mean[j] += x[j] / X.length;
  for (const x of X) for (let j = 0; j < d; j++) sd[j] += (x[j] - mean[j]) ** 2 / X.length;
  for (let j = 0; j < d; j++) sd[j] = Math.sqrt(sd[j]) || 1;
  return (x) => Float64Array.from(x, (v, j) => Math.max(-4, Math.min(4, (v - mean[j]) / sd[j])));
}

// Burrows's Delta (2002): compare how often the commonest words occur with each writer's average.
function fitDelta(samples, size = 150) {
  const total = new Map();
  for (const s of samples) for (const w of wordsOf(s.text)) total.set(w, (total.get(w) || 0) + 1);
  const top = [...total].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, size).map(([w]) => w);
  const rates = (text) => {
    const words = wordsOf(text);
    const n = new Map();
    for (const w of words) n.set(w, (n.get(w) || 0) + 1);
    return top.map((w) => (n.get(w) || 0) / words.length);
  };
  const X = samples.map((s) => rates(s.text));
  const scale = scaler(X);
  const Z = X.map(scale);
  const centre = (ai) => top.map((_, j) => average(Z.filter((_, i) => samples[i].ai === ai).map((z) => z[j])));
  const [jaap, claude] = [centre(false), centre(true)];
  const distance = (z, c) => average(c.map((v, j) => Math.abs(z[j] - v)));
  const lean = (z) => distance(z, jaap) - distance(z, claude);
  // Most words are missing from a passage this short, which pulls every passage to the same side.
  // So the cut-off is the midpoint between the two writers, as for the commas.
  const cut = (average(Z.filter((_, i) => samples[i].ai).map(lean)) + average(Z.filter((_, i) => !samples[i].ai).map(lean))) / 2;
  return (s) => lean(scale(rates(s.text))) - cut;
}

const dot = (a, b) => {
  let t = 0;
  for (let i = 0; i < a.length; i++) t += a[i] * b[i];
  return t;
};

// Logistic regression, solved through the passage-by-passage products, which stays fast when there
// are thousands of features. Vectors are scaled so that `l2` means the same for every detector.
// Returns one scorer for each strength of the penalty.
function logistic(samples, prepare, strengths, steps = 1500, rate = 0.1) {
  const vector = prepare(samples);
  const X = samples.map(vector);
  const scale = scaler(X);
  const Z = X.map(scale);
  const n = Z.length;
  const size = 174 / average(Z.map((z) => dot(z, z)));
  const K = Z.map((a) => Float64Array.from(Z, (b) => size * dot(a, b)));
  const ai = samples.filter((s) => s.ai).length;
  const weight = samples.map((s) => 0.5 / (s.ai ? ai : n - ai));
  const solved = strengths.map((l2) => {
    const a = new Float64Array(n);
    let b = 0;
    for (let t = 0; t < steps; t++) {
      const e = K.map((row, i) => weight[i] * (1 / (1 + Math.exp(-dot(row, a) - b)) - (samples[i].ai ? 1 : 0)));
      for (let i = 0; i < n; i++) a[i] -= rate * (e[i] + l2 * a[i]);
      b -= rate * e.reduce((x, y) => x + y, 0);
    }
    return { a, b };
  });
  const products = (s) => {
    const z = scale(vector(s));
    return Z.map((zi) => size * dot(zi, z));
  };
  return (s) => {
    const k = products(s);
    return solved.map(({ a, b }) => dot(a, k) + b);
  };
}

const STRENGTHS = [0.02, 0.05, 0.2, 0.5];

// `prepare(training samples)` returns the function that turns a sample into numbers.
// The strength of the penalty is picked inside the training posts only.
// `cautious` also moves the line for calling something AI, to where at most 3% of Jaap's training passages,
// each scored while its topic was hidden, land on the wrong side.
const fitLogistic = (prepare, { cautious = false } = {}) => (samples) => {
  const topics = [...new Set(samples.map((s) => s.topic))];
  const jaap = [];
  const losses = topics.map((t) => {
    const f = logistic(samples.filter((s) => s.topic !== t), prepare, STRENGTHS);
    const held = samples.filter((s) => s.topic === t).map((s) => [s.ai, f(s)]);
    jaap.push(...held.filter(([ai]) => !ai).map(([, z]) => z));
    const side = (ai, k) => average(held.filter(([a]) => a === ai).map(([, z]) => Math.log1p(Math.exp(ai ? -z[k] : z[k]))));
    return STRENGTHS.map((_, k) => (side(true, k) + side(false, k)) / 2);
  });
  const loss = STRENGTHS.map((_, k) => average(losses.map((l) => l[k])));
  const l2 = STRENGTHS[loss.indexOf(Math.min(...loss))];
  const f = logistic(samples, prepare, [l2]);
  const own = jaap.map((z) => z[STRENGTHS.indexOf(l2)]).sort((a, b) => a - b);
  const line = cautious ? own[Math.ceil(0.97 * own.length) - 1] : 0;
  return Object.assign((s) => f(s)[0] - line, { l2 });
};

const grams = cached((text) => {
  const s = normalize(text).toLowerCase();
  const n = new Map();
  for (let i = 0; i + 3 <= s.length; i++) n.set(s.slice(i, i + 3), (n.get(s.slice(i, i + 3)) || 0) + 1);
  return { n, total: Math.max(s.length - 2, 1) };
});

// The 2,000 commonest runs of three characters.
function gramVectors(samples) {
  const total = new Map();
  for (const s of samples) for (const [g, c] of grams(s.text).n) total.set(g, (total.get(g) || 0) + c);
  const top = [...total].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 2000).map(([g]) => g);
  return (s) => {
    const { n, total: t } = grams(s.text);
    return top.map((g) => Math.sqrt((1000 * (n.get(g) || 0)) / t));
  };
}

// Embeddings are computed once by embed.py and saved by a hash of the text.
export const textKey = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);
const embeddingFile = (name) => new URL(`../data/embeddings/${name}.json`, import.meta.url);
function embeddingVectors(name, as = (text) => text) {
  let saved;
  return () => (s) => {
    saved ??= JSON.parse(readFileSync(embeddingFile(name), "utf8"));
    const v = saved[textKey(as(s.text))];
    if (!v) throw new Error(`No ${name} embedding for "${s.text.slice(0, 60)}...". Run embed.py again.`);
    return v;
  };
}

const measured = cached(features);

// Curly or straight quotes come from the editor, so this detector reads every text with straight ones.
export const straight = (text) => text.split("\n").map(normalize).join("\n");
// Adds the imitations to the training texts, but never on a topic that is being hidden.
const withImitations = (fit) => (samples) => {
  const topics = new Set(samples.map((s) => s.topic));
  return fit([...samples, ...imitations().filter((s) => topics.has(s.topic))]);
};

export const models = [
  { id: "commas", name: "Counting commas", fit: fitCommas },
  { id: "delta", name: "Burrows's Delta", fit: (s) => fitDelta(s) },
  { id: "grammar", name: "Grammar and rhythm", fit: fitLogistic(() => (s) => measured(s.text)) },
  { id: "characters", name: "Runs of three characters", fit: fitLogistic(gramVectors) },
  { id: "meaning", name: "Meaning embeddings", needs: "minilm", fit: fitLogistic(embeddingVectors("minilm")) },
  { id: "style", name: "Style embeddings", needs: "style", fit: fitLogistic(embeddingVectors("style")) },
  { id: "imitation", name: "Style embeddings plus imitations", needs: "style", fit: withImitations(fitLogistic(embeddingVectors("style", straight), { cautious: true })) },
].filter((m) => !m.needs || existsSync(embeddingFile(m.needs)));
