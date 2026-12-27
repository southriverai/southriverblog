"""Incident rate per hour flown by glider class, raw and with pilot skill taken out.

Usage: poetry run python scripts/incident_model.py

Reads flights.csv and candidates.csv from ~/data/jaap-para/incidents/ (written by
incidents.py), writes incident_report.md beside them and one chart per candidate under
candidates/, so each can be checked by eye.

- Raw: candidates per 1,000 hours airborne per class, with an exact Poisson interval.
- Rate ratio against two-liner D, and for CCC also against C and two-liner D together:
  exact, from the split of the two sides' candidates given their hours (a binomial), and
  Mantel-Haenszel across CIVL ranking bands, so a class flown by better pilots is
  compared with pilots of the same band.
- Counted twice: likely incidents alone, and likely or possible (see grade() in
  incidents.py). Tracker artefacts are listed but not counted.

With few candidates the intervals are wide; the report says what size of difference the
hours could show at all.
"""

import csv
import gzip
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
from incidents import arrays, smooth  # noqa: E402
from paths import incidents_dir, tracks_alt_dir  # noqa: E402
from speed_model import BASE, GROUPS, group  # noqa: E402

RANK_BANDS = [(1, 300, "1 to 300"), (301, 1000, "301 to 1,000"),
              (1001, 3000, "1,001 to 3,000"), (3001, 10**9, "over 3,000 or unranked")]


def band(rank: str) -> str:
    r = int(rank) if rank and rank.isdigit() else 0
    if not 0 < r < 99999:
        return RANK_BANDS[-1][2]
    return next(label for lo, hi, label in RANK_BANDS if lo <= r <= hi)


def poisson_cdf(k: int, lam: float) -> float:
    term = total = math.exp(-lam)
    for i in range(1, k + 1):
        term *= lam / i
        total += term
    return total


def poisson_ci(k: int, conf: float = 0.95) -> tuple[float, float]:
    """Exact (Garwood) interval for a Poisson count."""
    a = (1 - conf) / 2

    def bisect(f, lo, hi):
        for _ in range(200):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if f(mid) else (lo, mid)
        return (lo + hi) / 2
    lower = 0.0 if k == 0 else bisect(lambda lam: 1 - poisson_cdf(k - 1, lam) < a, 0.0, 10.0 * k + 10)
    upper = bisect(lambda lam: poisson_cdf(k, lam) > a, 0.0, 10.0 * k + 20)
    return lower, upper


def binom_cdf(k: int, n: int, p: float) -> float:
    return sum(math.comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(k + 1))


def rate_ratio_exact(k1: int, h1: float, k0: int, h0: float, conf: float = 0.95):
    """Rate ratio (1 over 0) with an exact interval: given k1 + k0 events, k1 is
    binomial with p = RR h1 / (RR h1 + h0). None for the ratio when undefined."""
    n, a = k1 + k0, (1 - conf) / 2
    if n == 0:
        return None, 0.0, math.inf

    def bisect(f, lo, hi):
        for _ in range(200):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if f(mid) else (lo, mid)
        return (lo + hi) / 2
    p_lo = 0.0 if k1 == 0 else bisect(lambda p: 1 - binom_cdf(k1 - 1, n, p) < a, 0.0, 1.0)
    p_hi = 1.0 if k1 == n else bisect(lambda p: binom_cdf(k1, n, p) > a, 0.0, 1.0)

    def to_rr(p):
        return math.inf if p >= 1 else p / (1 - p) * h0 / h1
    rr = None if k0 == 0 else (k1 / h1) / (k0 / h0)
    return rr, to_rr(p_lo), to_rr(p_hi)


def mantel_haenszel(strata: list[tuple[int, float, int, float]]):
    """Mantel-Haenszel rate ratio across strata of (k1, h1, k0, h0), with the
    Greenland-Robins variance of its log. None when it is undefined."""
    num = sum(k1 * h0 / (h1 + h0) for k1, h1, k0, h0 in strata if h1 and h0)
    den = sum(k0 * h1 / (h1 + h0) for k1, h1, k0, h0 in strata if h1 and h0)
    if num == 0 or den == 0:
        return None, None, None
    rr = num / den
    var = sum((k1 + k0) * h1 * h0 / (h1 + h0) ** 2 for k1, h1, k0, h0 in strata if h1 and h0) / (num * den)
    se = math.sqrt(var)
    return rr, rr * math.exp(-1.96 * se), rr * math.exp(1.96 * se)


