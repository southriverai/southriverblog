"""Collect pilot and glider registrations from Airtribune event pages.

Airtribune's robots.txt allows event pages and disallows /api/, so this reads only
the public event pages, which embed each pilot's glider, certification and CIVL
ranking. Pages are cached in ~/data/jaap-para/airtribune/ (see paths.py) and fetched at most once every
FETCH_INTERVAL seconds.

Usage: poetry run python scripts/collect_airtribune.py --year 2025
"""

import argparse
import csv
import datetime
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import pages_dir, registrations_dir  # noqa: E402

BASE = "https://airtribune.com"
USER_AGENT = "jaap-para research script (Python urllib)"
FETCH_INTERVAL = 3.0
SPORT_PARAGLIDING = 0

ROOT = Path(__file__).resolve().parent.parent

FIELDS = [
    "event_slug", "contest_id", "event_title", "start_date", "end_date", "country",
    "fai_category", "civl_id", "pilot_name", "civl_ranking_at_fetch", "status", "gender",
    "glider_manufacturer", "glider_model", "glider_size", "glider_certification",
]


class Fetcher:
    def __init__(self):
        self.last = 0.0

    def get(self, path: str, cache: Path, refresh: bool = False) -> str:
        if cache.exists() and not refresh:
            return cache.read_text(encoding="utf-8")
        wait = self.last + FETCH_INTERVAL - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        req = urllib.request.Request(BASE + path, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = resp.read().decode("utf-8", errors="replace")
        self.last = time.monotonic()
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_text(body, encoding="utf-8")
        return body


def atdata(html: str, key: str):
    """Decode one `window.ATDATA.<key> = <json>;` assignment, or None if absent."""
    m = re.search(r"window\.ATDATA\." + key + r"\s*=\s*", html)
    if not m:
        return None
    value, _ = json.JSONDecoder().raw_decode(html, m.end())
    return value


def select_events(html: str, year: str, category: int) -> list[dict]:
    lists = atdata(html, "eventLists")
    if lists is None:
        raise RuntimeError("Event list not found on /events/past; the page layout changed")
    events = [e for v in lists.values() if isinstance(v, dict) for e in v.get("content", [])]
    today = datetime.date.today().isoformat()  # only events that have finished
    seen, picked = set(), []
    for e in events:
        if (e["start_date"].startswith(year) and e["sport"] == SPORT_PARAGLIDING
                and e["fai_category"] == category and e["url"] not in seen
                and e["end_date"] < today):
            seen.add(e["url"])
            picked.append(e)
    return picked


def rows_for_event(event: dict, html: str) -> tuple[list[dict], str | None]:
    """Return the event's pilot rows, or a reason it was skipped."""
    if atdata(html, "isHanggliding"):
        return [], "hang gliding event"
    pilots = atdata(html, "pilots")
    if not pilots or not pilots.get("pilots"):
        return [], "no pilot list on page"
    slug = event["url"].strip("/")
    rows = []
    for p in pilots["pilots"]:
        rows.append({
            "event_slug": slug,
            "contest_id": atdata(html, "contestId"),
            "event_title": event["title"].strip(),
            "start_date": event["start_date"],
            "end_date": event["end_date"],
            "country": (event.get("country") or {}).get("ioc_code", ""),
            "fai_category": event["fai_category"],
            "civl_id": p.get("civl_id_official") or p.get("civl_id") or "",
            "pilot_name": " ".join((p.get("name") or "").split()),
            "civl_ranking_at_fetch": p.get("current_civl_ranking") or "",
            "status": p.get("status", ""),
            "gender": p.get("gender", ""),
            "glider_manufacturer": (p.get("glider_manufacturer") or "").strip(),
            "glider_model": (p.get("glider_model") or "").strip(),
            "glider_size": (p.get("glider_size") or "").strip(),
            "glider_certification": (p.get("glider_certification") or "").strip(),
        })
    return rows, None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--year", required=True)
    ap.add_argument("--category", type=int, default=2, help="FAI category (default 2)")
    ap.add_argument("--refresh", action="store_true", help="refetch cached pages")
    args = ap.parse_args()

    f = Fetcher()
    pages = pages_dir()
    listing = f.get("/events/past", pages / "events-past.html", refresh=args.refresh)
    events = select_events(listing, args.year, args.category)
    print(f"{len(events)} paragliding category {args.category} events in {args.year}")

    all_rows, skipped = [], []
    for e in events:
        slug = e["url"].strip("/")
        try:
            html = f.get(e["url"], pages / f"{slug}.html", refresh=args.refresh)
        except Exception as exc:  # report, never drop silently
            skipped.append((slug, f"fetch failed: {exc}"))
            continue
        rows, reason = rows_for_event(e, html)
        if reason:
            skipped.append((slug, reason))
        all_rows.extend(rows)
        print(f"  {slug}: {len(rows)} pilots" + (f" (skipped: {reason})" if reason else ""))

    out = registrations_dir() / f"airtribune_registrations_{args.year}_cat{args.category}.csv"
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(all_rows)
    print(f"Wrote {len(all_rows)} rows to {out}")
    print(f"Skipped {len(skipped)} of {len(events)} events:")
    for slug, reason in skipped:
        print(f"  {slug}: {reason}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
