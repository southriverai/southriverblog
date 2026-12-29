// Where Jaap's edits are kept: small text files in a private Vercel Blob store.
import { BlobPreconditionFailedError, get, list, put } from "@vercel/blob";

export const blobStore = (prefix) => ({
  /** {text, etag}, or null when there is no such file. */
  async read(name) {
    // Reading gives a weak etag (W/"..."), and writing only takes the strong one.
    const file = await get(prefix + name, { access: "private", useCache: false });
    return file && { text: await new Response(file.stream).text(), etag: file.blob.etag.replace(/^W\//, "") };
  },
  /** Replaces the file that had this etag, or without one makes a new file. False when another change came first. */
  async write(name, text, etag) {
    try {
      await put(prefix + name, text, { access: "private", contentType: "text/plain; charset=utf-8", ...(etag && { allowOverwrite: true, ifMatch: etag }) });
      return true;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) return false;
      throw e;
    }
  },
  /** The names of the files in a folder. */
  async list(folder) {
    const names = [];
    let cursor;
    do {
      const page = await list({ prefix: prefix + folder, limit: 1000, cursor });
      names.push(...page.blobs.map((b) => b.pathname.slice((prefix + folder).length)));
      cursor = page.cursor;
    } while (cursor);
    return names;
  },
});

/** The same, in memory: for the tests and `npm run dev`. */
export function memoryStore() {
  const files = new Map();
  let count = 0;
  return {
    read: async (name) => files.get(name) ?? null,
    async write(name, text, etag) {
      if (files.get(name)?.etag !== etag) return false;
      files.set(name, { text, etag: `"${++count}"` });
      return true;
    },
    list: async (folder) => [...files.keys()].filter((n) => n.startsWith(folder)).map((n) => n.slice(folder.length)),
  };
}
