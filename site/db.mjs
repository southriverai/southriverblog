// The blog's database (Postgres).
// posts.body is the text being worked on, posts.live_body is what readers see (null: not published).
import pg from "pg";

export function connect(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set: connect the blog's database to this project first");
  const pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
  pool.on("error", (e) => console.error("Idle database connection failed", e));
  return pool;
}

const SCHEMA = `
create table if not exists posts (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  body text not null,
  live_body text,
  version integer not null default 1,
  published_at timestamptz,
  updated_at timestamptz,
  edited_at timestamptz not null default now(),
  check (live_body is null or (published_at is not null and updated_at is not null))
);
create table if not exists revisions (
  id bigint generated always as identity primary key,
  slug text not null references posts on update cascade on delete cascade,
  body text not null,
  author text not null check (author in ('jaap', 'claude')),
  saved_at timestamptz not null default now()
);
create index if not exists revisions_slug on revisions (slug, id desc);
create table if not exists notes (
  id bigint generated always as identity primary key,
  slug text not null references posts on update cascade on delete cascade,
  position integer not null,
  quote text not null,
  selection text not null default '',
  text text not null,
  status text not null default 'open' check (status in ('open', 'done')),
  reply text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists notes_slug on notes (slug);
create table if not exists images (
  path text primary key,
  type text not null,
  data bytea not null,
  added_at timestamptz not null default now()
);
-- Sign-ins, Claude's access and upload links. Only a hash of each token is kept.
create table if not exists tokens (
  hash text primary key,
  kind text not null,
  data jsonb not null default '{}',
  expires_at timestamptz not null
);
create table if not exists failed_logins (address text not null, at timestamptz not null default now());
create table if not exists settings (key text primary key, value text not null);
`;

export async function transaction(db, work) {
  const client = await db.connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}

// The lock keeps two builds from creating the tables at the same time.
export const prepare = (db) =>
  transaction(db, async (c) => {
    await c.query("select pg_advisory_xact_lock(7411)");
    await c.query(SCHEMA);
  });

export const livePosts = async (db) =>
  (await db.query("select slug, live_body, published_at, updated_at from posts where live_body is not null order by published_at desc")).rows;

export const livePost = async (db, slug) =>
  (await db.query("select slug, live_body, published_at, updated_at from posts where slug = $1 and live_body is not null", [slug])).rows[0];

export const allPosts = async (db) =>
  (
    await db.query(`select p.slug, p.body, p.live_body is not null as live, p.live_body is distinct from p.body as changed,
      p.published_at, p.edited_at, (select count(*)::int from notes n where n.slug = p.slug and n.status = 'open') as open_notes
      from posts p order by p.live_body is not null, coalesce(p.published_at, p.edited_at) desc`)
  ).rows;

export const getPost = async (db, slug) => (await db.query("select * from posts where slug = $1", [slug])).rows[0];

/** Saves the working text and keeps it as a revision. Readers see nothing until it is published.
 * Returns the new version, or null when the post changed since `version` (0 for a new post). */
export const savePost = (db, { slug, body, version, author }) =>
  transaction(db, async (c) => {
    const saved = version
      ? await c.query("update posts set body = $2, version = version + 1, edited_at = now() where slug = $1 and version = $3 returning version", [slug, body, version])
      : await c.query("insert into posts (slug, body) values ($1, $2) on conflict do nothing returning version", [slug, body]);
    if (!saved.rows.length) return null;
    await c.query("insert into revisions (slug, body, author) values ($1, $2, $3)", [slug, body, author]);
    return saved.rows[0].version;
  });

/** `mark` says whether readers should see today as the date of the last update. */
export const publishPost = async (db, { slug, version, mark }) =>
  (
    await db.query(
      `update posts set live_body = body, published_at = coalesce(published_at, now()),
        updated_at = case when $3 or updated_at is null then now() else updated_at end
        where slug = $1 and version = $2 returning slug`,
      [slug, version, mark],
    )
  ).rows.length > 0;

export const unpublishPost = (db, slug) => db.query("update posts set live_body = null where slug = $1", [slug]);

export const deleteDraft = async (db, slug) =>
  (await db.query("delete from posts where slug = $1 and live_body is null returning slug", [slug])).rows.length > 0;

export const revisions = async (db, slug) =>
  (await db.query("select id, author, saved_at from revisions where slug = $1 order by id desc limit 50", [slug])).rows;

export const revision = async (db, slug, id) =>
  (await db.query("select body from revisions where slug = $1 and id = $2", [slug, id])).rows[0];

export const notesOf = async (db, slug) => (await db.query("select * from notes where slug = $1 order by id", [slug])).rows;

export const openNotes = async (db) => (await db.query("select * from notes where status = 'open' order by slug, position, id")).rows;

export const addNote = (db, n) =>
  db.query("insert into notes (slug, position, quote, selection, text) values ($1, $2, $3, $4, $5)", [n.slug, n.position, n.quote, n.selection, n.text]);

export const changeNote = async (db, id, { text, status, reply }) =>
  (
    await db.query("update notes set text = coalesce($2, text), status = coalesce($3, status), reply = coalesce($4, reply) where id = $1 returning id", [
      id, text ?? null, status ?? null, reply ?? null,
    ])
  ).rows.length > 0;

export const deleteNote = (db, id) => db.query("delete from notes where id = $1", [id]);

export const getImage = async (db, path) =>
  (
    await db.query(
      `select type, data, exists (select 1 from posts where position($1 in live_body) > 0) as live from images where path = $1`,
      [path],
    )
  ).rows[0];

/** Never replaces an image: a published post may be showing it. */
export const addImage = async (db, { path, type, data }) =>
  (await db.query("insert into images (path, type, data) values ($1, $2, $3) on conflict do nothing returning path", [path, type, data])).rows.length > 0;

export const imagePaths = async (db) => new Set((await db.query("select path from images")).rows.map((r) => r.path));
