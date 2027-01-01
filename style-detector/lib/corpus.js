import { existsSync, readFileSync } from "node:fs";
import { passagesOf } from "./features.js";

const DATA = new URL("../data/", import.meta.url);
export const MIN_WORDS = 100;

export const read = (path) => readFileSync(new URL(path, DATA), "utf8");

// The versions of the post, in the order of the table. {{...}} marks a table or chart that all share,
// and {{at:...}} a place that readers keep when they flip to another version.
// Jaap's own rewrite joins as soon as versions/human.md exists.
export const versions = [
  ["human", "Jaap, by hand"],
  ["full-slop", "Claude at full slop"],
  ["plain", "Claude without instructions"],
  ["humanizer", "Claude after the STE80 Humanizer"],
  ["no-commas", "Claude with the commas taken out"],
  ["jaap", "Claude pretending to be Jaap"],
].map(([id, name]) => ({ id, name, path: `../versions/${id}.md` }))
  .filter((v) => existsSync(new URL(v.path, DATA)));
export const defaultVersion = versions.find((v) => v.id === "human") ?? versions.find((v) => v.id === "jaap");
export const versionText = (path) => read(path).replace(/^\{\{[\w:-]+\}\}$/gm, "");

// Every topic has one text by each writer, so topic alone can't give the writer away.
// Jaap's texts have their typos fixed (spelling.py), so that no detector can learn to look for those.
export const topics = [
  ["Economist", "why-i-canceled-my-economist-subscription-after-20-years-of-reading-weekly", "why-i-canceled-my-economist-subscription"],
  ["Equality pulse", "the-equality-pulse", "the-equality-pulse"],
  ["Insane engineering", "the-insane-engineering-of-paragliding", "the-insane-engineering-of-paragliding"],
  ["Speed to fly 2026", "the-speed-to-fly-in-2026", "the-speed-to-fly"],
  ["Atmospherics", "a-slightly-more-advanced-model-for-paragliding-atmospherics", "paragliding-atmospherics"],
  ["The desk", "the-desk", "the-desk"],
].map(([topic, jaap, claude]) => ({ topic, jaap: `spelling/${jaap}.md`, edited: `edited/${jaap}.md`, claude: `claude/${claude}.md` }));

export const samples = () =>
  topics.flatMap((t) =>
    [["jaap", false], ["claude", true]].flatMap(([who, ai]) =>
      passagesOf(read(t[who]), MIN_WORDS).map((text) => ({ topic: t.topic, ai, text })),
    ),
  );
