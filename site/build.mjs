// Builds the blog into dist/: a home page, one page per post, and the images the posts use.
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { escapeHtml, renderPost } from "./render.mjs";
import { defaultVersion, read, versionText } from "../style-detector/lib/corpus.js";
import { paragraphsOf } from "../style-detector/lib/features.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const siteUrl = "https://blog.southriverai.com";
const date = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const page = ({ title, description, body, image, math, url }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${description}">
${url ? `<link rel="canonical" href="${siteUrl}${url}">\n<meta property="og:url" content="${siteUrl}${url}">\n` : ""}${image ? `<meta property="og:image" content="${image}">\n` : ""}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${math ? '<link rel="stylesheet" href="/katex/katex.min.css">\n' : ""}<link rel="stylesheet" href="/style.css">
</head>
<body>
<header><a href="/">South River Blog</a></header>
<main>
${body}
</main>
<footer>Jaap Oosterbroek · <a href="https://github.com/southriverai">GitHub</a></footer>
</body>
</html>
`;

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
  await mkdir(path.join(dist, "posts"), { recursive: true });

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
  for (const post of posts) {
    for (const [, src] of post.html.matchAll(/<img[^>]* src="\/([^"]+)"/g)) {
      if (!existsSync(path.join(root, src))) throw new Error(`${post.slug} uses a missing image: ${src}`);
      images.add(src);
    }
    const updated = date(post.updated_at) === date(post.created_at) ? "" : ` · updated ${date(post.updated_at)}`;
    await writeFile(
      path.join(dist, "posts", `${post.slug}.html`),
      page({
        title: `${post.title} | South River Blog`,
        description: post.teaser,
        url: `/posts/${post.slug}`,
        math: post.html.includes('class="katex'),
        body: `<article>\n<h1>${escapeHtml(post.title)}</h1>\n<p class="date">${date(post.created_at)}${updated}</p>\n${post.html}\n</article>\n<p class="back"><a href="/">All posts</a></p>`,
      }),
    );
  }
  for (const src of images) await cp(path.join(root, src), path.join(dist, src));

  const list = posts
    .map(
      (p) =>
        `<li><a href="/posts/${p.slug}"><h2>${escapeHtml(p.title)}</h2><p class="date">${date(p.created_at)}</p><p>${p.teaser}</p></a></li>`,
    )
    .join("\n");
  const home = { title: "South River Blog", description: "Posts by Jaap Oosterbroek, mostly about paragliding." };
  await writeFile(path.join(dist, "index.html"), page({ ...home, url: "/", body: `<ul class="posts">\n${list}\n</ul>` }));
  await writeFile(
    path.join(dist, "404.html"),
    page({ ...home, title: "Page not found | South River Blog", body: '<h1>Page not found</h1>\n<p>That page does not exist. <a href="/">See all posts</a>.</p>' }),
  );

  await cp(path.join(root, "site/public"), dist, { recursive: true });
  await copyStyleDetector();
  const katexDist = path.join(root, "node_modules/katex/dist");
  await cp(path.join(katexDist, "katex.min.css"), path.join(dist, "katex/katex.min.css"));
  await cp(path.join(katexDist, "fonts"), path.join(dist, "katex/fonts"), { recursive: true });
  console.log(`Built ${posts.length} posts and ${images.size} images`);
}

await main();
