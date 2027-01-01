// Fills the shared tables, the chart and the paste-your-own box into a version of the post.
import { defaultVersion, read, versions } from "./corpus.js";

// The post shows three of the six models, numbered 1 to 3. The rest are in results.json and the README.
const SHOWN = { commas: "Commas", meaning: "Meaning", style: "Style" };
const shown = ({ comparison }) => comparison.filter((m) => SHOWN[m.id]);

const percent = (x) => `${Math.round(100 * x)}%`;

const table = (head, rows) => [head, head.map(() => ":----"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");

function modelTable(results) {
  const comparison = shown(results);
  const best = Math.max(...comparison.map((m) => m.balanced));
  return table(
    ["Model", "Jaap's passages right", "Claude's passages right", "Average"],
    comparison.map((m, i) => [`${i + 1}. ${m.name}`, `${m.jaapRight} of ${m.jaapTotal}`, `${m.claudeRight} of ${m.claudeTotal}`, m.balanced === best ? `**${percent(m.balanced)}**` : percent(m.balanced)]),
  );
}

function versionTable(results) {
  const comparison = shown(results);
  return table(
    ["AI passages by model", ...comparison.map((m) => SHOWN[m.id])],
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

// The style network is too big for a browser, so the box runs the grammar model.
const box = ({ comparison }) => `## Try it yourself

Paste a text of a few hundred words or pick one below and the box will say who it sounds like. The style network is too big for a browser, so this is a simpler detector that looks at grammar and rhythm and gets ${percent(comparison.find((m) => m.id === "grammar").balanced)} right. The text does not go anywhere.

<div id="style-detector"><p><em>The box to paste your text in appears here on the blog.</em></p></div>
<link rel="stylesheet" href="/style-detector/tool.css">
<script type="module" src="/style-detector/tool.js"></script>`;

const repository = "https://github.com/southriverai/southriverblog/tree/main/style-detector";
const at = (key) => `<div data-at="${key}"></div>`;

/** One version as a post of its own. */
export function fillPost(source, results) {
  const parts = { models: modelTable, versions: versionTable, chart, box };
  return source.replace(/^\{\{(at:)?([\w-]+)\}\}$/gm, (_, place, name) => {
    if (place) return at(name);
    const part = parts[name](results);
    // A table or chart is the same in every version, so it is a fixed place too.
    return name === "box" ? part : `${at(`${name}-start`)}\n\n${part}\n\n${at(`${name}-end`)}`;
  });
}

/** The whole post: every version in one text, the default one first and the others hidden.
 * page/versions.js adds the bar that flips between them. Without it readers see the default. */
export function fillAllVersions(results) {
  const style = results.comparison.find((m) => m.id === "style");
  const title = read(defaultVersion.path).match(/^# .+$/m)[0];
  const texts = [defaultVersion, ...versions.filter((v) => v !== defaultVersion)].map((v) => {
    const { calledAI, passages } = style.versions[v.id];
    let text = fillPost(read(v.path).replace(/^# .+$/m, "").replace(/^\{\{box\}\}$/m, ""), results).trim();
    if (v !== defaultVersion) text = text.replace(/<style>.*?<\/style>\n?/g, "");
    const order = versions.indexOf(v);
    return `<div class="version" data-version="${v.id}" data-order="${order}" data-name="${v.name}" data-note="The style network calls ${calledAI} of ${passages} passages AI"${v === defaultVersion ? "" : " hidden"}>\n\n${text}\n\n</div>`;
  });
  // Says who wrote it before the first line, because most versions say "I" for Jaap.
  const author = defaultVersion.id === "human" ? "" : `Written by Claude, in ${["", "one", "two", "three", "four", "five", "six"][versions.length]} versions. Flip between them with the bar at the bottom. `;
  const byline = `*${author}[Code and results](${repository}).*\n\n`;
  return `${title}\n\n${byline}${texts.join("\n\n")}\n\n<link rel="stylesheet" href="/style-detector/versions.css">\n<script type="module" src="/style-detector/versions.js"></script>\n\n${box(results)}\n\n## The code\n\nThe code of these three models and the others we tried, the texts they were tested on and the results are [on GitHub](${repository}). The last chapter also used old essays by Jaap. Those are private, so there you only get [the code and the scores](${repository}/jury).\n`;
}
