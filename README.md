# South River Blog

Jaap's blog, hosted on Vercel at https://southriverblog.vercel.app.

`npm run build` turns the posts in `post_markdown/` into a static site in `dist/`. The code and
styling are in `site/`.

## Work on it locally

```bash
npm ci
npm test
npm run build
npx serve dist
```

## Add or change a post

Posts are written in Google Docs and downloaded as markdown:

1. For a new post, add its Google Doc id to `scripts/download_post.py`.
2. Run `python scripts/download_post.py`. It adds new posts and leaves existing ones alone, because
   posts are also edited here. `--overwrite` replaces every existing post with its Google Doc.
3. Run `npm run build` and check the result.

The dates come from `post_markdown/manifest.json`. A formula that cannot be rendered, or a missing
image, stops the build.

## Publish

```bash
vercel deploy --prod --scope jaap-oosterbroeks-projects
```

Pushing to `main` does not publish yet: the Vercel project is not connected to this repository.

## The old GitHub Pages address

`index.html` and `post.html` in the root only send visitors of
https://southriverai.github.io/southriverblog/ to the new site. The Vercel build does not use them.
