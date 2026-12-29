import { dangerouslyDeleteByTag } from "@vercel/functions";
import { createApp } from "../site/app.mjs";
import { blobStore } from "../site/store.mjs";

// Previews keep their own edits, so that trying something there never changes the blog.
const app = createApp({ store: blobStore(`${process.env.VERCEL_ENV}/`), purge: () => dangerouslyDeleteByTag("posts") });

export default { fetch: app };
