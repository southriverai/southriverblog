import { dangerouslyDeleteByTag } from "@vercel/functions";
import { readdirSync, readFileSync } from "node:fs";
import { createApp } from "../site/app.mjs";
import { readFiles, textId } from "../site/posts.mjs";
import { blobStore } from "../site/store.mjs";

// Once: copies the drafts that are still here to the store. Goes away in the next change.
const store = blobStore(`${process.env.VERCEL_ENV}/`);
for (const { slug, body, created_at, updated_at, link, draft } of readFiles()) {
  if (!draft) continue;
  try {
    const images = new URL(`../images/${slug}/`, import.meta.url);
    for (const name of readdirSync(images)) {
      const file = `draft-images/${slug}/${name}`;
      const text = readFileSync(new URL(name, images), "base64");
      if (!(await store.read(file))) await store.write(file, text);
      console.log("Image in the store:", textId((await store.read(file)).text));
    }
    const saved = await store.read("drafts.json");
    const drafts = JSON.parse(saved?.text ?? "{}");
    if (!drafts[slug]) await store.write("drafts.json", JSON.stringify({ ...drafts, [slug]: { body, created_at, updated_at, link } }), saved?.etag);
    const now = JSON.parse((await store.read("drafts.json")).text);
    const edit = JSON.parse((await store.read("edits.json"))?.text ?? "{}")[slug];
    console.log("Drafts in the store:", Object.values(now).map((d) => `${textId(d.body)}${d.link ? " with link" : ""}`).join(", "), edit ? "edited" : "not edited");
  } catch (e) {
    console.error("Could not copy the draft", e);
  }
}

// Previews keep their own edits, so that trying something there never changes the blog.
const app = createApp({ store, purge: () => dangerouslyDeleteByTag("posts") });

export default { fetch: app };
