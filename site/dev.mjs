// Runs the blog on this computer. Edits are gone when it stops. Set the password at /login#setup=dev
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.mjs";
import { memoryStore } from "./store.mjs";

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const app = createApp({ store: memoryStore(), setup: createHash("sha256").update("dev").digest("hex") });
const port = Number(process.env.PORT ?? 3000);

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const file = path.join(dist, decodeURIComponent(url.pathname));
  const type = TYPES[path.extname(file)];
  const found = type && file.startsWith(dist + path.sep) && (await readFile(file).catch(() => null));
  if (found) return res.writeHead(200, { "content-type": type }).end(found);
  const reading = req.method === "GET" || req.method === "HEAD";
  const answer = await app(new Request(url, { method: req.method, headers: req.headers, ...(!reading && { body: req, duplex: "half" }) }));
  res.statusCode = answer.status;
  res.setHeaders(answer.headers);
  res.end(Buffer.from(await answer.arrayBuffer()));
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
