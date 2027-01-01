// Prints every passage the comparison uses as JSON lines, for embed.py.
import { readdirSync } from "node:fs";
import { MIN_WORDS, read, samples, versions, versionText } from "./lib/corpus.js";
import { passagesOf } from "./lib/features.js";
import { textKey } from "./lib/models.js";

// Texts made with recipes/, as recipes/runs/<recipe>/<run>.md.
const RUNS = new URL("recipes/runs/", import.meta.url);
const runs = readdirSync(RUNS, { recursive: true }).filter((f) => f.endsWith(".md")).map((f) => `../recipes/runs/${f}`);
const files = ["test", "rewrite", "others"].flatMap((d) => readdirSync(new URL(`data/${d}/`, import.meta.url)).map((f) => `${d}/${f}`));
const texts = new Set([...samples().map((s) => s.text), ...files.flatMap((f) => passagesOf(read(f), MIN_WORDS)), ...runs.flatMap((f) => passagesOf(versionText(f), MIN_WORDS)), ...versions.flatMap((v) => passagesOf(versionText(v.path), MIN_WORDS))]);
for (const text of texts) console.log(JSON.stringify({ key: textKey(text), text }));
