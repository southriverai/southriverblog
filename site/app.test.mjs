import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { beforeEach, test } from "node:test";
import { createApp } from "./app.mjs";
import { memoryStore } from "./store.mjs";

const site = "https://blog.example";
const setup = createHash("sha256").update("code").digest("hex");
const body = "# First title\n\nHello *there*.\n\n<div class=\"version\">\n\nA formula $x \\= 1$ here.\n\n</div>\n\nSame.\n\nSame.\n";
const post = { slug: "one", body, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" };
let store, app, purged, files;

beforeEach(() => {
  store = memoryStore();
  files = [{ ...post }];
  purged = 0;
  app = createApp({ store, files, setup, purge: async () => purged++ });
});

const get = (path, cookie = "") => app(new Request(site + path, { headers: { cookie } }));
const send = (path, body, { cookie = "", origin = site, ip = "1.1.1.1" } = {}) =>
  app(new Request(site + path, { method: "POST", headers: { cookie, "x-real-ip": ip, ...(origin && { origin }) }, body: typeof body === "string" ? body : JSON.stringify(body) }));
const login = async (fields, options) => {
  const response = await send("/login", String(new URLSearchParams(fields)), options);
  return { response, cookie: response.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
};
const enter = async () => (await login({ password: "correct horse battery", code: "code" })).cookie;
const load = async (cookie) => (await get("/edit/one", cookie)).json();
const save = async (cookie, block, text) => send("/edit/one", { id: (await load(cookie)).id, block, text }, { cookie });

test("saves one paragraph, live at once, and keeps the rest and the version before", async () => {
  const cookie = await enter();
  const { blocks } = await load(cookie);
  assert.deepEqual(blocks, ["First title", "Hello *there*.", "A formula $x \\= 1$ here.", "Same.", "Same."]);
  const { kept } = await (await save(cookie, 4, "Different.")).json();
  assert.equal(await (await get("/posts/one.md")).text(), body.replace(/Same\.\n$/, "Different.\n"));
  const page = await (await get("/posts/one")).text();
  assert.match(page, /<p data-block="4">Different\.<\/p>/);
  assert.equal(purged, 1);
  assert.deepEqual(await (await get("/edit/one/versions", cookie)).json(), [kept]);
  assert.match(await (await get(`/edit/one/versions/${kept}`, cookie)).text(), /<p data-block="4">Same\.<\/p>/);
});

test("adds a paragraph above or below another, and takes one away", async () => {
  const cookie = await enter();
  const change = async (path, fields) => (await send(`/edit/one${path}`, { id: (await load(cookie)).id, ...fields }, { cookie })).json();
  const before = await load(cookie);
  const preview = await change("/preview", { block: 2, text: "New.\n\nTwo.", place: "above" });
  assert.equal(await (await get("/posts/one.md")).text(), body);
  const saved = await change("", { block: 2, text: "New.\n\nTwo.", place: "above" });
  assert.deepEqual([saved.id, saved.blocks, saved.rest], [preview.id, preview.blocks, before.rest]);
  assert.deepEqual(saved.blocks.slice(1, 5), ["Hello *there*.", "New.", "Two.", "A formula $x \\= 1$ here."]);
  assert.match(await (await get("/posts/one.md")).text(), /<div class="version">\n\nNew\.\n\nTwo\.\n\nA formula/);
  assert.equal((await change("", { block: 0, text: "Under the title.", place: "below" })).blocks[1], "Under the title.");
  assert.equal((await change("", { block: 0, text: "No.", place: "above" })).status, 400);
  const less = await change("", { block: 1, text: "" });
  assert.deepEqual(less.blocks, saved.blocks);
  assert.equal(less.rest, before.rest);
  const undone = await change("", { version: less.kept });
  assert.equal(undone.blocks[1], "Under the title.");
});

test("an earlier version can go live again, and that can be undone too", async () => {
  const cookie = await enter();
  const { kept } = await (await save(cookie, 0, "New title")).json();
  assert.match(await (await get("/")).text(), /New title/);
  const changed = await (await get("/posts/one.md")).text();
  const { id } = await load(cookie);
  const response = await send("/edit/one/restore", String(new URLSearchParams({ version: kept, id })), { cookie });
  assert.equal(response.headers.get("location"), "/posts/one");
  assert.equal(await (await get("/posts/one.md")).text(), body);
  const [latest] = await (await get("/edit/one/versions", cookie)).json();
  assert.equal((await store.read(`history/one/${latest}.md`)).text, changed);
});

test("without the login nothing can be changed or listed", async () => {
  await enter();
  for (const cookie of ["", "editor=1", `__Host-blog=9999999999999.${"0".repeat(64)}`]) {
    assert.equal((await get("/edit/one", cookie)).status, 401);
    assert.equal((await get("/edit/one/versions", cookie)).status, 401);
    assert.equal((await send("/edit/one", { id: "", block: 1, text: "x" }, { cookie })).status, 401);
    assert.equal((await send("/edit/one/restore", "version=1", { cookie })).status, 401);
  }
  assert.equal(await (await get("/posts/one.md")).text(), body);
});

test("another site cannot send a change with Jaap's login", async () => {
  const cookie = await enter();
  const { id } = await load(cookie);
  for (const origin of ["https://evil.example", "null", ""]) {
    assert.equal((await send("/edit/one", { id, block: 1, text: "x" }, { cookie, origin })).status, 403);
  }
});

test("the setup link works once, and only with a long password", async () => {
  const attempt = async (fields) => (await login(fields)).response;
  assert.match(await (await attempt({ password: "correct horse battery" })).text(), /no password yet/);
  assert.equal((await attempt({ password: "correct horse battery", code: "wrong" })).status, 401);
  assert.equal((await attempt({ password: "short", code: "code" })).status, 401);
  assert.equal((await attempt({ password: "correct horse battery", code: "code" })).status, 303);
  // Sent twice, by a double click for example: that is just a login.
  assert.equal((await attempt({ password: "correct horse battery", code: "code" })).status, 303);
  const used = await attempt({ password: "someone else's words", code: "code" });
  assert.equal(used.status, 401);
  assert.match(await used.text(), /if \(false && form\.code\.value\)/);
  assert.equal((await attempt({ password: "correct horse battery" })).status, 303);
  assert.equal((await attempt({ password: "someone else's words" })).status, 401);
});

test("a new setup code replaces the password and logs the old one out", async () => {
  const cookie = await enter();
  const later = createApp({ store, files, setup: createHash("sha256").update("second").digest("hex") });
  const at = (path, options) => later(new Request(site + path, options));
  assert.equal((await at("/edit/one", { headers: { cookie } })).status, 200);
  const form = String(new URLSearchParams({ password: "a whole new password", code: "second" }));
  assert.equal((await at("/login", { method: "POST", headers: { origin: site }, body: form })).status, 303);
  assert.equal((await at("/edit/one", { headers: { cookie } })).status, 401);
});

test("a login link works once, before it expires, and keeps the password", async () => {
  const link = { hash: createHash("sha256").update("link").digest("hex"), expires: new Date(Date.now() + 60_000).toISOString() };
  const fields = { link: "link", next: "/posts/one#version=two" };
  app = createApp({ store, files, setup, link });
  assert.equal((await login(fields)).response.status, 401); // no password yet, so nothing to log in to
  await enter();
  app = createApp({ store, files, setup, link: { ...link, expires: new Date(Date.now() - 1).toISOString() } });
  assert.equal((await login(fields)).response.status, 401);
  app = createApp({ store, files, setup, link });
  assert.equal((await login({ ...fields, link: "other" })).response.status, 401);
  const { response, cookie } = await login(fields);
  assert.equal(response.headers.get("location"), "/posts/one#version=two");
  assert.equal((await get("/edit/one", cookie)).status, 200);
  assert.match(await (await login(fields)).response.text(), /already used/);
  assert.equal((await login({ password: "correct horse battery" })).response.status, 303);
});

test("wrong passwords are limited for one address", async () => {
  await enter();
  const guesses = await Promise.all(Array.from({ length: 12 }, () => login({ password: "guess guess guess" })));
  assert.equal((await Promise.all(guesses.map((g) => g.response.text()))).filter((t) => /Too many/.test(t)).length, 2);
  assert.equal((await login({ password: "correct horse battery" }, { ip: "2.2.2.2" })).response.status, 303);
});

test("login only sends the browser on to pages of the blog", async () => {
  const { response } = await login({ password: "correct horse battery", code: "code", next: "//evil.example" });
  assert.equal(response.headers.get("location"), "/");
});

test("a broken formula, an empty title or an old page is refused and changes nothing", async () => {
  const cookie = await enter();
  assert.match((await (await save(cookie, 2, "$\\frac{1$")).json()).error, /formula is broken/);
  assert.equal((await save(cookie, 0, "")).status, 400);
  const { id } = await load(cookie);
  await save(cookie, 1, "First.");
  assert.equal((await send("/edit/one", { id, block: 1, text: "Second." }, { cookie })).status, 409);
  assert.match(await (await get("/posts/one.md")).text(), /First\./);
});

test("a file here replaces an edit only when it says that it includes that edit", async () => {
  const cookie = await enter();
  await save(cookie, 1, "Words by hand.");
  const edit = (await get("/posts/one.md")).headers.get("x-edit-id");
  files[0].body = "# First title\n\nWork here.\n";
  assert.match(await (await get("/posts/one")).text(), /Words by hand/);
  files[0].includes_edit = edit;
  assert.match(await (await get("/posts/one")).text(), /Work here/);
});

test("readers still get the posts when the store is away, without keeping that page", async () => {
  app = createApp({ files, setup, store: { read: async () => { throw new Error("away"); } } });
  const response = await get("/posts/one");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("vercel-cdn-cache-control"), null);
});

test("a draft and its images are there only for Jaap, and never on the home page", async () => {
  const slug = "good-pilots-dont-core-faster";
  files.push({ ...post, slug, body: "# Secret title\n\nHidden words.\n", draft: true });
  const cookie = await enter();
  const paths = [`/posts/${slug}`, `/posts/${slug}/`, `/posts/${slug}.md`, `/images/${slug}/time-to-core.png`];
  for (const nobody of ["", "editor=1", `__Host-blog=9999999999999.${"0".repeat(64)}`]) {
    for (const path of paths) {
      const response = await get(path, nobody);
      assert.equal(response.status, 404, path);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.doesNotMatch(await response.text(), /Secret|Hidden/);
    }
    assert.equal((await get(`/edit/${slug}`, nobody)).status, 401);
  }
  assert.doesNotMatch(await (await get("/")).text(), /Secret|Hidden|good-pilots/);
  assert.doesNotMatch(await (await get("/", cookie)).text(), /Secret|Hidden|good-pilots/);
  for (const path of paths) {
    const response = await get(path, cookie);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("vercel-cdn-cache-control"), null);
  }
  assert.match(await (await get(paths[0], cookie)).text(), /Draft, not public/);
  assert.equal((await get(paths[3], cookie)).headers.get("content-type"), "image/png");
  assert.equal((await get(`/images/${slug}/..%2F..%2Fpackage.json`, cookie)).status, 404);
});

