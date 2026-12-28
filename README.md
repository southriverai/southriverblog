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

Posts are markdown files in `post_markdown/`, and this repository is the only place to edit them.

1. Edit the post, or add a new `<name>.md` that starts with a `# Title` line. Its address will be
   `/posts/<name>`. Put its images in a folder under `images/`.
2. For a new post, add its name and dates to `post_markdown/manifest.json`. After a real change to
   an existing post, change its `updated_at`. Choose its topic and print in `site/look.mjs`.
3. Run `npm run build` and check the result.

A formula that cannot be rendered, a missing image, or a post that is not in `manifest.json` stops
the build.

## The look

The blog uses the Riso theme, see [its README](site/public/riso/README.md). The ink colour and the
other changes to the theme are in `site/public/style.css`. The settings, such as the paper, typefaces
and footer picture, are the `settings` in `site/page.mjs`.

## Publish

Pushing to `main` publishes the blog. Vercel builds other branches as previews.

## The CCC wings analysis

`ccc-wings/` holds the code and reports behind the post "CCC wings are dumb". Its charts are in
`site/public/ccc-wings/`. See [its README](ccc-wings/README.md).

## The style detector

`style-detector/` holds the code, texts and results behind the post "Let's talk about slop". The build
copies its paste-your-own-text box to `/style-detector/`. See [its README](style-detector/README.md).

## The old GitHub Pages address

`index.html` and `post.html` in the root only send visitors of
https://southriverai.github.io/southriverblog/ to the new site. The Vercel build does not use them.
