// Shows how much the detectors' scores move between runs of the same recipe, for every text in
// runs/<recipe>/. Run embed.py first (see ../embed.py).
import { readdirSync } from "node:fs";
import { MIN_WORDS, samples, versionText } from "../lib/corpus.js";
import { paragraphsOf, passagesOf, wordsOf } from "../lib/features.js";
import { commas, models } from "../lib/models.js";

const all = samples();
const shown = models.filter((m) => ["commas", "meaning", "style"].includes(m.id)).map((m) => ({ id: m.id, score: m.fit(all) }));
const RUNS = new URL("runs/", import.meta.url);
for (const recipe of readdirSync(RUNS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  console.log(recipe);
  console.table(Object.fromEntries(readdirSync(new URL(`${recipe}/`, RUNS)).filter((f) => f.endsWith(".md")).sort().map((f) => {
    const text = versionText(`../recipes/runs/${recipe}/${f}`);
    const passages = passagesOf(text, MIN_WORDS);
    const prose = paragraphsOf(text).join("\n");
    return [f.replace(".md", ""), {
      words: wordsOf(prose).length,
      "commas per 100": Number(commas(prose).toFixed(1)),
      ...Object.fromEntries(shown.map((m) => [m.id, `${passages.filter((t) => m.score({ text: t }) > 0).length}/${passages.length}`])),
    }];
  })));
}
