"""Data for the four charts in the blog post, injected into blog/are-ccc-wings-dumb.html.

Usage: poetry run python scripts/blog_charts.py [blog html]

Reads ~/data/jaap-para/speeds/track_speeds.csv and ~/data/jaap-para/incidents/flights.csv
(see paths.py) and writes one JSON block into the page, between the markers
<script type="application/json" id="chart-data"> and </script>. The page draws the charts
from it. No pilot names or IDs go into the page: only ranks, speeds, counts and hours.

1. scatter: timed pilot-tasks on C, two-liner D and CCC, CIVL ranking against speed
   relative to the typical pilot's speed on that task (task_par): a fixed random
   SCATTER_SHARE of each class as dots, plus, from every pilot-task, the median per class
   within log-spaced ranking bins, the class's count and how many fall outside the
   plotted range.
2. both: one point per pilot timed on both two-liner D and CCC: their mean speed on each,
   in m/s, against the typical pilot's speed on that task (task_par, from
   speed_model.fit_pilot_task_effects; not the task's median pilot, who is weaker in some
   fields than others), the number of tasks on each, and 1 if their first timed task was
   on D (they moved up) or 0 if it was on CCC (they moved down).
3. steps: each step up, B to C, C to D and D to CCC: the raw gap between the pilots of
   the two classes on the same task (joint_effects.same_task_gaps) and the same pilot's
   gain from speed_model.fit_pilot_task_effects, with its 95% interval. Also the hero's
   bars: the D to CCC step and the gain from twice the competition tasks behind a pilot.
5. byrank: the same pilot's gain from C to D and from D to CCC within bands of CIVL
   ranking (class effects per band from speed_model.fit_pilot_task_effects with a
   stratum), for bands where at least MIN_SWITCHERS pilots were timed on both classes.
   Each band is placed at the median ranking of those pilots.
4. incidents: per class, incident candidates per 1,000 hours, raw and adjusted for skill
   by indirect standardisation over CIVL ranking bands: a class's expected candidates are
   its hours in each band times the all-class rate of that band; the adjusted rate is
   observed over expected times the overall rate. Exact Poisson intervals.

Run it again after either data set is rebuilt.
"""

import csv
import json
import math
import random
import re
import statistics
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import data_root, speeds_dir  # noqa: E402
from joint_effects import same_task_gaps  # noqa: E402
from speed_model import BASE, fit_pilot_task_effects, load  # noqa: E402

SCATTER_GROUPS = ["C", "D two-liner", "CCC"]
CLASS_ORDER = ["B", "C", "D two-liner", "CCC"]
BANDS = [(1, 300), (301, 1000), (1001, 3000)]
MIN_BIN = 20
SCATTER_SHARE = 0.2  # share of each class's pilot-tasks drawn as dots in Figure 1
SCATTER_SEED = 1
# Figure 1's plotted range, as Y0, Y1 and R0 in the page's scatter(): pilot-tasks outside
# it are counted in the caption's "not shown".
SCATTER_Y = (0.75, 1.25)
SCATTER_MAX_RANK = 20000


def band(rank: int) -> int:
    for i, (lo, hi) in enumerate(BANDS):
        if lo <= rank <= hi:
            return i
    return len(BANDS)  # over 3,000 or unranked


def lower_gamma_p(a: float, x: float) -> float:
    """Regularised lower incomplete gamma P(a, x)."""
    if x <= 0:
        return 0.0
    if x < a + 1:
        term = total = 1.0 / a
        n = a
        for _ in range(500):
            n += 1
            term *= x / n
            total += term
            if abs(term) < abs(total) * 1e-14:
                break
        return total * math.exp(-x + a * math.log(x) - math.lgamma(a))
    # continued fraction for Q(a, x)
    b, c, d = x + 1 - a, 1e300, 1 / (x + 1 - a)
    h = d
    for i in range(1, 500):
        an = -i * (i - a)
        b += 2
        d = an * d + b
        d = 1e-300 if abs(d) < 1e-300 else d
        c = b + an / c
        c = 1e-300 if abs(c) < 1e-300 else c
        d = 1 / d
        delta = d * c
        h *= delta
        if abs(delta - 1) < 1e-14:
            break
    return 1 - math.exp(-x + a * math.log(x) - math.lgamma(a)) * h


def poisson_interval(k: int, level: float = 0.95) -> tuple[float, float]:
    """Exact (Garwood) interval for a Poisson mean given k events."""
    alpha = 1 - level

    def solve(a: float, target: float) -> float:
        lo, hi = 0.0, max(10.0, 10.0 * (a + 5))
        for _ in range(200):
            mid = (lo + hi) / 2
            if lower_gamma_p(a, mid) < target:
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2

    low = 0.0 if k == 0 else solve(k, alpha / 2)
    high = solve(k + 1, 1 - alpha / 2)
    return low, high


