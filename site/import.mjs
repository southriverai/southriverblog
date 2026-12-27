// Fills a new database once with the posts that used to be in post_markdown/, and with the draft
// that was waiting in a pull request, all read from this repository's history.
import { transaction } from "./db.mjs";

const REPO = "https://raw.githubusercontent.com/southriverai/southriverblog";
const PUBLISHED = "fee47ef6101b81d44be8d11299c23f586b726dd0";
const DRAFT = { slug: "the-slob-and-the-slop", commit: "d0f50214aa0e88d121bf43c2abed356ba648d675" };

async function read(commit, file) {
  const answer = await fetch(`${REPO}/${commit}/${file}`);
  if (!answer.ok) throw new Error(`${file} at ${commit}: ${answer.status}`);
  return answer.text();
}

export async function importPosts(db) {
  if ((await db.query("select 1 from settings where key = 'imported'")).rows.length) return;
  const { files } = JSON.parse(await read(PUBLISHED, "post_markdown/manifest.json"));
  const posts = await Promise.all(
    files.map(async ({ filename, created_at, updated_at }) => ({
      slug: filename.replace(/\.md$/, ""),
      body: await read(PUBLISHED, `post_markdown/${filename}`),
      created_at,
      updated_at,
    })),
  );
  posts.push({ slug: DRAFT.slug, body: await read(DRAFT.commit, `post_markdown/${DRAFT.slug}.md`) });
  await transaction(db, async (c) => {
    const first = await c.query("insert into settings values ('imported', now()::text) on conflict do nothing returning key");
    if (!first.rows.length) return;
    for (const { slug, body, created_at, updated_at } of posts) {
      await c.query("insert into posts (slug, body, live_body, published_at, updated_at) values ($1, $2, $3, $4, $5)", [
        slug, body, created_at ? body : null, created_at ?? null, updated_at ?? null,
      ]);
      await c.query("insert into revisions (slug, body, author) values ($1, $2, 'jaap')", [slug, body]);
    }
  });
  console.log(`Imported ${posts.length} posts`);
}
