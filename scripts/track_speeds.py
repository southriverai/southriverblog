"""Measure on-course speed per pilot per task from Airtribune's public track archives.

Airtribune links a zip of every pilot's IGC track for each task day ("Get the IGC").
The official task definition comes from its API, which robots.txt closes, so the course
is rebuilt from the tracks themselves:

1. Goal is the densest cluster of landing points among the pilots who got furthest
   from launch.
2. The reference route is the track of the pilot who reached that cluster soonest,
   thinned to one point every ROUTE_STEP_M metres so thermal circles drop out.
3. Each pilot's progress is the furthest point of the reference route they reached,
   moving only forward along it, so triangles and out-and-returns are not confused.
4. On-course speed is the route distance between PROGRESS_FROM and PROGRESS_TO of the
   route, divided by the time the pilot took between them. Every pilot flew that stretch
   on the same day, so dividing by the task median removes the day's conditions.

Pilots are matched to registrations by name; the output identifies them by CIVL ID.

Usage:
  poetry run python scripts/track_speeds.py --events monarca2025   # some events
  poetry run python scripts/track_speeds.py --all                  # every cached event

It reads the raw track archives that fetch_igc.py keeps in ~/data/jaap-para/igc/ and
needs no network; the parsed tracks are cached in tracks/ beside them (see paths.py).
"""

import argparse
import csv
import gzip
import json
import math
import re
import statistics
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USER_AGENT = "jaap-para research script (Python urllib)"
FETCH_INTERVAL = 2.0

SAMPLE_S = 10            # keep one fix every 10 seconds
ROUTE_STEP_M = 500       # spacing of the reference route
MATCH_RADIUS_M = 3000    # a fix counts as on the route within this distance
LOOKAHEAD_POINTS = 30    # how far ahead along the route a fix may jump (15 km)
PROGRESS_FROM = 0.30
PROGRESS_TO = 0.80
GOAL_RADIUS_M = 1500
GOAL_MIN_PATH_SHARE = 0.5   # a pilot in goal flew at least this share of the longest path
ARRIVAL_PATH_SHARE = 0.6    # arrival at goal counts only after this share of own path
MIN_ROUTE_KM = 30        # below this the rebuilt course is not trusted
MEDIAN_KMH_RANGE = (10, 80)  # a task median outside this means the course rebuild failed
MIN_PILOTS_AT_TO = 5     # a task needs this many pilots with a speed

sys.path.insert(0, str(Path(__file__).resolve().parent))
from archives import igc_files, pilot_name, raw_path  # noqa: E402
from raw_stats import model_key, norm_class, build_lookup  # noqa: E402
from paths import (archive_stem, igc_dir, lines_file, pages_dir, registrations_dir,  # noqa: E402
                   speeds_dir, tracks_dir)


def atdata(html: str, key: str):
    m = re.search(r"window\.ATDATA\." + key + r"\s*=\s*", html)
    return json.JSONDecoder().raw_decode(html, m.end())[0] if m else None


def norm_name(name: str) -> str:
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[^a-z ]", " ", s).split())


# ---------- geometry ----------

def xy(lat0: float, lat: float, lon: float) -> tuple[float, float]:
    """Local metres around latitude lat0 (equirectangular; fine at task scale)."""
    k = 111_320.0
    return lon * k * math.cos(math.radians(lat0)), lat * k


def dist(a, b) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


# ---------- IGC ----------

def parse_igc(text: str) -> tuple[str, list[tuple[int, float, float]]]:
    """Return (pilot name, [(seconds of day, lat, lon)]) sampled every SAMPLE_S."""
    pilot, fixes, last_t, day = "", [], -10**9, 0
    for line in text.splitlines():
        if line.startswith("HFPLT"):
            pilot = line.split(":", 1)[-1].strip()
        elif line.startswith("B") and len(line) >= 35 and line[24] in "AV":
            try:
                t = int(line[1:3]) * 3600 + int(line[3:5]) * 60 + int(line[5:7])
                lat = int(line[7:9]) + int(line[9:14]) / 60000
                lon = int(line[15:18]) + int(line[18:23]) / 60000
            except ValueError:
                continue
            if line[14] == "S":
                lat = -lat
            if line[23] == "W":
                lon = -lon
            if lat == 0 and lon == 0:
                continue
            if fixes and t + day < fixes[-1][0] - 6 * 3600:
                day += 86400  # track crosses midnight UTC
            t += day
            if t - last_t >= SAMPLE_S:
                fixes.append((t, lat, lon))
                last_t = t
    return pilot, fixes


