// Fills a new database once with the posts that used to be in post_markdown/, read
// from this repository's history.
import { transaction } from "./db.mjs";

const POSTS = "https://raw.githubusercontent.com/southriverai/southriverblog/d6f2e359130adf1ed9bb1be411d85f5ebec43f6c/post_markdown";

async function read(file) {
  const answer = await fetch(`${POSTS}/${file}`);
  if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
  return answer.text();
}

export async function importPosts(db) {
  if ((await db.query("select 1 from settings where key = 'imported'")).rows.length) return;
  const { files } = JSON.parse(await read("manifest.json"));
  const posts = await Promise.all(
    files.map(async ({ filename, created_at, updated_at }) => ({
      slug: filename.replace(/\.md$/, ""),
      body: await read(filename),
      created_at,
      updated_at,
    })),
  );
  await transaction(db, async (c) => {
    const first = await c.query("insert into settings values ('imported', now()::text) on conflict do nothing returning key");
    if (!first.rows.length) return;
    for (const { slug, body, created_at, updated_at } of posts) {
      await c.query("insert into posts (slug, body, live_body, published_at, updated_at) values ($1, $2, $3, $4, $5)", [
        slug, body, body, created_at, updated_at,
      ]);
      await c.query("insert into revisions (slug, body, author) values ($1, $2, 'jaap')", [slug, body]);
    }
  });
  console.log(`Imported ${posts.length} posts`);
}
