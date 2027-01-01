// Jaap's editing tools: click a paragraph, change its text, save. Loaded only where Jaap logged in; the
// server checks the login again for everything.
const article = document.querySelector("article[data-post]");
const slug = article.dataset.post;
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const button = (label, onclick) => el("button", { type: "button", onclick }, label);
document.head.append(el("link", { rel: "stylesheet", href: "/edit.css" }));

const strip = el("div", { className: "edit-strip" });
strip.setAttribute("role", "status");
document.body.prepend(strip);
document.body.classList.add("editing");

async function ask(path, body) {
  let response, answer;
  try {
    response = await fetch(`/edit/${slug}${path}`, body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    answer = await response.json();
  } catch {
    throw new Error("Could not reach the blog. Try again.");
  }
  if (response.status === 401) throw new Error("You are logged out. Log in again in another tab, then try again.");
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

const when = (version) => new Date(Number(version)).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" });

async function showVersions() {
  try {
    const versions = await ask("/versions");
    strip.replaceChildren(
      el("strong", {}, versions.length ? "Earlier versions, live until:" : "No earlier versions yet."),
      el("ul", {}, ...versions.map((v) => el("li", {}, el("a", { href: `/edit/${slug}/versions/${v}` }, when(v))))),
      button("Close", () => showStrip()),
    );
  } catch (e) {
    showStrip(e.message);
  }
}

function showStrip(text = "Click text to edit it", ...buttons) {
  strip.replaceChildren(
    el("span", {}, text),
    ...buttons,
    button("Versions", showVersions),
    button("Drafts", () => location.assign("/drafts")),
    el("form", { method: "post", action: "/logout" }, el("button", {}, "Log out")),
  );
}

// The text on the page: {id, blocks, rest, html}, as the server gives it.
let state;
const blockAt = (number, root = article) => root.querySelector(`[data-block="${number}"]`);

/** Changes the page into another text, touching only the blocks that differ. False if that can't be done in place. */
function show(next) {
  const old = state.blocks;
  const blocks = next.blocks;
  let first = 0;
  while (first < Math.min(old.length, blocks.length) && old[first] === blocks[first]) first++;
  let same = 0;
  while (same < Math.min(old.length, blocks.length) - first && old.at(-1 - same) === blocks.at(-1 - same)) same++;

  const page = new DOMParser().parseFromString(next.html, "text/html").querySelector("article");
  const formulas = page.querySelector(".katex") && !document.querySelector('link[href^="/katex/"]');
  if (next.rest !== state.rest || formulas) return false;

  const added = [];
  for (let i = first; i < blocks.length - same; i++) added.push(blockAt(i, page));
  const removed = [];
  for (let i = first; i < old.length - same; i++) removed.push(blockAt(i));
  const later = [];
  for (let i = old.length - same; i < old.length; i++) later.push(blockAt(i));
  if ([...added, ...removed, ...later].some((node) => !node)) return false;
  // Between two blocks can be a chart, so look at what the new blocks stand next to.
  const following = added.at(-1)?.nextElementSibling?.dataset.block !== undefined && later[0];
  if (removed.length) removed[0].before(...added);
  else if (following) following.before(...added);
  else if (added.length) blockAt(first - 1).after(...added);
  for (const node of removed) node.remove();
  [...added, ...later].forEach((node, i) => {
    node.dataset.block = first + i;
  });

  article.querySelector(".date").textContent = page.querySelector(".date").textContent;
  document.title = `${blockAt(0).textContent} | South River Blog`;
  article.dataset.text = next.id;
  state = next;
  return true;
}

let open; // the editor that is open: {form, area, before, block}
const changed = () => Boolean(open) && open.area.value !== open.before;
let saving = 0;
let queue = Promise.resolve();

function close() {
  if (!open) return;
  open.form.remove();
  if (open.block) open.block.hidden = false;
  open = undefined;
}

/** Saves a change after the ones before it. `change` is asked for when it is its turn, because the numbers of the blocks can shift. */
function save(change, reopen) {
  saving++;
  queue = queue.then(() => saveNow(change(), reopen)).finally(() => saving--);
}

/** Shows the change at once and saves it behind that. `reopen` brings the editor back if it could not be saved. */
async function saveNow(change, reopen) {
  const before = state;
  const editor = open;
  const closeEditor = () => open === editor && close();
  const body = { id: state.id, ...change };
  strip.querySelector("span").textContent = "Saving…";
  let settled = false;
  const preview = ask("/preview", body).then(
    (next) => {
      if (!settled && show(next)) closeEditor();
    },
    () => {}, // the save itself says what is wrong
  );
  try {
    const next = await ask("", body);
    settled = true;
    if (next.id !== state.id && !show(next)) {
      sessionStorage.setItem(`saved:${slug}`, next.kept ?? "");
      closeEditor();
      saving = 0;
      return location.reload();
    }
    closeEditor();
    if (next.kept) saved(next.kept);
    else showStrip();
  } catch (e) {
    settled = true;
    await preview;
    if (state !== before) show(before);
    closeEditor();
    // Jaap may be typing in the next paragraph already.
    if (open || !reopen) showStrip(`Not saved. ${e.message}`, ...(reopen ? [button("Show my text", () => !changed() && reopen(e.message))] : []));
    else {
      showStrip();
      reopen(e.message);
    }
  }
}

const saved = (kept) => showStrip("Live.", button("Undo", () => !saving && !changed() && save(() => ({ version: kept }))));

/** Opens an editor for block `number`, or with `place` for a new one above or below it. */
function edit(number, { place, text = place ? "" : state.blocks[number], caret, error = "" } = {}) {
  close();
  const block = blockAt(number);
  const area = el("textarea", { value: text, rows: 1, placeholder: place ? "New text. A blank line starts a new paragraph." : "" });
  area.setAttribute("aria-label", number || place ? "Text" : "Title");
  const message = el("p", { className: "error" }, error);
  message.setAttribute("role", "alert");

  // The text stays where it was and looks the same, except where markdown looks different.
  const like = place ? undefined : getComputedStyle(block);
  if (like && /^(P|H\d)$/.test(block.tagName)) Object.assign(area.style, { font: like.font, letterSpacing: like.letterSpacing });

  const at = () => Number(block.dataset.block);
  const submit = () => {
    const value = area.value;
    if (!changed() && !error) return close();
    if (place && !value.trim()) return close();
    lock();
    save(() => ({ block: at(), text: value, place }), (why) => edit(at(), { place, text: value, error: why }));
  };
  const lock = () => {
    for (const control of form.querySelectorAll("button, textarea")) control.disabled = true;
  };
  const beside = (where) => {
    if (changed()) {
      message.textContent = "Save or cancel this change first.";
      return;
    }
    edit(at(), { place: where });
  };
  const tools = place
    ? []
    : [
        number > 0 && button("Add above", () => beside("above")),
        button("Add below", () => beside("below")),
        number > 0 &&
          button("Delete", () => {
            lock();
            save(() => ({ block: at(), text: "" }), (why) => edit(at(), { error: why }));
          }),
      ].filter(Boolean);
  const form = el("form", { className: "edit-block" }, area, message, el("div", {}, el("button", {}, "Save"), button("Cancel", close), ...tools));
  if (like) form.style.margin = like.margin;

  const fit = () => {
    area.style.height = "0";
    area.style.height = `${area.scrollHeight}px`;
  };
  area.oninput = fit;
  area.onkeydown = (event) => {
    if (event.key === "Escape" && !changed()) close();
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      submit();
    }
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    submit();
  };
  if (place === "above") block.before(form);
  else block.after(form);
  if (!place) block.hidden = true;
  // A text that could not be saved still counts as a change.
  open = { form, area, before: error && !place ? state.blocks[number] : place ? "" : text, block: place ? undefined : block };
  fit();
  area.focus({ preventScroll: true });
  area.setSelectionRange(caret ?? text.length, caret ?? text.length);
  form.scrollIntoView({ block: "nearest" });
}

/** Where in the markdown Jaap clicked, found by the words before it. */
function caretAt(event, text) {
  const range = document.caretRangeFromPoint?.(event.clientX, event.clientY);
  if (range?.startContainer.nodeType !== Node.TEXT_NODE) return undefined;
  const words = range.startContainer.data.slice(0, range.startOffset).slice(-24);
  const at = text.indexOf(words);
  return words && at >= 0 ? at + words.length : undefined;
}

addEventListener("beforeunload", (event) => {
  if (changed() || saving) event.preventDefault();
});

async function start() {
  state = await ask(`?shown=${article.dataset.text}`);
  const tries = `tries:${slug}`;
  if (state.id !== article.dataset.text) {
    // The page came from before the last change, which can happen for a moment.
    const count = Number(sessionStorage.getItem(tries) ?? 0);
    sessionStorage.setItem(tries, count + 1);
    if (count < 5) return setTimeout(() => location.reload(), 500 * count);
    sessionStorage.removeItem(tries);
    return strip.replaceChildren("This page is behind the live text. Reload it in a minute.");
  }
  sessionStorage.removeItem(tries);

  const kept = sessionStorage.getItem(`saved:${slug}`);
  sessionStorage.removeItem(`saved:${slug}`);
  if (kept) saved(kept);
  else showStrip();

  article.addEventListener("click", (event) => {
    const block = event.target.closest("[data-block]");
    if (!block || event.target.closest("a, button") || String(getSelection())) return;
    if (open?.area.disabled) return;
    if (changed()) {
      open.form.scrollIntoView({ block: "center" });
      return open.area.focus();
    }
    const number = Number(block.dataset.block);
    edit(number, { caret: caretAt(event, state.blocks[number]) });
  });
}

strip.textContent = "Loading…";
start().catch((e) => {
  strip.replaceChildren(`${e.message} `, el("a", { href: `/login?next=/posts/${slug}` }, "Log in"));
});