# ---------- course rebuild ----------

def thin(points: list, step: float) -> list[int]:
    keep = [0]
    for i in range(1, len(points)):
        if dist(points[i], points[keep[-1]]) >= step:
            keep.append(i)
    return keep


def progress(route: list, cum: list[float], track: list) -> list[tuple[int, float]]:
    """(time, metres along route) each time the pilot reaches a new route point."""
    out, i = [], 0
    for t, p in track:
        best, best_d = None, MATCH_RADIUS_M
        for j in range(i, min(i + LOOKAHEAD_POINTS, len(route))):
            d = dist(p, route[j])
            if d < best_d:
                best, best_d = j, d
        if best is not None and (best > i or not out):
            i = best
            out.append((t, cum[i]))
    return out


def time_at(prog: list[tuple[int, float]], metres: float) -> float | None:
    for k, (t, m) in enumerate(prog):
        if m >= metres:
            if k == 0:
                return float(t)
            t0, m0 = prog[k - 1]
            return t0 + (t - t0) * (metres - m0) / (m - m0) if m > m0 else float(t)
    return None


def analyse_task(tracks: dict[str, list]) -> tuple[dict | None, str]:
    """tracks: name -> [(t, lat, lon)]. Returns (result, reason when None)."""
    tracks = {n: f for n, f in tracks.items() if len(f) >= 60}
    if len(tracks) < 2 * MIN_PILOTS_AT_TO:
        return None, f"only {len(tracks)} usable tracks"
    lat0 = statistics.median(f[0][1] for f in tracks.values())
    pts = {n: [(t, xy(lat0, la, lo)) for t, la, lo in f] for n, f in tracks.items()}

    # How far each pilot travelled, with thermal circles thinned out.
    def path_len(p):
        idx = thin([q for _, q in p], ROUTE_STEP_M)
        return sum(dist(p[a][1], p[b][1]) for a, b in zip(idx, idx[1:]))

    plen = {n: path_len(p) for n, p in pts.items()}
    longest = max(plen.values())
    ends = {n: p[-1][1] for n, p in pts.items()}
    launch = (statistics.median(p[0][1][0] for p in pts.values()),
              statistics.median(p[0][1][1] for p in pts.values()))

    def densest(cands):
        return ends[max(cands, key=lambda n: sum(dist(ends[n], ends[m]) < GOAL_RADIUS_M
                                                  for m in cands))]

    top = max(5, int(len(pts) * 0.4))
    # Two ways to place goal: among pilots who flew furthest (finds a goal back near
    # launch), and among pilots who landed furthest from launch. A wrongly placed goal
    # cuts the course short, so the one giving the longer valid course is kept.
    goals = [densest(sorted(plen, key=lambda n: -plen[n])[:top]),
             densest(sorted(ends, key=lambda n: -dist(ends[n], launch))[:top])]
    best, reasons = None, []
    for goal in goals:
        res, why = course_from_goal(pts, plen, longest, ends, goal)
        if res is None:
            reasons.append(why)
        elif best is None or res["route_km"] > best["route_km"]:
            best = res
    if best is None:
        return None, reasons[0]
    return best, ""


