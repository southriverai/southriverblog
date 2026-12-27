"""Final glide by glider class: from the last climb to goal, per pilot, skill taken out.

The speed analysis (track_speeds.py) times the middle of the course, 30% to 80%, and
leaves the final glide out. This measures the end of the course for every pilot who
reached goal, on the same rebuilt courses:

1. The course, goal and each pilot's time at 80% come from track_speeds.analyse_task, on
   the same cleaned 10 s tracks, so the tasks and pilots are the ones in track_speeds.csv.
2. Arrival is the first fix after 80% within GOAL_RADIUS_M of the rebuilt goal (the
   densest landing cluster), read on the 2 s tracks with altitude from tracks_alt/.
3. The final glide starts at the last climb before arrival: walking back from arrival,
   the highest point reached before the pilot was CLIMB_M lower still. A bump of less
   than CLIMB_M taken on the way counts as part of the glide.
4. Per glide: length along the track (thinned to one fix every PATH_STEP_FIXES, so
   wiggles and a few turns drop out), height lost, time, speed, and glide ratio over the
   ground (length over height lost). Each is divided by the task's median over pilots
   with a glide, so the day's wind and air drop out, as for the on-course speed.
5. The final stretch, 80% of the course to arrival, is timed as well, thermals included.

Classes are compared with the per-pilot model of speed_model.py: each pilot only with
themselves, across classes, with a yearly trend. Glide ratio is also compared at the
same glide speed, since a pilot can trade one for the other with the speed bar.

Altitude: pressure altitude where the logger records it, else GNSS; a running median
over DESPIKE_FIXES fixes removes short GNSS excursions and leaves a steady glide as it
was. A glide whose altitude still jumps is left out and counted.

Usage: poetry run python scripts/final_glide.py [--workers N]
Reads tracks/ and tracks_alt/ (track_speeds.py and build_tracks_alt.py must have run);
writes final_glide.csv, final_glide.log.tsv and final_glide_report.md in speeds/.
"""

import argparse
import csv
import gzip
import inspect
import json
import math
import statistics
import sys
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import archive_stem, lines_file, pages_dir, registrations_dir, speeds_dir, tracks_alt_dir, tracks_dir  # noqa: E402
from raw_stats import build_lookup, model_key, norm_class  # noqa: E402
from speed_model import BASE, GROUPS, group, ols_clustered, pct_effect, years_between  # noqa: E402
from speed_model import load as load_speeds  # noqa: E402
from track_speeds import GOAL_RADIUS_M, analyse_cached, atdata, match, registrations, xy  # noqa: E402

CLIMB_M = 150            # a climb at least this big ends the walk back: the last thermal
DESPIKE_FIXES = 7        # running median over 14 s of altitude
GLITCH_MS = 15           # vertical speed no paraglider in a glide reaches, over one 2 s step
PATH_STEP_FIXES = 10     # glide length measured between fixes 20 s apart
MIN_GLIDE_KM = 3         # shorter than this the pilot thermalled into goal
MIN_HEIGHT_M = 100
GLIDE_RATIO_RANGE = (3, 40)
GLIDE_KMH_RANGE = (15, 110)
MIN_GLIDES_PER_TASK = 5
MEASURES = ("glide_kmh", "glide_ratio", "glide_km", "height_lost_m", "stretch_kmh")


def altitude(a: np.ndarray) -> tuple[np.ndarray | None, str]:
    """Pressure altitude if recorded, else GNSS, gaps filled and despiked."""
    t = a[:, 0]
    for col, name in ((4, "pressure"), (3, "gnss")):
        v = a[:, col]
        ok = np.isfinite(v)
        if ok.mean() > 0.95 and np.nanstd(v) > 5:
            v = np.where(ok, v, np.interp(t, t[ok], v[ok]))
            pad = DESPIKE_FIXES // 2
            padded = np.pad(v, pad, mode="edge")
            win = np.lib.stride_tricks.sliding_window_view(padded, DESPIKE_FIXES)
            return np.median(win, axis=1), name
    return None, "none"