def task_par(rows: list[dict], fe: dict) -> dict:
    """Per task, in km/h, the speed of the typical pilot there: the task's level from the
    joint model plus the median, over every timed pilot-task, of speed above task level.
    Unlike the task's own median pilot, it does not move with how strong the field is."""
    lv = fe["task_level"]
    off = statistics.median(math.log(float(r["speed_kmh"])) - lv[r["task"]]
                            for r in rows if r["ratio"] and r["task"] in lv)
    return {t: math.exp(v + off) for t, v in lv.items()}


def scatter_data(rows: list[dict], fe: dict) -> dict:
    edges = [10 ** (1 + 0.3 * i) for i in range(11)]  # 10 to 10,000, log-spaced
    par = task_par(rows, fe)
    out = {}
    for g in SCATTER_GROUPS:
        pts = [(r["rank"], float(r["speed_kmh"]) / par[r["task"]]) for r in rows
               if r["group"] == g and r["ratio"] and r["rank"] and r["task"] in par]
        med = []
        for a, b in zip(edges, edges[1:]):
            vals = [p[1] for p in pts if a <= p[0] < b]
            if len(vals) >= MIN_BIN:
                med.append([round(math.sqrt(a * b)), round(statistics.median(vals), 4), len(vals)])
        off = sum(1 for rk, v in pts
                  if rk > SCATTER_MAX_RANK or not SCATTER_Y[0] <= v <= SCATTER_Y[1])
        rng = random.Random(f"{SCATTER_SEED}:{g}")
        keep = sorted(rng.sample(range(len(pts)), round(len(pts) * SCATTER_SHARE)))
        out[g] = {"rank": [pts[i][0] for i in keep],
                  "ratio": [round(pts[i][1] * 1000) for i in keep],
                  "median": med, "n": len(pts), "off": off}
    return out


def both_data(rows: list[dict], fe: dict) -> list[list]:
    pars = task_par(rows, fe)
    by = defaultdict(lambda: defaultdict(list))
    first = defaultdict(dict)
    for r in rows:
        if r["ratio"] and r["civl_id"] and r["group"] in ("D two-liner", "CCC") \
                and r["task"] in fe["task_level"]:
            par = pars[r["task"]]
            by[r["civl_id"]][r["group"]].append((float(r["speed_kmh"]) - par) / 3.6)
            f = first[r["civl_id"]]
            f[r["group"]] = min(f.get(r["group"], r["task_date"]), r["task_date"])
    pts = []
    for pid, p in by.items():
        if p["D two-liner"] and p["CCC"]:
            d, c = statistics.mean(p["D two-liner"]), statistics.mean(p["CCC"])
            up = 1 if first[pid]["D two-liner"] < first[pid]["CCC"] else 0
            pts.append([round(d, 3), round(c, 3),
                        len(p["D two-liner"]), len(p["CCC"]), up])
    return pts


RANK_EDGES = [1, 300, 1000, 3000, 10 ** 9]
MIN_SWITCHERS = 10


def rank_band(r: dict) -> str:
    if not r["rank"]:
        return "unranked"
    for lo, hi in zip(RANK_EDGES, RANK_EDGES[1:]):
        if lo <= r["rank"] < hi:
            return f"{lo}-{hi}"
    raise ValueError(f"rank {r['rank']} outside the bands")


def byrank_data(rows: list[dict]) -> list[dict]:
    """Per ranking band, the same pilot's gain for each step up, against a D."""
    # A pilot's ranking is the one fetched with each event, so it can change between
    # tasks; a band's effect comes from pilots timed on both classes within that band.
    fe = fit_pilot_task_effects(rows, stratum=rank_band)
    classes, ranks = defaultdict(set), defaultdict(list)
    for r in rows:
        if r["ratio"] and r["civl_id"] and r["rank"]:
            classes[(r["civl_id"], rank_band(r))].add(r["group"])
            ranks[(r["civl_id"], rank_band(r))].append(r["rank"])
    out = []
    for lower, upper, coef, sign in (("C", "D two-liner", "C", -1), ("D two-liner", "CCC", "CCC", 1)):
        for lo, hi in zip(RANK_EDGES, RANK_EDGES[1:]):
            band = f"{lo}-{hi}"
            pilots = [k for k, cs in classes.items() if k[1] == band and {lower, upper} <= cs]
            key = (coef, band)
            if len(pilots) < MIN_SWITCHERS or key not in fe["effect"]:
                print(f"byrank: {lower} to {upper}, ranked {band}: {len(pilots)} pilots on both, not drawn")
                continue
            b, se = sign * fe["effect"][key], fe["effect_se"][key]
            out.append({"lower": lower, "upper": upper, "from": lo, "to": hi if hi < 10 ** 9 else None,
                        "rank": round(statistics.median(statistics.median(ranks[k]) for k in pilots)),
                        "adj": round(100 * (math.exp(b) - 1), 2),
                        "lo": round(100 * (math.exp(b - 1.96 * se) - 1), 2),
                        "hi": round(100 * (math.exp(b + 1.96 * se) - 1), 2), "pilots": len(pilots)})
    return out


