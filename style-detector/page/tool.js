// The "paste your own text" box. Everything runs in the reader's browser.
import { featureNames, passagesOf, wordsOf } from "./lib/features.js";
import { contributions, score } from "./lib/model.js";

const box = document.querySelector("#style-detector");
const base = new URL(".", import.meta.url);
const MIN_WORDS = 100;
const el = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};

// Between 0.4 and 0.6 the detector is guessing, so it says so.
const verdict = (p) => (p > 0.6 ? ["ai", "AI"] : p < 0.4 ? ["jaap", "Jaap"] : ["unsure", "Can't tell"]);

function reasons(model, text, p) {
  const sign = p > 0.5 ? 1 : -1;
  return contributions(model, text)
    .map((c, i) => [c * sign, featureNames[i], c])
    .sort((a, b) => b[0] - a[0])
    .slice(0, 3)
    .map(([, name]) => {
      const j = featureNames.indexOf(name);
      const toAI = model.w[j] > 0;
      return `${toAI === sign > 0 ? "more" : "less"} ${name.replace(/^word: (.*)/, "“$1”")}`;
    })
    .join(", ");
}

function render(model, out, text) {
  out.replaceChildren();
  const words = wordsOf(text).length;
  if (words < 40) return out.append(el("p", "sd-detail", words ? "That is too short to judge. Give it at least 40 words, preferably a few hundred." : ""));
  const passages = passagesOf(text, MIN_WORDS).map((t) => ({ t, p: score(model, t) }));
  const n = (k) => passages.filter(({ p }) => verdict(p)[0] === k).length;
  const mean = passages.reduce((a, { p }) => a + p, 0) / passages.length;
  const commas = ((100 * (text.match(/,/g) || []).length) / words).toFixed(1);
  out.append(
    el("p", "sd-verdict", { ai: "Sounds like the AI", jaap: "Sounds like Jaap", unsure: "Could be either" }[verdict(mean)[0]]),
    el("p", "sd-detail", `${passages.length} ${passages.length === 1 ? "passage" : "passages"}: ${n("ai")} AI, ${n("jaap")} Jaap, ${n("unsure")} can't tell. ${commas} commas per 100 words (Jaap 2.1, Claude 5.7).`),
  );
  const list = el("ol");
  for (const { t, p } of passages) {
    const [kind, name] = verdict(p);
    const li = el("li", kind);
    const side = el("div");
    const scale = el("div", "sd-scale");
    scale.setAttribute("role", "img");
    scale.setAttribute("aria-label", `Score ${p.toFixed(2)}, where 0 is Jaap and 1 is AI`);
    const dot = el("i");
    dot.style.left = `${p * 100}%`;
    scale.append(dot);
    side.append(el("div", "sd-who", name), scale, el("div", "sd-why", p.toFixed(2)));
    const body = el("div");
    for (const line of t.split("\n")) body.append(el("p", "", line));
    body.append(el("div", "sd-why", `Because: ${reasons(model, t, p)}`));
    li.append(side, body);
    list.append(li);
  }
  out.append(list);
}

if (box) {
  const label = el("label", "", "Paste some text");
  label.htmlFor = "sd-text";
  const area = el("textarea");
  area.id = "sd-text";
  const load = el("div", "sd-load");
  const out = el("div");
  out.setAttribute("aria-live", "polite");
  box.classList.add("sd");
  box.replaceChildren(label, area, load, out);
  const [model, examples] = await Promise.all(["model.json", "examples.json"].map(async (f) => (await fetch(new URL(f, base))).json()));
  const update = () => render(model, out, area.value);
  for (const { name, text } of examples) {
    const b = el("button", "", name);
    b.type = "button";
    b.addEventListener("click", () => {
      area.value = text;
      update();
    });
    load.append(b);
  }
  let timer;
  area.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(update, 200);
  });
  if (area.value) update(); // some browsers keep the text after a reload
}
