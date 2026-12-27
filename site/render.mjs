// Turns a markdown post into HTML.
import katex from "katex";
import { Marked } from "marked";

export const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// The posts escape markdown characters inside formulas too: \_ \= \[ and \\ for a single backslash.
export const unescapeLatex = (s) => s.replace(/\\([\\_=+\-*[\]|<>!.#~&$^])/g, "$1");

// With `edit`, for the admin: each top-level element gets data-block, its place in `blocks`, which says
// where its markdown is in the source. A broken formula then shows in red and is listed in `errors`.
export function renderPost(source, { edit = false } = {}) {
  const titleMatch = source.match(/^#\s+(.+)$/m);
  if (!titleMatch) throw new Error("The post has no '# ' title");
  const title = titleMatch[1].trim();
  const math = [];
  const mathSource = [];
  const errors = [];
  const hold = (whole, tex, displayMode) => {
    const options = { displayMode, strict: "ignore" };
    const latex = unescapeLatex(tex.trim());
    mathSource.push(whole);
    try {
      math.push(katex.renderToString(latex, { ...options, throwOnError: true }));
    } catch (e) {
      // Outside the admin a broken formula is an error, so that it never appears in red on the blog.
      if (!edit) throw e;
      errors.push(`This formula is broken: ${latex.slice(0, 80)}`);
      math.push(katex.renderToString(latex, { ...options, throwOnError: false }));
    }
    return `@@MATH${math.length - 1}@@`;
  };
  const markdown = source
    .replace(titleMatch[0], "")
    .replace(/\$\$([\s\S]*?)\$\$/g, (whole, tex) => `\n\n${hold(whole, tex, true)}\n\n`)
    .replace(/\$([^$\n]+?)\$/g, (whole, tex) => hold(whole, tex, false));

  const marked = new Marked({ gfm: true, breaks: true });
  const blocks = [];
  let parsed;
  if (edit) {
    let from = 0;
    parsed = marked.lexer(markdown).map((token) => {
      const html = marked.parser([token]);
      if (["space", "html", "def"].includes(token.type)) return html;
      const text = token.raw.trim().replace(/@@MATH(\d+)@@/g, (_, i) => mathSource[Number(i)]);
      const start = source.indexOf(text, from);
      if (start < 0) return html;
      from = start + text.length;
      blocks.push({ start, end: from });
      return `<!--block:${blocks.length - 1}-->${html}`;
    }).join("");
  } else parsed = marked.parse(markdown);
  let html = parsed
    .replace(/(src|href)="images\//g, '$1="/images/')
    .replace(/<img /g, '<img loading="lazy" ')
    .replace(/<table>/g, '<div class="table"><table>')
    .replace(/<\/table>/g, "</table></div>")
    .replace(/<h[1-6]>\s*<\/h[1-6]>/g, "")
    .replace(/<p>\s*(@@MATH\d+@@)\s*<\/p>/g, "$1")
    .replace(/@@MATH(\d+)@@/g, (_, i) => math[Number(i)]);
  if (edit) html = html.replace(/<!--block:(\d+)-->(<\w+)/g, '$2 data-block="$1"').replace(/<!--block:\d+-->/g, "");
  return { title, html, teaser: teaser(html), blocks, errors };
}

function teaser(html, max = 220) {
  // The first real paragraphs, without markup.
  const text = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)]
    .map((m) => m[1].replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(" ", max)).replace(/[\s,;:.]+$/, "") + "…";
}

export const isSlug = (slug) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length <= 120;
