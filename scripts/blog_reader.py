"""Make the reader version of the blog page: the post and its charts, without the notes.

Usage: poetry run python scripts/blog_reader.py [page.html] [out dir]

Defaults: blog/are-ccc-wings-dumb.html into ~/data/jaap-para/site/index.html (see
paths.py), the folder deployed to Vercel. Run blog_page.py and blog_charts.py first.

Left out of the reader version: the "Drafted" labels, the side notes and section kickers,
every section's outline notes (the <details> blocks, except the specs section's sources),
the Open decisions and Before publishing sections, the draft label and audience line in
the header, and links to pages readers cannot open (claude.ai artifacts). It fails if any
of that is still there afterwards, or if the page holds an em dash.
"""

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import data_root  # noqa: E402

KEEP_DETAILS = "Sources and assumptions"
NAV = {"1 Question": "The question", "Note on D": "A note on D", "What CCC is for": "What CCC is for",
       "2 The lie": "Fast pilots", "3 Method": "Method", "4 About 1%": "About 1%",
       "5 Limits": "Limits", "6 Why anyway": "Why anyway", "7 Safety": "Safety",
       "8 EN-C": "EN-C", "9 Verdict": "Verdict"}


def reader(page: str) -> str:
    s = page
    s = re.sub(r'\s*<span class="draft">.*?</span>', "", s)
    s = s.replace('<p class="meta">Audience: XC pilots in general. ', '<p class="meta">')
    s = re.sub(r'<section id="(open|todo)" class="band">.*?</section>\n*', "", s, flags=re.S)
    s = re.sub(r'<a href="#(open|todo)">[^<]*</a>', "", s)
    for old, new in NAV.items():
        s = s.replace(f">{old}</a>", f">{new}</a>")
    s = re.sub(r'\n\s*<p class="drafted">[^\n]*</p>', "", s)
    s = re.sub(r'<div class="kicker">[^<]*</div>', "", s)
    s = re.sub(r'(<div class="side">(?:(?!</div>).)*?</h2>)<p>.*?</p>(</div>)', r"\1\2", s, flags=re.S)

    def details(m: re.Match) -> str:
        return m.group(0) if KEEP_DETAILS in m.group(0) else ""
    s = re.sub(r"\n    <details>\n.*?\n    </details>", details, s, flags=re.S)
    s = re.sub(r'\n\s*<p>[^\n]*href="https://claude\.ai/artifact/[^\n]*</p>', "", s)
    s = re.sub(r" Computed in <code>scripts/blog_charts\.py</code> \(<code>theory</code>\)\.", "", s)
    s = re.sub(r'<footer class="band"><div class="wrap">.*?</div></footer>',
               '<footer class="band"><div class="wrap">Draft, 20 December 2026. Numbers from 2023 '
               'to 2026 FAI Category 2 competitions on Airtribune.</div></footer>', s, flags=re.S)
    s = s.replace("<p></p>\n", "")

    leftovers = [w for w in ("Outline notes", "Notes on this draft", 'class="drafted"', "Open decisions",
                             "Before publishing", "claude.ai/artifact", "jaap-para repo", "Working title",
                             "\u2014") if w in s]
    if leftovers:
        raise SystemExit(f"reader version still holds: {leftovers}")
    return s


def main() -> int:
    root = Path(__file__).resolve().parent.parent / "blog"
    page = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "are-ccc-wings-dumb.html"
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else data_root() / "site"
    out.mkdir(parents=True, exist_ok=True)
    html = reader(page.read_text(encoding="utf-8"))
    (out / "index.html").write_text(html, encoding="utf-8")
    print(f"wrote {out / 'index.html'} ({len(html):,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
