// The admin: a list of posts, and each post as readers will see it, with editing and notes per paragraph.
const app = document.getElementById("app");
const slug = new URLSearchParams(location.search).get("post"); // the open post, or null for the list
const linkTo = (post) => `/admin?post=${post}`;
const KEPT = "blog-admin-unsaved"; // text being typed, kept in this browser until it is saved

const make = (tag, cls = "", ...content) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...content);
  return e;
};
const button = (label, act, cls = "") => {
  const b = make("button", cls, label);
  b.type = "button";
  b.addEventListener("click", act);
  return b;
};
const alertLine = () => {
  const p = make("p", "err");
  p.setAttribute("role", "alert");
  return p;
};
const day = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

async function api(path, method = "GET", body) {
  let answer;
  try {
    answer = await fetch(`/admin/api/${path}`, { method, body: body instanceof Blob ? body : body && JSON.stringify(body) });
  } catch {
    throw new Error("There is no connection. Try again in a moment.");
  }
  const result = await answer.json().catch(() => ({}));
  if (!answer.ok) throw new Error(result.error ?? "That did not work. Try again.");
  return result;
}

const keep = (value) => {
  try {
    if (value) localStorage.setItem(KEPT, JSON.stringify(value));
    else localStorage.removeItem(KEPT);
  } catch {} // private browsing: typing still works, only the safety copy is missing
};
const kept = () => {
  try {
    return JSON.parse(localStorage.getItem(KEPT));
  } catch {
    return null;
  }
};

/** Replaces the page, with what a post's own scripts added outside it, such as a bar or a tooltip. */
function display(...content) {
  for (const e of [...document.body.children]) if (e !== app && e.tagName !== "SCRIPT") e.remove();
  app.replaceChildren(...content);
}

/** Runs `work` for a button: no double clicks, and a failure is shown at `message`. */
async function attempt(b, message, work) {
  b.disabled = true;
  message.textContent = "";
  try {
    await work();
  } catch (e) {
    message.textContent = e.message;
  } finally {
    b.disabled = false;
  }
}

// The list

async function showList() {
  const posts = await api("posts");
  const message = alertLine();
  const item = (p) => {
    const line = make("p", "date", p.live ? day(p.published_at) : `Draft, last changed ${day(p.edited_at)}`);
    if (p.live && p.changed) line.append(make("span", "tag", "unpublished changes"));
    if (p.open_notes) line.append(make("span", "tag", `${p.open_notes} open note${p.open_notes === 1 ? "" : "s"}`));
    const a = make("a", "", make("h2", "", p.title), line);
    a.href = linkTo(p.slug);
    return make("li", "", a);
  };
  const group = (name, list) => (list.length ? [make("h2", "group", name), make("ul", "posts", ...list.map(item))] : []);
  const signOut = make("form", "", make("button", "", "Sign out everywhere and disconnect Claude"));
  signOut.method = "post";
  signOut.action = "/admin/sign-out";
  const home = make("a", "", "South River Blog");
  home.href = "/";
  display(
    make("header", "", home),
    make("main", "", button("New post", (e) => newPost(e.currentTarget), "main"), message, ...group("Drafts", posts.filter((p) => !p.live)), ...group("Published", posts.filter((p) => p.live))),
    make("footer", "", signOut),
  );
}

function newPost(opener) {
  const title = make("input");
  title.required = true;
  const address = make("input");
  address.required = true;
  address.pattern = "[a-z0-9]+(-[a-z0-9]+)*";
  address.title = "Lowercase words with dashes between them";
  address.autocapitalize = "none";
  let typed = false;
  address.addEventListener("input", () => (typed = true));
  title.addEventListener("input", () => {
    if (!typed) address.value = title.value.normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100).replace(/-$/, "");
  });
  const message = alertLine();
  const create = make("button", "main", "Create draft");
  const form = make("form", "panel", make("label", "over", "Title", title), make("label", "over", "Address after /posts/", address), message);
  form.append(make("div", "acts", create, button("Cancel", () => { form.replaceWith(opener); })));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    attempt(create, message, async () => {
      await api(`posts/${address.value}`, "PUT", { version: 0, body: `# ${title.value.trim()}\n\n` });
      location.href = `${linkTo(address.value)}&edit`;
    });
  });
  opener.replaceWith(form);
  title.focus();
}

// A post

let post = null; // as the server sent it
let parts = []; // {el, text, box, index, block?} for each part that can hold a note
let editor = null; // {form, part, note, area, message, start}

const clean = (s) => s.replace(/\s+/g, " ").trim();

