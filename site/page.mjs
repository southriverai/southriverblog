// The blog's pages as HTML, in the markup of the Riso theme (see public/riso/README.md).
// A post here is { slug, title, html, teaser, created_at, updated_at }; lists are newest first.
import { readFileSync } from "node:fs";
import { lookOf } from "./look.mjs";
import { escapeHtml } from "./render.mjs";

const NAME = "South River Blog";
const ABOUT = "Posts by Jaap Oosterbroek, mostly about paragliding.";
const filters = readFileSync(new URL("./riso-filters.svg", import.meta.url), "utf8").trim();

// The theme's settings: paper, typefaces, home page layout, the set of prints, and so on.
export const settings =
  "paper-auto tf-young bt-vollkorn case-lowercase corners-rounded links-underline head-left set-sky ps-flat photo-natural " +
  "wl-grid hl-dashboard cal-hidden arch-show pl-margin art-print slip-show prog-show fa-mountains search-off members-none date-dmy";

const iso = (date) => new Date(date).toISOString().slice(0, 10);
const shortDate = (date) => {
  const [year, month, day] = iso(date).split("-");
  return `<time class="dt" datetime="${iso(date)}">${day}.${month}.${year.slice(2)}</time>`;
};
const url = (post) => `/posts/${post.slug}`;
const topicUrl = (topic) => `/topics/${topic}`;
const print = (post, size, label) => {
  const { print: form } = lookOf(post.slug);
  const role = label ? `role="img" aria-label="${escapeHtml(label)}"` : 'aria-hidden="true"';
  return `<span class="print ${size}" data-seed="${post.slug}" data-pick="${form ? `hash-${form}` : ""}" ${role}></span>`;
};
const arrow = '<svg class="arrow" width="40" height="12" viewBox="0 0 40 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 6.5Q10 4 19 6.2T38 6M33 1.5L38.5 6L33 10.5"/></svg>';

function page({ title, description, body, template, math, here }) {
  const link = (href, text) => `<li><a href="${href}"${here === href ? ' aria-current="page"' : ""}>${text}</a></li>`;
  return `<!DOCTYPE html>
<html lang="en" dir="ltr" class="${settings}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>document.documentElement.classList.add("js")</script>
<title>${escapeHtml(title)}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${description}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/riso/fonts/young-serif-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/riso/fonts/vollkorn-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/riso/fonts.css">
<link rel="stylesheet" href="/riso/screen.css">
${math ? '<link rel="stylesheet" href="/katex/katex.min.css">\n' : ""}<link rel="stylesheet" href="/style.css">
</head>
<body class="${template}-template">
<a class="skip" href="#content">skip to content</a>
<header class="bar" id="top">
<a class="brand" href="/"><span class="brand-name">${NAME}</span></a>
<nav class="menu" aria-label="Main"><ul class="nav">${link("/writing", "writing")}${link("https://github.com/southriverai", "github")}</ul></nav>
<a class="to-top" href="#top" aria-label="back to top"></a>
</header>
${body}
<div class="foot-art" aria-hidden="true"></div>
<footer class="bar foot">
<div class="foot-a"><a class="foot-brand" href="/"><span class="foot-name">${NAME}</span></a><span>Jaap Oosterbroek</span></div>
<span class="foot-credit"><span class="by">riso, a free theme by <a href="https://www.pachathemes.com/">pacha themes</a></span></span>
</footer>
${filters}
<script src="/riso/main.js"></script>
</body>
</html>
`;
}

/** The article itself. The admin shows drafts with this too; those have no dates yet. */
export function article(post, end = "") {
  const { topic } = lookOf(post.slug);
  const updated = !post.created_at || iso(post.updated_at) === iso(post.created_at) ? "" : ` · updated ${shortDate(post.updated_at)}`;
  return `<article class="text">
<div class="lab"><span>${topic ? `<a href="${topicUrl(topic)}">${topic}</a>` : ""}</span><span>${post.created_at ? shortDate(post.created_at) : "not published yet"}${updated}</span></div>
<h1>${escapeHtml(post.title)}</h1>
<div class="rte">
${post.html}
</div>
${end}</article>`;
}

/** `older` and `newer` are the neighbouring posts, if there are any. */
export function postPage(post, { older, newer } = {}) {
  const turn = (to, which) =>
    to
      ? `<a href="${url(to)}" data-turn="${which}">${print(to, "p-mini")}<span><span class="pn-l">${which}</span><span class="pn-t">${escapeHtml(to.title)}</span></span></a>`
      : "";
  return page({
    title: `${post.title} | ${NAME}`,
    description: post.teaser,
    template: "post",
    math: post.html.includes('class="katex'),
    body: `<div class="progress" aria-hidden="true"></div>
<main id="content" class="post">
<div class="plate-col"><div class="plate-stick">
${print(post, "p-huge", `A print for ${post.title}`)}
</div></div>
${article(
  post,
  `<section class="slip" aria-labelledby="slip-t" data-key="${post.slug}">
<div class="slip-head"><span id="slip-t">date read</span><span>${NAME}</span></div>
<div class="slip-rows"><div class="slip-row"><span class="stamp" aria-live="polite"></span></div><div class="slip-row"></div><div class="slip-row"></div></div>
<div class="slip-foot"><span>stamp it when you finish. it stays on this device only.</span><button class="btn stamp-btn" type="button" aria-pressed="false">stamp it</button></div>
</section>
<nav class="pn" aria-label="More posts">${turn(older, "older")}${turn(newer, "newer")}</nav>
`,
)}
</main>`,
  });
}

