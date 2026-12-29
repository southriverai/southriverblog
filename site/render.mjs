// Turns a markdown post into HTML.
import katex from "katex";
import { Marked } from "marked";

export const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// The posts escape markdown characters inside formulas too: \_ \= \[ and \\ for a single backslash.
export const unescapeLatex = (s) => s.replace(/\\([\\_=+\-*[\]|<>!.#~&$^])/g, "$1");

// Each top-level element gets data-block, its place in `blocks`, which says where its markdown is in the
// source. Block 0 is the title. Raw HTML in a post has no block.
export function renderPost(source) {
  const titleMatch = source.match(/^#\s+(.+)$/m);
  if (!titleMatch) throw new Error("The post has no '# ' title");
  const title = titleMatch[1].trim();
  const math = [];
  const mathSource = [];
  const hold = (whole, tex, displayMode) => {
    mathSource.push(whole);
    // throwOnError: a broken formula is an error, so that it never appears in red on the page.
    try {
      math.push(katex.renderToString(unescapeLatex(tex.trim()), { displayMode, throwOnError: true, strict: "ignore" }));
    } catch (e) {
      throw new Error(`This formula is broken: ${whole.trim().slice(0, 80)}`, { cause: e });
    }
    return `@@MATH${math.length - 1}@@`;
  };
  const markdown = source
    .replace(titleMatch[0], "")
    .replace(/\$\$([\s\S]*?)\$\$/g, (whole, tex) => `\n\n${hold(whole, tex, true)}\n\n`)
    .replace(/\$([^$\n]+?)\$/g, (whole, tex) => hold(whole, tex, false));

  const marked = new Marked({ gfm: true, breaks: true });
  const titleStart = source.indexOf(title, titleMatch.index);
  const blocks = [{ start: titleStart, end: titleStart + title.length }];
  let from = 0;
  const parsed = marked.lexer(markdown).map((token) => {
    const html = marked.parser([token]);
    if (["space", "html", "def"].includes(token.type)) return html;
    const text = token.raw.trim().replace(/@@MATH(\d+)@@/g, (_, i) => mathSource[Number(i)]);
    const start = source.indexOf(text, from);
    if (start < 0) return html;
    from = start + text.length;
    blocks.push({ start, end: from });
    return `<!--block:${blocks.length - 1}-->${html}`;
  });
  const html = parsed
    .join("")
    .replace(/(src|href)="images\//g, '$1="/images/')
    .replace(/<img /g, '<img loading="lazy" ')
    .replace(/<table>/g, '<div class="table"><table>')
    .replace(/<\/table>/g, "</table></div>")
    .replace(/<h[1-6]>\s*<\/h[1-6]>/g, "")
    .replace(/<p>\s*(@@MATH\d+@@)\s*<\/p>/g, "$1")
    .replace(/@@MATH(\d+)@@/g, (_, i) => math[Number(i)])
    .replace(/<!--block:(\d+)-->(<\w+)/g, '$2 data-block="$1"')
    .replace(/<!--block:\d+-->/g, "");
  return { title, html, teaser: teaser(html), blocks };
}

function teaser(html, max = 220) {
  // The first real paragraphs, without markup.
  const text = [...html.matchAll(/<p(?: data-block="\d+")?>([\s\S]*?)<\/p>/g)]
    .map((m) => m[1].replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(" ", max)).replace(/[\s,;:.]+$/, "") + "…";
}
