// The way of writing that needs no AI. The same text in always gives the same text out.
//
//   node recipes/code.mjs no-commas versions/plain.md
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Lines that are not prose stay as they are: headings, tables, {{...}} marks, images, HTML.
const isProse = (line) => line.trim() && !/^\s*(#|\||\{\{|!\[|<|\[[^\]]+\]:)/.test(line);
// Links, code and formulas inside a sentence stay as they are too.
const FIXED = /(\]\([^)]*\)|`[^`]*`|\$[^$\n]+\$|https?:\/\/\S+)/;
const prose = (text, f) => text.split("\n").map((line) => (isProse(line) ? f(line) : line)).join("\n");
const outside = (line, f) => line.split(FIXED).map((part, i) => (i % 2 ? part : f(part))).join("");

const CLAUSE = /\b(is|are|was|were|has|have|had|will|would|can|could|do|does|did|it|I|you|we|they|he|she)\b/;

/** Lists become "a and b and c". Every other comma goes, except inside numbers such as 2,000. */
export const noCommas = (text) =>
  prose(text, (line) =>
    outside(line, (s) =>
      s
        .replace(/((?:, [^,.:;!?()]+)+), (and|or) /g, (all, middle, word) => {
          // Short items without a verb of their own make a list. The rest are clauses.
          const items = middle.split(", ").slice(1);
          const list = items.findLastIndex((i) => i.split(" ").length > 8 || CLAUSE.test(i)) + 1;
          if (list === items.length) return all;
          return [...items.slice(0, list).map((i) => `, ${i}`), ...items.slice(list).map((i) => ` ${word} ${i}`)].join("") + ` ${word} `;
        })
        .replace(/,(?!\d)/g, ""),
    ),
  );

export const recipes = { "no-commas": noCommas };

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [, , name, path] = process.argv;
  if (!recipes[name] || !path) throw new Error(`Usage: node recipes/code.mjs ${Object.keys(recipes).join("|")} <file>`);
  process.stdout.write(recipes[name](readFileSync(path, "utf8")));
}