def measure_glide(fixes: list, lat0: float, goal: tuple, t_to: float) -> tuple[dict | None, str]:
    """One pilot's arrival and final glide. Returns (measures, reason when None)."""
    a = np.array([[np.nan if v is None else v for v in f] for f in fixes], dtype=float)
    if len(a) < 30:
        return None, "track too short"
    alt, source = altitude(a)
    if alt is None:
        return None, "no usable altitude"
    t = a[:, 0]
    x, y = xy(lat0, a[:, 1], a[:, 2])
    d = np.hypot(x - goal[0], y - goal[1])
    near = np.nonzero((t >= t_to) & (d < GOAL_RADIUS_M))[0]
    if not len(near):
        return None, "did not reach goal"
    ia = int(near[0])
    stretch_s = t[ia] - t_to
    # Walk back from arrival to the top of the last climb of CLIMB_M or more.
    top, i_top, i = alt[ia], ia, ia - 1
    while i >= 0:
        if alt[i] > top:
            top, i_top = alt[i], i
        elif alt[i] < top - CLIMB_M:
            break
        i -= 1
    if i < 0:
        return None, "no climb before goal in the track"
    s = i_top
    seg = slice(s, ia + 1)
    steps = np.abs(np.diff(alt[seg])) / np.maximum(np.diff(t[seg]), 1)
    if (steps > GLITCH_MS).sum() > 0:
        return None, "altitude jumps during the glide"
    k = list(range(s, ia, PATH_STEP_FIXES)) + [ia]
    km = float(np.hypot(np.diff(x[k]), np.diff(y[k])).sum()) / 1000
    height = float(alt[s] - alt[ia])
    dur = float(t[ia] - t[s])
    out = {"glide_km": km, "height_lost_m": height, "glide_s": dur, "stretch_s": stretch_s,
           "start_to_goal_km": float(d[s]) / 1000, "alt_source": source,
           "arrival_above_landing_m": float(alt[ia] - alt[ia:ia + 450].min())}
    if km < MIN_GLIDE_KM:
        return out, "glide under 3 km"
    if height < MIN_HEIGHT_M or dur < 60:
        return out, "glide lost under 100 m"
    out["glide_kmh"] = km / dur * 3600
    out["glide_ratio"] = km * 1000 / height
    if not GLIDE_RATIO_RANGE[0] <= out["glide_ratio"] <= GLIDE_RATIO_RANGE[1]:
        return out, "glide ratio implausible"
    if not GLIDE_KMH_RANGE[0] <= out["glide_kmh"] <= GLIDE_KMH_RANGE[1]:
        return out, "glide speed implausible"
    return out, ""


def analyse(job: tuple[str, str]) -> tuple[dict | None, str, dict]:
    """One task: the course from the 10 s tracks, then each goal pilot's glide from the
    2 s tracks. Returns (task info, reason when None, {pilot: (measures, reason)})."""
    cache, alt_path = job
    res, reason, _ = analyse_cached(cache)
    if res is None:
        return None, reason, {}
    if not Path(alt_path).exists():
        return None, "no altitude tracks (run build_tracks_alt.py)", {}
    alt_tracks = json.loads(gzip.decompress(Path(alt_path).read_bytes()))
    glides = {}
    for name, v in res["pilots"].items():
        if v["t_to"] is None:
            continue
        if name not in alt_tracks:
            glides[name] = (None, "no altitude track")
            continue
        glides[name] = measure_glide(alt_tracks[name]["fixes"], res["lat0"], res["goal"], v["t_to"])
    info = {k: res[k] for k in ("route_km", "median_kmh")}
    info["reached"] = {n: v["reached_frac"] for n, v in res["pilots"].items()}
    return info, "", glides


# ---------- model ----------

