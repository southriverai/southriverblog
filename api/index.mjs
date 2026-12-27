import { attachDatabasePool, dangerouslyDeleteByTag } from "@vercel/functions";
import { createApp } from "../site/app.mjs";
import { connect } from "../site/db.mjs";

const db = connect();
attachDatabasePool(db);
const app = createApp({
  db,
  password: process.env.ADMIN_PASSWORD,
  // Public pages stay in Vercel's cache until something is published.
  purge: () => dangerouslyDeleteByTag("posts"),
});

export default { fetch: app };
