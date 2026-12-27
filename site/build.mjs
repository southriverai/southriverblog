// Builds dist/, the files that never change between deployments: styling, scripts, images and formulas'
// fonts. The pages themselves come from the database, through api/index.mjs.
import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connect, prepare } from "./db.mjs";
import { importPosts } from "./import.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

// Stops here without a database, so that a blog without posts can never go live.
const db = connect();
await prepare(db);
await importPosts(db);
await db.end();

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
await cp(path.join(root, "site/public"), dist, { recursive: true });
await cp(path.join(root, "images"), path.join(dist, "images"), { recursive: true });
const katex = path.join(root, "node_modules/katex/dist");
await cp(path.join(katex, "katex.min.css"), path.join(dist, "katex/katex.min.css"));
await cp(path.join(katex, "fonts"), path.join(dist, "katex/fonts"), { recursive: true });
