// Checks every post and builds dist/, the plain files: images, styling, scripts and the fonts of the
// formulas. The pages themselves come from api/index.mjs, because Jaap can change them on the blog.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { notFoundPage } from "./page.mjs";
import { readFiles } from "./posts.mjs";
import { renderPost } from "./render.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

// The bar that flips between the versions of a post.
async function copyVersionBar() {
  for (const f of ["versions.js", "versions.css"]) await cp(path.join(root, "style-detector/page", f), path.join(dist, "style-detector", f));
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
  // A draft's images are not plain files: app.mjs gives them only to Jaap.
  const hidden = new Set(posts.filter((p) => p.draft).map((p) => path.join(root, "images", p.slug)));
  await cp(path.join(root, "images"), path.join(dist, "images"), { recursive: true, filter: (from) => !hidden.has(from) });
  await writeFile(path.join(dist, "404.html"), notFoundPage());
  await cp(path.join(root, "site/public"), dist, { recursive: true });
  await copyVersionBar();
  const katexDist = path.join(root, "node_modules/katex/dist");
  await cp(path.join(katexDist, "katex.min.css"), path.join(dist, "katex/katex.min.css"));
  await cp(path.join(katexDist, "fonts"), path.join(dist, "katex/fonts"), { recursive: true });
  console.log(`Checked ${posts.length} posts`);
}

await main();
