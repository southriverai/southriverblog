// Builds dist/, the files that never change between deployments: styling, scripts, images and formulas'
// fonts. The pages themselves come from the database, through api/index.mjs.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connect, prepare } from "./db.mjs";
import { importPosts } from "./import.mjs";
import { defaultVersion, read, versionText } from "../style-detector/lib/corpus.js";
import { paragraphsOf } from "../style-detector/lib/features.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

// The "paste some text" box of the post "Let's talk about slop", with a few texts to try it on.
async function copyStyleDetector() {
  const from = path.join(root, "style-detector");
  const to = path.join(dist, "style-detector");
  for (const f of ["lib/features.js", "lib/model.js", "model.json"]) await cp(path.join(from, f), path.join(to, f));
  for (const f of ["tool.js", "tool.css", "versions.js", "versions.css"]) await cp(path.join(from, "page", f), path.join(to, f));
  const examples = [
    ["This post", versionText(defaultVersion.path)],
    ["CCC wings are dumb (AI)", read("test/ccc-wings-are-dumb.md")],
    ["The speed to fly at Christmas (AI)", read("test/the-speed-to-fly-at-christmas.md")],
    ["The insane engineering of paragliding (Jaap)", read("jaap/the-insane-engineering-of-paragliding.md")],
    ["Alice in Wonderland (neither)", read("others/alice-in-wonderland.md")],
  ];
  const texts = examples.map(([name, source]) => ({ name, text: paragraphsOf(source).slice(0, 150).join("\n\n") }));
  await writeFile(path.join(to, "examples.json"), JSON.stringify(texts));
}

// Stops here without a database, so that a blog without posts can never go live.
const db = connect();
await prepare(db);
await importPosts(db);
await db.end();

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
await cp(path.join(root, "site/public"), dist, { recursive: true });
await cp(path.join(root, "images"), path.join(dist, "images"), { recursive: true });
await copyStyleDetector();
const katex = path.join(root, "node_modules/katex/dist");
await cp(path.join(katex, "katex.min.css"), path.join(dist, "katex/katex.min.css"));
await cp(path.join(katex, "fonts"), path.join(dist, "katex/fonts"), { recursive: true });
