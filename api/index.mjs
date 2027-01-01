import { dangerouslyDeleteByTag } from "@vercel/functions";
import { createApp } from "../site/app.mjs";
import { readFiles, textId } from "../site/posts.mjs";
import { blobStore } from "../site/store.mjs";

// Once: moves the draft without a link from this repository to the store. Goes away in the next change.
const store = blobStore(`${process.env.VERCEL_ENV}/`);
try {
  const saved = await store.read("drafts.json");
  const drafts = saved ? JSON.parse(saved.text) : {};
  for (const { slug, body, created_at, updated_at, draft, link } of readFiles()) if (draft && !link) drafts[slug] ??= { body, created_at, updated_at };
  if (!saved) await store.write("drafts.json", JSON.stringify(drafts));
  const now = JSON.parse((await store.read("drafts.json")).text);
  console.log("Drafts in the store:", Object.values(now).map((d) => textId(d.body)).join(" "));
} catch (e) {
  console.error("Could not move the draft", e);
}

// Previews keep their own edits, so that trying something there never changes the blog.
const app = createApp({ store, purge: () => dangerouslyDeleteByTag("posts") });

export default { fetch: app };