STEPS = [("B", "C"), ("C", "D two-liner"), ("D two-liner", "CCC")]


def step_data(rows: list[dict]) -> tuple[list[dict], dict, dict]:
    """Each step up: raw gap on the same task and the same pilot's gain, in percent."""
    fits = {base: fit_pilot_task_effects(rows, base=base) for base in ("C", BASE)}
    gaps = {base: same_task_gaps(rows, base) for base in ("C", BASE)}
    out = []
    for lower, upper in STEPS:
        # The fit based on one of the pair, so the step is a single coefficient.
        base = lower if lower in fits else upper
        sign = 1 if base == lower else -1
        other = upper if base == lower else lower
        b, se = sign * fits[base]["effect"][other], fits[base]["effect_se"][other]
        raw = sign * gaps[base][other][0]
        lo, hi = sorted((b - 1.96 * se, b + 1.96 * se))
        out.append({"lower": lower, "upper": upper,
                    "raw": round(100 * (math.exp(raw) - 1), 2),
                    "adj": round(100 * (math.exp(b) - 1), 2),
                    "lo": round(100 * (math.exp(lo) - 1), 2),
                    "hi": round(100 * (math.exp(hi) - 1), 2),
                    "timed": sum(1 for r in rows if r["ratio"] and r["group"] in (lower, upper))})
    return out, fits[BASE], fits["C"]


def incident_group(r: dict) -> str:
    c, lines = r["glider_class"], r["glider_lines"]
    if c == "D":
        return {"2": "D two-liner", "3": "D three-liner"}.get(lines, "D lines unknown")
    return c


COUNTED_GRADES = {"likely", "possible"}  # tracker artefacts are already blank


def is_candidate(value: str) -> int:
    """flights.csv's candidate column: blank, or the grade the incident review gave
    (likely, possible); older runs wrote 0 or 1. Anything else stops the run."""
    if value in ("", "0"):
        return 0
    if value == "1" or value in COUNTED_GRADES:
        return 1
    raise ValueError(f"unknown candidate value in flights.csv: {value!r}")


def incident_data(path: Path) -> dict:
    rows = [r for r in csv.DictReader(path.open(encoding="utf-8")) if not r["left_out"]]
    hours = defaultdict(float)
    events = defaultdict(int)
    for r in rows:
        rank = int(r["civl_ranking_at_fetch"] or 0)
        key = (incident_group(r), band(rank))
        hours[key] += float(r["airborne_h"])
        events[key] += is_candidate(r["candidate"])
    nb = len(BANDS) + 1
    band_h = [sum(h for (g, b), h in hours.items() if b == i) for i in range(nb)]
    band_e = [sum(e for (g, b), e in events.items() if b == i) for i in range(nb)]
    overall = sum(band_e) / sum(band_h)
    out = []
    for g in CLASS_ORDER:
        h = sum(hours[(g, i)] for i in range(nb))
        k = sum(events[(g, i)] for i in range(nb))
        expected = sum(hours[(g, i)] * band_e[i] / band_h[i] for i in range(nb) if band_h[i])
        lo, hi = poisson_interval(k)
        out.append({"cls": g, "hours": round(h), "events": k,
                    "raw": round(1000 * k / h, 3), "raw_lo": round(1000 * lo / h, 3),
                    "raw_hi": round(1000 * hi / h, 3),
                    "adj": round(1000 * overall * k / expected, 3),
                    "lo": round(1000 * overall * lo / expected, 3),
                    "hi": round(1000 * overall * hi / expected, 3),
                    "expected": round(expected, 2)})
    return {"classes": out, "overall": round(1000 * overall, 3),
            "hours": round(sum(band_h)), "events": sum(band_e), "flights": len(rows)}


