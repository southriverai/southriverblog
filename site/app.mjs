// Answers the requests that are not for a plain file: the home page, the posts, and Jaap's login and edits.
import { createHash } from "node:crypto";
import { createAuth, MIN_PASSWORD } from "./auth.mjs";
import { article, draftsPage, homePage, loginPage, notFoundPage, postPage, versionPage } from "./page.mjs";
import { createPosts, readImage, textId } from "./posts.mjs";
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
const safeNext = (next) => (/^\/(drafts|posts\/[a-z0-9-]+(#version=[a-z0-9-]+)?)?$/.test(next ?? "") ? next : "/");

/** The text with one block replaced, or with `place` ("above" or "below") with a new one next to it. No text takes the block away. */
function changeBlock(body, number, text, place) {
  const block = renderPost(body).blocks[number];
  if (!block || (place === "above" && number === 0)) throw new Error("That part of the post is gone. Reload the page.");
  if (number === 0 && !place && (!text || text.includes("\n"))) throw new Error("The title has to be one line.");
  const before = body.slice(0, place === "below" ? block.end : block.start).trimEnd();
  const after = body.slice(place === "above" ? block.start : block.end).replace(/^\s*\n/, "");
  if (number === 0 && !place) return body.slice(0, block.start) + text + body.slice(block.end);
  return `${[before, text, after].filter(Boolean).join("\n\n").trimEnd()}\n`;
}

/** What the editing tools need to show a text: its blocks as markdown, its HTML, and `rest`, which names everything outside the blocks. */
function forEditor(post) {
  const rendered = renderPost(post.body);
  let rest = "";
  let from = 0;
  for (const { start, end } of rendered.blocks) {
    rest += post.body.slice(from, start);
    from = end;
  }
  rest += post.body.slice(from);
  return {
    id: post.id,
    blocks: rendered.blocks.map(({ start, end }) => post.body.slice(start, end)),
    rest: textId(rest.replace(/\s+/g, "")),
    html: article(post, rendered),
  };
}

/** Whether the address has the secret of a draft's link (?key=). The manifest holds only its SHA-256 hash, because the repository is public. */
const hasKey = (post, url) => Boolean(post.link) && createHash("sha256").update(url.searchParams.get("key") ?? "").digest("hex") === post.link;

export function createApp({ store, purge = async () => {}, files, setup, link }) {
  const auth = createAuth({ store, setup, link });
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
      const post = await posts.find(slug);
      // The page that was open is not the live text: a reader's request can put the old page back in the cache.
      const shown = new URL(request.url).searchParams.get("shown");
      if (shown !== null && shown !== post.id) await clear();
      return json(forEditor(post));
    }
    if (request.method === "GET" && action === "versions" && !version) return json(await posts.versions(slug));
    if (request.method === "GET" && action === "versions" && /^\d{13}$/.test(version)) {
      const [post, body] = await Promise.all([posts.find(slug), posts.version(slug, version)]);
      return body ? html(versionPage(post, { name: version, body, id: post.id })) : html(notFoundPage(), 404);
    }
    // "preview" answers what a save would, without waiting for the store.
    if (request.method === "POST" && (!action || action === "preview")) {
      const { id, block, text, place, version } = (await request.json().catch(() => null)) ?? {};
      let change;
      if (/^\d{13}$/.test(version ?? "")) {
        const old = await posts.version(slug, version);
        if (!old) return json({ error: "That version is gone." }, 404);
        change = () => old;
      } else {
        if (!Number.isSafeInteger(block) || typeof text !== "string" || text.length > MAX_TEXT || ![undefined, "above", "below"].includes(place)) return json({ error: "That text could not be read." }, 400);
        change = (body) => changeBlock(body, block, text.replace(/\r\n/g, "\n").trim(), place);
      }
      const dry = action === "preview";
      const result = await posts.save(slug, id, change, { dry });
      if (result.error) return json(result, result.status);
      if (!dry) await changed(result);
      return json({ ...forEditor(result.post), kept: result.kept });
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

    if (reading && path === "/") return forReaders((all) => homePage(all.filter((p) => !p.draft)));
    const [, folder, image] = path.match(/^\/images\/([a-z0-9-]+)\/([^/]+)$/) ?? [];
    const hidden = reading && folder && (await posts.original(folder));
    if (hidden?.draft) {
      const found = (hasKey(hidden, url) || (await auth.signedIn(request))) && (readImage(folder, image) ?? (await posts.draftImage(folder, image)));
      return found ? new Response(found.bytes, { headers: { ...PRIVATE, "content-type": found.type } }) : html(notFoundPage(), 404);
    }
    const [, slug, markdown] = path.match(/^\/posts\/([a-z0-9-]+)(\.md)?$/) ?? [];
    const file = reading && slug && (await posts.original(slug));
    if (file) {
      // A draft is there only for Jaap and whoever has its link, and is never kept by Vercel.
      const { draft } = file;
      const linked = draft && !markdown && hasKey(file, url);
      if (draft && !linked && !(await auth.signedIn(request))) return html(notFoundPage(), 404);
      const find = (all) => all.find((p) => p.slug === slug);
      // The text that is live now, for bringing the repository up to date (npm run pull).
      if (markdown) {
        const post = await posts.find(slug);
        return new Response(post.body, { headers: { "content-type": "text/markdown; charset=utf-8", "x-edit-id": post.edit ?? "", "cache-control": "no-store" } });
      }
      if (draft) {
        const page = postPage(await posts.find(slug));
        // The images ask for the key too.
        const key = encodeURIComponent(url.searchParams.get("key"));
        return html(linked ? page.replace(/(src="\/images\/[^"?]+)"/g, `$1?key=${key}"`) : page);
      }
      return forReaders((all) => postPage(find(all)));
    }
    if (reading && path === "/login") return html(loginPage({ next: safeNext(url.searchParams.get("next")), min: MIN_PASSWORD, setup: await auth.needsSetup() }));

    if (reading && path === "/drafts") {
      if (!(await auth.signedIn(request))) return go("/login?next=/drafts");
      return html(draftsPage({ drafts: (await posts.all()).filter((p) => p.draft) }));
    }

    // Everything below acts for Jaap, so another site must not be able to send it.
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
    if (!reading && URL.parse(request.headers.get("origin"))?.host !== host) return json({ error: "That request came from another site." }, 403);
    if (request.method === "POST" && path === "/login") {
      const form = new URLSearchParams(await request.text());
      const next = safeNext(form.get("next"));
      const code = form.get("code") ?? "";
      const address = request.headers.get("x-real-ip") ?? "unknown";
      const link = form.get("link");
      const result = link ? await auth.useLink(address, link) : await auth.signIn(address, (form.get("password") ?? "").slice(0, 1000), code);
      return result.error ? html(loginPage({ next, code, error: result.error, min: MIN_PASSWORD, setup: await auth.needsSetup() }), 401) : go(next, result.cookies);
    }
    if (request.method === "POST" && path === "/logout") return go("/", auth.signOut());
    const [, editing, action, version] = path.match(/^\/edit\/([a-z0-9-]+)(?:\/([a-z]+)(?:\/(\d+))?)?$/) ?? [];
    if (editing || (request.method === "POST" && path === "/drafts")) {
      // The same answer whether or not there is such a post, so that nobody can find a draft by guessing.
      if (!(await auth.signedIn(request))) return editing ? json({ error: "You are logged out." }, 401) : go("/login?next=/drafts");
      if (editing) return (await posts.original(editing)) ? edit(request, editing, action, version) : html(notFoundPage(), 404);
      const text = (new URLSearchParams(await request.text()).get("text") ?? "").replace(/\r\n/g, "\n").trim();
      const result = text.length > MAX_TEXT ? { error: "That text is too long.", status: 400 } : await posts.addDraft(`${text}\n`);
      if (result.error) return html(draftsPage({ drafts: (await posts.all()).filter((p) => p.draft), text, error: result.error }), result.status);
      return go(`/posts/${result.slug}`);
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
