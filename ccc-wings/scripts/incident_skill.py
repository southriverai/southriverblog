"""Skill-adjusted incident rates by glider class, by indirect standardisation.

Reads incidents/flights.csv (one row per pilot-task: class, hours airborne, and the
candidate grade, likely or possible or empty; written by incidents.py) and
speeds/track_speeds.csv. Rows incidents.py left out (no altitude, never airborne, under
10 minutes and so on) are not used; artefacts carry no grade and are not counted. As in
incident_model.py, every table is given twice: likely incidents alone, then likely and
possible together.

Too few incidents for a regression or for comparing each pilot with themselves, and some
classes have none, so the rates are standardised instead:

1. Every pilot-task is put in a skill stratum.
2. The candidate rate per hour of each stratum is taken over all classes together.
3. A class's expected count is the sum, over its strata, of its hours times that rate:
   what its pilots would show if their wing made no difference.
4. Observed over expected is the standardised incidence ratio (SIR), with an exact
   Poisson interval; times the overall rate it is the skill-adjusted rate per 1,000 h.
5. CCC against two-liner D: the ratio of their SIRs, exact from how the two classes'
   candidates split given their expected counts (a binomial).

Skill strata, each used in turn:
- CIVL ranking band, as in incident_report.md (the December 2026 ranking, not the one
  at the event, and earned partly with the wing).
- Speed skill: the pilot's own on-course speed with their wing's effect taken off, from
  the speed model (fit_pilot_effects), in quartiles over pilots, plus pilots never timed.
- Competition experience: how many tasks the pilot flew in the data.
- Ranking band and speed skill together.

Usage: poetry run python scripts/incident_skill.py
Writes incident_skill_report.md beside flights.csv in ~/data/jaap-para/incidents/.
"""

import csv
import math
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import data_root, speeds_dir  # noqa: E402
from speed_model import fit_pilot_effects, group, load  # noqa: E402

CLASSES = ["B", "C", "D two-liner", "D three-liner", "CCC"]
BASE = "D two-liner"
RANK_BANDS = [(1, 300, "1 to 300"), (301, 1000, "301 to 1,000"),
              (1001, 3000, "1,001 to 3,000"), (3001, 10**9, "over 3,000 or unranked")]
# The two counts reported, as in incident_model.py.
TIERS = (("likely", {"likely"}), ("likely or possible", {"likely", "possible"}))
EXPERIENCE_BANDS = [(1, 5, "1 to 5 tasks"), (6, 15, "6 to 15"), (16, 40, "16 to 40"),
                    (41, 10**9, "over 40")]


# ---------- exact Poisson and binomial intervals ----------

def poisson_cdf(k: int, lam: float) -> float:
    if lam <= 0:
        return 1.0
    term = total = math.exp(-lam)
    for i in range(1, k + 1):
        term *= lam / i
        total += term
    return min(total, 1.0)


def bisect(f, lo: float, hi: float) -> float:
    """Root of an increasing f between lo and hi."""
    for _ in range(200):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if f(mid) < 0 else (lo, mid)
    return (lo + hi) / 2


def poisson_ci(k: int, conf: float = 0.95) -> tuple[float, float]:
    """Exact (Garwood) interval for a Poisson mean, given k events."""
    a = (1 - conf) / 2
    hi_start = 10.0 * (k + 10)
    lower = 0.0 if k == 0 else bisect(lambda m: (1 - poisson_cdf(k - 1, m)) - a, 0.0, hi_start)
    upper = bisect(lambda m: a - poisson_cdf(k, m), 0.0, hi_start)
    return lower, upper


def binom_cdf(k: int, n: int, p: float) -> float:
    return sum(math.comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(k + 1))


def ratio_of_sirs(k1: int, e1: float, k0: int, e0: float, conf: float = 0.95):
    """SIR ratio of class 1 to class 0 with an exact interval: given n = k1 + k0, k1 is
    binomial with p = r e1 / (r e1 + e0). None stands for 0 or infinity at a bound."""
    n, a = k1 + k0, (1 - conf) / 2
    if n == 0:
        return None, None, None
    to_r = lambda p: p / (1 - p) * e0 / e1  # noqa: E731
    p_lo = 0.0 if k1 == 0 else bisect(lambda p: (1 - binom_cdf(k1 - 1, n, p)) - a, 0.0, 1.0)
    p_hi = 1.0 if k1 == n else bisect(lambda p: a - binom_cdf(k1, n, p), 0.0, 1.0)
    point = None if k0 == 0 else (k1 / e1) / (k0 / e0)
    return (point, to_r(p_lo) if p_lo > 0 else 0.0, to_r(p_hi) if p_hi < 1 else None)


