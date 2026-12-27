"""Copy the blog draft's prose into the blog page, section by section.

Usage: poetry run python scripts/blog_page.py [draft.md] [page.html]

Defaults: blog/are-ccc-wings-dumb-draft.md into blog/are-ccc-wings-dumb.html.

The draft holds the prose; the page holds the layout, the side notes and the outline
notes. For each section in SECTIONS, the prose between the page's
<p class="drafted">...</p> line and the section's "    <details>" line is replaced by the
draft's section, converted from markdown:

- paragraphs, [links](url), **bold**, *italic*;
- runs of "> " blockquote paragraphs become one <div class="jargon">;
- pipe tables become <table class="stack">;
- "::: figure NAME" ... ":::" becomes a <figure> whose plot the page's script draws from
  the chart data (scripts/blog_charts.py). The caption's bold lead is the title above the
  plot; the rest is the note below it.

The outline on the left is rebuilt from the page's section headers, so the two always match.

It fails, writing nothing, if a heading or a section is missing, or if the page would hold
an em dash. Run blog_charts.py after it if the chart data changed.
"""

import html
import re
import sys
from pathlib import Path

# Draft heading (start of it) -> section id in the page, in page order.
SECTIONS = [
    ("The question", "s1"),
    ('A note on "D"', "dnote"),
    ("What CCC wings are for", "purpose"),
    ("What the pilots who fly them say", "pilots"),
    ("What the specs say", "specs"),
    ('Why "the fast pilots fly CCC" proves nothing', "s2"),
    ("How I measured it", "s3"),
    ("The answer: about 3%", "s4"),
    ("What this cannot tell an XC pilot", "s5"),
    ("Why competition pilots fly them anyway", "s6"),
    ("The safety side", "s7"),
    ("What about EN-C?", "s8"),
    ("Verdict", "s9"),
]
END = "Notes for the author"
EM_DASH = "\u2014"


def inline(text: str) -> str:
    t = html.escape(text, quote=False)
    t = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", r'<a href="\2">\1</a>', t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", t)
    return t


def table(lines: list[str]) -> str:
    rows = [[c.strip() for c in ln.strip().strip("|").split("|")] for ln in lines]
    head, body = rows[0], [r for r in rows[2:]]
    th = "".join(f"<th>{inline(c)}</th>" for c in head)
    trs = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in body)
    return f'<table class="stack"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table>'


def figure(name: str, caption: str) -> str:
    m = re.match(r"\*\*(.+?)\*\*\s*(.*)", caption, re.S)
    if not m:
        raise SystemExit(f"figure {name}: the caption must start with a bold title")
    title, note = m.group(1).strip(), m.group(2).strip()
    return (f'<figure class="fig" id="fig-{name}"><figcaption>{inline(title)}</figcaption>'
            f'<div class="plot" data-chart="{name}" role="img" aria-label="{html.escape(title)}"></div>'
            f'<p class="note">{inline(note)}</p></figure>')


def convert(md: str) -> str:
    out, quote = [], []
    lines = md.strip("\n").split("\n")
    blocks, cur, i = [], [], 0
    while i < len(lines):
        ln = lines[i]
        if ln.startswith("::: figure "):
            if cur:
                blocks.append(cur)
                cur = []
            j = lines.index(":::", i + 1)
            blocks.append(["::fig", ln[len("::: figure "):].strip(), " ".join(lines[i + 1:j])])
            i = j + 1
            continue
        if ln.strip() == "":
            if cur:
                blocks.append(cur)
                cur = []
        else:
            cur.append(ln)
        i += 1
    if cur:
        blocks.append(cur)

    def flush():
        if quote:
            out.append('<div class="jargon">\n' + "\n".join(f"      <p>{p}</p>" for p in quote)
                       + "\n    </div>")
            quote.clear()

    for b in blocks:
        if b[0] == "::fig":
            flush()
            out.append(figure(b[1], b[2]))
        elif all(ln.startswith(">") for ln in b):
            para = []
            for ln in b + [">"]:
                if ln.strip() == ">":  # a bare ">" separates paragraphs in one quote
                    if para:
                        quote.append(inline(" ".join(para)))
                    para = []
                else:
                    para.append(ln.lstrip(">").strip())
        elif b == ["---"]:
            continue  # a rule closing the post, not part of the page
        elif b[0].lstrip().startswith("|"):
            flush()
            out.append(table(b))
        else:
            flush()
            out.append(f"<p>{inline(' '.join(ln.strip() for ln in b))}</p>")
    flush()
    return "\n".join("    " + x for x in out)


def sections(md: str) -> dict[str, str]:
    parts = re.split(r"^## (.+)$", md, flags=re.M)
    by_heading = {parts[k].strip(): parts[k + 1] for k in range(1, len(parts), 2)}
    out = {}
    for heading, sid in SECTIONS:
        found = [h for h in by_heading if h.startswith(heading)]
        if len(found) != 1:
            raise SystemExit(f"draft heading {heading!r}: found {len(found)}")
        out[sid] = convert(by_heading[found[0]])
    if not any(h.startswith(END) for h in by_heading):
        raise SystemExit(f"draft has no {END!r} heading")
    return out


def outline(page_html: str) -> str:
    """Rebuild the outline on the left from the section headers, word for word."""
    heads = re.findall(r'<section id="([^"]+)" class="band">(?:(?!</section>).)*?<h2>(.*?)</h2>', page_html, re.S)
    if len(heads) != page_html.count("<section "):
        raise SystemExit("a page section has no header")
    links = "".join(f'<a href="#{sid}">{head}</a>' for sid, head in heads)
    page_html, n = re.subn(r'(<nav aria-label="Outline"><div class="scroll">\n)[^\n]*(\n</div></nav>)',
                           lambda m: f"{m.group(1)}  {links}{m.group(2)}", page_html)
    if n != 1:
        raise SystemExit("page has no outline to rebuild")
    return page_html


def main() -> int:
    root = Path(__file__).resolve().parent.parent / "blog"
    draft = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "are-ccc-wings-dumb-draft.md"
    page = Path(sys.argv[2]) if len(sys.argv) > 2 else root / "are-ccc-wings-dumb.html"
    page_html = page.read_text(encoding="utf-8")
    for sid, body in sections(draft.read_text(encoding="utf-8")).items():
        pat = re.compile(r'(<section id="' + re.escape(sid) + r'" class="band">(?:(?!</section>).)*?'
                         r'<p class="drafted">[^\n]*</p>\n)((?:(?!</section>).)*?)(\n    <details>)', re.S)
        if not pat.search(page_html):
            raise SystemExit(f"page has no drafted prose slot for section {sid}")
        page_html = pat.sub(lambda m: m.group(1) + body + m.group(3), page_html, count=1)
    page_html = outline(page_html)
    if EM_DASH in page_html:
        raise SystemExit("the page would hold an em dash")
    page.write_text(page_html, encoding="utf-8")
    print(f"synced {len(SECTIONS)} sections into {page.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