def fmt_rr(rr, lo, hi) -> str:
    if rr is None:
        if math.isinf(hi) and lo > 0:
            return f"none on two-liner D: at least {lo:.2f}"
        if lo == 0 and not math.isinf(hi):
            return f"none in this class: at most {hi:.2f}"
        return "not defined: no candidates on either side"
    return f"{rr:.2f} ({lo:.2f} to {'∞' if math.isinf(hi) else f'{hi:.2f}'})"


def plot_candidate(c: dict, out: Path) -> bool:
    """Altitude, vertical speed, ground speed and ground track around the candidate."""
    files = list((tracks_alt_dir() / c["event_slug"]).glob(f"{c['task_date']}-*.json.gz"))
    for f in files:
        tracks = json.loads(gzip.decompress(f.read_bytes()))
        if c["igc_name"] not in tracks:
            continue
        t, x, y, alt, _, _, _ = arrays(tracks[c["igc_name"]]["fixes"])
        dt = np.diff(t)
        dt[dt <= 0] = 1
        gs = smooth(np.hypot(np.diff(x), np.diff(y)) / dt * 3.6)
        vz = smooth(np.diff(alt) / dt)
        t0 = int(c["start_t"])
        sel = (t >= t0 - 240) & (t <= t0 + int(c["duration_s"]) + 90)
        fig, ax = plt.subplots(1, 4, figsize=(16, 3.6))
        rel = t - t0
        ax[0].plot(rel[sel], alt[sel])
        ax[0].set_title("Altitude (m)")
        ax[1].plot(rel[1:][sel[1:]], vz[sel[1:]])
        ax[1].axhline(-4, color="0.6", lw=0.8)
        ax[1].set_title("Vertical speed, 10 s (m/s)")
        ax[2].plot(rel[1:][sel[1:]], gs[sel[1:]])
        ax[2].set_title("Ground speed, 10 s (km/h)")
        drop = (t >= t0) & (t <= t0 + int(c["duration_s"]))
        ax[3].plot(x[sel] - x[drop][-1], y[sel] - y[drop][-1], color="0.6")
        ax[3].plot(x[drop] - x[drop][-1], y[drop] - y[drop][-1], color="C3")
        ax[3].set_aspect("equal")
        ax[3].set_title("Ground track (m), drop in red")
        for a in ax[:3]:
            a.axvspan(0, int(c["duration_s"]), color="C3", alpha=0.12)
            a.set_xlabel("s from start of drop")
        fig.suptitle(f"{c['event_slug']} {c['task_date']} · {c['glider_class']} "
                     f"{c['glider_model_key']} · {c['kind']}: {c['lost_m']} m in "
                     f"{c['duration_s']} s · {c['grade']}", fontsize=10)
        fig.tight_layout()
        fig.savefig(out, dpi=80)
        plt.close(fig)
        return True
    return False


# The two counts reported: likely incidents alone, and every candidate that is not a
# tracker artefact (see grade() in incidents.py).
TIERS = (("likely", {"likely"}), ("likely or possible", {"likely", "possible"}))