function findParts(article) {
  const found = [];
  const walk = (parent) => {
    for (const el of parent.children) {
      // A post can wrap parts of itself in a div, for example one for each of its versions.
      if (/^(UL|OL|DETAILS)$/.test(el.tagName) || el.querySelector(":scope > [data-block]")) walk(el);
      else if (!/^(SUMMARY|STYLE|SCRIPT|LINK)$/.test(el.tagName) && !el.classList.contains("lab")) {
        const img = el.querySelector("img") ?? (el.tagName === "IMG" ? el : null);
        const text = (clean(el.textContent) || (img ? `Image: ${img.getAttribute("src")}` : "")).slice(0, 4000);
        if (text) found.push({ el, text });
      }
    }
  };
  walk(article);
  return found.map(({ el, text }, index) => {
    const box = make("div", "notes");
    if (el.tagName === "LI") el.append(box);
    else el.after(box);
    const block = post.blocks[el.closest("[data-block]")?.dataset.block];
    const part = { el, text, box, index, block };
    el.classList.add("can");
    el.tabIndex = 0;
    el.addEventListener("click", (e) => {
      if (e.target.closest(".notes, a, summary, button, textarea, input")) return;
      const s = getSelection();
      const picked = !s.isCollapsed && el.contains(s.anchorNode) && el.contains(s.focusNode) ? clean(s.toString()).slice(0, 500) : "";
      write({ part, selection: picked });
    });
    el.addEventListener("keydown", (e) => {
      if (e.target !== el || e.key !== "Enter") return;
      e.preventDefault();
      write({ part });
    });
    return part;
  });
}

// A note finds its paragraph again by the text it had when the note was written.
const pairs = (s) => {
  const w = s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(w.length < 2 ? w : w.slice(1).map((x, i) => `${w[i]} ${x}`));
};
function place(quote, index) {
  const near = [...parts].sort((a, b) => Math.abs(a.index - index) - Math.abs(b.index - index));
  const exact = near.find((p) => p.text === quote);
  if (exact) return exact;
  const wanted = pairs(quote);
  let best = null;
  let score = 0.35; // below this it is a different paragraph
  for (const p of near) {
    const have = (p.pairs ??= pairs(p.text));
    let same = 0;
    for (const x of wanted) if (have.has(x)) same++;
    const likeness = (2 * same) / (wanted.size + have.size || 1);
    if (likeness > score) [best, score] = [p, likeness];
  }
  return best;
}

const dirty = () => editor && editor.area.value.trim() && editor.area.value !== editor.start;

function closeEditor() {
  if (!editor) return;
  editor.form.remove();
  editor.part?.el.classList.remove("editing");
  editor = null;
  keep(null);
}

/** Opens the box under a part: a note (new, or `note`), or with `mode` "text" the paragraph's own markdown. */
function write({ part, note, selection = note?.selection ?? "", mode = "note", text }) {
  if (dirty()) {
    editor.message.textContent = "Save or cancel this first.";
    editor.area.scrollIntoView({ block: "center" });
    return editor.area.focus();
  }
  closeEditor();
  const source = part?.block && post.body.slice(part.block.start, part.block.end);
  const changing = mode === "text";
  const area = make("textarea");
  const start = changing ? source : note?.text ?? "";
  area.value = text ?? start;
  area.setAttribute("aria-label", changing ? "The text of this paragraph" : "Your note on this part");
  if (!changing) area.placeholder = "What should change here?";
  const message = alertLine();
  const save = make("button", "main", changing ? "Save text" : "Save note");
  const acts = make("div", "acts", save, button("Cancel", closeEditor));
  if (!note && source !== undefined) {
    acts.append(changing ? button("Leave a note instead", () => write({ part })) : button("Change the text instead", () => write({ part, mode: "text" })));
  }
  const form = make("form");
  if (selection && !changing) form.append(make("p", "on", `On “${selection}”`));
  form.append(area, message, acts);
  area.addEventListener("input", () =>
    keep({ slug: post.slug, version: post.version, mode, quote: part?.text ?? note.quote, position: part?.index ?? note.position, note: note?.id, selection, text: area.value }),
  );
  area.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) form.requestSubmit();
    if (e.key === "Escape" && !dirty()) closeEditor();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const value = area.value.trim();
    if (!value && !changing) return area.focus();
    attempt(save, message, async () => {
      if (changing) await saveText(post.body.slice(0, part.block.start) + value + post.body.slice(part.block.end));
      else if (note) await api(`notes/${note.id}`, "PUT", { text: value });
      else await api(`posts/${post.slug}/notes`, "POST", { position: part.index, quote: part.text, selection, text: value });
      keep(null);
      await showPost(true);
    });
  });
  (part?.box ?? document.getElementById("lost")).append(form);
  part?.el.classList.add("editing");
  editor = { form, part, note, area, message, start };
  area.style.height = `${Math.min(area.scrollHeight + 4, innerHeight * 0.6)}px`;
  area.focus();
}

