// Images that are kept in the database. Those in images/ are plain files.
export const MAX_IMAGE = 4_000_000; // Vercel refuses requests above 4.5 MB

/** The type by the file's first bytes, or undefined. No SVG, since that can hold scripts. */
export function imageType(data) {
  const text = data.subarray(0, 12).toString("latin1");
  if (text.startsWith("\x89PNG\r\n")) return "image/png";
  if (text.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (/^GIF8[79]a/.test(text)) return "image/gif";
  if (text.startsWith("RIFF") && text.slice(8) === "WEBP") return "image/webp";
}

export const isImagePath = (path) => /^images\/[a-z0-9-]+\/[a-z0-9-]+\.(png|jpg|jpeg|gif|webp)$/.test(path);
