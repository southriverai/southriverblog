// Runs every way of writing a number of times, scores all texts with the three detectors of the post
// and prints one table.
//
//   npm install                         # once, in style-detector/
//   node recipes/run.mjs                # everything, three times
//   node recipes/run.mjs --runs 5 --only jaap
//   node recipes/run.mjs --notes my-notes.md
//   node recipes/run.mjs --dry-run      # shows what it would do and cost, calls nothing
//   node recipes/run.mjs --score-only   # only scores the texts that are already there
//
// The key is read from RECIPES_API_KEY. The model gets the output of prompt.mjs and nothing else: no
// system prompt, no tools, no earlier messages. Each text is saved with a .json that holds the settings.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { noCommas } from "./code.mjs";
import { RULES, RULES_COMMIT, prompt } from "./prompt.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const CACHE = path.join(ROOT, ".cache");
// In this order, because the last two start from the text without instructions.
export const WAYS = ["full-slop", "jaap", "plain", "humanizer", "no-commas"];
const FROM_PLAIN = ["humanizer", "no-commas"];
const MAX_TOKENS = 32000;
const PRICE = { "claude-opus-5-6": [4, 20] }; // dollars per million tokens in and out, January 2027

const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const run = (command, args, options = {}) => execFileSync(command, args, { cwd: ROOT, stdio: ["pipe", "inherit", "inherit"], maxBuffer: 1 << 28, ...options });

/** One call. There is no fallback to another model: a text by another model would not be the same recipe. */
export async function ask(client, { model, effort, text }) {
  // These models take no temperature or seed, and always decide themselves how long to think.
  const request = { model, max_tokens: MAX_TOKENS, output_config: { effort }, messages: [{ role: "user", content: text }] };
  const answer = await client.messages.stream(request).finalMessage();
  if (answer.stop_reason !== "end_turn") throw new Error(`The model stopped early: ${answer.stop_reason}`);
  const written = answer.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
  if (!written) throw new Error("The model gave no text");
  return { written: `${written}\n`, servedBy: answer.model, usage: { input_tokens: answer.usage.input_tokens, output_tokens: answer.usage.output_tokens } };
}

/** Writes one set of texts: each way once. Returns what it cost in tokens. */
export async function writeSet(client, { ways, notes, name, number, model, effort, rules, folder }) {
  const used = { input_tokens: 0, output_tokens: 0 };
  const save = (way, text, about) => {
    mkdirSync(path.join(folder, way), { recursive: true });
    const file = path.join(folder, way, `${name}-${number}`);
    writeFileSync(`${file}.md`, text);
    writeFileSync(`${file}.json`, `${JSON.stringify({ recipe: way, notes: name, notes_sha256: sha256(notes), ...about }, null, 1)}\n`);
    console.log(`  ${way} ${number}`);
  };
  const call = async (way, input) => {
    const text = prompt(way, input, rules);
    const { written, servedBy, usage } = await ask(client, { model, effort, text });
    for (const k of Object.keys(used)) used[k] += usage[k];
    save(way, written, { clean: true, model, served_by: servedBy, effort, max_tokens: MAX_TOKENS, system: null, tools: null, prompt_sha256: sha256(text), usage, made_at: new Date().toISOString() });
    return written;
  };
  let plain;
  if (ways.includes("plain")) plain = await call("plain", notes);
  await Promise.all(["full-slop", "jaap"].filter((w) => ways.includes(w)).map((w) => call(w, notes)));
  if (ways.includes("humanizer")) await call("humanizer", plain);
  if (ways.includes("no-commas")) save("no-commas", noCommas(plain), { clean: true, made_by: "code.mjs", from: `plain/${name}-${number}.md` });
  return used;
}

/** The ways to run for --only. Two of them need the text without instructions first. */
export const waysFor = (only) => (only ? WAYS.filter((w) => w === only || (w === "plain" && FROM_PLAIN.includes(only))) : WAYS);

export const nextNumber = (folder, name) =>
  1 + Math.max(0, ...WAYS.flatMap((w) => (existsSync(path.join(folder, w)) ? readdirSync(path.join(folder, w)) : []))
    .map((f) => (f.startsWith(`${name}-`) ? Number(f.slice(name.length + 1).match(/^(\d+)\.md$/)?.[1] ?? 0) : 0)));

async function fileHash(file) {
  const hash = createHash("sha256");
  for await (const part of createReadStream(file)) hash.update(part);
  return hash.digest("hex");
}
async function download(url, file, hash) {
  if (existsSync(file)) return;
  console.log(`Downloading ${path.basename(file)}`);
  mkdirSync(path.dirname(file), { recursive: true });
  run("curl", ["-fsSL", "--retry", "3", "-o", `${file}.part`, url]);
  if ((await fileHash(`${file}.part`)) !== hash) throw new Error(`${url} is not the file this was tested with`);
  renameSync(`${file}.part`, file);
}

