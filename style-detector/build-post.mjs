// Writes the post, with all its versions, from versions/ and results.json.
import { readFileSync, writeFileSync } from "node:fs";
import { versions } from "./lib/corpus.js";
import { fillAllVersions } from "./lib/post.js";

const results = JSON.parse(readFileSync(new URL("results.json", import.meta.url), "utf8"));
writeFileSync(new URL("../post_markdown/lets-talk-about-slop.md", import.meta.url), fillAllVersions(results));
console.log(`Wrote the post with ${versions.length} versions`);
