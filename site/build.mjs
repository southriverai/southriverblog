// Checks every post and builds dist/, the plain files: images, styling, scripts and the fonts of the
// formulas. The pages themselves come from api/index.mjs, because Jaap can change them on the blog.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { notFoundPage } from "./page.mjs";
import { readFiles } from "./posts.mjs";
import { renderPost } from "./render.mjs";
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
    ["The insane engineering of paragliding (Jaap)", read("spelling/the-insane-engineering-of-paragliding.md")],
    ["Alice in Wonderland (neither)", read("others/alice-in-wonderland.md")],
  ];
  const texts = examples.map(([name, source]) => ({ name, text: paragraphsOf(source).slice(0, 150).join("\n\n") }));
  await writeFile(path.join(to, "examples.json"), JSON.stringify(texts));
}

async function main() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist);

  const posts = readFiles();
  for (const { slug, body } of posts) {
    for (const [, src] of renderPost(body).html.matchAll(/<img[^>]* src="\/([^"]+)"/g)) {
      if (!existsSync(path.join(root, src))) throw new Error(`${slug} uses a missing image: ${src}`);
    }
  }
  await cp(path.join(root, "images"), path.join(dist, "images"), { recursive: true });
  await writeFile(path.join(dist, "404.html"), notFoundPage());
  await cp(path.join(root, "site/public"), dist, { recursive: true });
  await copyStyleDetector();
  const katexDist = path.join(root, "node_modules/katex/dist");
  await cp(path.join(katexDist, "katex.min.css"), path.join(dist, "katex/katex.min.css"));
  await cp(path.join(katexDist, "fonts"), path.join(dist, "katex/fonts"), { recursive: true });
  console.log(`Checked ${posts.length} posts`);
}

await main();
