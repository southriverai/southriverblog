// Brings Jaap's edits on the blog into post_markdown/. Run it before changing a post here.
import { readFileSync, writeFileSync } from "node:fs";

const site = "https://blog.southriverai.com";
const folder = new URL("../post_markdown/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("manifest.json", folder), "utf8"));

for (const post of manifest.files) {
  const response = await fetch(`${site}/posts/${post.filename}`);
  if (response.status === 404) continue; // not published yet
  if (!response.ok) throw new Error(`${post.filename}: the blog answered ${response.status}`);
  const edit = response.headers.get("x-edit-id");
  if (!edit || edit === post.includes_edit) continue;
  writeFileSync(new URL(post.filename, folder), await response.text());
  post.includes_edit = edit;
  post.updated_at = new Date(Number(edit)).toISOString();
  console.log(`Updated ${post.filename}`);
}
writeFileSync(new URL("manifest.json", folder), `${JSON.stringify(manifest, null, 2)}\n`);
