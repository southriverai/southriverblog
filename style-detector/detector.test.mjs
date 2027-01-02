import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { featureNames, features, paragraphsOf, passagesOf, wordsOf } from "./lib/features.js";
import { defaultVersion, imitations, publicVersions, read, samples, topics, versions, versionText } from "./lib/corpus.js";
import { models } from "./lib/models.js";
import { fillAllVersions } from "./lib/post.js";
import { renderPost } from "../site/render.mjs";
import { mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { prompt } from "./recipes/prompt.mjs";
import { ask, nextNumber, waysFor, writeSet } from "./recipes/run.mjs";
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
test("every version Claude wrote states the same numbers", () => {
  const numbers = (v) => new Set(versionText(v.path).replace(/2,000/g, "2000").match(/\d+/g));
  const [first, ...rest] = publicVersions.filter((v) => v.id !== "human").map(numbers);
  for (const n of rest) assert.deepEqual([...n].sort(), [...first].sort());
});
test("the post is built from the results as they are now", () => {
  const results = JSON.parse(readFileSync(new URL("results.json", import.meta.url)));
  assert.equal(readFileSync(new URL("../post_markdown/lets-talk-about-slop.md", import.meta.url), "utf8"), fillAllVersions(results));
});
test("every version has the same places to flip between, in the same order", () => {
  const places = (v) => read(v.path).match(/^\{\{.+\}\}$/gm);
  for (const v of versions) assert.deepEqual(places(v), places(versions[0]), v.id);
});
test("a version for Jaap only is marked as such, and the public ones do not mention it", () => {
  const post = fillAllVersions(JSON.parse(readFileSync(new URL("results.json", import.meta.url))));
  const hidden = versions.filter((v) => v.admin);
  // The versions for Jaap only come last, and everything before them is public.
  const shown = post.slice(0, post.indexOf(`data-version="${hidden[0]?.id}"`));
  for (const v of hidden) {
    const [, , rest] = post.match(new RegExp(`^([\\s\\S]*)(<div class="version" data-version="${v.id}"[\\s\\S]*?\\n</div>)`)) ?? [];
    assert.match(rest, / data-admin data-nosnippet hidden>/);
    assert.ok(rest.includes(`| ${v.name} |`) && !shown.includes(v.name));
  }
});
test("readers without scripts see one version, and who wrote it", () => {
  const { html, teaser } = renderPost(fillAllVersions(JSON.parse(readFileSync(new URL("results.json", import.meta.url)))));
  const tags = html.match(/<div class="version"[^>]*>/g);
  assert.equal(tags.length, versions.length);
  assert.equal(tags.filter((t) => !t.endsWith(" hidden>")).length, 1);
  if (defaultVersion.id !== "human") assert.match(teaser, /^Written by Claude/);
  const shared = html.replace(/<div class="version"[\s\S]*<\/div>(?=\s*<link)/, "|").split("|");
  for (const part of shared) assert.ok(part.includes("southriverblog/tree/main/style-detector"));
});
test("comma counting separates the two writers on a topic it has not seen", () => {
  const all = samples();
  const f = models[0].fit(all.filter((s) => s.topic !== "Economist"));
  const held = all.filter((s) => s.topic === "Economist");
  assert.ok(held.filter((s) => f(s) > 0 === s.ai).length >= held.length - 2);
});
test("the imitation detector catches more imitations than the style detector, on a topic it has not seen", () => {
  const hidden = "Economist";
  const caught = (id) => {
    const f = models.find((m) => m.id === id).fit(samples().filter((s) => s.topic !== hidden));
    return imitations().filter((s) => s.topic === hidden && f(s) > 0).length;
  };
  assert.ok(caught("imitation") > caught("style"));
});
const fakeClient = (answer, seen = []) => ({ messages: { stream: (request) => (seen.push(request), { finalMessage: async () => answer(request) }) } });
const answered = (text) => ({ model: "m-1", stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text }], usage: { input_tokens: 10, output_tokens: 5 } });
test("a recipe run sends only the prompt, and saves the text with its settings", async () => {
  const seen = [];
  const folder = mkdtempSync(path.join(tmpdir(), "runs-"));
  const notes = "- a note";
  const used = await writeSet(fakeClient(() => answered("It flew high, low, and far."), seen), { ways: ["plain", "jaap"], notes, name: "n", number: nextNumber(folder, "n"), model: "m", effort: "medium", folder });
  assert.deepEqual(seen.map((r) => r.messages), ["plain", "jaap"].map((w) => [{ role: "user", content: prompt(w, notes) }]));
  for (const r of seen) assert.deepEqual(Object.keys(r).sort(), ["max_tokens", "messages", "model", "output_config"]);
  assert.deepEqual(used, { input_tokens: 20, output_tokens: 10 });
  assert.deepEqual(readdirSync(folder).sort(), ["jaap", "plain"]);
  assert.equal(readFileSync(path.join(folder, "plain/n-1.md"), "utf8"), "It flew high, low, and far.\n");
  assert.equal(JSON.parse(readFileSync(path.join(folder, "plain/n-1.json"), "utf8")).served_by, "m-1");
  assert.equal(nextNumber(folder, "n"), 2);
  assert.deepEqual(waysFor("humanizer"), ["plain", "humanizer"]);
});
test("a recipe run stops when the answer is refused or cut off", async () => {
  for (const stop_reason of ["refusal", "max_tokens"]) await assert.rejects(ask(fakeClient(() => ({ ...answered("x"), stop_reason })), {}), new RegExp(stop_reason));
});
