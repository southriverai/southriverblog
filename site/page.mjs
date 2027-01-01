// The blog's pages as HTML.
import { escapeHtml, renderPost } from "./render.mjs";

const siteUrl = "https://blog.southriverai.com";
const date = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const page = ({ title, description, body, math, url, head = "", login = "/login", end = "" }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${description}">
${url ? `<link rel="canonical" href="${siteUrl}${url}">\n<meta property="og:url" content="${siteUrl}${url}">\n` : ""}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${math ? '<link rel="stylesheet" href="/katex/katex.min.css">\n' : ""}<link rel="stylesheet" href="/style.css">
${head}</head>
<body>
<header><a href="/">South River Blog</a></header>
<main>
${body}
</main>
<footer>Jaap Oosterbroek · <a href="https://github.com/southriverai">GitHub</a> · <a id="login" href="${login}">Log in</a></footer>
${end}</body>
</html>
`;

const home = { title: "South River Blog", description: "Posts by Jaap Oosterbroek, mostly about paragliding." };

// Readers never load the editing tools: only a browser where Jaap logged in has this cookie.
const tools = `<script>if (/(^|; )editor=1/.test(document.cookie)) document.head.append(Object.assign(document.createElement("script"), { type: "module", src: "/edit.js" }));</script>\n`;

export function article(post, rendered) {
  const updated = date(post.updated_at) === date(post.created_at) ? "" : ` · updated ${date(post.updated_at)}`;
  return `<article data-post="${post.slug}" data-text="${post.id}">\n<h1 data-block="0">${escapeHtml(rendered.title)}</h1>\n<p class="date">${post.draft ? "Draft, not public · " : ""}${date(post.created_at)}${updated}</p>\n${rendered.html}\n</article>`;
}

export function postPage(post) {
  const rendered = renderPost(post.body);
  return page({
    title: `${rendered.title} | South River Blog`,
    description: rendered.teaser,
    url: `/posts/${post.slug}`,
    math: rendered.html.includes('class="katex'),
    login: `/login?next=/posts/${post.slug}`,
    body: `${article(post, rendered)}\n<p class="back"><a href="/">All posts</a></p>`,
    end: tools,
  });
}

/** An earlier version of a post, only for Jaap. `id` is the text that is live now. */
export function versionPage(post, { name, body, id }) {
  const rendered = renderPost(body);
  const until = new Date(Number(name)).toISOString();
  return page({
    title: `Earlier version: ${rendered.title} | South River Blog`,
    description: rendered.teaser,
    math: rendered.html.includes('class="katex'),
    head: '<meta name="robots" content="noindex">\n<link rel="stylesheet" href="/edit.css">\n',
    body: `<form class="edit-strip" method="post" action="/edit/${post.slug}/restore">
<input type="hidden" name="version" value="${name}"><input type="hidden" name="id" value="${id}">
<span>This was the post until <time datetime="${until}">${until.slice(0, 16).replace("T", " ")} UTC</time>.</span>
<button>Make this one live again</button> <a href="/posts/${post.slug}">Back to the live post</a>
</form>
${article({ ...post, id: "" }, rendered)}`,
    end: `<script>for (const t of document.querySelectorAll(".edit-strip time")) t.textContent = new Date(t.dateTime).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" });</script>\n`,
  });
}

export function homePage(posts) {
  const list = posts
    .map((p) => ({ ...p, ...renderPost(p.body) }))
    .map(
      (p) =>
        `<li><a href="/posts/${p.slug}"><h2>${escapeHtml(p.title)}</h2><p class="date">${date(p.created_at)}</p><p>${p.teaser}</p></a></li>`,
    )
    .join("\n");
  return page({ ...home, url: "/", body: `<ul class="posts">\n${list}\n</ul>` });
}

/** Jaap's drafts, and a box for a new one. */
export const draftsPage = ({ drafts, text = "", error = "" }) =>
  page({
    ...home,
    title: "Drafts | South River Blog",
    head: '<meta name="robots" content="noindex">\n<link rel="stylesheet" href="/edit.css">\n',
    body: `<h1>Drafts</h1>
<ul>
${drafts.map((p) => `<li><a href="/posts/${p.slug}">${escapeHtml(renderPost(p.body).title)}</a></li>`).join("\n")}
</ul>
<form class="login new-draft" method="post" action="/drafts">
<label for="text">New draft, starting with a line "# Title"</label>
<textarea id="text" name="text" rows="12" required>\n${escapeHtml(text)}</textarea>
${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>\n` : ""}<button>Save draft</button>
</form>`,
  });

export const notFoundPage = () =>
  page({ ...home, title: "Page not found | South River Blog", body: '<h1>Page not found</h1>\n<p>That page does not exist. <a href="/">See all posts</a>.</p>' });

/** With /login#setup=<code> the same form sets the password, as long as `setup` says that this is still to do. The code stays out of the address that the server logs. */
export const loginPage = ({ next, error = "", code = "", min, setup }) =>
  page({
    ...home,
    title: "Log in | South River Blog",
    head: '<meta name="robots" content="noindex">\n<link rel="stylesheet" href="/edit.css">\n',
    body: `<form class="login" method="post" action="/login">
<h1>Log in</h1>
<p id="setup-hint" hidden>Choose a password for editing your blog, at least ${min} characters. Your browser can remember it.</p>
<input type="hidden" name="next" value="${escapeHtml(next)}"><input type="hidden" name="code" value="${escapeHtml(code)}"><input type="hidden" name="link">
<input type="text" name="username" value="jaap" autocomplete="username" hidden>
<label for="password">Password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>\n` : ""}<button>Log in</button>
</form>`,
    end: `<script>
const form = document.querySelector(".login");
const code = location.hash.match(/^#setup=([\\w-]+)$/)?.[1];
if (code) form.code.value = code;
if (${setup} && form.code.value) {
  form.querySelector("h1").textContent = "Choose your password";
  form.querySelector("button").textContent = "Save and log in";
  document.getElementById("setup-hint").hidden = false;
  form.password.autocomplete = "new-password";
  form.password.minLength = ${min};
}
// With /login#link=<code> there is only the button. Opening the page alone, as link previews do, doesn't use the link up.
const link = location.hash.match(/^#link=([\\w-]+)$/)?.[1];
if (link) {
  form.link.value = link;
  form.password.disabled = form.password.hidden = form.querySelector("label").hidden = true;
}
form.onsubmit = () => { form.querySelector("button").disabled = true; };
onpageshow = () => { form.querySelector("button").disabled = false; };
</script>\n`,
  });
