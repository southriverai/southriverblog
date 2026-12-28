// Builds the blog into dist/: a home page, a page with all posts, one per topic and one per post, and the images the posts use.
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { homePage, notFoundPage, postPage, topicsOf, writingPage } from "./page.mjs";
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
    ["CCC wings are dumb (AI)", read("../../post_markdown/ccc-wings-are-dumb.md")],
    ["The speed to fly at Christmas (AI)", read("test/the-speed-to-fly-at-christmas.md")],
    ["The insane engineering of paragliding (Jaap)", read("jaap/the-insane-engineering-of-paragliding.md")],
    ["Alice in Wonderland (neither)", read("others/alice-in-wonderland.md")],
  ];
  const texts = examples.map(([name, source]) => ({ name, text: paragraphsOf(source).slice(0, 150).join("\n\n") }));
  await writeFile(path.join(to, "examples.json"), JSON.stringify(texts));
}

async function main() {
  await rm(dist, { recursive: true, force: true });
  for (const dir of ["posts", "topics"]) await mkdir(path.join(dist, dir), { recursive: true });

  const { files } = JSON.parse(await readFile(path.join(root, "post_markdown/manifest.json"), "utf8"));
  const listed = new Set(files.map((f) => f.filename));
  const unlisted = (await readdir(path.join(root, "post_markdown"))).filter((f) => f.endsWith(".md") && !listed.has(f));
  if (unlisted.length) throw new Error(`Not in post_markdown/manifest.json: ${unlisted.join(", ")}`);
  const posts = [];
  for (const { filename, created_at, updated_at } of files) {
    const source = await readFile(path.join(root, "post_markdown", filename), "utf8");
    posts.push({ slug: filename.replace(/\.md$/, ""), created_at, updated_at, ...renderPost(source) });
  }
  posts.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const images = new Set();
  for (const [i, post] of posts.entries()) {
    for (const [, src] of post.html.matchAll(/<img[^>]* src="\/([^"]+)"/g)) {
      if (!existsSync(path.join(root, src))) throw new Error(`${post.slug} uses a missing image: ${src}`);
      images.add(src);
    }
    const html = postPage(post, { older: posts[i + 1], newer: posts[i - 1] });
    await writeFile(path.join(dist, "posts", `${post.slug}.html`), html);
  }
  for (const src of images) await cp(path.join(root, src), path.join(dist, src));

  await writeFile(path.join(dist, "index.html"), homePage(posts));
  await writeFile(path.join(dist, "writing.html"), writingPage(posts));
  for (const [topic] of topicsOf(posts)) await writeFile(path.join(dist, "topics", `${topic}.html`), writingPage(posts, topic));
  await writeFile(path.join(dist, "404.html"), notFoundPage());

  await cp(path.join(root, "site/public"), dist, { recursive: true });
  await copyStyleDetector();
  const katexDist = path.join(root, "node_modules/katex/dist");
  await cp(path.join(katexDist, "katex.min.css"), path.join(dist, "katex/katex.min.css"));
  await cp(path.join(katexDist, "fonts"), path.join(dist, "katex/fonts"), { recursive: true });
  console.log(`Built ${posts.length} posts and ${images.size} images`);
}

await main();
