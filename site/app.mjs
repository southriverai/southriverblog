// Answers the requests that are not for a plain file: the home page, the posts, and Jaap's login and edits.
import { createAuth, MIN_PASSWORD } from "./auth.mjs";
import { homePage, loginPage, notFoundPage, postPage, versionPage } from "./page.mjs";
import { createPosts } from "./posts.mjs";
import { renderPost } from "./render.mjs";

const MAX_TEXT = 200_000;
// Kept by Vercel until Jaap saves something.
const PUBLIC = {
  "cache-control": "public, max-age=0, must-revalidate",
  "vercel-cdn-cache-control": "public, max-age=86400, stale-while-revalidate=604800",
  "vercel-cache-tag": "posts",
};
const PRIVATE = { "cache-control": "no-store", "x-robots-tag": "noindex", "x-frame-options": "DENY", "referrer-policy": "same-origin" };

const html = (body, status = 200, headers = PRIVATE) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", ...headers } });
const json = (body, status = 200) => Response.json(body, { status, headers: PRIVATE });
const go = (location, cookies = []) => {
  const headers = new Headers({ location, ...PRIVATE });
  for (const c of cookies) headers.append("set-cookie", c);
  return new Response(null, { status: 303, headers });
};
const safeNext = (next) => (/^\/(posts\/[a-z0-9-]+)?$/.test(next ?? "") ? next : "/");

/** The text with one block replaced. An empty text takes the block away. */
function replaceBlock(body, number, text) {
  const block = renderPost(body).blocks[number];
  if (!block) throw new Error("That part of the post is gone. Reload the page.");
  if (number === 0 && (!text || text.includes("\n"))) throw new Error("The title has to be one line.");
  return body.slice(0, block.start) + text + body.slice(block.end);
}

export function createApp({ store, purge = async () => {}, files, setup }) {
  const auth = createAuth({ store, setup });
  const posts = createPosts({ store, files });

  // If the store is away, readers get the posts as they are in the repository, and the page is not kept.
  async function forReaders(make) {
    try {
      return html(make(await posts.all()), 200, PUBLIC);
    } catch (e) {
      console.error("Could not read the edits", e);
      return html(make(posts.files.map((p) => ({ ...p, id: "" }))), 200, { "cache-control": "no-store" });
    }
  }

  const clear = () => purge().catch((e) => console.error("Could not clear the cache", e));
  async function changed(result) {
    if (result.kept) await clear();
    return result;
  }

  async function edit(request, slug, action, version) {
    if (request.method === "GET" && !action) {
      const { id, body } = await posts.find(slug);
      // The page that was open is not the live text: a reader's request can put the old page back in the cache.
      const shown = new URL(request.url).searchParams.get("shown");
      if (shown !== null && shown !== id) await clear();
      return json({ id, blocks: renderPost(body).blocks.map(({ start, end }) => body.slice(start, end)) });
    }
    if (request.method === "GET" && action === "versions" && !version) return json(await posts.versions(slug));
    if (request.method === "GET" && action === "versions" && /^\d{13}$/.test(version)) {
      const [post, body] = await Promise.all([posts.find(slug), posts.version(slug, version)]);
      return body ? html(versionPage(post, { name: version, body, id: post.id })) : html(notFoundPage(), 404);
    }
    if (request.method === "POST" && !action) {
      const { id, block, text } = (await request.json().catch(() => null)) ?? {};
      if (typeof id !== "string" || !Number.isSafeInteger(block) || typeof text !== "string" || text.length > MAX_TEXT) return json({ error: "That text could not be read." }, 400);
      const result = await changed(await posts.save(slug, id, (body) => replaceBlock(body, block, text.replace(/\r\n/g, "\n").trim())));
      return json(result, result.status ?? 200);
    }
    if (request.method === "POST" && action === "restore") {
      const form = new URLSearchParams(await request.text());
      const name = form.get("version") ?? "";
      const body = /^\d{13}$/.test(name) && (await posts.version(slug, name));
      if (!body) return html(notFoundPage(), 404);
      const result = await changed(await posts.save(slug, form.get("id"), () => body));
      return result.error ? new Response(result.error, { status: result.status, headers: PRIVATE }) : go(`/posts/${slug}`);
    }
    return json({ error: "Unknown request." }, 404);
  }

  async function route(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/(.)\/$/, "$1");
    const reading = request.method === "GET" || request.method === "HEAD";

    if (reading && path === "/") return forReaders(homePage);
    const [, slug, markdown] = path.match(/^\/posts\/([a-z0-9-]+)(\.md)?$/) ?? [];
    if (reading && posts.files.some((p) => p.slug === slug)) {
      const find = (all) => all.find((p) => p.slug === slug);
      // The text that is live now, for bringing the repository up to date (npm run pull).
      if (markdown) {
        const post = await posts.find(slug);
        return new Response(post.body, { headers: { "content-type": "text/markdown; charset=utf-8", "x-edit-id": post.edit ?? "", "cache-control": "no-store" } });
      }
      return forReaders((all) => postPage(find(all)));
    }
    if (reading && path === "/login") return html(loginPage({ next: safeNext(url.searchParams.get("next")), min: MIN_PASSWORD, setup: await auth.needsSetup() }));

    // Everything below acts for Jaap, so another site must not be able to send it.
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
    if (!reading && URL.parse(request.headers.get("origin"))?.host !== host) return json({ error: "That request came from another site." }, 403);
    if (request.method === "POST" && path === "/login") {
      const form = new URLSearchParams(await request.text());
      const next = safeNext(form.get("next"));
      const code = form.get("code") ?? "";
      const result = await auth.signIn(request.headers.get("x-real-ip") ?? "unknown", (form.get("password") ?? "").slice(0, 1000), code);
      return result.error ? html(loginPage({ next, code, error: result.error, min: MIN_PASSWORD, setup: await auth.needsSetup() }), 401) : go(next, result.cookies);
    }
    if (request.method === "POST" && path === "/logout") return go("/", auth.signOut());
    const [, editing, action, version] = path.match(/^\/edit\/([a-z0-9-]+)(?:\/([a-z]+)(?:\/(\d+))?)?$/) ?? [];
    if (posts.files.some((p) => p.slug === editing)) {
      return (await auth.signedIn(request)) ? edit(request, editing, action, version) : json({ error: "You are logged out." }, 401);
    }
    return html(notFoundPage(), 404);
  }

  return async (request) => {
    try {
      return await route(request);
    } catch (e) {
      console.error(e);
      return json({ error: "That failed on the server. Try again." }, 500);
    }
  };
}
