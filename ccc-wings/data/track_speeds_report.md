# On-course speed by glider class: track_speeds.csv

- Tasks: 410, events: 103
- Pilot-task rows (tracks matched to a registration): 40924; with a speed: 27936
- Pilots: 3149
- Speed ratio: on-course speed over the middle stretch of the rebuilt course divided by that task's median; 1.05 means 5% faster than the median pilot.

## Raw, by class

| Class | Pilot-tasks | Reached the end of the stretch | Median speed ratio | Median CIVL rank of those timed |
| --- | --- | --- | --- | --- |
| B | 3372 | 43% | 0.863 | 3321 |
| C | 18069 | 65% | 0.979 | 1265 |
| D two-liner | 7044 | 71% | 0.987 | 968 |
| D three-liner | 113 | 58% | 0.889 | 2371 |
| CCC | 12002 | 80% | 1.025 | 309 |
| A | 63 | 24% | 0.894 | 5047 |
| D lines unknown | 261 | 61% | 0.961 | 1391 |

## With skill taken out by comparing each pilot with themselves

Pilot fixed effects: 10824 pilot-tasks from 549 pilots who were timed on more than one class. Each pilot is compared only with themselves, plus a trend per year for pilots improving. No ranking is used. Effects are relative to a two-liner EN-D, with a 95% interval.

| Term | Effect on speed |
| --- | --- |
| B vs two-liner D | -1.3% (-4.6% to +2.1%) |
| C vs two-liner D | +4.1% (+2.7% to +5.5%) |
| D three-liner vs two-liner D | +0.1% (-8.1% to +9.1%) |
| CCC vs two-liner D | +0.9% (-0.5% to +2.3%) |
| Each year since the pilot's first task in the data | +0.7% (+0.3% to +1.2%) |

## Skill-adjusted speed by class

The same pilot put on each wing. A pilot's skill is their own average speed with their wing's effect taken off, from 2772 pilots and all their timed tasks; no ranking is used. Speeds are on-course km/h over the middle of a task whose median pilot flies 29.5 km/h (the median task in the data). The interval is for the wing's effect.

| Pilot | D two-liner km/h | CCC km/h | C km/h |
| --- | --- | --- | --- |
| Median pilot | 27.6 | 27.9 (27.5 to 28.2) | 28.7 (28.4 to 29.1) |
| Top quarter (75th percentile) | 29.9 | 30.1 (29.7 to 30.5) | 31.1 (30.6 to 31.5) |
| Top 10% (90th percentile) | 31.4 | 31.7 (31.3 to 32.2) | 32.7 (32.3 to 33.2) |

## Counting land-outs

12988 of 40924 pilot-tasks (32%) landed out before the end of the timed stretch and have no speed. Speed alone times a class that lands out often only on its good days. Three per-pilot models on the same footing as the speed model, each relative to two-liner D:

- **Placing, timed only**: each timed pilot's place among the timed pilots of that task, as places gained by a median pilot in a field of 100. Same pilots as the speed model, so it shows what changes with the measure alone.
- **Placing, every pilot**: the same, with land-outs placed behind every timed pilot in order of how far they got.
- **Finish rate**: the change in the chance of reaching the end of the timed stretch, in percentage points.

| Class vs two-liner D | Speed, timed only | Placing, timed only | Placing, every pilot | Finish rate |
| --- | --- | --- | --- | --- |
| B | -1.3% (-4.6% to +2.1%) | -2.1 (-7.9 to +3.9) | +4.2 (-0.2 to +8.5) | -6.3 (-11.3 to -1.3) |
| C | +4.1% (+2.7% to +5.5%) | +7.7 (+5.0 to +10.3) | +9.2 (+6.8 to +11.6) | +2.6 (-0.1 to +5.3) |
| D three-liner | +0.1% (-8.1% to +9.1%) | -0.3 (-15.5 to +14.9) | -1.8 (-19.3 to +16.0) | +2.2 (-8.3 to +12.7) |
| CCC | +0.9% (-0.5% to +2.3%) | +2.5 (-0.3 to +5.4) | +2.2 (-0.5 to +4.9) | +2.3 (-0.2 to +4.9) |
| Pilot-tasks, pilots | 10824, 549 | 10824, 549 | 15576, 603 | 15576, 603 |

