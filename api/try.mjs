// Temporary: does what a save does to the cache, on a preview only.
import { dangerouslyDeleteByTag } from "@vercel/functions";
export default {
  async fetch(request) {
    if (process.env.VERCEL_ENV === "preview") await dangerouslyDeleteByTag("posts");
    return Response.json({ url: request.url, host: request.headers.get("host"), forwarded: request.headers.get("x-forwarded-host"), ip: Boolean(request.headers.get("x-real-ip")) });
  },
};