# ---------- strata ----------

def rank_band(rank: str) -> str:
    r = int(rank) if rank and rank.isdigit() else 0
    if not 0 < r <= 99998:
        return RANK_BANDS[-1][2]
    return next(label for lo, hi, label in RANK_BANDS if lo <= r <= hi)


def experience_band(n: int) -> str:
    return next(label for lo, hi, label in EXPERIENCE_BANDS if lo <= n <= hi)


def speed_quartiles(skill: dict[str, float]) -> dict[str, str]:
    """Pilot -> speed skill quartile label, Q1 the slowest."""
    order = sorted(skill, key=skill.get)
    n = len(order)
    return {pid: f"speed Q{min(4, 1 + 4 * i // n)}" for i, pid in enumerate(order)}


def standardise(flights: list[dict], stratum) -> dict[str, dict]:
    """Per class: observed, expected, hours, SIR with interval and adjusted rate."""
    h_s, k_s = defaultdict(float), defaultdict(int)
    for f in flights:
        s = stratum(f)
        h_s[s] += f["h"]
        k_s[s] += f["k"]
    rate_s = {s: k_s[s] / h_s[s] for s in h_s if h_s[s] > 0}
    overall = sum(k_s.values()) / sum(h_s.values())
    out = {}
    for c in CLASSES:
        fs = [f for f in flights if f["class"] == c]
        hours = sum(f["h"] for f in fs)
        obs = sum(f["k"] for f in fs)
        exp = sum(f["h"] * rate_s.get(stratum(f), 0.0) for f in fs)
        lo, hi = poisson_ci(obs)
        sir = (obs / exp, lo / exp, hi / exp) if exp > 0 else (None, None, None)
        out[c] = {"hours": hours, "obs": obs, "exp": exp, "sir": sir,
                  "adj": tuple(None if v is None else v * overall * 1000 for v in sir),
                  "crude": obs / hours * 1000 if hours else None}
    return out


# ---------- report ----------

def fmt(v, digits=2) -> str:
    return "∞" if v is None else f"{v:.{digits}f}"


def table(res: dict[str, dict]) -> list[str]:
    lines = ["| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | "
             "Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |",
             "| --- | --- | --- | --- | --- | --- | --- |"]
    for c in CLASSES:
        r = res[c]
        s, a = r["sir"], r["adj"]
        lines.append(f"| {c} | {r['hours']:,.0f} | {r['obs']} | {r['exp']:.1f} | "
                     f"{fmt(s[0])} ({fmt(s[1])} to {fmt(s[2])}) | "
                     f"{fmt(a[0])} ({fmt(a[1])} to {fmt(a[2])}) | {fmt(r['crude'])} |")
    k1, e1, k0, e0 = res["CCC"]["obs"], res["CCC"]["exp"], res[BASE]["obs"], res[BASE]["exp"]
    p, lo, hi = ratio_of_sirs(k1, e1, k0, e0)
    if lo is None:
        lines.append("\nCCC against two-liner D: no candidates on either, no ratio.")
    else:
        point = "not defined (no two-liner D candidates)" if p is None else f"{p:.2f}"
        lines.append(f"\nCCC against two-liner D, skill-adjusted: {point}; 95% interval "
                     f"{fmt(lo)} to {fmt(hi)}.")
    return lines


def pilot_tasks(rows: list[dict], quartile: dict[str, str]) -> tuple[list[dict], dict]:
    """flights.csv rows -> pilot-tasks with class, hours, grade and strata, and the count
    of rows left out by reason. Rows incidents.py left out are dropped and counted."""
    tasks_per_pilot = defaultdict(int)
    for r in rows:
        if r["civl_id"] and not r["left_out"]:
            tasks_per_pilot[r["civl_id"]] += 1
    flights, skipped = [], defaultdict(int)
    for r in rows:
        if r["left_out"]:
            skipped[f"left out by incidents.py ({r['left_out']})"] += 1
            continue
        cls = group(r)
        if cls not in CLASSES:
            skipped[f"of class {cls}"] += 1
            continue
        if not r["airborne_h"]:
            raise ValueError(f"no hours airborne for {r['event_slug']} {r['task_date']} "
                             f"{r['civl_id']}, which incidents.py did not leave out")
        flights.append({
            "class": cls, "h": float(r["airborne_h"]), "grade": r["candidate"],
            "band": rank_band(r["civl_ranking_at_fetch"]),
            "speed": quartile.get(r["civl_id"], "never timed"),
            "exp": experience_band(tasks_per_pilot[r["civl_id"]]) if r["civl_id"] else "no CIVL ID",
        })
    return flights, skipped