In speed terms: among timed pilots one unit of placing score is worth 19.1% of speed, so the CCC placing effect with land-outs counted is worth about +1.0% (-0.2% to +2.2%).

## What switching from two-liner D to CCC would do to a CIVL ranking

The per-pilot CCC effect, converted into ranking places with the relation between speed and ranking among pilots on the same class (so the wing is not in it):

- Among D two-liner pilots (670): a pilot ranked half as far down flies +3.0% (+2.5% to +3.6%) faster.
- Among CCC pilots (713): a pilot ranked half as far down flies +1.0% (+0.8% to +1.2%) faster.

Using the average of the two slopes, and the CCC effect +0.9% (-0.5% to +2.3%):

| Ranked now on D | On CCC, central | Low end of the interval | High end of the interval |
| --- | --- | --- | --- |
| 3,000 | 2,218 | 3,542 | 1,388 |
| 1,500 | 1,109 | 1,771 | 694 |
| 1,000 | 739 | 1,181 | 463 |
| 500 | 370 | 590 | 231 |
| 200 | 148 | 236 | 93 |
| 100 | 74 | 118 | 46 |

Rough by nature: WPRS points come from finishing places and event quality, not from speed, and the speed-to-ranking relation is a loose association between pilots. A low end above the starting rank means the data cannot rule out losing places.

## With skill taken out by CIVL ranking (a cross-check)

The ranking comes from competition results, which depend partly on the wing, and is the one shown in December 2026 rather than at the event. At equal ranking a D pilot is likely the better pilot, which pushes the CCC effect down, but the stale ranking adds bias of its own, so this is a cross-check on the per-pilot model rather than a bound.

Regression of log(speed ratio) on class and log(CIVL rank), 24561 pilot-tasks, 2308 pilots, standard errors clustered by pilot. Effects are relative to a two-liner EN-D flown by a pilot of the same ranking, with a 95% interval.

| Term | Effect on speed |
| --- | --- |
| B vs two-liner D | -7.2% (-9.5% to -4.9%) |
| C vs two-liner D | +0.6% (-0.4% to +1.6%) |
| D three-liner vs two-liner D | -2.2% (-11.5% to +8.1%) |
| CCC vs two-liner D | +2.6% (+1.6% to +3.6%) |
| Pilot ranked half as far down (for example 500 instead of 1000) | +2.5% (+2.2% to +2.7%) |

For comparison, without the ranking the CCC median is +4.2% against two-liner D.

## Within pilot: the same pilot on two-liner D and on CCC

- All pilots timed on both: 177 pilots. CCC +2.7% (95% bootstrap interval +0.7% to +4.8%); faster on CCC: 99 of 177.
- Pilots timed on both in the same season: 48 pilots. CCC +3.2% (95% bootstrap interval -0.6% to +7.5%); faster on CCC: 25 of 48.
- Moved up: first timed on D, later on CCC: 143 pilots. CCC +3.5% (95% bootstrap interval +1.3% to +5.6%); faster on CCC: 84 of 143.
- Moved down: first timed on CCC, later on D: 34 pilots. CCC -0.2% (95% bootstrap interval -5.0% to +4.8%); faster on CCC: 15 of 34.

A pilot who moves up has usually also improved, which flatters CCC; one who moves down has improved too, which flatters D. The two groups bracket the wing effect, and the fixed-effects model above separates the trend from it.

## How it is computed

The per-pilot model, the skill-adjusted speeds and the ranking conversion above come from these functions in `scripts/speed_model.py`, quoted from the code that produced this report. `ols_clustered` is ordinary least squares with standard errors clustered by pilot.

```python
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
```