const saveText = (body) => api(`posts/${post.slug}`, "PUT", { version: post.version, body });

function noteCard(note, part) {
  const done = note.status === "done";
  const message = alertLine();
  const act = (label, work, cls) => button(label, (e) => attempt(e.currentTarget, message, async () => { await work(); await showPost(true); }), cls);
  const card = make("div", done ? "enote done" : "enote");
  if (!part) card.append(make("p", "on", `Its paragraph has changed or gone: “${note.quote.slice(0, 160)}”`));
  if (note.selection) card.append(make("p", "on", `On “${note.selection}”`));
  card.append(make("p", "", note.text));
  if (done) card.append(make("p", "reply", note.reply ? `Done: ${note.reply}` : "Done"));
  const setStatus = (status) => () => api(`notes/${note.id}`, "PUT", { status });
  const acts = done ? [act("Reopen", setStatus("open"))] : [button("Change", () => write({ part, note })), act("Done", setStatus("done"))];
  card.append(make("div", "acts", ...acts, act("Delete", () => api(`notes/${note.id}`, "DELETE"))), message);
  return card;
}

/** Shows a panel under the bar, or closes it when it was open. */
function panel(name, ...content) {
  const old = document.getElementById("panel");
  if (old?.dataset.name === name) return old.remove();
  const p = make("div", "panel", ...content);
  p.id = "panel";
  p.dataset.name = name;
  if (old) old.replaceWith(p);
  else app.querySelector("main").prepend(p);
  p.scrollIntoView({ block: "center" });
}
const closePanel = () => document.getElementById("panel")?.remove();

function askPublish() {
  const message = alertLine();
  const mark = make("input");
  mark.type = "checkbox";
  const line = post.live
    ? [make("label", "", mark, "Show today as the date it was updated")]
    : [make("p", "date", `It will be at ${location.host}/posts/${post.slug}`)];
  panel(
    "publish",
    make("p", "", post.live ? "Publish these changes?" : "Publish this post? Everyone can read it from then on."),
    ...line,
    make("div", "acts", button("Publish", (e) => attempt(e.currentTarget, message, async () => {
      await api(`posts/${post.slug}/publish`, "POST", { version: post.version, mark: mark.checked });
      await showPost(true);
    }), "main"), button("Cancel", closePanel)),
    message,
  );
}

