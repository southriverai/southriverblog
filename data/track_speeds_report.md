# On-course speed by glider class: track_speeds.csv

- Tasks: 368, events: 98
- Pilot-task rows (tracks matched to a registration): 37195; with a speed: 26064
- Pilots: 3085
- Speed ratio: on-course speed over the middle stretch of the rebuilt course divided by that task's median; 1.05 means 5% faster than the median pilot.

## Raw, by class

| Class | Pilot-tasks | Reached the end of the stretch | Median speed ratio | Median CIVL rank of those timed |
| --- | --- | --- | --- | --- |
| B | 2905 | 46% | 0.899 | 3340 |
| C | 15929 | 67% | 0.982 | 1259 |
| D two-liner | 6606 | 72% | 0.993 | 946 |
| D three-liner | 101 | 59% | 0.920 | 2371 |
| CCC | 11363 | 80% | 1.018 | 303 |
| A | 51 | 25% | 1.030 | 6259 |
| D lines unknown | 240 | 61% | 0.976 | 1405 |

## With skill taken out by comparing each pilot with themselves

Pilot fixed effects: 9989 pilot-tasks from 536 pilots who were timed on more than one class. Each pilot is compared only with themselves, plus a trend per year for pilots improving. No ranking is used. Effects are relative to a two-liner EN-D, with a 95% interval.

| Term | Effect on speed |
| --- | --- |
| B vs two-liner D | -0.3% (-5.3% to +5.0%) |
| C vs two-liner D | +2.7% (+0.7% to +4.8%) |
| D three-liner vs two-liner D | +0.1% (-9.1% to +10.2%) |
| CCC vs two-liner D | +0.9% (-1.0% to +2.8%) |
| Each year since the pilot's first task in the data | +1.1% (+0.4% to +1.8%) |

## Skill-adjusted speed by class

The same pilot put on each wing. A pilot's skill is their own average speed with their wing's effect taken off, from 2769 pilots and all their timed tasks; no ranking is used. Speeds are on-course km/h over the middle of a task whose median pilot flies 30.0 km/h (the median task in the data). The interval is for the wing's effect.

| Pilot | D two-liner km/h | CCC km/h | C km/h |
| --- | --- | --- | --- |
| Median pilot | 28.8 | 29.1 (28.5 to 29.6) | 29.6 (29.0 to 30.2) |
| Top quarter (75th percentile) | 31.2 | 31.4 (30.9 to 32.0) | 32.0 (31.4 to 32.7) |
| Top 10% (90th percentile) | 33.8 | 34.1 (33.5 to 34.8) | 34.7 (34.1 to 35.4) |

## Counting land-outs

11131 of 37195 pilot-tasks (30%) landed out before the end of the timed stretch and have no speed. Speed alone times a class that lands out often only on its good days. Three per-pilot models on the same footing as the speed model, each relative to two-liner D:

- **Placing, timed only**: each timed pilot's place among the timed pilots of that task, as places gained by a median pilot in a field of 100. Same pilots as the speed model, so it shows what changes with the measure alone.
- **Placing, every pilot**: the same, with land-outs placed behind every timed pilot in order of how far they got.
- **Finish rate**: the change in the chance of reaching the end of the timed stretch, in percentage points.

| Class vs two-liner D | Speed, timed only | Placing, timed only | Placing, every pilot | Finish rate |
| --- | --- | --- | --- | --- |
| B | -0.3% (-5.3% to +5.0%) | -4.4 (-10.4 to +1.7) | +0.8 (-3.7 to +5.3) | -2.1 (-7.2 to +3.0) |
| C | +2.7% (+0.7% to +4.8%) | +0.1 (-2.8 to +2.9) | +3.7 (+1.0 to +6.3) | +2.3 (-0.5 to +5.2) |
| D three-liner | +0.1% (-9.1% to +10.2%) | -2.8 (-13.0 to +7.6) | -3.8 (-15.3 to +7.9) | +2.3 (-9.6 to +14.2) |
| CCC | +0.9% (-1.0% to +2.8%) | +1.0 (-2.0 to +4.0) | +1.5 (-1.2 to +4.1) | +0.8 (-1.8 to +3.3) |
| Pilot-tasks, pilots | 9989, 536 | 9989, 536 | 14115, 581 | 14115, 581 |

In speed terms: among timed pilots one unit of placing score is worth 24.8% of speed, so the CCC placing effect with land-outs counted is worth about +0.8% (-0.7% to +2.3%).

## What switching from two-liner D to CCC would do to a CIVL ranking

The per-pilot CCC effect, converted into ranking places with the relation between speed and ranking among pilots on the same class (so the wing is not in it):

- Among D two-liner pilots (664): a pilot ranked half as far down flies +1.7% (+0.9% to +2.5%) faster.
- Among CCC pilots (708): a pilot ranked half as far down flies +0.5% (+0.1% to +0.8%) faster.

Using the average of the two slopes, and the CCC effect +0.9% (-1.0% to +2.8%):

| Ranked now on D | On CCC, central | Low end of the interval | High end of the interval |
| --- | --- | --- | --- |
| 3,000 | 1,740 | 5,837 | 519 |
| 1,500 | 870 | 2,919 | 259 |
| 1,000 | 580 | 1,946 | 173 |
| 500 | 290 | 973 | 86 |
| 200 | 116 | 389 | 35 |
| 100 | 58 | 195 | 17 |

Rough by nature: WPRS points come from finishing places and event quality, not from speed, and the speed-to-ranking relation is a loose association between pilots. A low end above the starting rank means the data cannot rule out losing places.

## With skill taken out by CIVL ranking (a cross-check)

The ranking comes from competition results, which depend partly on the wing, and is the one shown in December 2026 rather than at the event. At equal ranking a D pilot is likely the better pilot, which pushes the CCC effect down, but the stale ranking adds bias of its own, so this is a cross-check on the per-pilot model rather than a bound.

Regression of log(speed ratio) on class and log(CIVL rank), 22924 pilot-tasks, 2298 pilots, standard errors clustered by pilot. Effects are relative to a two-liner EN-D flown by a pilot of the same ranking, with a 95% interval.

| Term | Effect on speed |
| --- | --- |
| B vs two-liner D | -5.1% (-8.4% to -1.6%) |
| C vs two-liner D | +1.7% (+0.4% to +2.9%) |
| D three-liner vs two-liner D | -2.3% (-14.4% to +11.4%) |
| CCC vs two-liner D | +2.6% (+1.2% to +3.9%) |
| Pilot ranked half as far down (for example 500 instead of 1000) | +1.6% (+1.3% to +1.9%) |

For comparison, without the ranking the CCC median is +2.7% against two-liner D.

## Within pilot: the same pilot on two-liner D and on CCC

- All pilots timed on both: 176 pilots. CCC +2.0% (95% bootstrap interval -1.6% to +5.8%); faster on CCC: 103 of 176.
- Pilots timed on both in the same season: 49 pilots. CCC +3.3% (95% bootstrap interval -1.2% to +8.1%); faster on CCC: 27 of 49.
- Moved up: first timed on D, later on CCC: 144 pilots. CCC +3.4% (95% bootstrap interval -0.3% to +7.2%); faster on CCC: 89 of 144.
- Moved down: first timed on CCC, later on D: 32 pilots. CCC -4.1% (95% bootstrap interval -14.7% to +5.7%); faster on CCC: 14 of 32.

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
