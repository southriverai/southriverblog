"""Compare on-course speed between glider classes, raw and with pilot skill taken out.

Usage: python3.11 scripts/speed_model.py data/track_speeds.csv

Reads the per-pilot, per-task speeds from track_speeds.py and writes a markdown report
beside it. Speeds are relative to the task median, so the day's conditions are out.
Corrections for skill, best first:

- Pilot fixed effects: every pilot is compared only with themselves, across all the
  tasks they flew on any class, with a per-year trend for pilots getting better. This
  uses no ranking.
- Within pilot, simple: pilots timed on both two-liner D and CCC, split by whether
  they moved up or down.
- Ranking: regress on class and log(CIVL ranking). The ranking is earned from
  competition results, which depend on the wing, so it partly measures the wing
  itself: at equal ranking a D pilot is likely the better pilot, which biases the CCC
  advantage towards zero. Kept as a lower bound, not as the answer.

Standard errors are clustered by pilot, since one pilot flies many tasks.

Only pilots who reached the end of the measured stretch have a speed, so the report
also gives each class's share that got there.
"""

import csv
import inspect
import math
import random
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

GROUPS = ["B", "C", "D two-liner", "D three-liner", "CCC"]
BASE = "D two-liner"
RANKED_MAX = 99998


def group(r: dict) -> str:
    c = r["glider_class"]
    if c == "D":
        return {"2": "D two-liner", "3": "D three-liner"}.get(r["glider_lines"], "D lines unknown")
    return c or "unknown"


def solve(a: list[list[float]], b: list[float]) -> list[float]:
    """Gaussian elimination with partial pivoting."""
    n = len(b)
    m = [row[:] + [b[i]] for i, row in enumerate(a)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(m[r][c]))
        m[c], m[p] = m[p], m[c]
        if abs(m[c][c]) < 1e-12:
            raise ValueError("singular design matrix")
        for r in range(n):
            if r != c:
                f = m[r][c] / m[c][c]
                m[r] = [x - f * y for x, y in zip(m[r], m[c])]
    return [m[i][n] / m[i][i] for i in range(n)]


def inverse(a: list[list[float]]) -> list[list[float]]:
    n = len(a)
    cols = [solve(a, [1.0 if i == j else 0.0 for i in range(n)]) for j in range(n)]
    return [[cols[j][i] for j in range(n)] for i in range(n)]


def ols_clustered(x: list[list[float]], y: list[float], clusters: list[str]):
    k = len(x[0])
    xtx = [[sum(r[i] * r[j] for r in x) for j in range(k)] for i in range(k)]
    xty = [sum(r[i] * yy for r, yy in zip(x, y)) for i in range(k)]
    beta = solve(xtx, xty)
    inv = inverse(xtx)
    resid = [yy - sum(b * v for b, v in zip(beta, r)) for r, yy in zip(x, y)]
    score = defaultdict(lambda: [0.0] * k)
    for r, u, g in zip(x, resid, clusters):
        s = score[g]
        for i in range(k):
            s[i] += r[i] * u
    meat = [[sum(s[i] * s[j] for s in score.values()) for j in range(k)] for i in range(k)]
    g, n = len(score), len(y)
    adj = g / (g - 1) * (n - 1) / (n - k) if g > 1 and n > k else 1.0
    v = [[adj * sum(inv[i][a] * meat[a][b] * inv[b][j] for a in range(k) for b in range(k))
          for j in range(k)] for i in range(k)]
    return beta, [math.sqrt(max(v[i][i], 0.0)) for i in range(k)]


def pct_effect(b: float, se: float) -> str:
    lo, hi = b - 1.96 * se, b + 1.96 * se
    return f"{100 * (math.exp(b) - 1):+.1f}% ({100 * (math.exp(lo) - 1):+.1f}% to {100 * (math.exp(hi) - 1):+.1f}%)"


