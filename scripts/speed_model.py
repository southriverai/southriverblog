"""Compare on-course speed between glider classes, raw and with pilot skill taken out.

Usage: poetry run python scripts/speed_model.py [track_speeds.csv]

With no argument it reads track_speeds.csv in ~/data/jaap-para/speeds/ (see paths.py).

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
  advantage towards zero, while the ranking being from December 2026 adds bias of
  its own. Kept as a cross-check, not as the answer.

Standard errors are clustered by pilot, since one pilot flies many tasks.

Only pilots who reached the end of the measured stretch have a speed, which times a
class that lands out often only on its good days. The land-out section fixes that by
ranking every pilot in each task (timed pilots by speed, then land-outs by how far they
got) and comparing places, and by comparing how often each pilot finishes.
"""

import csv
import inspect
import math
import random
import statistics
import sys
from collections import Counter, defaultdict
from statistics import NormalDist

from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import speeds_dir  # noqa: E402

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
        r["reached"] = float(r["reached_frac"])
        r["finished"] = 1.0 if r["ratio"] else 0.0
    task_placing(rows)
    return rows


def task_placing(rows: list[dict]) -> None:
    """Per task, order pilots best first: timed pilots by speed, then land-outs by how far
    they got. Each place becomes a normal score (0 is the middle of the field, +1 about
    the 84th percentile), so fields of any size compare. Sets place_all, over every
    pilot, and place_timed, over timed pilots only, the like-for-like check."""
    by_task = defaultdict(list)
    for r in rows:
        by_task[r["task"]].append(r)
    for rs in by_task.values():
        for key, pool in (("place_all", rs), ("place_timed", [r for r in rs if r["ratio"]])):
            order = sorted(pool, key=lambda r: (0, -r["ratio"]) if r["ratio"] else (1, -r["reached"]))
            n, i = len(order), 0
            while i < n:  # equal results share their average place
                j = i
                k = (order[i]["ratio"], order[i]["reached"] if not order[i]["ratio"] else 0)
                while j + 1 < n and (order[j + 1]["ratio"], order[j + 1]["reached"]
                                     if not order[j + 1]["ratio"] else 0) == k:
                    j += 1
                place = (i + j) / 2 + 1
                for r in order[i:j + 1]:
                    r[key] = NormalDist().inv_cdf(1 - (place - 0.5) / n)
                i = j + 1
        for r in rs:
            r.setdefault("place_timed", None)


def log_ratio(r: dict) -> float | None:
    return math.log(r["ratio"]) if r["ratio"] else None


def years_between(a: str, b: str) -> float:
    def days(d):
        return int(d[:4]) * 365 + int(d[5:7]) * 30.4 + int(d[8:10])
    return (days(b) - days(a)) / 365.0


def fit_pilot_effects(rows: list[dict], outcome=log_ratio) -> dict:
    """Pilot fixed effects on an outcome, by default log(speed ratio): class effects and a
    yearly trend, from pilots seen on more than one class, plus every pilot's skill (their
    mean outcome with their wing's effect taken off)."""
    timed = [r for r in rows if outcome(r) is not None and r["group"] in GROUPS and r["civl_id"]]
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
        yy = [outcome(r) for r in rs]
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
        vals = [outcome(r) - effect[r["group"]] for r in rs if r["group"] in effect]
        if vals:
            skill[pid] = statistics.mean(vals)
    return {"effect": effect, "effect_se": effect_se, "trend": beta[-1], "trend_se": se[-1],
            "skill": skill, "n_rows": len(ys), "n_pilots": len(set(cl))}


def log_speed(r: dict) -> float | None:
    return math.log(float(r["speed_kmh"])) if r["ratio"] else None


def demean_two_way(v: list[float], a: list[str], b: list[str], tol: float = 1e-9,
                   max_iter: int = 2000) -> list[float]:
    """v with both groupings' means taken out (alternating projections). Raises when it
    does not settle, so a model is never fitted on a half-demeaned column."""
    na, nb = Counter(a), Counter(b)
    for _ in range(max_iter):
        for keys, n in ((a, na), (b, nb)):
            s = defaultdict(float)
            for x, k in zip(v, keys):
                s[k] += x
            v = [x - s[k] / n[k] for x, k in zip(v, keys)]
        s = defaultdict(float)
        for x, k in zip(v, a):
            s[k] += x
        if max(abs(t) / na[k] for k, t in s.items()) < tol:
            return v
    raise ValueError(f"two-way demeaning did not settle in {max_iter} passes")