test("a draft's link opens that post and its images, and nothing else", async () => {
  const slug = "good-pilots-dont-core-faster";
  const image = `/images/${slug}/time-to-core.png`;
  const draft = { ...post, slug, body: `# Secret title\n\n![Chart](${image})\n`, draft: true };
  files.push({ ...draft, link: createHash("sha256").update("key").digest("hex") }, { ...draft, slug: "other", body: "# Other\n\nText.\n" });
  const page = await get(`/posts/${slug}?key=key`);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get("cache-control"), "no-store");
  assert.ok((await page.text()).includes(`src="${image}?key=key"`));
  assert.equal((await get(`${image}?key=key`)).status, 200);
  for (const path of [`/posts/${slug}`, `/posts/${slug}?key=`, `/posts/${slug}?key=wrong`, `${image}?key=wrong`, `/posts/${slug}.md?key=key`, "/posts/other?key=key", "/posts/other?key="]) assert.equal((await get(path)).status, 404, path);
  assert.equal((await get(`/edit/${slug}?key=key`)).status, 401);
});

test("a draft kept in the store is there only for Jaap, who can add and edit it", async () => {
  const text = "# My hidden idea\n\nSecret words.";
  const add = (cookie, text) => send("/drafts", String(new URLSearchParams({ text })), { cookie });
  assert.equal((await add("", text)).headers.get("location"), "/login?next=/drafts");
  assert.equal((await get("/drafts")).headers.get("location"), "/login?next=/drafts");
  const cookie = await enter();
  const path = "/posts/my-hidden-idea";
  assert.equal((await add(cookie, text)).headers.get("location"), path);
  assert.equal((await add(cookie, text)).status, 409);
  assert.equal((await add(cookie, "No title")).status, 400);
  for (const address of [path, `${path}.md`, `${path}?key=`]) {
    const response = await get(address);
    assert.equal(response.status, 404, address);
    assert.equal(await response.text(), await (await get("/posts/nothing")).text());
  }
  for (const name of ["my-hidden-idea", "nothing"]) assert.equal((await get(`/edit/${name}`)).status, 401);
  for (const c of ["", cookie]) assert.doesNotMatch(await (await get("/", c)).text(), /hidden/);
  assert.match(await (await get("/drafts", cookie)).text(), /href="\/posts\/my-hidden-idea">My hidden idea</);
  const page = await get(path, cookie);
  assert.match(await page.text(), /Draft, not public[^]*Secret words/);
  assert.equal(page.headers.get("cache-control"), "no-store");
  const { id } = await (await get("/edit/my-hidden-idea", cookie)).json();
  assert.equal((await send("/edit/my-hidden-idea", { id, block: 1, text: "Better words." }, { cookie })).status, 200);
  assert.match(await (await get(path, cookie)).text(), /Better words/);
  // Published: a file with the same name, and the edit still counts.
  files.push({ ...post, slug: "my-hidden-idea", body: text });
  assert.match(await (await get(path)).text(), /Better words/);
  assert.equal((await (await get("/")).text()).match(/my-hidden-idea/g).length, 1);
});

test("the images of a draft kept in the store need the login or its link", async () => {
  const link = createHash("sha256").update("key").digest("hex");
  const image = "/images/my-hidden-idea/chart.png";
  await store.write("drafts.json", JSON.stringify({ "my-hidden-idea": { body: `# My hidden idea\n\n![Chart](${image})\n`, created_at: post.created_at, link } }));
  await store.write("draft-images/my-hidden-idea/chart.png", Buffer.from("picture").toString("base64"));
  const cookie = await enter();
  for (const address of ["", "?key=", "?key=wrong"]) for (const path of [image, "/posts/my-hidden-idea"]) assert.equal((await get(path + address)).status, 404);
  assert.ok((await (await get("/posts/my-hidden-idea?key=key")).text()).includes(`src="${image}?key=key"`));
  for (const response of [await get(`${image}?key=key`), await get(image, cookie)]) {
    assert.equal(response.headers.get("content-type"), "image/png");
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(await response.text(), "picture");
  }
  assert.equal((await get("/images/my-hidden-idea/other.png", cookie)).status, 404);
});
