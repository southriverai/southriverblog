# South River Blog

Jaap's blog, hosted on Vercel at https://southriverblog.vercel.app.

The posts, drafts and notes are in a Postgres database (Neon, connected to the Vercel project). This
repository holds the code, the styling and the older images.

## Write and publish

Everything happens at `/admin`, behind Jaap's password:

- Open a post to see it as readers will. Tap a paragraph to leave a note on it or change its text.
- "Edit all" opens the whole post as markdown. The first line is `# Title`; formulas go between `$` or `$$`.
- Saving never changes what readers see. "Publish" does, at once.
- "More" has the earlier versions, "Take offline", and "Delete draft".

Claude connects to `/mcp` after Jaap allows it. It can read posts, save drafts, add images and answer
notes. It can't publish, take offline or delete.

## How it works

- `api/index.mjs` answers every request that is not for a plain file, with `site/app.mjs`.
- `site/render.mjs` turns markdown into HTML and `site/page.mjs` puts it in the blog's page.
- Vercel keeps the public pages in its cache until something is published.
- `npm run build` creates the tables, fills an empty database with the posts from this repository's
  history (`site/import.mjs`), and puts the plain files in `dist/`. It stops without a database.

Settings in Vercel: `DATABASE_URL` comes with the database, and `ADMIN_PASSWORD` is Jaap's password, at
least 12 characters. After changing the password, sign out everywhere at the bottom of `/admin`, since
devices that are signed in stay signed in.

## Work on the code

```bash
npm ci
TEST_DATABASE_URL=postgres://localhost/blogtest npm test   # empties that database
export DATABASE_URL=postgres://localhost/blog ADMIN_PASSWORD=something-long
npm run build
npm run dev
```

Pushing to `main` publishes the code. Vercel builds other branches as previews, which use the same database.

## The look

The blog uses the Riso theme, see [its README](site/public/riso/README.md). The ink colour and the
other changes to the theme are in `site/public/style.css`. The settings, such as the paper, typefaces
and footer picture, are the `settings` in `site/page.mjs`.

The topic and print of each post are in `site/look.mjs`. A post that is not listed there gets a print by itself,
and no topic.

## The CCC wings analysis

`ccc-wings/` holds the code and reports behind the post "CCC wings are dumb". Its charts are in
`site/public/ccc-wings/`. See [its README](ccc-wings/README.md).

## The style detector

`style-detector/` holds the code, texts and results behind the post "Let's talk about slop". The build
copies its paste-your-own-text box to `/style-detector/`. See [its README](style-detector/README.md).

## The old GitHub Pages address

`index.html` and `post.html` in the root only send visitors of
https://southriverai.github.io/southriverblog/ to the new site. The Vercel build does not use them.
