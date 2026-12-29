// Jaap's editing tools: tap a paragraph, change its text, save. Loaded only where Jaap logged in; the
// server checks the login again for everything.
const article = document.querySelector("article[data-post]");
const slug = article.dataset.post;
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
document.head.append(el("link", { rel: "stylesheet", href: "/edit.css" }));

const strip = el("div", { className: "edit-strip" });
strip.setAttribute("role", "status");
document.body.prepend(strip);
document.body.classList.add("editing");

async function ask(path, body) {
  const response = await fetch(`/edit/${slug}${path}`, body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (response.status === 401) {
    strip.replaceChildren("You are logged out. ", el("a", { href: `/login?next=/posts/${slug}` }, "Log in"));
  }
  const answer = await response.json();
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

// The server sends the browser on to the post afterwards.
const restoreForm = (version, id, label) =>
  el("form", { method: "post", action: `/edit/${slug}/restore` },
    el("input", { type: "hidden", name: "version", value: version }),
    el("input", { type: "hidden", name: "id", value: id }),
    el("button", {}, label));

const when = (version) => new Date(Number(version)).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" });

async function showVersions() {
  try {
    const versions = await ask("/versions");
    strip.replaceChildren(
      el("strong", {}, versions.length ? "Earlier versions, live until:" : "No earlier versions yet."),
      el("ul", {}, ...versions.map((v) => el("li", {}, el("a", { href: `/edit/${slug}/versions/${v}` }, when(v))))),
      el("button", { type: "button", onclick: () => showStrip() }, "Close"),
    );
  } catch (e) {
    if (navigator.onLine === false) strip.prepend("You are offline. ");
    else strip.prepend(`${e.message} `);
  }
}

function showStrip(...first) {
  strip.replaceChildren(
    ...(first.length ? first : [el("span", {}, "Tap text to edit it")]),
    el("button", { type: "button", onclick: showVersions }, "Versions"),
    el("form", { method: "post", action: "/logout" }, el("button", {}, "Log out")),
  );
}

let open; // the editor that is open: {form, area, before}
const changed = () => open && open.area.value !== open.before;

function close() {
  open.form.previousElementSibling.hidden = false;
  open.form.remove();
  open = undefined;
}

function edit(block, id, number, text) {
  if (changed()) {
    open.form.scrollIntoView({ block: "center" });
    open.area.focus();
    return;
  }
  if (open) close();
  const area = el("textarea", { value: text, rows: 3 });
  area.setAttribute("aria-label", number ? "Paragraph" : "Title");
  const error = el("p", { className: "error" });
  error.setAttribute("role", "alert");
  const save = el("button", {}, "Save");
  const form = el("form", { className: "edit-block" }, area, error,
    el("div", {}, save, el("button", { type: "button", onclick: close }, "Cancel")));
  const fit = () => {
    area.style.height = "auto";
    area.style.height = `${area.scrollHeight + 4}px`;
  };
  area.oninput = fit;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!changed()) return close();
    save.disabled = true;
    save.textContent = "Saving…";
    error.textContent = "";
    try {
      const { kept } = await ask("", { id, block: number, text: area.value });
      if (kept) sessionStorage.setItem(`saved:${slug}`, JSON.stringify({ kept, block: number }));
      open = undefined;
      location.reload();
    } catch (e) {
      // A TypeError or SyntaxError here means that no proper answer came back.
      error.textContent = e.constructor === Error ? e.message : "Could not reach the blog. Your text is still here, try again.";
      save.disabled = false;
      save.textContent = "Save";
    }
  };
  open = { form, area, before: text };
  block.after(form);
  block.hidden = true;
  fit();
  area.focus({ preventScroll: true });
}

addEventListener("beforeunload", (event) => {
  if (changed()) event.preventDefault();
});

async function start() {
  const { id, blocks } = await ask(`?shown=${article.dataset.text}`);
  const tries = `tries:${slug}`;
  if (id !== article.dataset.text) {
    // Right after saving, the old page can still come back for a moment.
    const count = Number(sessionStorage.getItem(tries) ?? 0);
    sessionStorage.setItem(tries, count + 1);
    if (count < 5) return setTimeout(() => location.reload(), 700 * (count + 1));
    sessionStorage.removeItem(tries);
    return strip.replaceChildren("This page is behind the live text. Reload it in a minute.");
  }
  sessionStorage.removeItem(tries);

  const saved = JSON.parse(sessionStorage.getItem(`saved:${slug}`));
  sessionStorage.removeItem(`saved:${slug}`);
  if (saved) {
    showStrip(el("span", {}, "Live."), restoreForm(saved.kept, id, "Undo"));
    article.querySelector(`[data-block="${saved.block}"]`)?.scrollIntoView({ block: "center" });
  } else showStrip();

  article.addEventListener("click", (event) => {
    const block = event.target.closest("[data-block]");
    if (!block || event.target.closest("a, button") || String(getSelection())) return;
    edit(block, id, Number(block.dataset.block), blocks[block.dataset.block]);
  });
}

strip.textContent = "Loading…";
start().catch((e) => {
  if (!strip.querySelector("a")) strip.textContent = `Editing does not work right now: ${e.message}`;
});
