// Temporary: tries the login and an edit against the real store, on a preview build only.
import { createHash, randomBytes } from "node:crypto";
import { createApp } from "./app.mjs";
import { blobStore } from "./store.mjs";
if (process.env.VERCEL_ENV !== "preview") process.exit(0);
const code = randomBytes(9).toString("hex"), password = randomBytes(9).toString("hex"), site = "https://try.example";
const store = blobStore(`try/${Date.now()}/`);
const app = createApp({ store, setup: createHash("sha256").update(code).digest("hex") });
const get = (p, cookie = "") => app(new Request(site + p, { headers: { cookie } }));
const post = (p, body, cookie = "") => app(new Request(site + p, { method: "POST", headers: { cookie, origin: site }, body }));
const slug = "ccc-wings-are-dumb";
const original = await (await get(`/posts/${slug}.md`)).text();
const login = await post("/login", String(new URLSearchParams({ password, code })));
const cookie = login.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
console.log("login", login.status);
const load = async () => (await get(`/edit/${slug}`, cookie)).json();
for (const text of ["Try one.", "Try two."]) {
  const { id } = await load();
  const saved = await post(`/edit/${slug}`, JSON.stringify({ id, block: 2, text }), cookie);
  console.log("save", saved.status, "live", (await (await get(`/posts/${slug}`)).text()).includes(text));
}
const versions = await (await get(`/edit/${slug}/versions`, cookie)).json();
console.log("versions", versions.length, "first is the original", (await store.read(`history/${slug}/${versions.at(-1)}.md`)).text === original);
const back = await post(`/edit/${slug}/restore`, String(new URLSearchParams({ version: versions.at(-1), id: (await load()).id })), cookie);
console.log("restore", back.status, (await (await get(`/posts/${slug}.md`)).text()) === original);
const old = await store.read("edits.json");
console.log("two writes at once", await Promise.all([store.write("edits.json", old.text + " ", old.etag), store.write("edits.json", old.text + "  ", old.etag)]));
