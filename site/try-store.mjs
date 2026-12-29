// Temporary: removes the test files that the earlier preview builds made.
import { del, list } from "@vercel/blob";
if (process.env.VERCEL_ENV === "preview") {
  const { blobs } = await list({ prefix: "try/" });
  if (blobs.length) await del(blobs.map((b) => b.url));
  console.log("removed", blobs.length, "left", (await list()).blobs.map((b) => b.pathname));
}