def fit_fe(rows: list[dict], outcome, covariate=None, base: str = BASE) -> dict:
    """Pilot fixed effects as speed_model.fit_pilot_effects, optionally with one covariate:
    class effects relative to `base` (two-liner D unless given) and a yearly trend, from
    pilots seen on more than one class. Returns effects, standard errors and counts."""
    use = [r for r in rows if outcome(r) is not None and r["group"] in GROUPS and r["civl_id"]
           and (covariate is None or covariate(r) is not None)]
    by_p = defaultdict(list)
    for r in use:
        by_p[r["civl_id"]].append(r)
    fe_groups = [g for g in GROUPS if g != base]
    xs, ys, cl = [], [], []
    for pid, rs in by_p.items():
        if len({r["group"] for r in rs}) < 2:
            continue
        first = min(r["task_date"] for r in rs)
        feats = [[1.0 if r["group"] == g else 0.0 for g in fe_groups] +
                 [years_between(first, r["task_date"])] +
                 ([covariate(r)] if covariate else []) for r in rs]
        yy = [outcome(r) for r in rs]
        mx = [statistics.mean(c) for c in zip(*feats)]
        my = statistics.mean(yy)
        for f, v in zip(feats, yy):
            xs.append([p - q for p, q in zip(f, mx)])
            ys.append(v - my)
            cl.append(pid)
    used = [i for i in range(len(fe_groups)) if any(abs(x[i]) > 1e-9 for x in xs)]
    extra = list(range(len(fe_groups), len(xs[0])))
    beta, se = ols_clustered([[x[i] for i in used + extra] for x in xs], ys, cl)
    effect, effect_se = {base: 0.0}, {base: 0.0}
    for k, i in enumerate(used):
        effect[fe_groups[i]], effect_se[fe_groups[i]] = beta[k], se[k]
    return {"effect": effect, "effect_se": effect_se, "extra": beta[len(used):],
            "extra_se": se[len(used):], "n_rows": len(ys), "n_pilots": len(set(cl))}


def logratio(key: str):
    return lambda r: math.log(r[key + "_ratio"]) if r.get(key + "_ratio") else None


def seconds(effect: float, se: float, base_s: float) -> str:
    """Seconds saved on a glide that takes base_s on the base wing, from a speed effect."""
    f = lambda b: base_s - base_s / math.exp(b)
    return f"{f(effect):.0f} s ({f(effect - 1.96 * se):.0f} to {f(effect + 1.96 * se):.0f})"


# ---------- main ----------

def class_lookup():
    reg_rows = [r for f in sorted(registrations_dir().glob("airtribune_registrations_*_cat2.csv"))
                for r in csv.DictReader(f.open(encoding="utf-8"))]
    for r in reg_rows:
        r["label_cls"] = norm_class(r["glider_certification"])
    lookup = build_lookup(reg_rows)
    lines = {tuple(r["model_key"].split("/", 1)): r["lines"]
             for r in csv.DictReader(lines_file().open(encoding="utf-8"))}
    return lookup, lines


def collect(workers: int | None) -> tuple[list[dict], list[tuple]]:
    lookup, lines = class_lookup()
    jobs, meta, log = [], [], []
    for page in sorted(pages_dir().glob("*.html")):
        if page.stem == "events-past":
            continue
        html = page.read_text(encoding="utf-8")
        regs = registrations(html)
        for b in atdata(html, "blog") or []:
            if b.get("type") != "task":
                continue
            for i in (b.get("tracks") or {}).get("inner", []):
                stem = archive_stem(b.get("date", ""), i["url"])
                cache = tracks_dir() / page.stem / f"{stem}.json.gz"
                if not cache.exists():
                    log.append((page.stem, b.get("date", ""), "", "no cached tracks"))
                    continue
                jobs.append((str(cache), str(tracks_alt_dir() / page.stem / f"{stem}.json.gz")))
                meta.append((page.stem, b.get("date", ""), regs))
    rows = []
    with ProcessPoolExecutor(max_workers=workers) as pool:
        for (slug, date, regs), (info, reason, glides) in zip(meta, pool.map(analyse, jobs)):
            if info is None:
                log.append((slug, date, "", f"task skipped: {reason}"))
                continue
            for name, (m, why) in glides.items():
                reg = match(name, regs)
                if reg is None:
                    log.append((slug, date, name, "unmatched to a registration"))
                    continue
                inf = lookup.get(model_key(reg)) if reg["glider_model"] else None
                cls = inf["class"] if inf and inf["trusted"] else norm_class(reg["glider_certification"])
                row = {"event_slug": slug, "task_date": date, "civl_id": reg["civl_id"],
                       "pilot_name": reg["name"], "civl_ranking_at_fetch": reg["rank"],
                       "glider_class": cls, "glider_lines": lines.get(model_key(reg), ""),
                       "glider_model_key": "/".join(model_key(reg)),
                       "route_km": f"{info['route_km']:.1f}", "status": why or "glide"}
                for k, v in (m or {}).items():
                    row[k] = f"{v:.3f}" if isinstance(v, float) else v
                rows.append(row)
                if why:
                    log.append((slug, date, name, why))
            print(f"{slug} {date}: {sum(1 for m, w in glides.values() if not w)} glides of "
                  f"{len(glides)} at 80%", flush=True)
    return rows, log