/** The topics in use, the one with the most posts first: [["paragliding", 5], ...]. */
export function topicsOf(posts) {
  const count = new Map();
  for (const { slug } of posts) {
    const { topic } = lookOf(slug);
    if (topic) count.set(topic, (count.get(topic) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1]);
}

/** All posts, or those of one topic. */
export function writingPage(posts, topic) {
  const shown = topic ? posts.filter((post) => lookOf(post.slug).topic === topic) : posts;
  const chip = (href, text, n, on) =>
    `<a class="chip" href="${href}"${on ? ' aria-current="true"' : ""}>${text} <span class="cn">${n}</span></a>`;
  const chips = [
    chip("/writing", "all", posts.length, !topic),
    ...topicsOf(posts).map(([name, n]) => chip(topicUrl(name), name, n, name === topic)),
  ];
  const cells = shown.map(
    (post) => `<a class="cell" href="${url(post)}">
${print(post, "p-cell")}
<span class="cell-meta"><span>${lookOf(post.slug).topic ?? ""}</span>${shortDate(post.created_at)}</span>
<span class="cell-t">${escapeHtml(post.title)}</span>
</a>`,
  );
  const heading = topic ?? "writing";
  return page({
    title: `${heading[0].toUpperCase()}${heading.slice(1)} | ${NAME}`,
    description: ABOUT,
    template: "writing",
    here: topic ? undefined : "/writing",
    // Not the theme's "writing" class: that makes its script build the topic buttons itself.
    body: `<main id="content">
<div class="pagehead"><h1>${heading}</h1><p class="serif">${topic ? `Everything about ${topic}, newest first.` : "Everything, newest first."}</p></div>
<nav class="tools-row" aria-label="Topics"><div class="chips">${chips.join("")}</div></nav>
<div class="sheet-grid">
${cells.join("\n")}
</div>
</main>`,
  });
}

export function homePage(posts) {
  const [latest, ...rest] = posts;
  if (!latest) {
    return page({
      title: NAME,
      description: ABOUT,
      template: "home",
      body: `<main id="content">\n<div class="pagehead"><h1>soon</h1><p class="serif">There are no posts yet.</p></div>\n</main>`,
    });
  }
  const count = (n, text, cls = "") => `<div><span class="num ${cls}">${n}</span><span${cls ? ` class="${cls}-l"` : ""}>${text}</span></div>`;
  const recent = rest
    .slice(0, 5)
    .map((p) => `<li><a href="${url(p)}">${print(p, "p-mini")}<span class="rt">${escapeHtml(p.title)}</span>${shortDate(p.created_at)}</a></li>`);
  const topics = topicsOf(posts).map(
    ([name, n]) =>
      `<li><a href="${topicUrl(name)}"><span class="tg">${name}</span><span class="pips" style="--n:${n}" aria-hidden="true"></span><span>${n}</span></a></li>`,
  );
  // The theme's script fills the numbers and the archive from this list.
  const data = posts.map((post) => {
    const { topic = "", print: form } = lookOf(post.slug);
    return `<li data-d="${iso(post.created_at)}" data-tag="${topic}" data-tagname="${topic}" data-seed="${post.slug}" data-pick="${form ? `hash-${form}` : ""}" data-url="${url(post)}">${escapeHtml(post.title)}</li>`;
  });
  return page({
    title: NAME,
    description: ABOUT,
    template: "home",
    body: `<main id="content" class="home">
<h1 class="sr">${NAME}</h1>
<div class="dash">
<article class="tile t-latest">
<div class="lab"><span>latest</span>${shortDate(latest.created_at)}</div>
<a class="latest" href="${url(latest)}">${print(latest, "p-big")}<span class="latest-txt"><span class="h2">${escapeHtml(latest.title)}</span><span class="serif">${latest.teaser}</span><span class="go">read the post ${arrow}</span></span></a>
</article>
<section class="tile t-about" aria-labelledby="about-t">
<div class="lab"><span>about</span></div>
<h2 id="about-t" class="wordmark">${NAME}</h2>
<p class="serif">${ABOUT}</p>
</section>
<section class="tile t-count" aria-label="Numbers">
<div class="counts">
${count(posts.length, "posts")}
${count(topics.length, "topics", "n-topics")}
${count(0, "days since the last post", "n-days")}
</div>
</section>
<section class="tile t-recent" aria-labelledby="recent-t">
<div class="lab"><span id="recent-t">recent</span><a href="/writing">all ${posts.length}</a></div>
<ul class="recent">
${recent.join("\n")}
</ul>
</section>
<section class="tile t-shuffle" aria-labelledby="sh-t">
<div class="lab"><span id="sh-t">from the archive</span><span class="sh-date"></span></div>
<a class="shuf" href="/writing"><span class="print p-mid" aria-hidden="true"></span><span class="st"></span></a>
<button class="btn ghost sh-next" type="button">another one</button>
</section>
<section class="tile t-tags" aria-labelledby="tags-t">
<div class="lab"><span id="tags-t">topics</span></div>
<ul class="tags">
${topics.join("\n")}
</ul>
</section>
</div>
<ul class="post-data" hidden>
${data.join("\n")}
</ul>
</main>`,
  });
}

export const notFoundPage = () =>
  page({
    title: `Page not found | ${NAME}`,
    description: ABOUT,
    template: "error",
    body: `<main id="content">
<div class="pagehead"><h1>not here</h1><p class="serif">That page does not exist. <a href="/writing">See all posts</a>.</p></div>
</main>`,
  });
