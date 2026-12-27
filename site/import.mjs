// Fills a new database once with the posts that used to be in post_markdown/, and with the two drafts
// that were waiting in pull requests, all read from this repository's history.
import { transaction } from "./db.mjs";
import { imageType } from "./images.mjs";

const REPO = "https://raw.githubusercontent.com/southriverai/southriverblog";
const PUBLISHED = "6479a6f4409ee8af2ecf763300368f6c0cdd1d9e";
const DRAFTS = [
  { slug: "the-speed-to-fly-at-christmas", commit: "d979b7faa72df37931bbac9da7dd11f531b98ab1" },
  { slug: "the-slob-and-the-slop", commit: "d0f50214aa0e88d121bf43c2abed356ba648d675" },
];

async function read(commit, file) {
  const answer = await fetch(`${REPO}/${commit}/${file}`);
  if (!answer.ok) throw new Error(`${file} at ${commit}: ${answer.status}`);
  return Buffer.from(await answer.arrayBuffer());
}

export async function importPosts(db) {
  if ((await db.query("select 1 from settings where key = 'imported'")).rows.length) return;
  const { files } = JSON.parse(await read(PUBLISHED, "post_markdown/manifest.json"));
  const posts = await Promise.all(
    files.map(async ({ filename, created_at, updated_at }) => ({
      slug: filename.replace(/\.md$/, ""),
      body: String(await read(PUBLISHED, `post_markdown/${filename}`)),
      created_at,
      updated_at,
    })),
  );
  const images = [];
  for (const { slug, commit } of DRAFTS) {
    const body = String(await read(commit, `post_markdown/${slug}.md`));
    posts.push({ slug, body });
    for (const path of new Set(body.match(/images\/[\w./-]+\.\w+/g))) {
      const data = await read(commit, path);
      images.push({ path, data, type: imageType(data) });
    }
  }
  await transaction(db, async (c) => {
    const first = await c.query("insert into settings values ('imported', now()::text) on conflict do nothing returning key");
    if (!first.rows.length) return;
    for (const { slug, body, created_at, updated_at } of posts) {
      await c.query("insert into posts (slug, body, live_body, published_at, updated_at) values ($1, $2, $3, $4, $5)", [
        slug, body, created_at ? body : null, created_at ?? null, updated_at ?? null,
      ]);
      await c.query("insert into revisions (slug, body, author) values ($1, $2, 'jaap')", [slug, body]);
    }
    for (const { path, type, data } of images) await c.query("insert into images (path, type, data) values ($1, $2, $3)", [path, type, data]);
  });
  console.log(`Imported ${posts.length} posts and ${images.length} images`);
}
