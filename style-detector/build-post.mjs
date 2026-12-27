// Writes the post, with all its versions, from versions/ and results.json to post.md. The blog shows the
// copy in its database, so save the new text there too.
import { readFileSync, writeFileSync } from "node:fs";
import { versions } from "./lib/corpus.js";
import { fillAllVersions } from "./lib/post.js";

const results = JSON.parse(readFileSync(new URL("results.json", import.meta.url), "utf8"));
writeFileSync(new URL("post.md", import.meta.url), fillAllVersions(results));
console.log(`Wrote post.md with ${versions.length} versions`);