def with_events(flights: list[dict], grades: set[str]) -> list[dict]:
    """The pilot-tasks with k = 1 where the candidate grade is one of grades."""
    return [{**f, "k": int(f["grade"] in grades)} for f in flights]


def main() -> int:
    flights_path = data_root() / "incidents" / "flights.csv"
    rows = list(csv.DictReader(flights_path.open(encoding="utf-8")))
    speed_rows = load(speeds_dir() / "track_speeds.csv")
    skill = fit_pilot_effects(speed_rows)["skill"]
    quartile = speed_quartiles(skill)

    flights, skipped = pilot_tasks(rows, quartile)
    hours = sum(f["h"] for f in flights)
    counts = {t: sum(f["grade"] in g for f in flights) for t, g in TIERS}
    out = ["# Skill-adjusted incident rates by glider class", "",
           f"- From `incidents/flights.csv` as read at this run: {len(rows):,} pilot-tasks; "
           f"{len(flights):,} used, {hours:,.0f} hours airborne. Candidates: "
           + "; ".join(f"{t} {k} ({k / hours * 1000:.2f} per 1,000 hours)"
                       for t, k in counts.items()) + ".",
           "- Left out: " + (", ".join(f"{n:,} {why}" for why, n in sorted(skipped.items()))
                             or "none") + ".",
           "- Candidates are flights ending in a long, fast descent to the ground, graded "
           "likely or possible by incidents.py, not confirmed incidents (see "
           "incident_report.md). Artefacts are not counted.",
           "- Method: indirect standardisation. Each skill stratum's candidate rate is taken "
           "over all classes; a class's expected count is what its own pilots, with their "
           "skill and hours, would show at those rates. SIR is observed over expected: above "
           "1 means more candidates than its pilots' skill predicts. The skill-adjusted rate "
           "is SIR times the overall rate. Exact Poisson intervals.", ""]
    for title, key, note in [
        ("CIVL ranking band", lambda f: f["band"],
         "The December 2026 ranking, earned partly with the wing."),
        ("Speed skill", lambda f: f["speed"],
         f"Quartiles over {len(quartile):,} pilots of their own on-course speed with the "
         "wing's effect taken off (speed model); pilots never timed form a fifth stratum."),
        ("Competition experience", lambda f: f["exp"],
         "Tasks flown in the data, 2023 to 2026: a proxy for current comp experience."),
        ("Ranking band and speed skill", lambda f: (f["band"], f["speed"]),
         "Both together, 20 strata; with so few candidates the expected counts get noisy."),
    ]:
        out += [f"## Adjusted for {title.lower()}", "", note, ""]
        for tier, grades in TIERS:
            out += [f"### Counting {tier}", ""]
            out += table(standardise(with_events(flights, grades), key))
            out.append("")

    # Candidates per stratum, to show where the skill signal is.
    out += ["## Candidate rate by stratum, all classes", "",
            "| Stratum | Hours | " + " | ".join(f"{t.capitalize()} | Per 1,000 h" for t, _ in TIERS)
            + " |", "| --- | --- |" + " --- | --- |" * len(TIERS)]
    for key in ("band", "speed", "exp"):
        h = defaultdict(float)
        k = {t: defaultdict(int) for t, _ in TIERS}
        for f in flights:
            h[f[key]] += f["h"]
            for t, grades in TIERS:
                k[t][f[key]] += f["grade"] in grades
        for st in sorted(h, key=str):
            out.append(f"| {st} | {h[st]:,.0f} | " + " | ".join(
                f"{k[t][st]} | {k[t][st] / h[st] * 1000:.2f}" for t, _ in TIERS) + " |")

    path = flights_path.with_name("incident_skill_report.md")
    path.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{len(flights):,} pilot-tasks, candidates "
          + ", ".join(f"{t} {k}" for t, k in counts.items()) + f". Wrote {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