def fit_pilot_task_effects(rows: list[dict], outcome=log_speed, base: str = BASE,
                           experience: bool = True, stratum=None) -> dict:
    """Pilot and task fixed effects together, by default on log on-course speed.

    The task median assumes every task's median pilot is equally good. It is not: C
    pilots mostly fly fields with few CCC wings and weaker pilots, CCC pilots the strongest
    fields, so against the median a pilot looks faster on a C and slower on a CCC than
    they are. Here each task gets its own level, estimated from every pilot in it, and
    pilots who fly many tasks tie the fields together. Class effects (relative to `base`)
    still come only from pilots seen on more than one class.

    A yearly trend is not identified next to task effects (the task date absorbs it),
    and a trend shared by all pilots needs no term: the pilot and task effects take it.
    The experience term, log(1 + earlier timed tasks in the data), is for pilots who
    improve faster or slower than that. Pilots and tasks with a single row carry nothing
    and are dropped, repeatedly. Standard errors are clustered by pilot.

    Also returns each task's and pilot's level, so a speed can be compared with what a
    given pilot would fly on that task.

    With `stratum` (a function of a row returning a label, such as the pilot's ranking
    band), each class gets one effect per stratum instead of one overall: effects are
    keyed (class, stratum), still against `base`, and the pilot and task levels are
    shared by all strata."""
    use = [r for r in rows if outcome(r) is not None and r["group"] in GROUPS and r["civl_id"]]
    if experience:
        by_p = defaultdict(list)
        for r in use:
            by_p[r["civl_id"]].append(r)
        exp = {}
        for rs in by_p.values():
            for i, r in enumerate(sorted(rs, key=lambda r: (r["task_date"], r["task"]))):
                exp[id(r)] = math.log1p(i)
    while True:
        cp, ct = Counter(r["civl_id"] for r in use), Counter(r["task"] for r in use)
        keep = [r for r in use if cp[r["civl_id"]] > 1 and ct[r["task"]] > 1]
        if len(keep) == len(use):
            break
        use = keep
    if not use:
        raise ValueError("no pilot and task with more than one row")
    if stratum is None:
        fe_groups = [g for g in GROUPS if g != base]
        key = lambda r: r["group"]  # noqa: E731
    else:
        strata = sorted({stratum(r) for r in use}, key=str)
        fe_groups = [(g, st) for g in GROUPS if g != base for st in strata]
        key = lambda r: (r["group"], stratum(r))  # noqa: E731
    xs = [[1.0 if key(r) == g else 0.0 for g in fe_groups] +
          ([exp[id(r)]] if experience else []) for r in use]
    ys = [outcome(r) for r in use]
    pil, tsk = [r["civl_id"] for r in use], [r["task"] for r in use]
    cols = [demean_two_way(list(c), pil, tsk) for c in zip(*xs)]
    yd = demean_two_way(ys, pil, tsk)
    used = [i for i in range(len(cols)) if max(abs(x) for x in cols[i]) > 1e-9]
    if not any(i < len(fe_groups) for i in used):
        raise ValueError("no pilot was seen on more than one class")
    beta, se = ols_clustered([[cols[i][j] for i in used] for j in range(len(ys))], yd, pil)
    coef = dict(zip(used, zip(beta, se)))
    effect, effect_se = ({base: 0.0}, {base: 0.0}) if stratum is None else ({}, {})
    for i, g in enumerate(fe_groups):
        if i in coef:
            effect[g], effect_se[g] = coef[i]
    # Levels: what is left of each outcome once the class and experience terms are off,
    # split into pilot and task by alternating means (pilots centred on zero).
    full = [sum(coef[i][0] * x[i] for i in coef) for x in xs]
    resid = [y - f for y, f in zip(ys, full)]
    pl, tl = defaultdict(float), defaultdict(float)
    for _ in range(2000):
        s, n = defaultdict(float), Counter(tsk)
        for v, p, t in zip(resid, pil, tsk):
            s[t] += v - pl[p]
        new_t = {t: s[t] / n[t] for t in s}
        s, n = defaultdict(float), Counter(pil)
        for v, p, t in zip(resid, pil, tsk):
            s[p] += v - new_t[t]
        new_p = {p: s[p] / n[p] for p in s}
        shift = statistics.mean(new_p.values())
        new_p = {p: v - shift for p, v in new_p.items()}
        new_t = {t: v + shift for t, v in new_t.items()}
        done = max(abs(new_t[t] - tl.get(t, 0.0)) for t in new_t) < 1e-10
        pl, tl = new_p, new_t
        if done:
            break
    else:
        raise ValueError("pilot and task levels did not settle")
    k = len(fe_groups)
    classes = defaultdict(set)
    for r in use:
        classes[r["civl_id"]].add(r["group"])
    return {"effect": effect, "effect_se": effect_se,
            "experience": coef[k][0] if experience and k in coef else None,
            "experience_se": coef[k][1] if experience and k in coef else None,
            "pilot_level": pl, "task_level": tl, "base": base,
            "n_rows": len(ys), "n_pilots": len(set(pil)), "n_tasks": len(set(tsk)),
            "n_switchers": sum(1 for gs in classes.values() if len(gs) > 1)}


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