# One point of each wing's sink polar, from J. Korner, "Paragliders as probes of the Alpine
# boundary layer" (EarthArXiv, 2026, doi 10.31223/X5G23K), as shown on joerxc.org/ausentwickelt:
# the airspeed most often flown in glides (km/h), and the still-air sink there (m/s), at 2,000 m.
POLAR_POINTS = {
    "Delta 4 (EN-C, mostly three-liner)": (37.8, 1.11),
    "Photon (EN-C, two-liner)": (38.9, 1.09),
    "Zeno 2 (EN-D, two-liner)": (41.1, 1.07),
    "Enzo 3 (CCC), flights to 2023": (40.7, 1.03),
    "Enzo 3 (CCC), flights from 2024": (40.7, 0.98),
}
THEORY_BASE = "Zeno 2 (EN-D, two-liner)"
DRAG_SHARE = 0.38      # pilot and harness drag (a*v^3) as a share of sink at that point
CIRCLING_FACTOR = 1.3  # sink while circling at 35 to 40 degrees of bank, over straight min sink


def theory(thermal_ms: float = 3.0, glide_kmh: float = 45.0) -> list[tuple]:
    """Cross-country speed from each wing's polar, sink = a*v^3 + b/v through its measured
    point, with pilot and harness drag DRAG_SHARE of the sink there (the paper's split for
    the D gliders). Climb: thermal strength minus circling sink. Glide: everyone at the same
    airspeed, as in a gaggle. Average speed = v * climb / (climb + sink(v))."""
    out = []
    for name, (v_kmh, s) in POLAR_POINTS.items():
        v = v_kmh / 3.6
        a, b = DRAG_SHARE * s / v ** 3, (1 - DRAG_SHARE) * s * v
        sink = lambda x: a * x ** 3 + b / x  # noqa: E731
        min_sink = sink((b / (3 * a)) ** 0.25)
        climb = thermal_ms - CIRCLING_FACTOR * min_sink
        g = glide_kmh / 3.6
        xc = 3.6 * g * climb / (climb + sink(g))
        out.append((name, round(min_sink, 2), round(sink(g), 2), round(g / sink(g), 1),
                    round(climb, 2), round(xc, 2)))
    base = next(r[-1] for r in out if r[0] == THEORY_BASE)
    return [r + (round(100 * (r[-1] / base - 1), 1),) for r in out]


THEORY_DAYS = [(t, g) for t in (2.5, 3.0, 4.0) for g in (40.0, 45.0, 50.0)]
THEORY_ROWS = {"C": "Photon (EN-C, two-liner)", "CCC": "Enzo 3 (CCC), flights to 2023"}


def theory_ranges() -> dict:
    """Per class shown in the speed chart: the predicted gap to the Zeno 2 on the standard
    day (3 m/s thermals, glides at 45 km/h) and its range over THEORY_DAYS."""
    runs = {day: {r[0]: r[-1] for r in theory(*day)} for day in THEORY_DAYS}
    return {cls: {"wing": wing.split(" (")[0], "mid": runs[(3.0, 45.0)][wing],
                  "lo": min(r[wing] for r in runs.values()),
                  "hi": max(r[wing] for r in runs.values())}
            for cls, wing in THEORY_ROWS.items()}


def main() -> int:
    page = Path(sys.argv[1]) if len(sys.argv) > 1 else \
        Path(__file__).resolve().parent.parent / "blog" / "are-ccc-wings-dumb.html"
    rows = load(speeds_dir() / "track_speeds.csv")
    steps, fd, fc = step_data(rows)
    ccc = steps[-1]
    data = {"scatter": scatter_data(rows, fd), "both": both_data(rows, fd), "steps": steps,
            "hero": {"raw": ccc["raw"], "adj": ccc["adj"], "lo": ccc["lo"], "hi": ccc["hi"],
                     "exp": round(100 * (math.exp(fd["experience"] * math.log(2)) - 1), 2)},
            "byrank": byrank_data(rows),
            "incidents": incident_data(data_root() / "incidents" / "flights.csv"),
            }
    theory_check = theory_ranges()  # for checking the specs section; not drawn
    blob = json.dumps(data, separators=(",", ":"))
    html = page.read_text(encoding="utf-8")
    pattern = re.compile(r'(<script type="application/json" id="chart-data">)(.*?)(</script>)', re.S)
    if not pattern.search(html):
        raise SystemExit(f"no chart-data block in {page}")
    page.write_text(pattern.sub(lambda m: m.group(1) + blob + m.group(3), html), encoding="utf-8")
    print(f"wrote {len(blob):,} bytes of chart data into {page.name}")
    print("steps:", json.dumps(steps, indent=1))
    print("hero:", data["hero"])
    print("byrank:", json.dumps(data["byrank"], indent=1))
    print("both: pilots", len(data["both"]),
          "faster on CCC", sum(1 for d, c, *_ in data["both"] if c > d))
    print("scatter points:", {g: len(v["rank"]) for g, v in data["scatter"].items()})
    print("incidents:", json.dumps(data["incidents"], indent=1))
    print("theory (specs section):", json.dumps(theory_check))
    return 0


if __name__ == "__main__":
    sys.exit(main())
