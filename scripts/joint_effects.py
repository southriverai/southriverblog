"""Class effects with pilot and task effects fitted together: the numbers the blog post uses.

Usage: poetry run python scripts/joint_effects.py

Reads track_speeds.csv and final_glide.csv in ~/data/jaap-para/speeds/ (see paths.py) and
writes joint_effects_report.md beside them. Why this model and not the task median: see
speed_model.fit_pilot_task_effects. Every effect is the same pilot on two wings, with a
95% interval; "D" is a two-liner EN-D.

1. Field composition: who each class flies against, and the raw gap on the same task.
2. On-course speed (30% to 80% of the course): against D and against C.
3. Finishing the measured stretch, as a linear probability with the same effects.
4. The same in mixed fields only (a tenth or a quarter of the field on CCC).
5. A cross-check by CIVL ranking with task effects, and the ranking conversion.
6. The final glide, its glide ratio, and the last fifth of the course (final_glide.py's
   measures), with the same model.
"""

import csv
import math
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import speed_model as sm  # noqa: E402
from paths import speeds_dir  # noqa: E402

D = sm.BASE


def pct(b: float, se: float) -> str:
    return (f"{100 * (math.exp(b) - 1):+.1f}% ({100 * (math.exp(b - 1.96 * se) - 1):+.1f}% to "
            f"{100 * (math.exp(b + 1.96 * se) - 1):+.1f}%)")


def pp(b: float, se: float) -> str:
    return f"{100 * b:+.1f} points ({100 * (b - 1.96 * se):+.1f} to {100 * (b + 1.96 * se):+.1f})"


def field_shares(rows: list[dict]) -> dict:
    by_task = defaultdict(list)
    for r in rows:
        by_task[r["task"]].append(r)
    out = {}
    for t, rs in by_task.items():
        ranks = [math.log10(r["rank"]) for r in rs if r["rank"]]
        n = Counter(r["group"] for r in rs)
        out[t] = {"CCC": n["CCC"] / len(rs), "C": n["C"] / len(rs), "D": n[D] / len(rs),
                  "rank": 10 ** statistics.median(ranks) if ranks else None}
    return out


def ranking_slope(rows: list[dict], groups: list[str]) -> tuple[float, float, dict]:
    """log speed on log CIVL rank with task effects, among pilots on `groups` (class
    dummies when more than one): the speed gained by a pilot ranked half as far down."""
    fit = [r for r in rows if r["ratio"] and r["rank"] and r["group"] in groups and r["civl_id"]]
    others = groups[1:]
    x = [[math.log(r["rank"])] + [1.0 if r["group"] == g else 0.0 for g in others] for r in fit]
    y = [math.log(float(r["speed_kmh"])) for r in fit]
    task = [r["task"] for r in fit]
    n = Counter(task)

    def demean(v):
        s = defaultdict(float)
        for a, k in zip(v, task):
            s[k] += a
        return [a - s[k] / n[k] for a, k in zip(v, task)]
    cols = [demean(list(c)) for c in zip(*x)]
    beta, se = sm.ols_clustered([list(t) for t in zip(*cols)], demean(y), [r["civl_id"] for r in fit])
    return -beta[0] * math.log(2), se[0] * math.log(2), {g: (beta[i + 1], se[i + 1]) for i, g in enumerate(others)}


def same_task_gaps(rows: list[dict], base: str) -> dict:
    """The raw gap between classes on the same task: log speed on class with task
    effects only, so the day drops out but the pilots do not."""
    fit = [r for r in rows if r["ratio"] and r["group"] in sm.GROUPS and r["civl_id"]]
    others = [g for g in sm.GROUPS if g != base]
    task = [r["task"] for r in fit]
    n = Counter(task)

    def demean(v):
        s = defaultdict(float)
        for a, k in zip(v, task):
            s[k] += a
        return [a - s[k] / n[k] for a, k in zip(v, task)]
    cols = [demean([1.0 if r["group"] == g else 0.0 for r in fit]) for g in others]
    y = demean([math.log(float(r["speed_kmh"])) for r in fit])
    beta, se = sm.ols_clustered([list(t) for t in zip(*cols)], y, [r["civl_id"] for r in fit])
    return {g: (b, s) for g, b, s in zip(others, beta, se)} | {base: (0.0, 0.0)}


