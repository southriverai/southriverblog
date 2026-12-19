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
```
