import { readFileSync } from "node:fs";
import { passagesOf } from "./features.js";

const DATA = new URL("../data/", import.meta.url);
export const MIN_WORDS = 100;
export const L2 = 0.2;

export const read = (path) => readFileSync(new URL(path, DATA), "utf8");

// Every topic has one text by each writer, so topic alone can't give the writer away.
export const topics = [
  ["Economist", "why-i-canceled-my-economist-subscription-after-20-years-of-reading-weekly", "why-i-canceled-my-economist-subscription"],
  ["Equality pulse", "the-equality-pulse", "the-equality-pulse"],
  ["Insane engineering", "the-insane-engineering-of-paragliding", "the-insane-engineering-of-paragliding"],
  ["Speed to fly 2026", "the-speed-to-fly-in-2026", "the-speed-to-fly"],
  ["Atmospherics", "a-slightly-more-advanced-model-for-paragliding-atmospherics", "paragliding-atmospherics"],
  ["The desk", "the-desk", "the-desk"],
].map(([topic, jaap, claude]) => ({ topic, jaap: `jaap/${jaap}.md`, edited: `edited/${jaap}.md`, claude: `claude/${claude}.md` }));

export const samples = () =>
  topics.flatMap((t) =>
    [["jaap", false], ["claude", true]].flatMap(([who, ai]) =>
      passagesOf(read(t[who]), MIN_WORDS).map((text) => ({ topic: t.topic, ai, text })),
    ),
  );
