"""Build blog/pilot-comments.html from pilot-views-table.md.

The Markdown table is the source; this page is its backup companion to the blog post
"Are CCC wings dumb?". Run: poetry run python scripts/build_comments_page.py
"""

import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "pilot-views-table.md"
TARGET = ROOT / "blog" / "pilot-comments.html"
MAIN_ARTICLE = "https://claude.ai/artifact/6qTHPLrYRX1WYtSnvdQJxY"
LINK = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")

INTROS = {
    "Competition wings and the CCC class": "Designers, top pilots and forum regulars on the wings themselves: speed limits, stability, two-liners and the case for EN-C or EN-D.",
    "Competition design, organisation and safety culture": "Task setting, scoring, venues, rescue and the culture of pushing: what critics say the races reward.",
    "Institutions and the press": "What CIVL, the FAI, the World Cup committee and Cross Country said officially.",
    "Counterpoints: defending the wings or the format": "Pilots who say the wings are good and the problem lies elsewhere, or that comps are worth it as they are.",
}


def inline(text: str) -> str:
    """Escape a cell and turn Markdown links into anchors."""
    out, last = [], 0
    for m in LINK.finditer(text):
        out.append(html.escape(text[last : m.start()]))
        out.append(f'<a href="{html.escape(m.group(2))}">{html.escape(m.group(1))}</a>')
        last = m.end()
    out.append(html.escape(text[last:]))
    return "".join(out)


def parse(md: str) -> list[tuple[str, list[list[str]]]]:
    sections: list[tuple[str, list[list[str]]]] = []
    for line in md.splitlines():
        if line.startswith("## "):
            sections.append((line[3:].strip(), []))
        elif re.match(r"^\| \d+ \|", line):
            cells = [c.strip() for c in line.strip().strip("|").split(" | ")]
            if len(cells) != 7:
                raise ValueError(f"row has {len(cells)} cells, expected 7: {line[:80]}")
            sections[-1][1].append(cells)
    return sections


