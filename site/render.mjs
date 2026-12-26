// Turns a post exported from Google Docs (markdown) into HTML.
import katex from "katex";
import { Marked } from "marked";

export const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Google Docs escapes markdown characters inside formulas too: \_ \= \[ and \\ for a single backslash.
export const unescapeLatex = (s) => s.replace(/\\([\\_=+\-*[\]|<>!.#~&$^])/g, "$1");

export function renderPost(source) {
  const titleMatch = source.match(/^#\s+(.+)$/m);
  if (!titleMatch) throw new Error("The post has no '# ' title");
  const title = titleMatch[1].trim();
  const math = [];
  const hold = (tex, displayMode) => {
    // throwOnError: a broken formula stops the build instead of appearing in red on the page.
    math.push(katex.renderToString(unescapeLatex(tex.trim()), { displayMode, throwOnError: true, strict: "ignore" }));
    return `@@MATH${math.length - 1}@@`;
  };
  const markdown = source
    .replace(titleMatch[0], "")
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, tex) => `\n\n${hold(tex, true)}\n\n`)
    .replace(/\$([^$\n]+?)\$/g, (_, tex) => hold(tex, false));

  const marked = new Marked({ gfm: true, breaks: true });
  let html = marked
    .parse(markdown)
    .replace(/(src|href)="images\//g, '$1="/images/')
    .replace(/<img /g, '<img loading="lazy" ')
    .replace(/<table>/g, '<div class="table"><table>')
    .replace(/<\/table>/g, "</table></div>")
    .replace(/<h[1-6]>\s*<\/h[1-6]>/g, "")
    .replace(/<p>\s*(@@MATH\d+@@)\s*<\/p>/g, "$1")
    .replace(/@@MATH(\d+)@@/g, (_, i) => math[Number(i)]);
  return { title, html, teaser: teaser(html) };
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