def load(path: Path) -> list[dict]:
    rows = list(csv.DictReader(path.open(encoding="utf-8")))
    for r in rows:
        r["group"] = group(r)
        rank = int(r["civl_ranking_at_fetch"]) if r["civl_ranking_at_fetch"] else 0
        r["rank"] = rank if 0 < rank <= RANKED_MAX else None
        r["ratio"] = float(r["speed_ratio"]) if r["speed_ratio"] else None
        r["task"] = f"{r['event_slug']} {r['task_date']}"
    return rows


def years_between(a: str, b: str) -> float:
    def days(d):
        return int(d[:4]) * 365 + int(d[5:7]) * 30.4 + int(d[8:10])
    return (days(b) - days(a)) / 365.0


def fit_pilot_effects(rows: list[dict]) -> dict:
    """Pilot fixed effects on log(speed ratio): class effects and a yearly trend, from
    pilots timed on more than one class, plus every pilot's skill (their mean log speed
    ratio with their wing's effect taken off)."""
    timed = [r for r in rows if r["ratio"] and r["group"] in GROUPS and r["civl_id"]]
    by_p = defaultdict(list)
    for r in timed:
        by_p[r["civl_id"]].append(r)
    fe_groups = [g for g in GROUPS if g != BASE]
    xs, ys, cl = [], [], []
    for pid, rs in by_p.items():
        if len({r["group"] for r in rs}) < 2:
            continue  # a pilot on one class only says nothing about classes
        first = min(r["task_date"] for r in rs)
        feats = [[1.0 if r["group"] == g else 0.0 for g in fe_groups] +
                 [years_between(first, r["task_date"])] for r in rs]
        yy = [math.log(r["ratio"]) for r in rs]
        mx = [statistics.mean(c) for c in zip(*feats)]
        my = statistics.mean(yy)
        for f, v in zip(feats, yy):
            xs.append([a - b for a, b in zip(f, mx)])
            ys.append(v - my)
            cl.append(pid)
    if not xs:
        raise ValueError("no pilot was timed on more than one class")
    used = [i for i in range(len(fe_groups)) if any(abs(x[i]) > 1e-9 for x in xs)]
    cols = used + [len(fe_groups)]
    beta, se = ols_clustered([[x[i] for i in cols] for x in xs], ys, cl)
    effect, effect_se = {BASE: 0.0}, {BASE: 0.0}
    for k, i in enumerate(used):
        effect[fe_groups[i]], effect_se[fe_groups[i]] = beta[k], se[k]
    skill = {}
    for pid, rs in by_p.items():
        vals = [math.log(r["ratio"]) - effect[r["group"]] for r in rs if r["group"] in effect]
        if vals:
            skill[pid] = statistics.mean(vals)
    return {"effect": effect, "effect_se": effect_se, "trend": beta[-1], "trend_se": se[-1],
            "skill": skill, "n_rows": len(ys), "n_pilots": len(set(cl))}


def skill_adjusted_kmh(fe: dict, task_median_kmh: float, quantile: float,
                      glider_group: str) -> tuple[float, float, float]:
    """Speed in km/h of a pilot at the given skill quantile on the given wing, with a 95%
    interval from the wing's effect: the same pilot, put on each wing in turn."""
    levels = sorted(fe["skill"].values())
    skill = levels[min(len(levels) - 1, int(quantile * len(levels)))]
    b, se = fe["effect"][glider_group], fe["effect_se"][glider_group]
    return tuple(task_median_kmh * math.exp(skill + b + z * se) for z in (0.0, -1.96, 1.96))


def speed_rank_slope(rows: list[dict], glider_group: str) -> tuple[float, float, int]:
    """Slope of log(speed ratio) on log(CIVL rank) among pilots on one class only, so the
    wing does not enter the relation. Negative: better ranked (smaller number), faster."""
    rs = [r for r in rows if r["group"] == glider_group and r["ratio"] and r["rank"]
          and r["civl_id"]]
    beta, se = ols_clustered([[1.0, math.log(r["rank"])] for r in rs],
                             [math.log(r["ratio"]) for r in rs], [r["civl_id"] for r in rs])
    return beta[1], se[1], len({r["civl_id"] for r in rs})


