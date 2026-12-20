"""Point clouds of on-course speed: every timed pilot-task, and pilots who flew both wings.

Usage: poetry run python scripts/speed_plots.py [track_speeds.csv]

With no argument it reads track_speeds.csv in ~/data/jaap-para/speeds/ (see paths.py).

Writes two PNGs to ~/data/jaap-para/figures/ (see paths.py):

- speed_cloud_by_rank.png: every timed pilot-task on two-liner D, CCC and C. Across is
  the pilot's CIVL ranking, up is their speed on that task relative to the task median.
  Lines are the median per class within ranking bins. The ranking is earned partly
  through the wing, so at equal ranking a D pilot is likely the better pilot: the gap
  between the lines understates CCC's advantage. The per-pilot skill from the model is
  not used here, because for pilots on one class it would line the classes up by
  construction.
- pilots_on_both.png: one point per pilot timed on both two-liner D and CCC, their
  average speed on D against their average on CCC. Above the diagonal means faster on
  CCC.
"""

import math
import statistics
import sys
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import figures_dir, speeds_dir  # noqa: E402
from speed_model import BASE, load  # noqa: E402

# Validated categorical slots 1 to 3 (blue, orange, aqua) and text inks.
SERIES = {"D two-liner": "#257de0", "CCC": "#f47230", "C": "#00b894"}
TEXT, TEXT_2, GRID = "#191919", "#666666", "#e6e6e6"


def style(ax):
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    for side in ("left", "bottom"):
        ax.spines[side].set_color(TEXT_2)
    ax.tick_params(colors=TEXT_2, labelsize=9)
    ax.grid(color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)


def cloud(rows, path: Path):
    fig, ax = plt.subplots(figsize=(9, 6), dpi=150)
    style(ax)
    edges = [10 ** (1 + 0.3 * i) for i in range(11)]  # 10 to 10,000, log-spaced
    for g, colour in SERIES.items():
        pts = [(r["rank"], r["ratio"]) for r in rows if r["group"] == g and r["ratio"] and r["rank"]]
        ax.scatter([p[0] for p in pts], [p[1] for p in pts], s=6, color=colour, alpha=0.18,
                   linewidths=0, label=f"{g} ({len(pts):,} pilot-tasks)")
        mids, meds = [], []
        for a, b in zip(edges, edges[1:]):
            ys = [y for x, y in pts if a <= x < b]
            if len(ys) >= 15:
                mids.append(math.sqrt(a * b))
                meds.append(statistics.median(ys))
        ax.plot(mids, meds, color=colour, linewidth=2.2)
        if mids:
            # Label at the weaker-pilot end, where the lines sit furthest apart.
            ax.annotate(g, (mids[-1], meds[-1]), xytext=(-6, 0), textcoords="offset points",
                        color=TEXT, fontsize=9, ha="right", va="center")
    ax.axhline(1.0, color=TEXT_2, linewidth=0.8, linestyle=(0, (3, 3)))
    ax.set_xscale("log")
    ax.set_xlim(30000, 8)  # better pilots to the right
    ax.set_ylim(0.55, 1.45)
    ax.set_xlabel("CIVL ranking (log scale, better to the right)", color=TEXT, fontsize=10)
    ax.set_ylabel("Speed on the task / task median", color=TEXT, fontsize=10)
    ax.set_title("Every timed pilot-task, by CIVL ranking and glider class\n"
                 "lines: median per class in each ranking bin", color=TEXT, fontsize=11,
                 loc="left")
    leg = ax.legend(loc="upper left", fontsize=9, frameon=False, markerscale=3)
    for h in leg.legend_handles:
        h.set_alpha(1)
    fig.tight_layout()
    fig.savefig(path)
    plt.close(fig)


def both(rows, path: Path) -> dict:
    per = defaultdict(lambda: defaultdict(list))
    for r in rows:
        if r["ratio"] and r["civl_id"] and r["group"] in (BASE, "CCC"):
            per[r["civl_id"]][r["group"]].append(r)
    pilots = []
    for pid, g in per.items():
        if g[BASE] and g["CCC"]:
            d, c = g[BASE], g["CCC"]
            up = min(r["task_date"] for r in d) < min(r["task_date"] for r in c)
            # Geometric means, as in speed_model's within-pilot comparison.
            pilots.append((math.exp(statistics.mean(math.log(r["ratio"]) for r in d)),
                           math.exp(statistics.mean(math.log(r["ratio"]) for r in c)),
                           len(d) + len(c), up))
    fig, ax = plt.subplots(figsize=(7, 7), dpi=150)
    style(ax)
    vals = [v for p in pilots for v in p[:2]]
    lo, hi = min(vals) - 0.03, max(vals) + 0.03
    ax.plot([lo, hi], [lo, hi], color=TEXT_2, linewidth=1, linestyle=(0, (3, 3)))
    ax.text(hi - 0.01, hi - 0.035, "same speed on both", color=TEXT_2, fontsize=8,
            ha="right", rotation=45, rotation_mode="anchor")
    for label, flag, colour in (("Moved up: D first, CCC later", True, SERIES[BASE]),
                                ("Moved down: CCC first, D later", False, SERIES["CCC"])):
        ps = [p for p in pilots if p[3] == flag]
        ax.scatter([p[0] for p in ps], [p[1] for p in ps], s=[20 + 6 * p[2] for p in ps],
                   color=colour, alpha=0.75, edgecolors="white", linewidths=1.5,
                   label=f"{label} ({len(ps)} pilots)")
    above = sum(p[1] > p[0] for p in pilots)
    ax.set_xlim(lo, hi)
    ax.set_ylim(lo, hi)
    ax.set_aspect("equal")
    ax.set_xlabel("Average speed ratio on two-liner D (geometric mean)", color=TEXT, fontsize=10)
    ax.set_ylabel("Average speed ratio on CCC (geometric mean)", color=TEXT, fontsize=10)
    ax.set_title(f"Pilots timed on both: {above} of {len(pilots)} faster on CCC\n"
                 "point size: number of timed tasks", color=TEXT, fontsize=11, loc="left")
    ax.legend(loc="upper left", fontsize=9, frameon=False)
    fig.tight_layout()
    fig.savefig(path)
    plt.close(fig)
    return {"pilots": len(pilots), "faster_on_ccc": above}


def main() -> int:
    if len(sys.argv) > 2:
        print(__doc__)
        return 2
    rows = load(Path(sys.argv[1]) if len(sys.argv) == 2 else speeds_dir() / "track_speeds.csv")
    out = figures_dir()
    out.mkdir(parents=True, exist_ok=True)
    cloud(rows, out / "speed_cloud_by_rank.png")
    summary = both(rows, out / "pilots_on_both.png")
    print(f"Wrote speed_cloud_by_rank.png and pilots_on_both.png to {out} "
          f"({summary['faster_on_ccc']} of {summary['pilots']} pilots faster on CCC)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
