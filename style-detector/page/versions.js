// The bar that flips between the versions of a post. The reader stays at the same place in the
// article: the line they are reading is looked up in one version and put at the same height in the other.
// A version with data-admin is only for Jaap: it stays hidden unless this browser is logged in (site/auth.mjs).
const admin = /(^|; )editor=1/.test(document.cookie);
const versions = [...document.querySelectorAll(admin ? ".version" : ".version:not([data-admin])")].sort((a, b) => a.dataset.order - b.dataset.order);
const el = (tag, className, props = {}) => Object.assign(document.createElement(tag), { className, ...props });

// A version cut into sections at the places both versions have, each with its paragraphs and list items.
const places = (version) => [...version.querySelectorAll(":scope > [data-at]")].map((e) => e.dataset.at);
function sections(version, shared) {
  const out = [{ top: version.getBoundingClientRect().top, blocks: [] }];
  for (const child of version.children) {
    const top = child.getBoundingClientRect().top;
    if (child.dataset.at) {
      if (shared.has(child.dataset.at)) out.push({ top, blocks: [] });
    } else {
      const parts = /^[OU]L$/.test(child.tagName) ? [...child.children] : [child];
      out.at(-1).blocks.push(...parts.map((p) => p.getBoundingClientRect().top));
    }
  }
  const end = version.getBoundingClientRect().bottom;
  out.forEach((s, i) => (s.bottom = out[i + 1]?.top ?? end));
  return out;
}
// Sections with as many blocks match block by block. A rewrite that splits or joins paragraphs
// matches by how far down the section the line is.
const edges = (section, byBlock) => (byBlock ? [section.top, ...section.blocks.slice(1), section.bottom] : [section.top, section.bottom]);

function matchingLine(line, from, to) {
  const last = from.at(-1).bottom;
  if (line <= from[0].top) return to[0].top + line - from[0].top;
  if (line >= last) return to.at(-1).bottom + line - last;
  const i = from.findLastIndex((s) => s.top <= line);
  const byBlock = from[i].blocks.length === to[i].blocks.length;
  const a = edges(from[i], byBlock);
  const b = edges(to[i], byBlock);
  const j = Math.min(a.findLastIndex((y) => y <= line), a.length - 2);
  const part = a[j + 1] > a[j] ? (line - a[j]) / (a[j + 1] - a[j]) : 0;
  return b[j] + part * (b[j + 1] - b[j]);
}

let current = versions.find((v) => !v.hidden);
let origin; // where the reader last scrolled to, so that flipping back and forth never drifts

function display(version) {
  for (const v of versions) v.hidden = v !== version;
  current = version;
}

function flip(version) {
  if (version === current) return;
  if (!origin || Math.abs(scrollY - origin.after) > 2) origin = { version: current, scroll: scrollY };
  const shared = new Set(places(origin.version).filter((p) => places(version).includes(p)));
  display(origin.version);
  // The line people read is about a third down the screen, and higher near the top of the page.
  const line = Math.min(innerHeight / 3, origin.scroll);
  const from = sections(origin.version, shared).map((s) => shift(s, scrollY - origin.scroll));
  display(version);
  const target = scrollY + matchingLine(line, from, sections(version, shared)) - line;
  scrollTo({ top: version === origin.version ? origin.scroll : target, behavior: "instant" });
  origin.after = scrollY;
  show();
  const url = new URL(location.href);
  url.hash = version === first ? "" : `version=${version.dataset.version}`;
  try {
    history.replaceState(history.state, "", url);
  } catch {} // not allowed in some embedded pages, and only the link to a version depends on it
}
const shift = (s, by) => ({ top: s.top + by, bottom: s.bottom + by, blocks: s.blocks.map((y) => y + by) });

const first = current;
const name = el("span", "vs-name");
const note = el("span", "vs-note");
const select = el("select", "", { ariaLabel: "Version of this post" });
versions.forEach((v, i) => select.add(new Option(v.dataset.name, i)));
function show() {
  name.textContent = current.dataset.name;
  note.textContent = current.dataset.note;
  select.value = versions.indexOf(current);
}
const step = (by) => () => flip(versions.at((versions.indexOf(current) + by) % versions.length));
const pick = el("div", "vs-pick");
pick.append(name, note, select);
select.addEventListener("change", () => flip(versions[select.value]));
const row = el("div", "vs-row");
row.append(
  el("button", "", { type: "button", textContent: "‹", ariaLabel: "Previous version", onclick: step(-1) }),
  pick,
  el("button", "", { type: "button", textContent: "›", ariaLabel: "Next version", onclick: step(1) }),
);
const bar = el("nav", "vs", { ariaLabel: "Versions of this post" });
bar.append(row);

if (versions.length > 1) document.documentElement.style.overflowAnchor = "none"; // the browser must not correct the scroll as well
const asked = versions.find((v) => location.hash === `#version=${v.dataset.version}`);
if (asked) display(asked);
show();
if (versions.length > 1) document.body.append(bar);