def rank_after_switch(rank: float, speed_effect: float, slope: float) -> float:
    """The CIVL rank whose pilots fly speed_effect (log) faster than pilots at `rank`."""
    return rank * math.exp(speed_effect / slope)


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    src = Path(sys.argv[1])
    rows = load(src)

    out = [f"# On-course speed by glider class: {src.name}\n"]
    out.append(f"- Tasks: {len({r['task'] for r in rows})}, events: "
               f"{len({r['event_slug'] for r in rows})}")
    out.append(f"- Pilot-task rows (tracks matched to a registration): {len(rows)}; "
               f"with a speed: {sum(r['ratio'] is not None for r in rows)}")
    out.append(f"- Pilots: {len({r['civl_id'] for r in rows if r['civl_id']})}")
    out.append("- Speed ratio: on-course speed over the middle stretch of the rebuilt course "
               "divided by that task's median; 1.05 means 5% faster than the median pilot.\n")

    out.append("## Raw, by class\n")
    out.append("| Class | Pilot-tasks | Reached the end of the stretch | Median speed ratio | "
               "Median CIVL rank of those timed |")
    out.append("| --- | --- | --- | --- | --- |")
    by = defaultdict(list)
    for r in rows:
        by[r["group"]].append(r)
    for g in GROUPS + sorted(set(by) - set(GROUPS)):
        rs = by.get(g, [])
        if not rs:
            continue
        timed = [r for r in rs if r["ratio"] is not None]
        ranks = [r["rank"] for r in timed if r["rank"]]
        out.append(f"| {g} | {len(rs)} | {100 * len(timed) / len(rs):.0f}% | "
                   f"{statistics.median(r['ratio'] for r in timed):.3f} | "
                   f"{f'{statistics.median(ranks):.0f}' if ranks else 'n/a'} |" if timed else
                   f"| {g} | {len(rs)} | 0% | n/a | n/a |")

    # Ranking-adjusted regression, base group = two-liner EN-D.
    fit = [r for r in rows if r["ratio"] and r["rank"] and r["group"] in GROUPS and r["civl_id"]]
    others = [g for g in GROUPS if g != BASE and any(r["group"] == g for r in fit)]
    x = [[1.0, math.log(r["rank"])] + [1.0 if r["group"] == g else 0.0 for g in others]
         for r in fit]
    y = [math.log(r["ratio"]) for r in fit]
    try:
        fe = fit_pilot_effects(rows)
    except ValueError as exc:
        fe = None
        out.append(f"\nFixed-effects regression failed: {exc}")
    out.append("\n## With skill taken out by comparing each pilot with themselves\n")
    out.append(f"Pilot fixed effects: {fe['n_rows'] if fe else 0} pilot-tasks from "
               f"{fe['n_pilots'] if fe else 0} pilots who "
               "were timed on more than one class. Each pilot is compared only with "
               "themselves, plus a trend per year for pilots improving. No ranking is used. "
               "Effects are relative to a two-liner EN-D, with a 95% interval.\n")
    if fe:
        effect, effect_se, skill = fe["effect"], fe["effect_se"], fe["skill"]
        out.append("| Term | Effect on speed |")
        out.append("| --- | --- |")
        for g in GROUPS:
            if g != BASE and g in effect:
                out.append(f"| {g} vs two-liner D | {pct_effect(effect[g], effect_se[g])} |")
        out.append(f"| Each year since the pilot's first task in the data | "
                   f"{pct_effect(fe['trend'], fe['trend_se'])} |")
        levels = sorted(skill.values())
        task_med = statistics.median({r["task"]: float(r["task_median_kmh"]) for r in rows}.values())
        show = [g for g in (BASE, "CCC", "C") if g in effect]
        out.append("\n## Skill-adjusted speed by class\n")
        out.append(f"The same pilot put on each wing. A pilot's skill is their own average "
                   f"speed with their wing's effect taken off, from {len(skill)} pilots and all "
                   f"their timed tasks; no ranking is used. Speeds are on-course km/h over the "
                   f"middle of a task whose median pilot flies {task_med:.1f} km/h (the median "
                   f"task in the data). The interval is for the wing's effect.\n")
        out.append("| Pilot | " + " | ".join(f"{g} km/h" for g in show) + " |")
        out.append("| --- | " + " | ".join("---" for _ in show) + " |")
        for label, q in (("Median pilot", 0.5), ("Top quarter (75th percentile)", 0.75),
                         ("Top 10% (90th percentile)", 0.9)):
            cells = []
            for g in show:
                v, lo, hi = skill_adjusted_kmh(fe, task_med, q, g)
                cells.append(f"{v:.1f}" if g == BASE else f"{v:.1f} ({lo:.1f} to {hi:.1f})")
            out.append(f"| {label} | " + " | ".join(cells) + " |")

    if fe and "CCC" in fe["effect"]:
        out.append("\n## What switching from two-liner D to CCC would do to a CIVL ranking\n")
        slopes = {g: speed_rank_slope(rows, g) for g in (BASE, "CCC")}
        out.append("The per-pilot CCC effect, converted into ranking places with the relation "
                   "between speed and ranking among pilots on the same class (so the wing is "
                   "not in it):\n")
        for g, (sl, sse, n) in slopes.items():
            out.append(f"- Among {g} pilots ({n}): a pilot ranked half as far down flies "
                       f"{pct_effect(-sl * math.log(2), sse * math.log(2))} faster.")
        b, se_b = fe["effect"]["CCC"], fe["effect_se"]["CCC"]
        slope = statistics.mean(sl for sl, _, _ in slopes.values())
        out.append(f"\nUsing the average of the two slopes, and the CCC effect "
                   f"{pct_effect(b, se_b)}:\n")
        out.append("| Ranked now on D | On CCC, central | Low end of the interval | "
                   "High end of the interval |")
        out.append("| --- | --- | --- | --- |")
        for start in (3000, 1500, 1000, 500, 200, 100):
            cells = [f"{rank_after_switch(start, b + z * se_b, slope):,.0f}"
                     for z in (0.0, -1.96, 1.96)]
            out.append(f"| {start:,} | " + " | ".join(cells) + " |")
        out.append("\nRough by nature: WPRS points come from finishing places and event "
                   "quality, not from speed, and the speed-to-ranking relation is a loose "
                   "association between pilots. A low end above the starting rank means the "
                   "data cannot rule out losing places.")

    out.append("\n## With skill taken out by CIVL ranking (a cross-check)\n")
    out.append("The ranking comes from competition results, which depend partly on the "
               "wing, and is the one shown in December 2026 rather than at the event. At equal "
               "ranking a D pilot is likely the better pilot, which pushes the CCC effect "
               "down, but the stale ranking adds bias of its own, so this is a cross-check "
               "on the per-pilot model rather than a bound.\n")
    out.append(f"Regression of log(speed ratio) on class and log(CIVL rank), {len(fit)} "
               f"pilot-tasks, {len({r['civl_id'] for r in fit})} pilots, standard errors "
               f"clustered by pilot. Effects are relative to a two-liner EN-D flown by a pilot "
               f"of the same ranking, with a 95% interval.\n")
    raw_ccc = statistics.median(r["ratio"] for r in fit if r["group"] == "CCC") / \
        statistics.median(r["ratio"] for r in fit if r["group"] == BASE)
    try:
        beta, se = ols_clustered(x, y, [r["civl_id"] for r in fit])
        out.append("| Term | Effect on speed |")
        out.append("| --- | --- |")
        for i, g in enumerate(others, start=2):
            out.append(f"| {g} vs two-liner D | {pct_effect(beta[i], se[i])} |")
        out.append(f"| Pilot ranked half as far down (for example 500 instead of 1000) | "
                   f"{pct_effect(-beta[1] * math.log(2), se[1] * math.log(2))} |")
        out.append(f"\nFor comparison, without the ranking the CCC median is "
                   f"{100 * (raw_ccc - 1):+.1f}% against two-liner D.")
    except ValueError as exc:
        out.append(f"Regression failed: {exc}")

    # Within pilot: same pilot measured on both two-liner D and CCC.
    per = defaultdict(lambda: defaultdict(list))
    for r in rows:
        if r["ratio"] and r["civl_id"] and r["group"] in (BASE, "CCC"):
            per[r["civl_id"]][r["group"]].append((r["task_date"][:4], math.log(r["ratio"])))
    diffs, diffs_same_season, diffs_up, diffs_down = [], [], [], []
    first_on = {}
    for r in rows:
        if r["ratio"] and r["civl_id"] and r["group"] in (BASE, "CCC"):
            k = (r["civl_id"], r["group"])
            first_on[k] = min(first_on.get(k, "9999"), r["task_date"])
    for pid, g in per.items():
        if g[BASE] and g["CCC"]:
            d = statistics.mean(v for _, v in g["CCC"]) - statistics.mean(v for _, v in g[BASE])
            diffs.append(d)
            if {s for s, _ in g["CCC"]} & {s for s, _ in g[BASE]}:
                diffs_same_season.append(d)
            (diffs_up if first_on[(pid, BASE)] < first_on[(pid, "CCC")] else diffs_down).append(d)
    out.append("\n## Within pilot: the same pilot on two-liner D and on CCC\n")
    rng = random.Random(1)
    for label, ds in (("All pilots timed on both", diffs),
                      ("Pilots timed on both in the same season", diffs_same_season),
                      ("Moved up: first timed on D, later on CCC", diffs_up),
                      ("Moved down: first timed on CCC, later on D", diffs_down)):
        if len(ds) < 5:
            out.append(f"- {label}: {len(ds)} pilots, too few to estimate.")
            continue
        boots = sorted(statistics.mean(rng.choices(ds, k=len(ds))) for _ in range(2000))
        m = statistics.mean(ds)
        out.append(f"- {label}: {len(ds)} pilots. CCC {100 * (math.exp(m) - 1):+.1f}% "
                   f"(95% bootstrap interval {100 * (math.exp(boots[50]) - 1):+.1f}% to "
                   f"{100 * (math.exp(boots[1949]) - 1):+.1f}%); faster on CCC: "
                   f"{sum(d > 0 for d in ds)} of {len(ds)}.")
    out.append("\nA pilot who moves up has usually also improved, which flatters CCC; one who "
               "moves down has improved too, which flatters D. The two groups bracket the "
               "wing effect, and the fixed-effects model above separates the trend from it.")

    out.append("\n## How it is computed\n")
    out.append("The per-pilot model, the skill-adjusted speeds and the ranking conversion "
               "above come from these functions in `scripts/speed_model.py`, quoted from the code that produced "
               "this report. `ols_clustered` is ordinary least squares with standard errors "
               "clustered by pilot.\n")
    out.append("```python")
    out.append(inspect.getsource(fit_pilot_effects).rstrip())
    out.append("")
    out.append("")
    out.append(inspect.getsource(skill_adjusted_kmh).rstrip())
    out.append("")
    out.append("")
    out.append(inspect.getsource(speed_rank_slope).rstrip())
    out.append("")
    out.append("")
    out.append(inspect.getsource(rank_after_switch).rstrip())
    out.append("```")

    report = src.with_name(src.stem + "_report.md")
    report.write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
