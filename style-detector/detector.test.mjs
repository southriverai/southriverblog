import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { featureNames, features, paragraphsOf, passagesOf, wordsOf } from "./lib/features.js";
import { read, samples, topics } from "./lib/corpus.js";
import { score, train } from "./lib/model.js";

test("every feature has a name and a number", () => {
  for (const text of ["One, two and three.", "", "Hi"]) {
    const f = features(text);
    assert.equal(f.length, featureNames.length);
    assert.ok(f.every(Number.isFinite));
  }
});
test("quote style and spacing do not matter", () => {
  assert.deepEqual(features("“It’s fine,”  he said."), features('"It\'s fine," he said.'));
});
test("headings, tables, images and formulas are left out", () => {
  assert.deepEqual(paragraphsOf("# T\n\n| a | b |\n| :-- | --- |\n\n![x][image1]\n\n$$\nx = 1\n$$\n\nA [link](http://x.y) here.\n\n[image1]: a.png"), ["A link here."]);
});
test("passages keep all the words and reach the minimum length", () => {
  const md = read(topics[0].jaap);
  const passages = passagesOf(md, 100);
  assert.equal(passages.flatMap(wordsOf).length, paragraphsOf(md).flatMap(wordsOf).length);
  assert.ok(passages.every((p) => wordsOf(p).length >= 100));
});
test("a topic the model has not seen is still told apart", () => {
  const model = train(samples().filter((s) => s.topic !== "Insane engineering"));
  const mean = (path) => {
    const p = passagesOf(read(path), 100).map((t) => score(model, t));
    return p.reduce((a, b) => a + b, 0) / p.length;
  };
  assert.ok(mean(topics[2].jaap) < 0.3);
  assert.ok(mean(topics[2].claude) > 0.7);
});
test("the saved model matches the features", () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL("model.json", import.meta.url))).features, featureNames);
});
