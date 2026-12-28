// Answers every request that is not for a plain file: the public pages, the admin, and Claude's access.
import * as auth from "./auth.mjs";
import * as store from "./db.mjs";
import { imageType, isImagePath, MAX_IMAGE } from "./images.mjs";
import { handleMessage, titleOf } from "./mcp.mjs";
import { article, homePage, notFoundPage, postPage, settings, topicsOf, writingPage } from "./page.mjs";
import { escapeHtml, isSlug, renderPost } from "./render.mjs";

const html = (body, status = 200, headers = {}) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", ...headers } });
const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
const problem = (error, status = 400) => json({ error }, status);
const go = (location, headers = {}) => new Response(null, { status: 303, headers: { location, "cache-control": "no-store", ...headers } });

// Kept by Vercel until something is published. If the database is away, the last copy stays up.
const PUBLIC = {
  "cache-control": "public, max-age=0, must-revalidate",
  "vercel-cdn-cache-control": "public, max-age=86400, stale-while-revalidate=31536000",
  "vercel-cache-tag": "posts",
};
const PRIVATE = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-frame-options": "DENY", "referrer-policy": "same-origin" };

const adminPage = (title, body, script = "") => `<!DOCTYPE html>
<html lang="en" class="${settings}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} | South River Blog</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/katex/katex.min.css">
<link rel="stylesheet" href="/riso/fonts.css">
<link rel="stylesheet" href="/riso/screen.css">
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/admin/admin.css">
</head>
<body>
${body}${script}
</body>
</html>
`;

const signInPage = (next, error = "") =>
  html(
    adminPage(
      "Sign in",
      `<main class="signin"><h1>Blog admin</h1>
<form method="post" action="/admin/sign-in">
<input type="hidden" name="next" value="${escapeHtml(next)}">
<label for="password">Password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
${error ? `<p class="err" role="alert">${escapeHtml(error)}</p>` : ""}
<button class="main">Sign in</button>
</form></main>`,
    ),
    error ? 401 : 200,
    PRIVATE,
  );

const allowPage = (query) =>
  html(
    adminPage(
      "Connect Claude",
      `<main class="signin"><h1>Let Claude work on the blog?</h1>
<p>Claude will be able to read all posts and drafts, save drafts, add images and answer your notes. It can't publish or delete.</p>
<p class="date">You go back to ${escapeHtml(new URL(query.get("redirect_uri")).host)}.</p>
<form method="post" action="/oauth/authorize?${escapeHtml(query.toString())}"><button class="main">Allow</button> <a href="/admin">Cancel</a></form></main>`,
    ),
    200,
    PRIVATE,
  );

// A stored post as the page templates want it.
const shown = ({ slug, live_body, published_at, updated_at }) => ({ slug, created_at: published_at, updated_at, ...renderPost(live_body) });

/** The page at `path`, or undefined. `posts` are the published posts, newest first. */
function publicPage(path, posts) {
  if (path === "/") return homePage(posts.map(shown));
  if (path === "/writing") return writingPage(posts.map(shown));
  const name = path.split("/").slice(2).join("/");
  if (path.startsWith("/topics/")) return topicsOf(posts).some(([topic]) => topic === name) ? writingPage(posts.map(shown), name) : undefined;
  const at = posts.findIndex((post) => post.slug === name);
  const next = (post) => post && { slug: post.slug, title: titleOf(post.live_body) };
  return at < 0 ? undefined : postPage(shown(posts[at]), { older: next(posts[at + 1]), newer: next(posts[at - 1]) });
}

