// Needs an empty Postgres database: TEST_DATABASE_URL=postgres://... npm test. Everything in it is deleted.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import { createApp } from "./app.mjs";
import { connect, prepare } from "./db.mjs";

const url = process.env.TEST_DATABASE_URL;
const options = { skip: !url && "TEST_DATABASE_URL is not set" };
const SITE = "https://blog.test";
const PASSWORD = "a long enough password";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
let db;
let app;
let purges = 0;
let cookie;

before(async () => {
  if (!url) return;
  db = connect(url);
  await db.query("drop table if exists posts, revisions, notes, images, tokens, failed_logins, settings cascade");
  await prepare(db);
  app = createApp({ db, password: PASSWORD, purge: async () => void purges++ });
  cookie = (await signIn(PASSWORD)).headers.get("set-cookie").split(";")[0];
});
after(() => db?.end());

const call = (path, method = "GET", body, headers = {}) =>
  app(new Request(SITE + path, { method, body, headers: { ...(method !== "GET" && { origin: SITE }), ...headers } }));
const signIn = (password, next = "/admin", address = "1.1.1.1") =>
  call("/admin/sign-in", "POST", new URLSearchParams({ password, next }), { "x-real-ip": address });
const admin = (path, method, body) => call(`/admin/api/${path}`, method, body && JSON.stringify(body), { cookie });
const status = async (promise) => (await promise).status;
const page = async (path) => (await call(path)).text();

test("readers see a post only once it is published, and changes only once those are", options, async () => {
  assert.equal(await status(admin("posts/one", "PUT", { version: 0, body: "# One\n\nFirst text.\n" })), 200);
  assert.equal(await status(call("/posts/one")), 404);
  assert.doesNotMatch(await page("/"), /posts\/one/);

  assert.equal(await status(admin("posts/one/publish", "POST", { version: 1 })), 200);
  assert.equal(purges, 1);
  assert.match(await page("/posts/one"), /First text/);
  assert.match(await page("/"), /posts\/one/);
  assert.match(await page("/writing"), /posts\/one/);
  assert.equal(await status(call("/topics/fiction")), 404, "no post has that topic");

  assert.equal(await status(admin("posts/one", "PUT", { version: 1, body: "# One\n\nSecond text.\n" })), 200);
  assert.match(await page("/posts/one"), /First text/);
  assert.equal(await status(admin("posts/one/publish", "POST", { version: 1 })), 409, "not what Jaap was looking at");
  assert.equal(await status(admin("posts/one/publish", "POST", { version: 2 })), 200);
  assert.match(await page("/posts/one"), /Second text/);

  assert.equal(await status(admin("posts/one", "DELETE")), 409, "a published post can't be deleted");
  assert.equal(await status(admin("posts/one/unpublish", "POST", {})), 200);
  assert.equal(await status(call("/posts/one")), 404);
});

test("an older copy of a post can't overwrite a newer one", options, async () => {
  await admin("posts/two", "PUT", { version: 0, body: "# Two\n\nA\n" });
  assert.equal(await status(admin("posts/two", "PUT", { version: 0, body: "# Two\n\nB\n" })), 409);
  assert.equal(await status(admin("posts/two", "PUT", { version: 1, body: "# Two\n\nB\n" })), 200);
  assert.equal(await status(admin("posts/two", "PUT", { version: 1, body: "# Two\n\nC\n" })), 409);
  const list = await (await admin("posts/two/revisions")).json();
  assert.equal(list.length, 2);
  assert.match((await (await admin(`posts/two/revisions/${list[1].id}`)).json()).body, /A/);
});

test("a post that can't be shown can't be published, but can be opened", options, async () => {
  await admin("posts/broken", "PUT", { version: 0, body: "# Broken\n\n$\\\\frac{1$\n" });
  assert.equal(await status(admin("posts/broken/publish", "POST", { version: 1 })), 400);
  assert.equal((await (await admin("posts/broken")).json()).problems.length, 1);
  await admin("posts/untitled", "PUT", { version: 0, body: "Only text" });
  assert.equal(await status(admin("posts/untitled/publish", "POST", { version: 1 })), 400);
  assert.equal((await (await admin("posts/untitled")).json()).problems.length, 1);
});

test("nothing in the admin works without Jaap's sign-in, or from another site", options, async () => {
  assert.match(await page("/admin"), /type="password"/);
  assert.equal((await signIn(PASSWORD, "/admin?post=two", "3.3.3.3")).headers.get("location"), "/admin?post=two");
  for (const [path, method] of [["posts"], ["posts/two"], ["posts/two", "PUT"], ["posts/two", "DELETE"], ["posts/two/publish", "POST"], ["images?path=images/a/b.png", "POST"]]) {
    assert.equal(await status(call(`/admin/api/${path}`, method, method && method !== "DELETE" ? "{}" : undefined)), 401, path);
  }
  assert.equal(await status(call("/admin/api/posts/two", "DELETE", undefined, { cookie, origin: "https://evil.test" })), 403);
  assert.equal(await status(call("/admin/sign-out", "POST", "", { cookie, origin: "https://evil.test" })), 403);
});

test("sign-in refuses wrong passwords, then the address that keeps guessing", options, async () => {
  assert.equal((await signIn(PASSWORD, "https://evil.test/", "3.3.3.3")).headers.get("location"), "/admin");
  assert.equal((await signIn(PASSWORD, "//evil.test", "3.3.3.3")).headers.get("location"), "/admin");
  for (let i = 0; i < 10; i++) assert.equal(await status(signIn("wrong", "/admin", "2.2.2.2")), 401);
  assert.equal(await status(signIn(PASSWORD, "/admin", "2.2.2.2")), 401);
  assert.equal(await status(signIn(PASSWORD, "/admin", "3.3.3.3")), 303);
  const open = createApp({ db, password: "" });
  assert.equal((await open(new Request(`${SITE}/admin/sign-in`, { method: "POST", body: new URLSearchParams({ password: "" }), headers: { origin: SITE } }))).status, 401);
});

const CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const verifier = "v".repeat(43);
const challenge = createHash("sha256").update(verifier).digest("base64url");
const request = (changes = {}) =>
  `/oauth/authorize?${new URLSearchParams({ response_type: "code", client_id: "claude", redirect_uri: CALLBACK, code_challenge: challenge, code_challenge_method: "S256", state: "s", resource: `${SITE}/mcp`, ...changes })}`;
const token = async (form) => {
  const answer = await call("/oauth/token", "POST", new URLSearchParams(form), { origin: "" });
  return { status: answer.status, ...(await answer.json()) };
};
const connectClaude = async () => {
  const to = new URL((await call(request(), "POST", "", { cookie })).headers.get("location"));
  assert.equal(to.origin + to.pathname, CALLBACK);
  assert.equal(to.searchParams.get("state"), "s");
  return { grant_type: "authorization_code", code: to.searchParams.get("code"), redirect_uri: CALLBACK, code_verifier: verifier };
};
let access;
const claude = async (method, params, bearer = access) => {
  const answer = await call("/mcp", "POST", JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), { authorization: `Bearer ${bearer}`, origin: "" });
  return answer.status === 200 ? (await answer.json()).result : answer.status;
};
const use = async (name, args = {}) => {
  const { isError, content } = await claude("tools/call", { name, arguments: args });
  return isError ? { error: content[0].text } : JSON.parse(content[0].text);
};

test("Claude gets in only with Jaap's yes, and each code works once", options, async () => {
  assert.equal(await claude("tools/list", {}, "nonsense"), 401);
  assert.equal(await status(call(request({ redirect_uri: "https://evil.test/" }), "POST", "", { cookie })), 400);
  assert.match(await page(request()), /type="password"/);
  assert.equal((await call(request(), "POST", "")).headers.get("location"), null);
  assert.equal(await status(call("/oauth/register", "POST", JSON.stringify({ redirect_uris: ["https://evil.test/"] }))), 400);
  assert.equal(await status(call("/oauth/register", "POST", JSON.stringify({ redirect_uris: [CALLBACK] }))), 201);

  assert.equal((await token({ ...(await connectClaude()), code_verifier: "w".repeat(43) })).error, "invalid_grant");
  const form = await connectClaude();
  const first = await token(form);
  assert.equal((await token(form)).error, "invalid_grant");
  const second = await token({ grant_type: "refresh_token", refresh_token: first.refresh_token });
  assert.equal((await token({ grant_type: "refresh_token", refresh_token: first.refresh_token })).error, "invalid_grant");
  assert.equal(await claude("tools/list", {}, second.refresh_token), 401, "a refresh token is not an access token");
  assert.equal(await status(call("/admin/api/posts", "GET", undefined, { cookie: `__Host-blog=${second.access_token}` })), 401, "nor is Claude's token Jaap's sign-in");
  access = second.access_token;
});

test("Claude can save drafts and answer notes, but not publish", options, async () => {
  const { tools } = await claude("tools/list");
  assert.deepEqual(tools.map((t) => t.name), ["list_posts", "read_post", "save_post", "list_notes", "answer_note", "image_upload_link"]);
  assert.deepEqual(await use("save_post", { slug: "three", body: "# Three\n\nText.\n", version: 0 }), { version: 1 });
  assert.equal(await status(call("/posts/three")), 404);
  assert.match((await use("save_post", { slug: "three", body: "# Three", version: 7 })).error, /changed/);
  assert.match((await use("save_post", { slug: "four", body: "no title", version: 0 })).error, /title/);
  assert.match((await use("save_post", { slug: "four" })).error, /body is missing/);

  await admin("posts/three/notes", "POST", { position: 1, quote: "Text.", selection: "", text: "Longer" });
  const [note] = await use("list_notes");
  assert.equal(note.text, "Longer");
  assert.deepEqual(await use("answer_note", { id: note.id, reply: "Made it longer" }), { done: true });
  assert.deepEqual(await use("list_notes"), []);
  assert.equal((await (await admin("posts/three")).json()).notes[0].reply, "Made it longer");
});

test("a draft's images are private until it is published, and never replaced", options, async () => {
  const path = "images/three/a.png";
  const { link } = await use("image_upload_link", { path });
  const put = (body) => call(link.slice(SITE.length), "PUT", body, { origin: "" });
  assert.equal(await status(put(PNG)), 201);
  assert.equal(await status(put(PNG)), 403, "a link works once");
  assert.equal(await status(call(`/${path}`)), 404);
  assert.equal(await status(call(`/${path}`, "GET", undefined, { cookie })), 200);
  const upload = (at, body) => call(`/admin/api/images?path=${at}`, "POST", body, { cookie });
  assert.equal(await status(upload(path, PNG)), 409);
  assert.equal(await status(upload("images/three/b.png", "<svg onload=alert(1)>")), 400);
  assert.equal(await status(upload("images/../x.png", PNG)), 400);

  await admin("posts/three", "PUT", { version: 1, body: `# Three\n\n![](${path})\n` });
  await admin("posts/three/publish", "POST", { version: 2 });
  const image = await call(`/${path}`);
  assert.equal(image.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), PNG);
});

test("signing out everywhere also disconnects Claude", options, async () => {
  await call("/admin/sign-out", "POST", "", { cookie });
  assert.equal(await status(admin("posts")), 401);
  assert.equal(await claude("tools/list"), 401);
});
