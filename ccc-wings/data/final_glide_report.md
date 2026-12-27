# Final glide by glider class

- Pilot-tasks that reached 80% of the course (matched to a registration): 27936, in 410 tasks
- With a measured final glide: 15494, from 2439 pilots
- Final glide: from the top of the last climb of 150 m or more to arrival within 1.5 km of the rebuilt goal. Ratios are to the task's median.

## Why pilot-tasks have no glide, by class

| Status | B | C | D two-liner | D three-liner | CCC |
| --- | --- | --- | --- | --- | --- |
| glide | 714 (49%) | 6473 (55%) | 2604 (52%) | 36 (55%) | 5565 (58%) |
| altitude jumps during the glide | 12 (1%) | 115 (1%) | 254 (5%) | 0 (0%) | 405 (4%) |
| did not reach goal | 328 (23%) | 2005 (17%) | 864 (17%) | 12 (18%) | 1099 (11%) |
| glide lost under 100 m | 15 (1%) | 76 (1%) | 28 (1%) | 3 (5%) | 47 (0%) |
| glide ratio implausible | 11 (1%) | 62 (1%) | 45 (1%) | 0 (0%) | 85 (1%) |
| glide speed implausible | 39 (3%) | 253 (2%) | 179 (4%) | 2 (3%) | 236 (2%) |
| glide under 3 km | 325 (22%) | 2668 (23%) | 1000 (20%) | 13 (20%) | 2085 (22%) |
| no altitude track | 4 (0%) | 21 (0%) | 30 (1%) | 0 (0%) | 37 (0%) |
| no climb before goal in the track | 0 (0%) | 1 (0%) | 6 (0%) | 0 (0%) | 5 (0%) |

## Raw, by class (pilots with a glide)

| Class | Glides | Median length km | Median height lost m | Median glide ratio | Median speed km/h | Speed ratio | Glide ratio ratio | Final stretch speed ratio |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B | 714 | 7.6 | 680 | 10.7 | 39.3 | 0.911 | 0.979 | 0.881 |
| C | 6473 | 8.1 | 722 | 11.2 | 46.2 | 0.992 | 0.996 | 0.992 |
| D two-liner | 2604 | 8.3 | 687 | 11.6 | 49.2 | 1.000 | 0.995 | 0.992 |
| D three-liner | 36 | 8.1 | 534 | 12.8 | 40.5 | 0.938 | 1.139 | 0.887 |
| CCC | 5565 | 8.0 | 670 | 11.9 | 51.8 | 1.018 | 1.010 | 1.036 |

## Same pilot on each wing

Pilot fixed effects with a yearly trend, as in the speed report: each pilot is compared only with themselves, from pilots seen on more than one class. With a 95% interval. The first row is the on-course speed (30% to 80%) from `speed_model.py`, for comparison.

| Measure | B vs D two-liner | C vs D two-liner | CCC vs D two-liner | CCC vs C | Pilot-tasks, pilots |
| --- | --- | --- | --- | --- | --- |
| On-course speed, 30% to 80% (speed report) | -1.3% (-4.6% to +2.1%) | +4.1% (+2.7% to +5.5%) | +0.9% (-0.5% to +2.3%) | -3.1% (-4.5% to -1.6%) | 10824, 549 |
| Final glide speed | -3.0% (-6.7% to +0.8%) | +2.1% (+0.5% to +3.7%) | +0.1% (-1.6% to +1.8%) | -1.9% (-3.6% to -0.2%) | 5544, 460 |
| Final glide ratio | +2.3% (-2.7% to +7.6%) | +1.6% (-1.1% to +4.4%) | +0.7% (-1.9% to +3.4%) | -0.9% (-3.5% to +1.7%) | 5544, 460 |
| Final glide length (how far out it starts) | -4.6% (-12.6% to +4.2%) | +0.4% (-3.5% to +4.5%) | +1.2% (-2.9% to +5.4%) | +0.8% (-3.3% to +5.0%) | 5544, 460 |
| Height used on the final glide | -7.3% (-14.6% to +0.6%) | -0.7% (-4.3% to +3.1%) | -0.2% (-4.2% to +4.0%) | +0.4% (-3.7% to +4.8%) | 5544, 460 |
| Final stretch speed, 80% to goal, thermals included | +2.8% (-6.4% to +13.0%) | +6.6% (+3.5% to +9.8%) | +4.0% (+0.7% to +7.5%) | -2.4% (-6.0% to +1.3%) | 8490, 505 |
| Final stretch speed, pilots with a measured glide only | +1.5% (-8.9% to +13.0%) | +7.6% (+3.9% to +11.4%) | +6.9% (+2.6% to +11.4%) | -0.6% (-5.2% to +4.1%) | 5552, 460 |
| Final glide ratio at the same glide speed | +1.2% (-3.8% to +6.4%) | +2.4% (-0.3% to +5.2%) | +0.7% (-1.8% to +3.3%) | -1.6% (-4.1% to +0.9%) | 5544, 460 |

In the last row, within a pilot, 1% more glide speed goes with -0.38% glide ratio (-0.46 to -0.30): the trade along the polar, mixed with the air each glide was flown in.

## In seconds

The CCC effects above, on the median final glide (10.3 min) and the median final stretch from 80% to goal (32.5 min) of a pilot on two-liner D:

- Final glide: CCC saves 1 s (-10 to 11).
- Final stretch: CCC saves 75 s (13 to 136).

## How it is computed

```python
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
```
