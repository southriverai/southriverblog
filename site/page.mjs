// The blog's public pages as HTML.
import { escapeHtml, renderPost } from "./render.mjs";

const day = (date) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const SITE = "https://blog.southriverai.com";

const page = ({ title, description, body, math, url }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${description}">
${url ? `<link rel="canonical" href="${SITE}${url}">\n<meta property="og:url" content="${SITE}${url}">\n` : ""}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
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

const home = { title: "South River Blog", description: "Posts by Jaap Oosterbroek, mostly about paragliding." };

/** The article as readers see it. The admin shows drafts with this too. */
export function article({ title, html, published_at, updated_at }) {
  const updated = published_at && day(updated_at) !== day(published_at) ? ` · updated ${day(updated_at)}` : "";
  return `<article>\n<h1>${escapeHtml(title)}</h1>\n<p class="date">${published_at ? day(published_at) : "Not published yet"}${updated}</p>\n${html}\n</article>`;
}

export function postPage(post) {
  const rendered = renderPost(post.live_body);
  return page({
    title: `${rendered.title} | South River Blog`,
    description: rendered.teaser,
    url: `/posts/${post.slug}`,
    math: rendered.html.includes('class="katex'),
    body: `${article({ ...post, ...rendered })}\n<p class="back"><a href="/">All posts</a></p>`,
  });
}

/** `posts` are the published posts, newest first. */
export function homePage(posts) {
  const list = posts
    .map((post) => {
      const { title, teaser } = renderPost(post.live_body);
      return `<li><a href="/posts/${post.slug}"><h2>${escapeHtml(title)}</h2><p class="date">${day(post.published_at)}</p><p>${teaser}</p></a></li>`;
    })
    .join("\n");
  return page({ ...home, url: "/", body: `<ul class="posts">\n${list}\n</ul>` });
}

export const notFoundPage = () =>
  page({
    ...home,
    title: "Page not found | South River Blog",
    body: '<h1>Page not found</h1>\n<p>That page does not exist. <a href="/">See all posts</a>.</p>',
  });
