import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { featureNames, features, paragraphsOf, passagesOf, wordsOf } from "./lib/features.js";
import { read, samples, topics, versions, versionText } from "./lib/corpus.js";
import { models } from "./lib/models.js";
import { fillPost } from "./lib/post.js";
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
test("every version of the post states the same numbers", () => {
  const numbers = (v) => new Set(versionText(v.path).replace(/2,000/g, "2000").match(/\d+/g));
  const [first, ...rest] = versions.map(numbers);
  for (const n of rest) assert.deepEqual([...n].sort(), [...first].sort());
});
test("the post is built from the results as they are now", () => {
  const results = JSON.parse(readFileSync(new URL("results.json", import.meta.url)));
  assert.equal(readFileSync(new URL("../post_markdown/the-slob-and-the-slop.md", import.meta.url), "utf8"), fillPost(read("../versions/jaap.md"), results));
});
test("comma counting separates the two writers on a topic it has not seen", () => {
  const all = samples();
  const f = models[0].fit(all.filter((s) => s.topic !== "Economist"));
  const held = all.filter((s) => s.topic === "Economist");
  assert.ok(held.filter((s) => f(s) > 0 === s.ai).length >= held.length - 2);
});
