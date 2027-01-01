# South River Blog

Jaap's blog, hosted on Vercel at https://blog.southriverai.com.

The posts are in `post_markdown/`, and Jaap can also change them on the blog itself. `api/index.mjs`
makes the pages, and Vercel keeps them until something changes. `npm run build` checks the posts and
puts the images, styling and scripts in `dist/`. The code is in `site/`.

## Work on it locally

```bash
npm ci
npm test
npm run build
npm run dev
```

## Change a post on the blog

"Log in" is at the bottom of every page. After that, click text on a post to change it, add a paragraph next to it, or delete it. It
is live immediately. "Versions" shows every text the post had before, and can make one live again.

The edits are in a private Vercel Blob store: `edits.json` has the live text of each edited post,
`history/` every text that was replaced, and `login.json` the hash of the password. For a new password,
see `site/auth.mjs`.

## Change a post in this repository

**First run `npm run pull`.** An edit made on the blog wins over the file here, until the post's
`includes_edit` in `post_markdown/manifest.json` names that edit. `npm run pull` brings the edits into the
files and sets it. For the slop post, also put them in its sources in `style-detector/`.

1. Edit the post, or add a new `<name>.md` that starts with a `# Title` line. Its address will be
   `/posts/<name>`. Put its images in a folder under `images/`.
2. For a new post, add its name and dates to `post_markdown/manifest.json`. After a real change to
   an existing post, change its `updated_at`.
3. Run `npm run build` and check the result.

A post with `"draft": true` in the manifest is there only for Jaap, at its own address after logging in. It is not on the
home page, and visitors get a 404 for it and for its images in `images/<its name>/`. Put that folder in `_config.yml` too, or
the old GitHub Pages address shows the images. To let
somebody read a draft without logging in, make a long random key, put its SHA-256 hash in the manifest as `link`, and send
them `/posts/<name>?key=<key>`; take `link` out to stop that. Never commit the key itself. Everybody can still read a draft in this repository, which is public. To
publish it, take `draft` out and set its dates. Jaap's edits to a draft count on the blog, also after publishing, but
`npm run pull` brings them here only once it is published.

A formula that cannot be rendered, a missing image, or a post that is not in `manifest.json` stops
the build.

## Publish

Pushing to `main` publishes the blog. Vercel builds other branches as previews.
The old address, https://southriverblog.vercel.app, redirects to https://blog.southriverai.com.

## The CCC wings analysis

`ccc-wings/` holds the code and reports behind the post "CCC wings are dumb". Its charts are in
`site/public/ccc-wings/`. See [its README](ccc-wings/README.md).

## The style detector

`style-detector/` holds the code, texts and results behind the post "Let's talk about slop". The build
copies its paste-your-own-text box to `/style-detector/`. See [its README](style-detector/README.md).

## The old GitHub Pages address

`index.html` and `post.html` in the root only send visitors of
https://southriverai.github.io/southriverblog/ to the new site. The Vercel build does not use them. `_config.yml` keeps the posts off that address.