async function showMore() {
  const message = alertLine();
  const versions = make("ul");
  const sure = (label, question, work) =>
    button(label, (e) => {
      const b = e.currentTarget;
      if (!b.dataset.sure) {
        b.dataset.sure = "1";
        b.textContent = question;
        return;
      }
      attempt(b, message, work);
    }, "danger");
  const remove = post.live
    ? sure("Take offline", "Readers will no longer find it. Take it offline?", async () => { await api(`posts/${post.slug}/unpublish`, "POST", {}); await showPost(true); })
    : sure("Delete draft", "Delete it for good, with its notes?", async () => { await api(`posts/${post.slug}`, "DELETE"); location.href = "/admin"; });
  panel("more", make("p", "", "Earlier versions"), versions, make("div", "acts", remove, button("Close", closePanel)), message);
  try {
    for (const r of await api(`posts/${post.slug}/revisions`)) {
      const when = new Date(r.saved_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
      versions.append(make("li", "", button(`${when}, ${r.author === "claude" ? "Claude" : "Jaap"}`, (e) => attempt(e.currentTarget, message, async () => {
        const { body } = await api(`posts/${post.slug}/revisions/${r.id}`);
        showWhole(body, "This is an earlier version. Save it to go back to it.");
      }))));
    }
    if (!versions.children.length) versions.append(make("li", "date", "Nothing has been changed yet."));
  } catch (e) {
    message.textContent = e.message;
  }
}

/** The whole text of the post in one box. */
function showWhole(text = post.body, hint = "") {
  editor = null;
  const area = make("textarea", "whole");
  area.value = text;
  area.setAttribute("aria-label", "The whole text of the post");
  const message = alertLine();
  message.textContent = hint;
  const kill = () => { keep(null); showPost(true).catch(failed); };
  const remember = () => keep({ slug: post.slug, version: post.version, mode: "whole", text: area.value });
  area.addEventListener("input", remember);
  const file = make("input");
  file.type = "file";
  file.accept = "image/png,image/jpeg,image/gif,image/webp";
  file.hidden = true;
  const add = button("Add image", () => file.click());
  file.addEventListener("change", () => {
    const picked = file.files[0];
    file.value = "";
    if (picked) attempt(add, message, async () => {
      const path = await upload(picked);
      area.setRangeText(`\n\n![](${path})\n\n`, area.selectionStart, area.selectionEnd, "end");
      remember();
    });
  });
  const save = button("Save", () => attempt(save, message, async () => {
    if (area.value !== post.body) await saveText(area.value);
    keep(null);
    await showPost();
  }), "main");
  display(make("div", "abar", save, button("Cancel", kill), make("span", "state"), add, file), make("main", "", message, area));
  scrollTo(0, 0);
  editor = { form: area, area, message, start: post.body };
}

const EXTENSION = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" };

async function upload(file) {
  let image = file;
  if (file.size > 1_500_000 && file.type !== "image/gif") {
    // Photos from a phone are far larger than the page shows them.
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = make("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    image = await new Promise((done) => canvas.toBlob(done, file.type === "image/png" ? "image/png" : "image/jpeg", 0.88));
  }
  if (!EXTENSION[image.type]) throw new Error("That is not a PNG, JPEG, GIF or WebP image.");
  const path = `images/${post.slug}/${Date.now().toString(36)}.${EXTENSION[image.type]}`;
  await api(`images?path=${path}`, "POST", image);
  return path;
}

let shown = 0;

async function showPost(stay = false) {
  post = await api(`posts/${slug}`);
  const at = scrollY;
  editor = null;

  const all = make("a", "", "All posts");
  all.href = "/admin";
  const state = post.live ? (post.changed ? "Published, with changes readers don't see yet" : "Published") : "Draft";
  const bar = make("div", "abar", all, make("span", "state", state), button("Edit all", () => dirty() ? editor.area.focus() : showWhole()), button("More", showMore));
  if (!post.live || post.changed) bar.append(button("Publish", askPublish, "main"));

  const problems = make("div", "problems", ...post.problems.map((p) => make("p", "", p)));
  problems.hidden = !post.problems.length;
  const lost = make("div", "notes");
  lost.id = "lost";
  const holder = make("template");
  holder.innerHTML = post.html;
  const article = holder.content.querySelector("article");
  for (const img of article.querySelectorAll("img")) {
    img.loading = "eager";
    img.addEventListener("error", () => {
      problems.hidden = false;
      problems.append(make("p", "", `This image is missing: ${img.getAttribute("src")}`));
    });
  }
  const scripts = [...article.querySelectorAll("script")];
  for (const s of scripts) s.remove();
  display(bar, make("main", "", problems, lost, article));
  document.title = `${post.title} | Admin`;
  parts = findParts(article);

  for (const note of post.notes) {
    const part = place(note.quote, note.position);
    (part?.box ?? lost).append(noteCard(note, part));
    if (part && note.status === "open") part.el.classList.add("noted");
  }
  shown++;
  // Scripts do not run from inserted HTML, so the post's charts need theirs added again.
  for (const old of scripts) {
    const s = make("script", "", old.textContent);
    for (const { name, value } of old.attributes) s.setAttribute(name, value);
    // A browser runs a module only once for each address.
    if (s.type === "module" && s.src) s.src = `${old.getAttribute("src")}?shown=${shown}`;
    article.append(s);
  }
  scrollTo(0, stay ? at : 0);
  restore();
}

/** Brings back text that was typed here but not saved, such as after the phone closed the page. */
function restore() {
  const k = kept();
  if (k?.slug !== post.slug || !k.text?.trim()) return;
  if (k.mode === "whole") return showWhole(k.text, k.version === post.version ? "This is what you typed earlier and did not save." : "You typed this earlier and did not save it. The post has changed since, so saving this replaces those changes.");
  const note = k.note && post.notes.find((n) => n.id === k.note);
  const part = place(k.quote, k.position);
  if (note) return write({ part, note, text: k.text });
  if (part) write({ part, mode: k.mode === "text" && part.block ? "text" : "note", selection: k.selection, text: k.text });
}

const failed = (e) => display(make("main", "", make("p", "err", e.message), button("Try again", start, "main")));

async function start() {
  try {
    if (!slug) return await showList();
    await showPost();
    if (new URLSearchParams(location.search).has("edit") && !editor) {
      history.replaceState(null, "", linkTo(slug));
      showWhole();
    }
  } catch (e) {
    failed(e);
  }
}
// The text is kept in this browser as well, but a warning saves a surprise.
addEventListener("beforeunload", (e) => dirty() && e.preventDefault());
start();
