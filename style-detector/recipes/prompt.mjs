// Prints the whole prompt of a recipe, so that every run gets exactly the same one.
//
//   node recipes/prompt.mjs plain recipes/notes/lets-talk-about-slop.md
//   node recipes/prompt.mjs humanizer <a text from the plain recipe> <folder with the STE80 Humanizer>
import { readFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { read } from "../lib/corpus.js";

const EXAMPLES = ["the-speed-to-fly-in-2026", "the-equality-pulse", "why-i-canceled-my-economist-subscription-after-20-years-of-reading-weekly"];
// The second and third imitator read all of Jaap's posts except the short story, and passages Jaap rewrote.
const MORE = [...EXAMPLES, "the-insane-engineering-of-paragliding", "a-slightly-more-advanced-model-for-paragliding-atmospherics"];
export const RULES_COMMIT = "0243b2a592c3c84a87cde3f99900db06b0a44552";
export const RULES = [
  ["SKILL.md", "d332cfd96680ebdc3e805a297e705d49a0a515903aea42231eeda96db81d50c7"],
  ["references/ste80-rules.md", "d0f0181da0ad74e7e1944be432ba379d06fb1747b1ac869aac78cbe493f47ee7"],
];

export function prompt(name, input, rules) {
  const ask = readFileSync(new URL(`${name}.md`, import.meta.url), "utf8");
  if (name === "humanizer") {
    const texts = RULES.map(([file, hash]) => {
      const text = readFileSync(path.join(rules, file), "utf8");
      if (createHash("sha256").update(text).digest("hex") !== hash) throw new Error(`${file} is not the version this recipe uses`);
      return text;
    });
    return `${ask}\n${texts.join("\n\n")}\n\nText:\n\n${input}`;
  }
  const edits = ["jaap-2", "jaap-3"].includes(name) ? `\n\n${readFileSync(new URL("jaap-edits.md", import.meta.url), "utf8")}` : "";
  const posts = { jaap: EXAMPLES, "jaap-2": MORE, "jaap-3": MORE }[name];
  const examples = posts ? `${edits}\n\nJaap's own posts:\n\n${posts.map((e) => read(`spelling/${e}.md`)).join("\n\n---\n\n")}` : "";
  return `${ask}\n${input}${examples}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [, , name, input, rules] = process.argv;
  process.stdout.write(prompt(name, readFileSync(input, "utf8"), rules));
}
