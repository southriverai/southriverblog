// The two ways of writing that need no AI. The same text in always gives the same text out.
//
//   node recipes/code.mjs no-commas versions/plain.md
//   node recipes/code.mjs typos versions/jaap.md
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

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

const TYPOS = Object.fromEntries([
  ["than", "then"], ["then", "than"], ["too", "to"], ["were", "where"], ["which", "wich"], ["really", "realy"],
  ["don't", "dont"], ["can't", "cant"], ["doesn't", "doesnt"], ["it's", "its"], ["off", "of"], ["should have", "should of"],
  ["interesting", "intresting"], ["painful", "painfull"], ["embarrassing", "embarassing"], ["length", "lenght"],
  ["success", "succes"], ["different", "diffrent"], ["because", "becuase"], ["their", "there"], ["probably", "probaly"],
]);
const TYPO = new RegExp(`\\b(${Object.keys(TYPOS).join("|")})\\b`, "g");

/** Joins about a third of the sentences with "and" and puts a typo in about half the words that have a
 * usual one. Chance comes from the text itself, so the same text always gets the same typos. */
export function typos(text) {
  let seed = parseInt(createHash("sha256").update(text).digest("hex").slice(0, 7), 16) + 1;
  const chance = (p) => (seed = (seed * 48271) % 2147483647) / 2147483647 < p;
  return prose(text, (line) => {
    const out = outside(line, (s) => {
      const t = s.replace(/([a-z\d)])\. (The|It|They|He|She|We|This|That|There|In|So|But|Then|A|My|And) /g, (all, end, word) => {
        if (!chance(0.35)) return all;
        return `${end} ${/^(So|But|Then|And)$/.test(word) ? "" : "and "}${word.toLowerCase()} `;
      });
      return t.replace(TYPO, (w) => (chance(0.5) ? TYPOS[w] : w));
    });
    return chance(0.5) ? out.replace(/\.$/, "") : out;
  });
}

export const recipes = { "no-commas": noCommas, typos };

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [, , name, path] = process.argv;
  if (!recipes[name] || !path) throw new Error(`Usage: node recipes/code.mjs ${Object.keys(recipes).join("|")} <file>`);
  process.stdout.write(recipes[name](readFileSync(path, "utf8")));
}