def course_from_goal(pts, plen, longest, ends, goal) -> tuple[dict | None, str]:
    in_goal = [n for n in ends
               if dist(ends[n], goal) < GOAL_RADIUS_M and plen[n] >= GOAL_MIN_PATH_SHARE * longest]
    if len(in_goal) < 3:
        return None, "no goal cluster"

    def first_arrival(n):
        """First time near goal after most of the pilot's own flight is done."""
        idx = thin([q for _, q in pts[n]], ROUTE_STEP_M)
        run, need, start = 0.0, ARRIVAL_PATH_SHARE * plen[n], 0
        for a, b in zip(idx, idx[1:]):
            run += dist(pts[n][a][1], pts[n][b][1])
            if run >= need:
                start = b
                break
        return next((t for t, q in pts[n][start:] if dist(q, goal) < GOAL_RADIUS_M),
                    pts[n][-1][0])

    ref = min(in_goal, key=first_arrival)
    ref_pts = [p for t, p in pts[ref] if t <= first_arrival(ref)]
    route = [ref_pts[i] for i in thin(ref_pts, ROUTE_STEP_M)]
    cum = [0.0]
    for a, b in zip(route, route[1:]):
        cum.append(cum[-1] + dist(a, b))
    if cum[-1] < MIN_ROUTE_KM * 1000:
        return None, f"rebuilt course only {cum[-1] / 1000:.0f} km"

    m_from, m_to = PROGRESS_FROM * cum[-1], PROGRESS_TO * cum[-1]
    pilots = {}
    for n, p in pts.items():
        prog = progress(route, cum, p)
        reached = prog[-1][1] if prog else 0.0
        t1, t2 = time_at(prog, m_from), time_at(prog, m_to)
        speed = ((m_to - m_from) / (t2 - t1) * 3.6
                 if t1 is not None and t2 is not None and t2 > t1 else None)
        pilots[n] = {"reached_frac": reached / cum[-1], "speed_kmh": speed}
    speeds = [v["speed_kmh"] for v in pilots.values() if v["speed_kmh"]]
    if len(speeds) < MIN_PILOTS_AT_TO:
        return None, f"only {len(speeds)} pilots reached {PROGRESS_TO:.0%} of the course"
    med = statistics.median(speeds)
    if not MEDIAN_KMH_RANGE[0] <= med <= MEDIAN_KMH_RANGE[1]:
        return None, f"median speed {med:.1f} km/h is implausible"
    for v in pilots.values():
        v["speed_ratio"] = v["speed_kmh"] / med if v["speed_kmh"] else None
    return {"route_km": cum[-1] / 1000, "goal_count": len(in_goal), "median_kmh": med,
            "pilots": pilots}, ""


# ---------- collection ----------