def slug(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", title.lower().split(":")[0]).strip("-")


def render(sections: list[tuple[str, list[list[str]]]]) -> str:
    total = sum(len(rows) for _, rows in sections)
    nav = "".join(f'<a href="#{slug(t)}">{html.escape(t.split(":")[0])}</a>' for t, _ in sections)
    big = "".join(
        f"<div><b>{len(rows)}</b>{html.escape(t.split(':')[0])}</div>" for t, rows in sections
    )
    body = []
    for title, rows in sections:
        trs = "".join(
            "<tr>"
            f"<td>{inline(n)}</td>"
            f"<td><b>{inline(who)}</b><span class=role>{inline(role)}</span></td>"
            f"<td class=nowrap>{inline(date)}</td>"
            f"<td>{inline(what)}</td>"
            f"<td>{inline(where)}</td>"
            f"<td>{inline(link)}</td>"
            "</tr>"
            for n, who, role, date, what, where, link in rows
        )
        body.append(
            f'<section id="{slug(title)}"><div class="wrap">'
            f'<div class="side"><p class="kicker">{len(rows)} comments</p><p>{html.escape(INTROS.get(title, ""))}</p></div>'
            f'<div><h2>{html.escape(title)}</h2>'
            '<table class="stack"><thead><tr><th>#</th><th>Who</th><th>Date</th><th>What they say</th>'
            "<th>Where the exact words are</th><th>Link</th></tr></thead>"
            f"<tbody>{trs}</tbody></table></div></div></section>"
        )
    return TEMPLATE.format(total=total, nav=nav, big=big, body="".join(body), main=MAIN_ARTICLE)


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Are CCC wings dumb? Pilot comments</title>
<meta name="claude:search" content="Backup page to a paragliding blog post on CCC competition wings: a table of what pilots, wing designers and officials have said about competition wings and competition design, each comment described with who said it, their role, the date, where the exact wording is and a link to the source. Plain black-on-white article style with a filter box and section links.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">
<style>
:root{{color-scheme:light dark;--bg:light-dark(#ffffff,#111111);--ink:light-dark(#111111,#e6e6e6);--mute:light-dark(#5c5c5c,#9a9a9a);--line:light-dark(#dddddd,#2e2e2e);--soft:light-dark(#f4f4f4,#1b1b1b)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
html{{scroll-padding-top:24px}}
body{{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "IBM Plex Sans",system-ui,sans-serif;overflow-x:clip}}
h1,h2{{line-height:1.15;margin:0;font-weight:600}}
h1{{font-size:clamp(32px,4.4vw,44px);letter-spacing:-.01em}}
h2{{font-size:clamp(22px,2.6vw,27px);margin-bottom:14px}}
a{{color:inherit;text-underline-offset:3px;text-decoration-thickness:1px}}
p{{margin:0 0 12px}}
b{{font-weight:600}}
.band,section{{padding-block:clamp(24px,3.5vw,48px);padding-left:max(4vw,16px);padding-right:max(4vw,16px)}}
.wrap{{max-width:1240px;margin:0 auto}}
.hero{{border-bottom:1px solid var(--ink)}}
.back{{display:block;font-size:15px;color:var(--mute);margin-bottom:14px}}
.lede{{font-size:clamp(18px,1.8vw,20px);max-width:40em;margin:16px 0 0}}
.note{{font-size:15px;color:var(--mute);max-width:52em;margin-top:12px}}
.big{{display:flex;flex-wrap:wrap;gap:12px 40px;margin:24px 0 0;padding-top:18px;border-top:1px solid var(--line)}}
.big div{{font-size:14px;color:var(--mute);max-width:13em}}
.big b{{display:block;font-size:clamp(28px,3.4vw,38px);color:var(--ink);line-height:1.1;font-variant-numeric:tabular-nums}}
.bar{{position:sticky;top:0;z-index:2;background:var(--bg);border-bottom:1px solid var(--line);padding:10px max(4vw,16px)}}
.bar .wrap{{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center}}
.bar .scroll{{display:flex;gap:4px;overflow-x:auto}}
.bar .scroll a{{flex:none;text-decoration:none;font-size:15px;color:var(--mute);padding:8px 10px;min-height:44px;display:flex;align-items:center}}
.bar .scroll a:hover,.bar .scroll a:focus-visible{{color:var(--ink);text-decoration:underline}}
label{{font-size:15px;color:var(--mute);display:flex;gap:8px;align-items:center;margin-left:auto}}
input{{font:16px "IBM Plex Sans",system-ui,sans-serif;color:var(--ink);background:var(--bg);border:1px solid var(--mute);border-radius:4px;padding:8px 10px;min-height:44px;width:16em}}
input:focus-visible{{outline:2px solid var(--ink);outline-offset:1px}}
#count{{font-size:15px;color:var(--mute);min-width:9em}}
@media(max-width:900px){{.bar{{position:static}}label{{margin-left:0}}}}
section{{border-bottom:1px solid var(--line)}}
section .wrap{{display:grid;grid-template-columns:minmax(0,12em) minmax(0,1fr);gap:clamp(16px,3vw,40px)}}
@media(max-width:1100px){{section .wrap{{grid-template-columns:minmax(0,1fr);gap:4px}}}}
.side .kicker{{font-size:14px;color:var(--mute);margin-bottom:4px}}
.side p{{color:var(--mute);font-size:15px;max-width:44em}}
table{{border-collapse:collapse;width:100%;font-size:15px}}
th,td{{text-align:left;padding:9px 14px 9px 0;border-bottom:1px solid var(--line);vertical-align:top}}
thead th{{border-bottom:1px solid var(--ink);font-weight:600}}
td:first-child{{color:var(--mute);font-variant-numeric:tabular-nums}}
td:nth-child(2){{width:15%}}td:nth-child(4){{width:36%}}
.role{{display:block;color:var(--mute);font-size:14px}}
.nowrap{{white-space:nowrap}}
tr[hidden],section[hidden]{{display:none}}
footer{{color:var(--mute);font-size:15px}}
@media(max-width:600px){{table{{font-size:14px}}.stack thead{{display:none}}.stack tr{{display:grid;padding-block:10px;border-bottom:1px solid var(--line)}}.stack td{{display:flow-root;border:0;padding:3px 0;padding-inline-start:8em;text-align:start;width:auto}}.stack td::before{{content:attr(data-l);float:inline-start;width:7.5em;margin-inline-start:-8em;white-space:normal;font-weight:600;color:var(--ink)}}.stack td:empty{{display:none}}.nowrap{{white-space:normal}}}}
</style>
<script>new MutationObserver(()=>{{for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}}}).observe(document,{{childList:true,subtree:true}})</script>
</head>
<body>
<header class="band hero"><div class="wrap">
<a class="back" href="{main}">Backup page to the article "Are CCC wings dumb?"</a>
<h1>What pilots, designers and officials have said</h1>
<p class="lede">{total} comments on competition wings and competition design, from 2011 to 2026, each with who said it, when, and a link to the source.</p>
<p class="note">Each comment is described, not quoted. The column "Where the exact words are" gives the podcast timestamp, section or post, and the link opens it. Podcast timestamps come from auto-generated transcripts, so check the audio before quoting. Forum posters are named by their handle unless the thread itself gives a real name.</p>
<div class="big">{big}</div>
</div></header>
<div class="bar"><div class="wrap">
<div class="scroll">{nav}</div>
<label for="q">Filter <input id="q" type="search" placeholder="Name, topic or year" autocomplete="off"></label>
<span id="count" aria-live="polite"></span>
</div></div>
<main>{body}</main>
<footer class="band"><div class="wrap"><p>Collected 20 December 2026 for the article "Are CCC wings dumb?". Background and context for each comment are in the project's research notes (pilot-views.md).</p></div></footer>
<script>
{{
const q=document.getElementById('q'),count=document.getElementById('count'),rows=[...document.querySelectorAll('tbody tr')];
const run=()=>{{
  const t=q.value.trim().toLowerCase();let n=0;
  for(const r of rows){{const hit=!t||r.textContent.toLowerCase().includes(t);r.hidden=!hit;if(hit)n++}}
  for(const s of document.querySelectorAll('main section'))s.hidden=!s.querySelector('tbody tr:not([hidden])');
  count.textContent=t?n+' of '+rows.length+' shown':rows.length+' comments';
}};
q.addEventListener('input',run);run();
}}
</script>
<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={{}},t={{}},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{{t[e.target.id]=1;h?.snapshot(()=>({{_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}}))}},true);h?.ready(async d=>{{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{{bubbles:true}}))}})}})</script>
</body>
</html>
"""


def main() -> None:
    sections = parse(SOURCE.read_text())
    TARGET.parent.mkdir(exist_ok=True)
    TARGET.write_text(render(sections))
    print(f"wrote {TARGET.relative_to(ROOT)}: {sum(len(r) for _, r in sections)} rows in {len(sections)} sections")


if __name__ == "__main__":
    main()