async function getRules() {
  const folder = path.join(CACHE, "ste80-humanizer");
  for (const [file, hash] of RULES) await download(`https://raw.githubusercontent.com/mprpic/ste80-humanizer/${RULES_COMMIT}/${file}`, path.join(folder, file), hash);
  return folder;
}

const STYLE = "https://huggingface.co/StyleDistance/styledistance/resolve/b7df5f0b0480773c097ba3121d83ca32b71015ca";
/** Turns the new texts into numbers for the meaning and style detectors, which needs Python. */
async function embed() {
  await download("https://chroma-onnx-models.s3.amazonaws.com/all-MiniLM-L6-v2/onnx.tar.gz", path.join(CACHE, "minilm.tar.gz"), "913d7300ceae3b2dbc2c50d1de4baacab4be7b9380491c27fab7418616a16ec3");
  if (!existsSync(path.join(CACHE, "onnx/model.onnx"))) run("tar", ["-xzf", path.join(CACHE, "minilm.tar.gz"), "-C", CACHE]);
  for (const [file, hash] of [
    ["config.json", "b7bcc672f41211775356b1bb7b614453b91edc8425f58eb4ba2c71d6d8b1875a"],
    ["tokenizer.json", "6e6a06a662f8bce9823abd4c2cda07dcb7e07a84153a2ed190b8d901516b3162"],
    ["model.safetensors", "6cd0908217a8110f068a1502f7e7157303bffbf965427f4a0b88a48b1b6544b1"],
  ]) await download(`${STYLE}/${file}`, path.join(CACHE, "style", file), hash);
  const python = path.join(CACHE, "venv/bin/python");
  if (!existsSync(path.join(CACHE, "venv/ready"))) {
    run("python3", ["-m", "venv", path.join(CACHE, "venv")]);
    run(python, ["-m", "pip", "install", "-q", "numpy", "onnxruntime", "tokenizers<1"]);
    writeFileSync(path.join(CACHE, "venv/ready"), "");
  }
  const input = run("node", ["passages.mjs"], { stdio: ["ignore", "pipe", "inherit"] });
  for (const [kind, folder] of [["minilm", "onnx"], ["style", "style"]]) run(python, ["embed.py", kind, path.join(CACHE, folder)], { input });
}

async function main() {
  const { values: o } = parseArgs({
    options: {
      runs: { type: "string", default: "3" }, only: { type: "string" }, notes: { type: "string", default: path.join(HERE, "notes/lets-talk-about-slop.md") },
      model: { type: "string", default: "claude-opus-5-6" }, effort: { type: "string", default: "medium" },
      "dry-run": { type: "boolean", default: false }, "score-only": { type: "boolean", default: false },
    },
  });
  const runs = Number(o.runs);
  if (!Number.isInteger(runs) || runs < 1 || runs > 20) throw new Error("--runs takes a number from 1 to 20");
  if (o.only && !WAYS.includes(o.only)) throw new Error(`--only takes one of ${WAYS.join(", ")}`);
  const folder = path.join(HERE, "runs");

  if (!o["score-only"]) {
    const notes = readFileSync(o.notes, "utf8");
    const name = path.basename(o.notes, ".md");
    const ways = waysFor(o.only);
    const rules = ways.includes("humanizer") ? await getRules() : undefined;
    const price = PRICE[o.model];
    if (o["dry-run"]) {
      const calls = ways.filter((w) => w !== "no-commas");
      // About 3.5 characters a token. Thinking is the unknown: 1,000 to 6,000 tokens out for each text.
      const input = calls.reduce((a, w) => a + prompt(w, notes, rules).length / 3.5, 0);
      console.log(`${runs} x ${ways.join(", ")} with ${o.model}, effort ${o.effort}: ${runs * calls.length} calls, about ${Math.round(input)} tokens in per set.`);
      if (price) console.log(`Roughly $${[1000, 6000].map((out) => ((runs * (input * price[0] + calls.length * (1500 + out) * price[1])) / 1e6).toFixed(2)).join(" to $")}.`);
      return;
    }
    const apiKey = process.env.RECIPES_API_KEY;
    if (!apiKey) throw new Error("Put an Anthropic API key in RECIPES_API_KEY first. See the README.");
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    // Spelled out, so that other Anthropic settings on this computer are never used by accident.
    const client = new Anthropic({ apiKey, authToken: null, baseURL: "https://api.anthropic.com" });
    const first = nextNumber(folder, name);
    const used = { input_tokens: 0, output_tokens: 0 };
    for (let i = 0; i < runs; i++) {
      console.log(`Set ${i + 1} of ${runs}`);
      const u = await writeSet(client, { ways, notes, name, number: first + i, model: o.model, effort: o.effort, rules, folder });
      for (const k of Object.keys(used)) used[k] += u[k];
    }
    const dollars = price ? `, $${((used.input_tokens * price[0] + used.output_tokens * price[1]) / 1e6).toFixed(2)}` : "";
    console.log(`Used ${used.input_tokens} tokens in and ${used.output_tokens} out${dollars}.`);
  }
  if (o["dry-run"]) return;
  await embed();
  run("node", ["recipes/repeat.mjs"]);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