class Fetcher:
    """HTTP GET with at least FETCH_INTERVAL seconds between one Fetcher's requests."""

    def __init__(self):
        self.last = 0.0

    def get(self, url: str) -> bytes:
        wait = self.last + FETCH_INTERVAL - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        safe = urllib.parse.quote(url, safe=":/")
        req = urllib.request.Request(safe, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = resp.read()
        self.last = time.monotonic()
        return body


def task_tracks(slug: str, date: str, url: str) -> dict[str, list]:
    """Sampled tracks for one task, parsed from the raw archive that fetch_igc.py kept in
    igc/, and cached as gzipped JSON in tracks/."""
    cache = tracks_dir() / slug / f"{archive_stem(date, url)}.json.gz"
    if cache.exists():
        return json.loads(gzip.decompress(cache.read_bytes()))
    raw = raw_path(slug, date, url)
    if raw is None:
        raise FileNotFoundError(f"no raw archive in {igc_dir() / slug}: run fetch_igc.py first")
    tracks = {}
    for member, data in igc_files(raw):
        name, fixes = parse_igc(data.decode("latin-1"))
        name = pilot_name(name, member)
        if fixes and (name not in tracks or len(fixes) > len(tracks[name])):
            tracks[name] = fixes
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_bytes(gzip.compress(json.dumps(tracks).encode()))
    return tracks


def registrations(html: str) -> dict[str, dict]:
    """norm name -> registration fields, from the cached event page."""
    pilots = (atdata(html, "pilots") or {}).get("pilots", [])
    out = {}
    for p in pilots:
        if p.get("status") == "wind_dummy":
            continue
        out[norm_name(p.get("name", ""))] = {
            "civl_id": p.get("civl_id_official") or p.get("civl_id") or "",
            "name": " ".join((p.get("name") or "").split()),
            "rank": p.get("current_civl_ranking") or "",
            "glider_manufacturer": (p.get("glider_manufacturer") or "").strip(),
            "glider_model": (p.get("glider_model") or "").strip(),
            "glider_certification": (p.get("glider_certification") or "").strip(),
        }
    return out


def match(name: str, regs: dict[str, dict]) -> dict | None:
    n = norm_name(name.replace("LiveTrack", ""))
    if n in regs:
        return regs[n]
    words = set(n.split())
    cands = [r for k, r in regs.items() if words and set(k.split()) >= words or
             set(k.split()) and words >= set(k.split())]
    return cands[0] if len(cands) == 1 else None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--events", nargs="+")
    g.add_argument("--all", action="store_true")
    ap.add_argument("--out", type=Path, default=None,
                    help="output CSV (default: track_speeds.csv in ~/data/jaap-para/speeds/)")
    args = ap.parse_args()

    # Glider class lookup from all registrations, as raw_stats builds it.
    reg_files = sorted(registrations_dir().glob("airtribune_registrations_*_cat2.csv"))
    if not reg_files:
        raise SystemExit(f"No registration CSVs in {registrations_dir()}: run collect_airtribune.py first")
    reg_rows = [r for f in reg_files
                for r in csv.DictReader(f.open(encoding="utf-8"))]
    for r in reg_rows:
        r["label_cls"] = norm_class(r["glider_certification"])
    lookup = build_lookup(reg_rows)
    lines = {tuple(r["model_key"].split("/", 1)): r["lines"]
             for r in csv.DictReader(lines_file().open(encoding="utf-8"))}

    pages = sorted(pages_dir().glob("*.html"))
    if not pages:
        raise SystemExit(f"No cached event pages in {pages_dir()}: run collect_airtribune.py first")
    slugs = [p.stem for p in pages if p.stem != "events-past"]
    if args.events:
        slugs = [s for s in slugs if s in args.events]

    rows, log = [], []
    for slug in slugs:
        html = (pages_dir() / f"{slug}.html").read_text(encoding="utf-8")
        regs = registrations(html)
        tasks = [(b.get("date", ""), i["url"]) for b in atdata(html, "blog") or []
                 if b.get("type") == "task" for i in (b.get("tracks") or {}).get("inner", [])]
        for date, url in tasks:
            try:
                tracks = task_tracks(slug, date, url)
            except Exception as exc:  # report, never drop silently
                log.append((slug, date, f"archive unreadable: {exc}"))
                continue
            res, reason = analyse_task(tracks)
            if res is None:
                log.append((slug, date, reason))
                continue
            unmatched = 0
            for name, v in res["pilots"].items():
                reg = match(name, regs)
                if reg is None:
                    unmatched += 1
                    continue
                info = lookup.get(model_key(reg)) if reg["glider_model"] else None
                cls = (info["class"] if info and info["trusted"]
                       else norm_class(reg["glider_certification"]))
                rows.append({
                    "event_slug": slug, "task_date": date, "civl_id": reg["civl_id"],
                    "pilot_name": reg["name"],
                    "civl_ranking_at_fetch": reg["rank"], "glider_class": cls,
                    "glider_lines": lines.get(model_key(reg), ""),
                    "glider_model_key": "/".join(model_key(reg)),
                    "route_km": f"{res['route_km']:.1f}",
                    "task_median_kmh": f"{res['median_kmh']:.2f}",
                    # timed: reached the end of the timed stretch and has a speed.
                    # landed_out: stopped before it; reached_km says how far it got.
                    "outcome": "timed" if v["speed_kmh"] else "landed_out",
                    "reached_frac": f"{v['reached_frac']:.3f}",
                    "reached_km": f"{v['reached_frac'] * res['route_km']:.1f}",
                    "speed_kmh": f"{v['speed_kmh']:.2f}" if v["speed_kmh"] else "",
                    "speed_ratio": f"{v['speed_ratio']:.4f}" if v["speed_ratio"] else "",
                })
            log.append((slug, date, f"ok: {len(res['pilots'])} tracks, {unmatched} unmatched, "
                                    f"course {res['route_km']:.0f} km, {res['goal_count']} in goal, "
                                    f"median {res['median_kmh']:.1f} km/h"))
            print(f"{slug} {date}: {log[-1][2]}", flush=True)

    out = args.out or speeds_dir() / "track_speeds.csv"
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]) if rows else ["event_slug"])
        w.writeheader()
        w.writerows(rows)
    log_path = out.with_suffix(".log.tsv")
    with log_path.open("w", encoding="utf-8") as fh:
        fh.write("event_slug\ttask_date\tresult\n")
        for e in log:
            fh.write("\t".join(e) + "\n")
    ok = sum(1 for e in log if e[2].startswith("ok"))
    print(f"Tasks analysed: {ok}; skipped: {len(log) - ok}. Wrote {len(rows)} rows to "
          f"{out} and the task log to {log_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
