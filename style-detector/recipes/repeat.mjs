// One table with the scores of every text in runs/<recipe>/, so you can see how much they move between
// runs of the same generator. run.mjs calls this. In a GitHub workflow the table also goes in the summary.
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { MIN_WORDS, samples, versionText } from "../lib/corpus.js";
import { paragraphsOf, passagesOf, wordsOf } from "../lib/features.js";
import { commas, models } from "../lib/models.js";

const all = samples();
const shown = models.filter((m) => ["commas", "meaning", "style", "imitation"].includes(m.id)).map((m) => ({ id: m.id, score: m.fit(all) }));
const RUNS = new URL("runs/", import.meta.url);
const rows = readdirSync(RUNS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort().flatMap((recipe) =>
  readdirSync(new URL(`${recipe}/`, RUNS)).filter((f) => f.endsWith(".md")).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((f) => {
    const text = versionText(`../recipes/runs/${recipe}/${f}`);
    const passages = passagesOf(text, MIN_WORDS);
    const prose = paragraphsOf(text).join("\n");
    const about = new URL(`${recipe}/${f.replace(/md$/, "json")}`, RUNS);
    return {
      generator: recipe, run: f.replace(".md", ""),
      made_by: existsSync(about) ? (({ served_by, made_by }) => served_by ?? made_by)(JSON.parse(readFileSync(about, "utf8"))) : "",
      words: wordsOf(prose).length,
      "commas per 100": commas(prose).toFixed(1),
      ...Object.fromEntries(shown.map((m) => [`${m.id.replace("commas", "comma")} detector`, `${passages.filter((t) => m.score({ text: t }) > 0).length}/${passages.length}`])),
    };
  }));
console.table(rows);
if (process.env.GITHUB_STEP_SUMMARY) {
  const line = (cells) => `| ${cells.join(" | ")} |\n`;
  const head = Object.keys(rows[0]);
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Passages each detector calls AI:\n\n${line(head)}${line(head.map(() => "---"))}${rows.map((r) => line(Object.values(r))).join("")}`);
}
