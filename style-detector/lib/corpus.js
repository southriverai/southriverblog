import { existsSync, readFileSync } from "node:fs";
import { passagesOf } from "./features.js";

const DATA = new URL("../data/", import.meta.url);
export const MIN_WORDS = 100;

export const read = (path) => readFileSync(new URL(path, DATA), "utf8");

// The versions of the post, in the order of the table. {{...}} marks a table or chart that all share,
// and {{at:...}} a place that readers keep when they flip to another version.
// One marked `admin` shows only where Jaap is logged in, and the other versions do not count it.
// Jaap's own rewrite joins as soon as versions/human.md exists.
export const versions = [
  ["human", "Jaap, by hand"],
  ["full-slop", "Claude at full slop"],
  ["plain", "Claude without instructions"],
  ["humanizer", "Claude after the STE80 Humanizer"],
  ["jaap", "Claude pretending to be Jaap"],
  ["jaap-2", "Claude pretending to be Jaap, second try", { admin: true }],
  ["jaap-3", "Claude pretending to be Jaap, third try", { admin: true }],
].map(([id, name, { admin = false } = {}]) => ({ id, name, admin, path: `../versions/${id}.md` }))
  .filter((v) => existsSync(new URL(v.path, DATA)));
export const publicVersions = versions.filter((v) => !v.admin);
export const defaultVersion = versions.find((v) => v.id === "human") ?? versions.find((v) => v.id === "jaap");
export const versionText = (path) => read(path).replace(/^\{\{[\w:-]+\}\}$/gm, "");

// Every topic has one text by each writer, so topic alone can't give the writer away.
// Jaap's texts have their typos fixed (spelling.py), so that no detector can learn to look for those.
export const topics = [
  ["Economist", "economist", "why-i-canceled-my-economist-subscription-after-20-years-of-reading-weekly", "why-i-canceled-my-economist-subscription"],
  ["Equality pulse", "equality", "the-equality-pulse", "the-equality-pulse"],
  ["Insane engineering", "engineering", "the-insane-engineering-of-paragliding", "the-insane-engineering-of-paragliding"],
  ["Speed to fly 2026", "speed", "the-speed-to-fly-in-2026", "the-speed-to-fly"],
  ["Atmospherics", "atmospherics", "a-slightly-more-advanced-model-for-paragliding-atmospherics", "paragliding-atmospherics"],
  ["The desk", "desk", "the-desk", "the-desk"],
].map(([topic, imitation, jaap, claude]) => ({ topic, imitation, jaap: `spelling/${jaap}.md`, edited: `edited/${jaap}.md`, claude: `claude/${claude}.md` }));

// Claude pretending to be Jaap, two texts on each topic. Only the imitation detector trains on these.
export const imitations = () =>
  topics.flatMap(({ topic, imitation }) =>
    [1, 2].flatMap((n) => passagesOf(read(`imitation/${imitation}-${n}.md`), MIN_WORDS).map((text) => ({ topic, ai: true, text }))),
  );

export const samples = () =>
  topics.flatMap((t) =>
    [["jaap", false], ["claude", true]].flatMap(([who, ai]) =>
      passagesOf(read(t[who]), MIN_WORDS).map((text) => ({ topic: t.topic, ai, text })),
    ),
  );
