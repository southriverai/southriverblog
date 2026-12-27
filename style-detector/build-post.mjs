// Writes the post from one of its versions: node build-post.mjs [version, "jaap" by default]
import { readFileSync, writeFileSync } from "node:fs";
import { read } from "./lib/corpus.js";
import { fillPost } from "./lib/post.js";

const results = JSON.parse(readFileSync(new URL("results.json", import.meta.url), "utf8"));
const version = process.argv[2] ?? "jaap";
writeFileSync(new URL("../post_markdown/the-slob-and-the-slop.md", import.meta.url), fillPost(read(`../versions/${version}.md`), results));
console.log(`Wrote the post from versions/${version}.md`);
