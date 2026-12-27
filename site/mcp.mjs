// Lets Claude read and write drafts and work through Jaap's notes. There is no tool to publish,
// to take a post offline or to delete: those are Jaap's, in the admin.
import { issue } from "./auth.mjs";
import * as store from "./db.mjs";
import { isImagePath, MAX_IMAGE } from "./images.mjs";
import { isSlug, renderPost } from "./render.mjs";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const INSTRUCTIONS =
  "Jaap's blog. Drafts live here, not in the git repository. Read a post before changing it, and pass its version. " +
  "Saving changes only the working text: readers see it after Jaap publishes it in the admin at /admin. " +
  "Jaap leaves notes on paragraphs: list_notes, make the edit with save_post, then answer_note.";

const text = { type: "string" };
const tool = (name, description, properties, readOnlyHint, run) => ({
  run,
  about: {
    name,
    description,
    inputSchema: { type: "object", properties, required: Object.keys(properties), additionalProperties: false },
    annotations: { readOnlyHint, destructiveHint: false, openWorldHint: false },
  },
});

const TOOLS = [
  tool("list_posts", "All posts, drafts first, with how many open notes each has.", {}, true, async ({ db }) =>
    (await store.allPosts(db)).map(({ body, live, changed, ...post }) => ({
      ...post,
      title: titleOf(body),
      state: live ? (changed ? "published, with changes that are not" : "published") : "draft",
    })),
  ),
  tool("read_post", "The working text of a post, in markdown, and its version.", { slug: text }, true, async ({ db }, { slug }) => {
    const post = await store.getPost(db, slug);
    if (!post) throw new Error(`There is no post "${slug}"`);
    return { slug, version: post.version, published: post.live_body !== null, unpublished_changes: post.live_body !== post.body, body: post.body };
  }),
  tool(
    "save_post",
    "Saves the whole working text of a post. Does not publish. For a new draft, use a new slug (lowercase words with dashes, which becomes its address) and version 0. The text starts with a '# Title' line; formulas go between $ or $$.",
    { slug: text, body: text, version: { type: "integer", minimum: 0, description: "The version read_post gave, or 0 for a new post" } },
    false,
    async ({ db }, { slug, body, version }) => {
      if (!isSlug(slug)) throw new Error("A slug is lowercase words with dashes between them");
      const clean = body.replace(/\r\n/g, "\n");
      renderPost(clean);
      const saved = await store.savePost(db, { slug, body: clean, version, author: "claude" });
      if (!saved) throw new Error(version ? "The post changed or is gone. Read it again before saving." : `There is already a post "${slug}"`);
      return { version: saved };
    },
  ),
  tool("list_notes", "Jaap's open notes on all posts. `quote` is the paragraph as it read when the note was written.", {}, true, ({ db }) => store.openNotes(db)),
  tool("answer_note", "Marks a note as done, with one line for Jaap on what changed.", { id: text, reply: text }, false, async ({ db }, { id, reply }) => {
    if (!/^\d{1,18}$/.test(id) || !(await store.changeNote(db, id, { status: "done", reply }))) throw new Error(`There is no note ${id}`);
    return { done: true };
  }),
  tool(
    "image_upload_link",
    `Gives a link that takes one image for ten minutes: curl -T file.png "<link>". Then use the path in the post. PNG, JPEG, GIF or WebP, up to ${MAX_IMAGE / 1e6} MB. An existing image can't be replaced: use a new name.`,
    { path: { type: "string", description: "images/<slug>/<name>.png" } },
    false,
    async ({ db, origin }, { path }) => {
      if (!isImagePath(path)) throw new Error("The path must look like images/<slug>/<name>.png");
      return { link: `${origin}/upload?token=${await issue(db, "upload", 600, { path })}`, path };
    },
  ),
];

export const titleOf = (body) => body.match(/^#\s+(.+)$/m)?.[1].trim() ?? "Untitled";

function checkArguments({ about }, args) {
  for (const [name, { type }] of Object.entries(about.inputSchema.properties)) {
    const ok = type === "integer" ? Number.isSafeInteger(args[name]) && args[name] >= 0 : typeof args[name] === "string";
    if (!ok) throw new Error(`${name} is missing or not ${type === "integer" ? "a whole number" : "text"}`);
  }
}

async function answer(context, { method, params }) {
  if (method === "initialize") {
    const asked = params?.protocolVersion;
    return {
      protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
      capabilities: { tools: {} },
      serverInfo: { name: "South River Blog", version: "1.0.0" },
      instructions: INSTRUCTIONS,
    };
  }
  if (method === "ping") return {};
  if (method === "tools/list") return { tools: TOOLS.map((t) => t.about) };
  if (method !== "tools/call") return undefined;
  const called = TOOLS.find((t) => t.about.name === params?.name);
  try {
    if (!called) throw new Error("There is no such tool");
    checkArguments(called, params.arguments ?? {});
    return { content: [{ type: "text", text: JSON.stringify(await called.run(context, params.arguments ?? {})) }] };
  } catch (e) {
    if (e.code) console.error(e); // from the database or the system, not one of the messages above
    return { isError: true, content: [{ type: "text", text: e.code ? "That failed on the server. Try again." : e.message }] };
  }
}

/** Answers one JSON-RPC message. Returns null for a notification. */
export async function handleMessage(context, message) {
  if (message?.jsonrpc !== "2.0" || typeof message.method !== "string") return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } };
  if (message.id === undefined) return null;
  const result = await answer(context, message);
  if (!result) return { jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "Unknown method" } };
  return { jsonrpc: "2.0", id: message.id, result };
}