def places_in_100(b: float, se: float) -> str:
    """A placing effect as places gained by the median pilot in a field of 100."""
    f = lambda z: 100 * (NormalDist().cdf(z) - 0.5)
    return f"{f(b):+.1f} ({f(b - 1.96 * se):+.1f} to {f(b + 1.96 * se):+.1f})"


def landout_section(rows: list[dict], speed_fe: dict) -> list[str]:
    out = ["\n## Counting land-outs\n"]
    n_out = sum(1 for r in rows if not r["ratio"])
    out.append(f"{n_out} of {len(rows)} pilot-tasks ({100 * n_out / len(rows):.0f}%) landed out "
               "before the end of the timed stretch and have no speed. Speed alone times a "
               "class that lands out often only on its good days. Three per-pilot models "
               "on the same footing as the speed model, each relative to two-liner D:\n")
    out.append("- **Placing, timed only**: each timed pilot's place among the timed pilots of "
               "that task, as places gained by a median pilot in a field of 100. Same pilots "
               "as the speed model, so it shows what changes with the measure alone.")
    out.append("- **Placing, every pilot**: the same, with land-outs placed behind every "
               "timed pilot in order of how far they got.")
    out.append("- **Finish rate**: the change in the chance of reaching the end of the timed "
               "stretch, in percentage points.\n")
    fits = {
        "timed": fit_pilot_effects(rows, lambda r: r["place_timed"]),
        "all": fit_pilot_effects(rows, lambda r: r["place_all"]),
        "finish": fit_pilot_effects(rows, lambda r: r["finished"]),
    }
    out.append("| Class vs two-liner D | Speed, timed only | Placing, timed only | "
               "Placing, every pilot | Finish rate |")
    out.append("| --- | --- | --- | --- | --- |")
    for g in GROUPS:
        if g == BASE or g not in fits["all"]["effect"]:
            continue
        cell = lambda fe, fmt: fmt(fe["effect"][g], fe["effect_se"][g]) if g in fe["effect"] else "n/a"
        pts = lambda b, se: f"{100 * b:+.1f} ({100 * (b - 1.96 * se):+.1f} to {100 * (b + 1.96 * se):+.1f})"
        out.append(f"| {g} | {cell(speed_fe, pct_effect)} | {cell(fits['timed'], places_in_100)} | "
                   f"{cell(fits['all'], places_in_100)} | {cell(fits['finish'], pts)} |")
    out.append(f"| Pilot-tasks, pilots | {speed_fe['n_rows']}, {speed_fe['n_pilots']} | "
               f"{fits['timed']['n_rows']}, {fits['timed']['n_pilots']} | "
               f"{fits['all']['n_rows']}, {fits['all']['n_pilots']} | "
               f"{fits['finish']['n_rows']}, {fits['finish']['n_pilots']} |")
    # Placing in speed terms: how log speed moves with the placing score among timed pilots.
    timed = [r for r in rows if r["ratio"] and r["civl_id"]]
    beta, _ = ols_clustered([[1.0, r["place_timed"]] for r in timed],
                            [math.log(r["ratio"]) for r in timed], [r["civl_id"] for r in timed])
    slope = beta[1]
    if "CCC" in fits["all"]["effect"]:
        b, se = fits["all"]["effect"]["CCC"], fits["all"]["effect_se"]["CCC"]
        out.append(f"\nIn speed terms: among timed pilots one unit of placing score is worth "
                   f"{100 * (math.exp(slope) - 1):.1f}% of speed, so the CCC placing effect "
                   f"with land-outs counted is worth about {pct_effect(b * slope, se * slope)}.")
    return out


def main() -> int:
    if len(sys.argv) > 2:
        print(__doc__)
        return 2
    src = Path(sys.argv[1]) if len(sys.argv) == 2 else speeds_dir() / "track_speeds.csv"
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

    if fe:
        out.extend(landout_section(rows, fe))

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
    out.append("")
    out.append("")
    out.append(inspect.getsource(task_placing).rstrip())
    out.append("```")

    report = src.with_name(src.stem + "_report.md")
    report.write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
