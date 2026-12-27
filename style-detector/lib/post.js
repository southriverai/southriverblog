// Fills the shared tables, the chart and the paste-your-own box into a version of the post.
import { versions } from "./corpus.js";

const shortNames = { commas: "Commas", delta: "Delta", grammar: "Grammar", characters: "Characters", meaning: "Meaning", style: "Style" };
const percent = (x) => `${Math.round(100 * x)}%`;

const table = (head, rows) => [head, head.map(() => ":----"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");

function modelTable({ comparison }) {
  const best = Math.max(...comparison.map((m) => m.balanced));
  return table(
    ["Model", "Jaap's passages right", "Claude's passages right", "Average"],
    comparison.map((m) => [`${m.number}. ${m.name}`, `${m.jaapRight} of ${m.jaapTotal}`, `${m.claudeRight} of ${m.claudeTotal}`, m.balanced === best ? `**${percent(m.balanced)}**` : percent(m.balanced)]),
  );
}

function versionTable({ comparison }) {
  return table(
    ["Version", ...comparison.map((m) => shortNames[m.id])],
    versions.map((v) => [v.name, ...comparison.map((m) => `${m.versions[v.id].calledAI}/${m.versions[v.id].passages}`)]),
  );
}

function chart({ commasPer100: c }) {
  const bars = [
    ["Jaap, six posts", c["Jaap's six posts"], "me"],
    ["Claude imitating Jaap", c["the-speed-to-fly-at-christmas"]],
    ["Claude, the same six topics", c["Claude on the same six topics"]],
    ["CCC wings are dumb", c["ccc-wings-are-dumb"]],
  ];
  return `<figure class="bars" role="img" aria-label="Commas per 100 words. ${bars.map(([n, v]) => `${n} ${v.toFixed(1)}`).join(", ")}.">
<style>.bars{margin:28px 0;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.bars figcaption{font-weight:600;margin-bottom:12px}.bars div{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr);gap:4px 14px;align-items:center;margin-bottom:10px}.bars span{display:flex;align-items:center;gap:8px}.bars i{height:18px;border-radius:0 4px 4px 0;background:#f47230}.bars .me i{background:#257de0}@media(max-width:560px){.bars div{grid-template-columns:minmax(0,1fr)}}</style>
<figcaption>Commas per 100 words</figcaption>
${bars.map(([n, v, cls]) => `<div${cls ? ` class="${cls}"` : ""}>${n}<span><i style="width:${((v / 7) * 100).toFixed(1)}%"></i>${v.toFixed(1)}</span></div>`).join("\n")}
</figure>`;
}

const box = `## Try it yourself

Paste something below and model 3 will judge it. It runs in your own browser and the text does not go anywhere. Blue sounds like Jaap and orange sounds like the machine. When the score is too close to call it says so.

<div id="style-detector"><p><em>The box to paste your text in appears here on the blog.</em></p></div>
<link rel="stylesheet" href="/style-detector/tool.css">
<script type="module" src="/style-detector/tool.js"></script>`;

export const fillPost = (source, results) =>
  source.replace(/^\{\{(\w+)\}\}$/gm, (_, part) => ({ models: () => modelTable(results), versions: () => versionTable(results), chart: () => chart(results), box: () => box })[part]());