def main() -> int:
    rows = sm.load(speeds_dir() / "track_speeds.csv")
    out = ["# Class effects with pilot and task effects together\n"]
    shares = field_shares(rows)
    timed = [r for r in rows if r["ratio"] and r["civl_id"]]

    out.append("## Who each class flies against\n")
    out.append("Averages over timed pilot-tasks of the share of each class in the task's field, "
               "and the field's median CIVL ranking.\n")
    out.append("| Pilot's class | Pilot-tasks | CCC in the field | C in the field | D in the field | Field median rank |")
    out.append("| --- | --- | --- | --- | --- | --- |")
    for g in ("B", "C", D, "CCC"):
        rs = [r for r in timed if r["group"] == g]
        f = [shares[r["task"]] for r in rs]
        rk = [math.log10(x["rank"]) for x in f if x["rank"]]
        out.append(f"| {g} | {len(rs)} | {100 * statistics.mean(x['CCC'] for x in f):.0f}% | "
                   f"{100 * statistics.mean(x['C'] for x in f):.0f}% | {100 * statistics.mean(x['D'] for x in f):.0f}% | "
                   f"{10 ** statistics.mean(rk):,.0f} |")
    c_rows = [r for r in timed if r["group"] == "C"]
    no_ccc = [t for t, x in shares.items() if x["CCC"] == 0]
    out.append(f"\nTasks with no CCC wing at all: {len(no_ccc)} of {len(shares)}. They hold "
               f"{sum(shares[r['task']]['CCC'] == 0 for r in c_rows)} of the {len(c_rows)} timed C "
               f"pilot-tasks and {sum(shares[r['task']]['CCC'] == 0 for r in timed if r['group'] == D)} of the "
               f"{sum(r['group'] == D for r in timed)} timed D ones.")
    both = defaultdict(lambda: defaultdict(list))
    for r in timed:
        both[r["civl_id"]][r["group"]].append(shares[r["task"]])
    for a, b in (("C", D), (D, "CCC")):
        ps = [p for p in both.values() if p[a] and p[b]]
        cells = []
        for g in (a, b):
            f = [x for p in ps for x in p[g]]
            rk = [math.log10(x["rank"]) for x in f if x["rank"]]
            cells.append(f"on {g}: {100 * statistics.mean(x['CCC'] for x in f):.0f}% CCC in the field, "
                         f"field median rank {10 ** statistics.mean(rk):,.0f}")
        out.append(f"- The {len(ps)} pilots timed on both {a} and {b}: " + "; ".join(cells) + ".")

    out.append("\n## Raw gap on the same task (the pilots not taken out)\n")
    for base, gs in ((D, ("CCC", "C", "B")), ("C", (D, "CCC", "B"))):
        gaps = same_task_gaps(rows, base)
        out.append(f"- Against {base}: " + "; ".join(f"{g} {pct(*gaps[g])}" for g in gs) + ".")

    out.append("\n## On-course speed, same pilot\n")
    fd, fc = sm.fit_pilot_task_effects(rows), sm.fit_pilot_task_effects(rows, base="C")
    out.append(f"{fd['n_rows']} timed pilot-tasks, {fd['n_pilots']} pilots ({fd['n_switchers']} "
               f"seen on more than one class), {fd['n_tasks']} tasks.\n")
    out.append("| Comparison | Effect on speed |")
    out.append("| --- | --- |")
    for g in ("CCC", "C", "B", "D three-liner"):
        out.append(f"| {g} against D | {pct(fd['effect'][g], fd['effect_se'][g])} |")
    for g in (D, "CCC", "B"):
        out.append(f"| {g} against C | {pct(fc['effect'][g], fc['effect_se'][g])} |")
    out.append(f"| Twice the earlier timed tasks in the data | "
               f"{pct(fd['experience'] * math.log(2), fd['experience_se'] * math.log(2))} |")
    b = fd["effect"]["CCC"]
    for v in (28.0, 30.0):
        out.append(f"\nAt {v:.0f} km/h on a D: {v * math.exp(b):.1f} km/h on a CCC; 100 km takes "
                   f"{100 / v * 60:.0f} min against {100 / (v * math.exp(b)) * 60:.0f} min. From a C at "
                   f"{v:.0f} km/h: {v * math.exp(fc['effect'][D]):.1f} km/h on a D.")

    out.append("\n## Finishing the measured stretch, same pilot\n")
    out.append("| Comparison | Effect on the chance to finish |")
    out.append("| --- | --- |")
    fin = sm.fit_pilot_task_effects(rows, outcome=lambda r: r["finished"])
    finc = sm.fit_pilot_task_effects(rows, outcome=lambda r: r["finished"], base="C")
    out.append(f"| CCC against D | {pp(fin['effect']['CCC'], fin['effect_se']['CCC'])} |")
    out.append(f"| D against C | {pp(finc['effect'][D], finc['effect_se'][D])} |")

    out.append("\n## Mixed fields only\n")
    out.append("| Tasks | CCC against D | D against C |")
    out.append("| --- | --- | --- |")
    for lim in (0.1, 0.25):
        sub = [r for r in rows if shares[r["task"]]["CCC"] >= lim]
        f, f2 = sm.fit_pilot_task_effects(sub), sm.fit_pilot_task_effects(sub, base="C")
        out.append(f"| At least {lim:.0%} of the field on CCC ({f['n_tasks']} tasks) | "
                   f"{pct(f['effect']['CCC'], f['effect_se']['CCC'])} | {pct(f2['effect'][D], f2['effect_se'][D])} |")

    out.append("\n## Cross-check: pilots of the same CIVL ranking, same task\n")
    half, half_se, eff = ranking_slope(rows, [D, "CCC", "C", "B"])
    out.append(f"log speed on class and log ranking with task effects: CCC against D "
               f"{pct(*eff['CCC'])}, C against D {pct(*eff['C'])}; a pilot ranked half as far down "
               f"{100 * half:+.1f}% (±{196 * half_se:.1f}).\n")
    slopes = {g: ranking_slope(rows, [g])[0] for g in (D, "CCC")}
    for g, s in slopes.items():
        out.append(f"- Among {g} pilots only: a pilot ranked half as far down flies {100 * s:+.1f}% faster.")
    slope = statistics.mean(slopes.values())
    se_b = fd["effect_se"]["CCC"]
    out.append(f"\nRanking after a switch from D to CCC, with the average of the two ({100 * slope:.1f}% "
               f"per halving) and the CCC effect {pct(b, se_b)}:\n")
    out.append("| Ranked now on D | On CCC | Low end | High end |")
    out.append("| --- | --- | --- | --- |")
    for start in (3000, 1000, 500, 200):
        cells = [f"{start * 2 ** -((b + z * se_b) / slope):,.0f}" for z in (0.0, -1.96, 1.96)]
        out.append(f"| {start:,} | " + " | ".join(cells) + " |")

    out.append("\n## Final glide and last fifth, same pilot\n")
    fg = list(csv.DictReader((speeds_dir() / "final_glide.csv").open(encoding="utf-8")))
    for r in fg:
        r["group"], r["task"], r["ratio"] = sm.group(r), f"{r['event_slug']} {r['task_date']}", 1.0
    measures = (
        ("Final glide speed", lambda r: math.log(float(r["glide_kmh"]))
         if r["status"] == "glide" and r["glide_kmh"] else None),
        ("Final glide ratio over the ground", lambda r: math.log(float(r["glide_ratio"]))
         if r["status"] == "glide" and r["glide_ratio"] else None),
        ("Last fifth of the course, 80% to goal, climbs included", lambda r: -math.log(float(r["stretch_s"]))
         if r["stretch_s"] and float(r["stretch_s"]) > 0 else None))
    out.append("| Measure | CCC against D | C against D | D against C | Pilot-tasks |")
    out.append("| --- | --- | --- | --- | --- |")
    for label, fn in measures:
        f, f2 = sm.fit_pilot_task_effects(fg, outcome=fn), sm.fit_pilot_task_effects(fg, outcome=fn, base="C")
        out.append(f"| {label} | {pct(f['effect']['CCC'], f['effect_se']['CCC'])} | "
                   f"{pct(f['effect']['C'], f['effect_se']['C'])} | {pct(f2['effect'][D], f2['effect_se'][D])} | {f['n_rows']} |")

    report = speeds_dir() / "joint_effects_report.md"
    report.write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