export function createApp({ db, password, purge = async () => {} }) {
  async function image(path, request) {
    const found = await store.getImage(db, path);
    if (!found || !(found.live || (await auth.signedIn(db, request)))) return html(notFoundPage(), 404, PRIVATE);
    return new Response(found.data, { headers: { "content-type": found.type, "x-content-type-options": "nosniff", ...(found.live ? PUBLIC : { "cache-control": "private, no-store" }) } });
  }

  async function saveImage(path, request) {
    if (Number(request.headers.get("content-length")) > MAX_IMAGE) return problem("That image is too big. The limit is 4 MB.", 413);
    const data = Buffer.from(await request.arrayBuffer());
    const type = imageType(data);
    if (data.length > MAX_IMAGE) return problem("That image is too big. The limit is 4 MB.", 413);
    if (!type) return problem("That is not a PNG, JPEG, GIF or WebP image.");
    if (!(await store.addImage(db, { path, type, data }))) return problem("There is already an image with that name.", 409);
    return json({ path }, 201);
  }

  async function postForAdmin(slug) {
    const post = await store.getPost(db, slug);
    if (!post) return problem("That post does not exist.", 404);
    // A post without a title line still has to open, so that the line can be put back.
    const untitled = !/^#\s+.+$/m.test(post.body);
    const rendered = renderPost(untitled ? `# Untitled\n${post.body}` : post.body, { edit: !untitled });
    return json({
      slug,
      title: rendered.title,
      body: post.body,
      version: post.version,
      live: post.live_body !== null,
      changed: post.live_body !== post.body,
      html: article({ slug, created_at: post.published_at, updated_at: post.updated_at, ...rendered }),
      blocks: rendered.blocks,
      problems: untitled ? ["The post needs a first line with its title, like “# My title”."] : rendered.errors,
      notes: await store.notesOf(db, slug),
    });
  }

  async function publish(slug, { version, mark }) {
    const post = await store.getPost(db, slug);
    if (!post) return problem("That post does not exist.", 404);
    try {
      renderPost(post.body);
    } catch (e) {
      return problem(`This can't be published yet. ${e.message}`);
    }
    if (!(await store.publishPost(db, { slug, version, mark: mark === true }))) return problem("The post has changed since you opened it. Reload it first.", 409);
    await purge();
    return json({ ok: true });
  }

  // What the admin page (site/public/admin/admin.js) calls. The caller has checked the sign-in.
  async function adminApi(request, path, url) {
    const [what, id, action, extra] = path.split("/");
    const method = request.method;
    if (what === "images" && method === "POST") {
      const at = url.searchParams.get("path") ?? "";
      return isImagePath(at) ? saveImage(at, request) : problem("That is not a good name for an image.");
    }
    const body = method === "POST" || method === "PUT" ? await request.json().catch(() => null) : {};
    if (!body) return problem("That request could not be read.");

    if (what === "posts" && !id && method === "GET") {
      return json((await store.allPosts(db)).map(({ body: text, ...post }) => ({ ...post, title: titleOf(text) })));
    }
    if (what === "posts" && isSlug(id ?? "")) {
      if (!action && method === "GET") return postForAdmin(id);
      if (!action && method === "PUT") {
        if (typeof body.body !== "string" || !Number.isSafeInteger(body.version)) return problem("The text is missing.");
        const version = await store.savePost(db, { slug: id, body: body.body.replace(/\r\n/g, "\n"), version: body.version, author: "jaap" });
        if (version) return json({ version });
        return problem(body.version ? "This post was changed somewhere else since you opened it, so your text was not saved." : "There is already a post at that address.", 409);
      }
      if (!action && method === "DELETE") return (await store.deleteDraft(db, id)) ? json({ ok: true }) : problem("Only a draft can be deleted.", 409);
      if (action === "publish" && method === "POST") return publish(id, body);
      if (action === "unpublish" && method === "POST") {
        await store.unpublishPost(db, id);
        await purge();
        return json({ ok: true });
      }
      if (action === "revisions" && method === "GET") {
        if (!extra) return json(await store.revisions(db, id));
        const found = /^\d{1,18}$/.test(extra) && (await store.revision(db, id, extra));
        return found ? json(found) : problem("That version does not exist.", 404);
      }
      if (action === "notes" && method === "POST") {
        const { position, quote, selection = "", text } = body;
        if (!Number.isSafeInteger(position) || ![quote, selection, text].every((t) => typeof t === "string") || !text.trim()) return problem("The note is empty.");
        await store.addNote(db, { slug: id, position, quote, selection, text: text.trim() });
        return json({ ok: true }, 201);
      }
    }
    if (what === "notes" && /^\d{1,18}$/.test(id ?? "")) {
      if (method === "DELETE") {
        await store.deleteNote(db, id);
        return json({ ok: true });
      }
      if (method === "PUT") {
        const { text, status } = body;
        if ((text !== undefined && (typeof text !== "string" || !text.trim())) || ![undefined, "open", "done"].includes(status)) return problem("The note is empty.");
        return (await store.changeNote(db, id, { text, status })) ? json({ ok: true }) : problem("That note is gone.", 404);
      }
    }
    return problem("Unknown request.", 404);
  }

  async function claude(request, origin) {
    if (!(await auth.claudeAllowed(db, request))) {
      return json({ error: "unauthorized" }, 401, { "www-authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp"` });
    }
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
    const reply = await handleMessage({ db, origin }, await request.json().catch(() => null));
    return reply ? json(reply) : new Response(null, { status: 202 });
  }

  async function route(request) {
    const url = new URL(request.url);
    const { origin } = url;
    const path = url.pathname.replace(/(.)\/$/, "$1");
    const reading = request.method === "GET" || request.method === "HEAD";
    const posting = request.method === "POST";

    if (reading && (path === "/" || path === "/writing" || /^\/(posts|topics)\//.test(path))) {
      const page = publicPage(path, await store.livePosts(db));
      return page ? html(page, 200, PUBLIC) : html(notFoundPage(), 404, PUBLIC);
    }
    if (reading && path.startsWith("/images/")) return image(decodeURIComponent(path.slice(1)), request);

    // Claude's access. These calls come from Claude's servers, without Jaap's cookie.
    if (reading && /^\/\.well-known\/oauth-protected-resource(\/mcp)?$/.test(path)) return json(auth.resourceMetadata(origin));
    if (reading && path === "/.well-known/oauth-authorization-server") return json(auth.serverMetadata(origin));
    if (path === "/mcp") return claude(request, origin);
    if (posting && path === "/oauth/register") {
      const answer = auth.register((await request.json().catch(() => null)) ?? {});
      return json(answer, answer.error ? 400 : 201);
    }
    if (posting && path === "/oauth/token") {
      const answer = await auth.exchange(db, new URLSearchParams(await request.text()));
      return json(answer, answer.error ? 400 : 200);
    }
    if (request.method === "PUT" && path === "/upload") {
      const allowed = await auth.redeem(db, "upload", url.searchParams.get("token"));
      return allowed ? saveImage(allowed.path, request) : problem("This link was used or has expired.", 403);
    }

    // Everything below acts with Jaap's cookie, so another site must not be able to send it.
    if (!reading && request.headers.get("origin") !== origin) return problem("That request came from another site.", 403);
    if (posting && path === "/admin/sign-in") {
      const form = new URLSearchParams(await request.text());
      const wanted = form.get("next") ?? "";
      const next = /^\/(admin(\?post=[a-z0-9-]+)?|oauth\/authorize\?.*)$/.test(wanted) ? wanted : "/admin";
      const result = await auth.signIn(db, request, form.get("password") ?? "", password);
      return result.error ? signInPage(next, result.error) : go(next, { "set-cookie": result.cookie });
    }
    const signedIn = await auth.signedIn(db, request);
    if (path === "/oauth/authorize") {
      const wrong = auth.badAuthorization(url.searchParams, origin);
      if (wrong) return html(adminPage("Connect Claude", `<main class="signin"><h1>Not connected</h1><p>${wrong}</p></main>`), 400, PRIVATE);
      if (!signedIn) return signInPage(path + url.search);
      return posting ? go(await auth.authorize(db, url.searchParams)) : allowPage(url.searchParams);
    }
    if (path.startsWith("/admin/api/")) return signedIn ? adminApi(request, path.slice("/admin/api/".length), url) : problem("You are signed out. Reload the page to sign in.", 401);
    if (posting && path === "/admin/sign-out") return go("/admin", signedIn ? { "set-cookie": await auth.signOutEverywhere(db) } : {});
    if (reading && path === "/admin") {
      if (!signedIn) return signInPage(path + url.search);
      return html(adminPage("Admin", '<div id="app"></div>', '\n<script src="/admin/admin.js" type="module"></script>'), 200, PRIVATE);
    }
    return html(notFoundPage(), 404, PRIVATE);
  }

  return async (request) => {
    try {
      return await route(request);
    } catch (e) {
      console.error(e);
      return new URL(request.url).pathname.startsWith("/admin/api/") ? problem("That failed on the server. Try again.", 500) : html("<h1>Something went wrong</h1><p>Try again in a moment.</p>", 500, PRIVATE);
    }
  };
}