def add_ratios(rows: list[dict]) -> None:
    """Each measure over the task's median among pilots with a glide (or, for the final
    stretch, among pilots who arrived)."""
    by_task = defaultdict(list)
    for r in rows:
        r["group"] = group(r)
        r["task"] = f"{r['event_slug']} {r['task_date']}"
        if r.get("stretch_s") and float(r["stretch_s"]) > 0:
            r["stretch_kmh"] = 1 / float(r["stretch_s"])  # same course length within a task
        for k in ("glide_kmh", "glide_ratio", "glide_km", "height_lost_m"):
            r[k] = float(r[k]) if r["status"] == "glide" and r.get(k) else None
        by_task[r["task"]].append(r)
    for rs in by_task.values():
        glided = [r for r in rs if r["status"] == "glide"]
        for k in MEASURES:
            vals = [r[k] for r in (glided if k != "stretch_kmh" else rs) if r.get(k)]
            enough = len(vals) >= MIN_GLIDES_PER_TASK
            med = statistics.median(vals) if enough else None
            for r in rs:
                r[k + "_ratio"] = r[k] / med if enough and r.get(k) else None


def report(rows: list[dict], log: list[tuple]) -> str:
    out = ["# Final glide by glider class\n"]
    glided = [r for r in rows if r["status"] == "glide"]
    out.append(f"- Pilot-tasks that reached 80% of the course (matched to a registration): "
               f"{len(rows)}, in {len({r['task'] for r in rows})} tasks")
    out.append(f"- With a measured final glide: {len(glided)}, from "
               f"{len({r['civl_id'] for r in glided})} pilots")
    out.append(f"- Final glide: from the top of the last climb of {CLIMB_M} m or more to "
               f"arrival within {GOAL_RADIUS_M / 1000:.1f} km of the rebuilt goal. Ratios are "
               "to the task's median.\n")

    out.append("## Why pilot-tasks have no glide, by class\n")
    reasons = Counter((r["group"], r["status"]) for r in rows)
    shown = [g for g in GROUPS if any(r["group"] == g for r in rows)]
    statuses = sorted({s for _, s in reasons}, key=lambda s: (s != "glide", s))
    out.append("| Status | " + " | ".join(shown) + " |")
    out.append("| --- | " + " | ".join("---" for _ in shown) + " |")
    for s in statuses:
        tot = {g: sum(v for (gg, _), v in reasons.items() if gg == g) for g in shown}
        out.append(f"| {s} | " + " | ".join(
            f"{reasons[(g, s)]} ({100 * reasons[(g, s)] / tot[g]:.0f}%)" for g in shown) + " |")

    out.append("\n## Raw, by class (pilots with a glide)\n")
    out.append("| Class | Glides | Median length km | Median height lost m | Median glide "
               "ratio | Median speed km/h | Speed ratio | Glide ratio ratio | Final stretch "
               "speed ratio |")
    out.append("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    for g in shown:
        rs = [r for r in glided if r["group"] == g]
        if not rs:
            continue
        med = lambda k: statistics.median(r[k] for r in rs if r.get(k))
        out.append(f"| {g} | {len(rs)} | {med('glide_km'):.1f} | {med('height_lost_m'):.0f} | "
                   f"{med('glide_ratio'):.1f} | {med('glide_kmh'):.1f} | "
                   f"{med('glide_kmh_ratio'):.3f} | {med('glide_ratio_ratio'):.3f} | "
                   f"{med('stretch_kmh_ratio'):.3f} |")

    out.append("\n## Same pilot on each wing\n")
    out.append("Pilot fixed effects with a yearly trend, as in the speed report: each pilot is "
               "compared only with themselves, from pilots seen on more than one class. With a "
               "95% interval. The first row is the on-course speed (30% to 80%) from "
               "`speed_model.py`, for comparison.\n")
    labels = {"glide_kmh": "Final glide speed", "glide_ratio": "Final glide ratio",
              "glide_km": "Final glide length (how far out it starts)",
              "height_lost_m": "Height used on the final glide",
              "stretch_kmh": "Final stretch speed, 80% to goal, thermals included"}
    glide_only = lambda r: (math.log(r["stretch_kmh_ratio"])
                            if r["status"] == "glide" and r.get("stretch_kmh_ratio") else None)
    specs = [(labels[k], logratio(k), None) for k in MEASURES]
    specs.append(("Final stretch speed, pilots with a measured glide only", glide_only, None))
    specs.append(("Final glide ratio at the same glide speed", logratio("glide_ratio"),
                  logratio("glide_kmh")))
    speed_rows = load_speeds(speeds_dir() / "track_speeds.csv")
    cols = [("B", BASE), ("C", BASE), ("CCC", BASE), ("CCC", "C")]
    out.append("| Measure | " + " | ".join(f"{g} vs {b}" for g, b in cols) + " | Pilot-tasks, pilots |")
    out.append("| --- | " + " | ".join("---" for _ in cols) + " | --- |")
    fits = {}
    for label, outcome, cov in [("On-course speed, 30% to 80% (speed report)",
                                 lambda r: math.log(r["ratio"]) if r["ratio"] else None, None)] + specs:
        src = speed_rows if label.startswith("On-course") else rows
        by_base = {b: fit_fe(src, outcome, cov, base=b) for b in {b for _, b in cols}}
        fits[label] = by_base[BASE]
        cells = [pct_effect(by_base[b]["effect"][g], by_base[b]["effect_se"][g])
                 if g in by_base[b]["effect"] else "n/a" for g, b in cols]
        fe = by_base[BASE]
        out.append(f"| {label} | " + " | ".join(cells) + f" | {fe['n_rows']}, {fe['n_pilots']} |")
    at_speed = fits["Final glide ratio at the same glide speed"]
    b, s = at_speed["extra"][1], at_speed["extra_se"][1]
    out.append(f"\nIn the last row, within a pilot, 1% more glide speed goes with "
               f"{b:+.2f}% glide ratio ({b - 1.96 * s:+.2f} to {b + 1.96 * s:+.2f}): the "
               "trade along the polar, mixed with the air each glide was flown in.")
    fits = {k: fits[labels[k]] for k in MEASURES}

    if "CCC" in fits["glide_kmh"]["effect"]:
        med_s = statistics.median(float(r["glide_s"]) for r in glided)
        med_stretch = statistics.median(float(r["stretch_s"]) for r in rows if r.get("stretch_kmh"))
        out.append("\n## In seconds\n")
        out.append(f"The CCC effects above, on the median final glide ({med_s / 60:.1f} min) and "
                   f"the median final stretch from 80% to goal ({med_stretch / 60:.1f} min) of a "
                   "pilot on two-liner D:\n")
        for k, base_s, label in (("glide_kmh", med_s, "Final glide"),
                                 ("stretch_kmh", med_stretch, "Final stretch")):
            fe = fits[k]
            out.append(f"- {label}: CCC saves {seconds(fe['effect']['CCC'], fe['effect_se']['CCC'], base_s)}.")

    out.append("\n## How it is computed\n")
    out.append("```python")
    out.append(inspect.getsource(measure_glide).rstrip())
    out.append("")
    out.append("")
    out.append(inspect.getsource(fit_fe).rstrip())
    out.append("```")
    return "\n".join(out) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--workers", type=int, default=None)
    ap.add_argument("--report-only", action="store_true", help="reuse final_glide.csv")
    args = ap.parse_args()
    out_csv = speeds_dir() / "final_glide.csv"
    if args.report_only:
        rows = list(csv.DictReader(out_csv.open(encoding="utf-8")))
        log = []
    else:
        rows, log = collect(args.workers)
        fields = list(dict.fromkeys(k for r in rows for k in r))
        with out_csv.open("w", newline="", encoding="utf-8") as fh:
            w = csv.DictWriter(fh, fieldnames=fields)
            w.writeheader()
            w.writerows(rows)
        with out_csv.with_suffix(".log.tsv").open("w", encoding="utf-8") as fh:
            fh.write("event_slug\ttask_date\tpilot\tresult\n")
            for e in log:
                fh.write("\t".join(e) + "\n")
    add_ratios(rows)
    text = report(rows, log)
    (speeds_dir() / "final_glide_report.md").write_text(text, encoding="utf-8")
    print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
