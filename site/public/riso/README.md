# Riso

The look of the blog comes from [Riso](https://www.pachathemes.com/), a free Ghost theme by Pacha Themes,
released under the MIT license. The blog does not run on Ghost, so only the theme's own files are used:

- `screen.css` and `main.js`: the theme's built files, unchanged, from https://riso.pachathemes.com (28 December 2026).
- `../../riso-filters.svg`: the SVG filters that the prints use, from the theme's pages.
- `fonts/`: Young Serif, Vollkorn and Martian Mono, each under the SIL Open Font License 1.1. `fonts.css` loads them.

Everything that differs from the theme is in `../style.css`, so these files can be replaced by a newer version.
The page markup is in `../../page.mjs`.

## MIT License

Copyright (c) Pacha Themes LLC

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
