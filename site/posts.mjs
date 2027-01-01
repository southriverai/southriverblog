// The posts: the files in post_markdown/, with Jaap's edits from the blog itself on top.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { renderPost } from "./render.mjs";

const folder = new URL("../post_markdown/", import.meta.url);

/** The posts in this repository, newest first. */
export function readFiles() {
  const { files } = JSON.parse(readFileSync(new URL("manifest.json", folder), "utf8"));
  const listed = new Set(files.map((f) => f.filename));
  const unlisted = readdirSync(folder).filter((f) => f.endsWith(".md") && !listed.has(f));
  if (unlisted.length) throw new Error(`Not in post_markdown/manifest.json: ${unlisted.join(", ")}`);
  return files
    .map(({ filename, ...dates }) => ({ slug: filename.replace(/\.md$/, ""), body: readFileSync(new URL(filename, folder), "utf8"), ...dates }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Names a text by its content, to notice when it has changed. */
export const textId = (body) => createHash("sha256").update(body).digest("hex").slice(0, 16);

const IMAGE_TYPES = { png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" };

const imageType = (name) => IMAGE_TYPES[name.match(/^[\w-]+\.([a-z]+)$/)?.[1]];

/** {bytes, type} of an image in images/<slug>/, or nothing. */
export function readImage(slug, name) {
  const type = imageType(name);
  const file = new URL(`../images/${slug}/${name}`, import.meta.url);
  return type && existsSync(file) ? { bytes: readFileSync(file), type } : undefined;
}

export function createPosts({ store, files = readFiles() }) {
  // edits.json: {slug: {id, body}}. A file here takes over from an edit only when the manifest says that it
  // includes that edit (includes_edit), so that work in the repository can never undo Jaap's by accident.
  async function load() {
    const [file, hidden] = await Promise.all([store.read("edits.json"), drafts()]);
    const edits = file ? JSON.parse(file.text) : {};
    const posts = [...files, ...hidden.list].map((post) => {
      const edit = edits[post.slug];
      const live = edit && post.includes_edit !== edit.id ? { body: edit.body, edit: edit.id, updated_at: new Date(Number(edit.id)).toISOString() } : {};
      return { ...post, ...live, id: textId(live.body ?? post.body) };
    });
    return { posts, edits, etag: file?.etag };
  }
  // drafts.json: {slug: {body, created_at}}, the posts that are not in this public repository. A file here with the same name takes over.
  async function drafts() {
    const file = await store.read("drafts.json");
    const saved = file ? JSON.parse(file.text) : {};
    const list = Object.entries(saved)
      .filter(([slug]) => !files.some((p) => p.slug === slug))
      .map(([slug, draft]) => ({ slug, updated_at: draft.created_at, ...draft, draft: true }));
    return { list, saved, etag: file?.etag };
  }
  const history = (slug) => `history/${slug}/`;

  return {
    files,
    all: async () => (await load()).posts,
    find: async (slug) => (await load()).posts.find((p) => p.slug === slug),

    /** The post as it was first written, without edits. Asks the store only for a name that is not here. */
    original: async (slug) => files.find((p) => p.slug === slug) ?? (await drafts()).list.find((p) => p.slug === slug),

    /** {bytes, type} of an image of a draft in the store, or nothing. They are kept there as base64 text. */
    async draftImage(slug, name) {
      const type = imageType(name);
      const file = type && (await store.read(`draft-images/${slug}/${name}`));
      return file ? { bytes: Buffer.from(file.text, "base64"), type } : undefined;
    },

    /** Keeps a new draft, away from this repository. Returns {slug} or {error, status}. */
    async addDraft(body) {
      let title;
      try {
        ({ title } = renderPost(body));
      } catch (e) {
        return { error: e.message, status: 400 };
      }
      const slug = title.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (!slug) return { error: "The title needs letters or numbers.", status: 400 };
      const { saved, etag } = await drafts();
      if (files.some((p) => p.slug === slug) || Object.hasOwn(saved, slug)) return { error: "There is already a post with this title.", status: 409 };
      const draft = { body, created_at: new Date().toISOString() };
      if (!(await store.write("drafts.json", JSON.stringify({ ...saved, [slug]: draft }), etag))) return { error: "Another change came first. Try again.", status: 409 };
      return { slug };
    },

    /**
     * Replaces the text with id `id` by what `change` makes of it. Returns {post, kept}, where `kept` is the
     * name of the version it replaced, or {error, status}. With `dry` nothing is saved.
     */
    async save(slug, id, change, { dry = false } = {}) {
      const { posts, edits, etag } = await load();
      const post = posts.find((p) => p.slug === slug);
      if (post.id !== id) return { error: "This post was changed somewhere else in the meantime. Reload the page and try again.", status: 409 };
      let body;
      try {
        body = change(post.body);
        renderPost(body);
      } catch (e) {
        return { error: e.message, status: 400 };
      }
      const kept = String(Date.now());
      if (body === post.body) return { post };
      const result = { post: { ...post, body, id: textId(body), updated_at: new Date(Number(kept)).toISOString() }, kept };
      if (dry) return result;
      // The old text is put away first, so that it is never lost.
      await store.write(`${history(slug)}${kept}.md`, post.body);
      if (!(await store.write("edits.json", JSON.stringify({ ...edits, [slug]: { id: kept, body } }), etag))) return { error: "Another change came first. Try again.", status: 409 };
      return result;
    },

    /** When each earlier version was replaced, latest first. */
    versions: async (slug) => (await store.list(history(slug))).map((n) => n.replace(/\.md$/, "")).sort().reverse(),
    version: async (slug, name) => (await store.read(`${history(slug)}${name}.md`))?.text,
  };
}
