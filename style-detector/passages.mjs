// Prints every passage the comparison uses as JSON lines, for embed.py.
import { readdirSync } from "node:fs";
import { MIN_WORDS, imitations, read, samples, versions, versionText } from "./lib/corpus.js";
import { passagesOf } from "./lib/features.js";
import { straight, textKey } from "./lib/models.js";

// Texts made with recipes/, as recipes/runs/<recipe>/<run>.md.
const RUNS = new URL("recipes/runs/", import.meta.url);
const runs = readdirSync(RUNS, { recursive: true }).filter((f) => f.endsWith(".md")).map((f) => `../recipes/runs/${f}`);
const files = ["test", "rewrite", "others"].flatMap((d) => readdirSync(new URL(`data/${d}/`, import.meta.url)).map((f) => `${d}/${f}`));
const own = [...samples(), ...imitations()].map((s) => s.text);
const split = (path, text = versionText(path)) => passagesOf(text, MIN_WORDS);
const all = [...own, ...files.flatMap((f) => split(f, read(f))), ...runs.flatMap((f) => split(f)), ...versions.flatMap((v) => split(v.path))];
// The imitation detector reads every text with straight quotes, so those need numbers too.
const texts = new Set([...all, ...all.map(straight)]);
for (const text of texts) console.log(JSON.stringify({ key: textKey(text), text }));
