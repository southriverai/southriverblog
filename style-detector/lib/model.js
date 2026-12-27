// Logistic regression. A score of 1 means AI, 0 means Jaap.
import { features } from "./features.js";

const sigmoid = (z) => 1 / (1 + Math.exp(-z));

export function train(samples, { l2 = 0.02, steps = 1500, rate = 0.1 } = {}) {
  const X = samples.map((s) => features(s.text));
  const d = X[0].length;
  const mean = Array.from({ length: d }, (_, j) => X.reduce((a, x) => a + x[j], 0) / X.length);
  const sd = mean.map((mu, j) => Math.sqrt(X.reduce((a, x) => a + (x[j] - mu) ** 2, 0) / X.length) || 1);
  const Z = X.map((x) => x.map((v, j) => Math.max(-4, Math.min(4, (v - mean[j]) / sd[j]))));
  // Both writers count equally, however much text there is of each.
  const ai = samples.filter((s) => s.ai).length;
  const weight = samples.map((s) => 0.5 / (s.ai ? ai : samples.length - ai));
  const w = new Array(d).fill(0);
  let b = 0;
  for (let t = 0; t < steps; t++) {
    const g = new Array(d).fill(0);
    let gb = 0;
    Z.forEach((z, i) => {
      const e = weight[i] * (sigmoid(z.reduce((a, v, j) => a + v * w[j], b)) - (samples[i].ai ? 1 : 0));
      z.forEach((v, j) => (g[j] += e * v));
      gb += e;
    });
    for (let j = 0; j < d; j++) w[j] -= rate * (g[j] + l2 * w[j]);
    b -= rate * gb;
  }
  return { mean, sd, w, b };
}

export function contributions(model, text) {
  return features(text).map((v, j) => Math.max(-4, Math.min(4, (v - model.mean[j]) / model.sd[j])) * model.w[j]);
}

export const score = (model, text) => sigmoid(contributions(model, text).reduce((a, v) => a + v, model.b));