def main() -> int:
    src = incidents_dir()
    all_flights = list(csv.DictReader((src / "flights.csv").open(encoding="utf-8")))
    flights = [r for r in all_flights if not r["left_out"]]
    cands = list(csv.DictReader((src / "candidates.csv").open(encoding="utf-8")))
    if not flights:
        raise SystemExit(f"No flights in {src / 'flights.csv'}: run incidents.py first")
    for r in all_flights + cands:
        r["group"] = group(r)
    for r in flights:
        r["band"] = band(r["civl_ranking_at_fetch"])
        r["h"] = float(r["airborne_h"])
    groups = [g for g in GROUPS + sorted({r["group"] for r in flights} - set(GROUPS))]

    hours, n_flights, pilots = defaultdict(float), defaultdict(int), defaultdict(set)
    events = {t: defaultdict(int) for t, _ in TIERS}
    strata_h = defaultdict(float)
    strata_k = {t: defaultdict(int) for t, _ in TIERS}
    for r in flights:
        g = r["group"]
        hours[g] += r["h"]
        n_flights[g] += 1
        pilots[g].add(r["civl_id"])
        strata_h[(g, r["band"])] += r["h"]
        for t, grades in TIERS:
            hit = int(r["candidate"] in grades)
            events[t][g] += hit
            strata_k[t][(g, r["band"])] += hit

    total_h = sum(hours.values())
    n_grade = {g: sum(c["grade"] == g for c in cands) for g in ("likely", "possible", "artefact")}
    out = [f"# Incidents by glider class: {src.name}\n"]
    out.append(f"- Pilot-tasks: {len(flights):,}, {total_h:,.0f} hours airborne, "
               f"{len({r['event_slug'] for r in flights})} events, "
               f"{len({(r['event_slug'], r['task_date']) for r in flights})} tasks")
    out.append(f"- Candidates: {len(cands)}: {n_grade['likely']} likely incidents, "
               f"{n_grade['possible']} possible, {n_grade['artefact']} tracker artefacts (not counted)")
    out.append("- A candidate is a flight that ends in a long, fast descent straight to the "
               "ground. Likely: it starts with a sudden plunge, as a collapse or a spin does, "
               "and ends away from the field the other pilots land in. Possible: a steady "
               "descent, which may be big ears or a B-stall flown on purpose. See "
               "`scripts/incidents.py`; each candidate below links a chart to check by eye.\n")

    out.append("## Raw, by class\n")
    out.append("| Class | Pilot-tasks | Pilots | Hours | Likely | Per 1,000 hours (95% interval) "
               "| Likely or possible | Per 1,000 hours (95% interval) |")
    out.append("| --- | --- | --- | --- | --- | --- | --- | --- |")
    for g in groups:
        cells = []
        for t, _ in TIERS:
            k = events[t][g]
            lo, hi = poisson_ci(k)
            cells += [str(k), f"{1000 * k / hours[g]:.2f} ({1000 * lo / hours[g]:.2f} to "
                              f"{1000 * hi / hours[g]:.2f})"]
        out.append(f"| {g} | {n_flights[g]:,} | {len(pilots[g]):,} | {hours[g]:,.0f} | "
                   + " | ".join(cells) + " |")

    out.append("\n## Rate ratio against two-liner D\n")
    out.append("Exact: from how the candidates of the two classes split, given their hours. "
               "Same ranking band: Mantel-Haenszel across the CIVL ranking bands "
               f"({', '.join(label for _, _, label in RANK_BANDS)}), so each class is compared "
               "with two-liner D pilots of the same band. A ratio above 1 means more "
               "per hour than two-liner D. Where one side has none, the exact interval still "
               "bounds the ratio on one side.\n")
    for t, _ in TIERS:
        out.append(f"**{t.capitalize()}**\n")
        out.append("| Class | Raw, exact (95% interval) | Same ranking band (95% interval) |")
        out.append("| --- | --- | --- |")
        for g in GROUPS:
            if g == BASE or not hours[g]:
                continue
            exact = rate_ratio_exact(events[t][g], hours[g], events[t][BASE], hours[BASE])
            strata = [(strata_k[t][(g, b)], strata_h[(g, b)], strata_k[t][(BASE, b)],
                       strata_h[(BASE, b)]) for _, _, b in RANK_BANDS]
            mh = mantel_haenszel(strata)
            out.append(f"| {g} | {fmt_rr(*exact)} | "
                       f"{fmt_rr(*mh) if mh[0] is not None else 'not defined: none on one side'} |")
        out.append("")

    # Two-liner D has few hours, so CCC is also set against the two classes below it
    # taken together, which a CCC pilot would otherwise fly.
    pooled = ("C", BASE)
    out.append(f"**CCC against {' and '.join(pooled)} together**\n")
    out.append("| Count | CCC | " + " and ".join(pooled) + " | Raw, exact (95% interval) "
               "| Same ranking band (95% interval) |")
    out.append("| --- | --- | --- | --- | --- |")
    for t, _ in TIERS:
        k0 = sum(events[t][g] for g in pooled)
        h0 = sum(hours[g] for g in pooled)
        strata = [(strata_k[t][("CCC", b)], strata_h[("CCC", b)],
                   sum(strata_k[t][(g, b)] for g in pooled), sum(strata_h[(g, b)] for g in pooled))
                  for _, _, b in RANK_BANDS]
        mh = mantel_haenszel(strata)
        out.append(f"| {t} | {events[t]['CCC']} in {hours['CCC']:,.0f} h | {k0} in {h0:,.0f} h | "
                   f"{fmt_rr(*rate_ratio_exact(events[t]['CCC'], hours['CCC'], k0, h0))} | "
                   f"{fmt_rr(*mh) if mh[0] is not None else 'not defined: none on one side'} |")
    out.append("")

    out.append("## Hours by CIVL ranking band\n")
    shown = [g for g in GROUPS if hours[g]]
    out.append("| Band | " + " | ".join(f"{g} hours (likely, possible)" for g in shown) + " |")
    out.append("| --- | " + " | ".join("---" for _ in shown) + " |")
    for _, _, b in RANK_BANDS:
        out.append(f"| {b} | " + " | ".join(
            f"{strata_h[(g, b)]:,.0f} ({strata_k['likely'][(g, b)]}, "
            f"{strata_k['likely or possible'][(g, b)] - strata_k['likely'][(g, b)]})"
            for g in shown) + " |")

    out.append("\n## Tracks left out, by class\n")
    out.append("A track is left out when its altitude near the end of the flight cannot be "
               "read, it has no flight in it, or its flight is under ten minutes. If one class "
               "lost far more than another, the comparison would lean.\n")
    reasons = sorted({r["left_out"] for r in all_flights if r["left_out"]})
    out.append("| Class | Pilot-tasks | Left out | Share | " + " | ".join(reasons) + " |")
    out.append("| --- | --- | --- | --- | " + " | ".join("---" for _ in reasons) + " |")
    for g in groups:
        rows = [r for r in all_flights if r["group"] == g]
        gone = [r for r in rows if r["left_out"]]
        out.append(f"| {g} | {len(rows):,} | {len(gone):,} | {len(gone) / len(rows):.1%} | "
                   + " | ".join(str(sum(r["left_out"] == why for r in gone)) for why in reasons) + " |")

    # What the hours can show at all, at the overall rate of likely incidents.
    total_k = sum(events["likely"].values())
    if hours.get("CCC") and hours.get(BASE) and total_k:
        rate = total_k / total_h
        out.append("\n## What these hours can show\n")
        for rr in (1.5, 2, 3, 5):
            out.append(f"- If CCC had {rr}x the two-liner D rate, at the overall rate of likely "
                       f"incidents seen here CCC would show about {rate * rr * hours['CCC']:.1f} "
                       f"against {rate * hours[BASE]:.1f} on two-liner D.")
        out.append("\nWith fewer than about ten on each side, only a ratio of several times "
                   "could be told apart from chance.")

    out.append("\n## Candidates\n")
    figs = src / "candidates"
    figs.mkdir(exist_ok=True)
    for old in figs.glob("*.png"):
        old.unlink()
    out.append("| Event | Task | Class | Glider | Grade | Kind | Drop | Onset, mean sink (m/s) | "
               "Ground speed (km/h) | Others landed within 1 km | Chart |")
    out.append("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |")
    order = {"likely": 0, "possible": 1, "artefact": 2}
    for k, c in enumerate(sorted(cands, key=lambda c: (order[c["grade"]], c["task_date"],
                                                       c["event_slug"])), 1):
        png = figs / f"{k:03d}-{c['grade']}-{c['event_slug']}-{c['task_date']}.png"
        drawn = plot_candidate(c, png)
        grade = c["grade"] if c["grade"] != "artefact" else f"artefact: {c['artefact']}"
        out.append(f"| {c['event_slug']} | {c['task_date']} | {c['group']} | "
                   f"{c['glider_model_key']} | {grade} | {c['kind']} | "
                   f"{c['lost_m']} m in {c['duration_s']} s | {c['onset_vz']}, {c['mean_vz']} | "
                   f"{c['mean_gs']} | {c['landed_with']} | "
                   f"{f'candidates/{png.name}' if drawn else 'track not found'} |")

    report = src / "incident_report.md"
    report.write_text("\n".join(out) + "\n", encoding="utf-8")
    print("\n".join(out[:80]))
    print(f"\nWrote {report} and {len(cands)} charts in {figs}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
