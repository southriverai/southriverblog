"""Build the glider class lookup and first raw statistics from registration CSVs.

Usage: poetry run python scripts/raw_stats.py [registration CSVs]

With no arguments it reads every airtribune_registrations_*_cat2.csv in
~/data/jaap-para/registrations/ (see paths.py). Writes glider_classes.csv and a
markdown report beside the input files. With
several files (one per season) the report covers them together, season by season.

Pilots type their glider and its class themselves, so both are noisy. Model names are
normalised (case, spaces, hyphens, a "TBC" prefix, the maker's name repeated), and an
entry takes its model's majority class when enough entries agree on it. The report
counts every entry whose own label was overridden.
"""

import csv
import re
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import lines_file, registrations_dir  # noqa: E402

CLASSES = ["A", "B", "C", "D", "CCC"]
RANK_BANDS = [(1, 300, "top 300"), (301, 1500, "301-1500"), (1501, 99998, "1501+")]
UNRANKED_SENTINEL = 99999  # Airtribune's value for a pilot with no CIVL ranking
MAJORITY_MIN_ENTRIES = 3
MAJORITY_MIN_SHARE = 0.6
# Spellings of one maker that normalising alone does not join.
MAKER_ALIASES = {"ozon": "ozone", "nuviuk": "niviuk", "tripleseven": "777"}
MAKER_SUFFIXES = ("paragliders", "gliders", "international")
# Spellings of one model that normalising alone does not join.
ALIASES = {
    ("ozone", "zenoll"): "zeno2",
    ("ozone", "zeno1"): "zeno",
    ("ozone", "zeo2gt"): "zeolite2gt",
    ("ozone", "zeolitegt2"): "zeolite2gt",
    ("ozone", "zeolight2gt"): "zeolite2gt",
    ("ozone", "zeolight2"): "zeolite2",
    ("flow", "xcr2"): "xcracer2",
    ("advance", "uls"): "omegauls",
    ("niviuk", "xone"): "icepeakxone",
    ("niviuk", "x1"): "icepeakxone",
    ("niviuk", "icepeakx1"): "icepeakxone",
    ("niviuk", "iceapeakxone"): "icepeakxone",
    ("gin", "boom12"): "boomerang12",
    ("gin", "b12"): "boomerang12",
    ("gin", "boom13"): "boomerang13",
    ("ozone", "e3"): "enzo3",
    ("ozone", "zenoii"): "zeno2",
}


def norm_class(label: str) -> str:
    """Map a free-text certification to A, B, C, D, CCC, or '' when unclear."""
    s = label.upper().replace("LTF", "EN").strip()
    if not s:
        return ""
    if "CCC" in s or "COMP" in s:
        return "CCC"
    m = re.search(r"\b(?:EN)?[\s-]*([ABCD])\b", s)
    return m.group(1) if m else ""


def compact(s: str) -> str:
    s = re.sub(r"\btbc\b", "", s.lower())
    return re.sub(r"[^a-z0-9]", "", s)


def model_key(row: dict) -> tuple[str, str]:
    man = compact(row["glider_manufacturer"])
    for suffix in MAKER_SUFFIXES:
        if man.endswith(suffix) and len(man) > len(suffix):
            man = man[: -len(suffix)]
    man = MAKER_ALIASES.get(man, man)
    model = compact(row["glider_model"])
    if man and model.startswith(man) and len(model) > len(man):
        model = model[len(man):]
    return man, ALIASES.get((man, model), model)


def rank_of(value: str) -> int | None:
    if not value:
        return None
    r = int(value)
    return None if r <= 0 or r >= UNRANKED_SENTINEL else r


def band(rank: int | None) -> str:
    if rank is None:
        return "unranked"
    return next(name for lo, hi, name in RANK_BANDS if lo <= rank <= hi)


def pct(n: int, total: int) -> str:
    return f"{100 * n / total:.0f}%" if total else "n/a"


def build_lookup(rows: list[dict]) -> dict:
    """Per model key: display name, majority class, agreement and label counts."""
    labels, names = defaultdict(Counter), defaultdict(Counter)
    for r in rows:
        if not r["glider_model"]:
            continue
        k = model_key(r)
        labels[k][r["label_cls"] or "?"] += 1
        names[k][(r["glider_manufacturer"].strip(), r["glider_model"].strip())] += 1
    lookup = {}
    for k, c in labels.items():
        known = Counter({cls: n for cls, n in c.items() if cls != "?"})
        cls, n = known.most_common(1)[0] if known else ("", 0)
        total_known = sum(known.values())
        share = n / total_known if total_known else 0.0
        man, model = names[k].most_common(1)[0][0]
        lookup[k] = {
            "manufacturer": man, "model": model, "class": cls,
            "entries": sum(c.values()), "agreement": share,
            "trusted": total_known >= MAJORITY_MIN_ENTRIES and share >= MAJORITY_MIN_SHARE,
            "labels": " ".join(f"{x}:{v}" for x, v in c.most_common()),
        }
    return lookup


def main() -> int:
    srcs = (sorted(Path(a) for a in sys.argv[1:]) or
            sorted(registrations_dir().glob("airtribune_registrations_*_cat2.csv")))
    if not srcs:
        print(f"No registration CSVs given or found in {registrations_dir()}\n\n{__doc__}")
        return 2
    rows = [r for src in srcs for r in csv.DictReader(src.open(encoding="utf-8"))]
    seasons = sorted({r["start_date"][:4] for r in rows})
    for r in rows:
        r["season"] = r["start_date"][:4]
        r["label_cls"] = norm_class(r["glider_certification"])
        r["rank"] = rank_of(r["civl_ranking_at_fetch"])

    lookup = build_lookup(rows)
    lookup_path = srcs[0].parent / "glider_classes.csv"
    with lookup_path.open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["manufacturer", "model", "model_key", "class", "entries",
                    "agreement", "trusted", "label_counts"])
        for k, v in sorted(lookup.items(), key=lambda kv: (kv[1]["manufacturer"].lower(), kv[0])):
            w.writerow([v["manufacturer"], v["model"], "/".join(k), v["class"], v["entries"],
                        f"{v['agreement']:.2f}", v["trusted"], v["labels"]])

    # Line count per model, hand-kept in reference/glider_lines.csv in the data folder, with a source per row.
    lines = {}
    for lr in csv.DictReader(lines_file().open(encoding="utf-8")):
        lines[tuple(lr["model_key"].split("/", 1))] = lr["lines"]

    overridden, filled = Counter(), 0
    for r in rows:
        r["cls"] = r["label_cls"]
        info = lookup.get(model_key(r)) if r["glider_model"] else None
        if info and info["trusted"] and info["class"] != r["label_cls"]:
            if r["label_cls"]:
                overridden[(r["label_cls"], info["class"])] += 1
            else:
                filled += 1
            r["cls"] = info["class"]

    for r in rows:
        r["lines"] = lines.get(model_key(r), "") if r["glider_model"] else ""
    entries = [r for r in rows if r["status"] != "wind_dummy"]
    total = len(entries)
    by_cls = defaultdict(list)
    for r in entries:
        by_cls[r["cls"] or "unknown"].append(r)

    out = [f"# Raw statistics: {', '.join(src.name for src in srcs)}\n"]
    out.append(f"- Seasons: {', '.join(seasons)}")
    out.append(f"- Events with a pilot list: {len({r['event_slug'] for r in rows})}")
    out.append(f"- Registrations: {len(rows)}; pilots after removing wind dummies: {total}")
    out.append(f"- Unique pilots by CIVL ID: {len({r['civl_id'] for r in entries if r['civl_id']})}; "
               f"entries with no CIVL ID: {sum(1 for r in entries if not r['civl_id'])}")
    out.append(f"- Distinct glider models after normalising: {len(lookup)}")
    out.append(f"- Entries whose own class label was replaced by their model's majority class: "
               f"{sum(overridden.values())} "
               f"({', '.join(f'{a} to {b}: {n}' for (a, b), n in overridden.most_common())})")
    out.append(f"- Entries with no label, given their model's class: {filled}")
    out.append(f"- Entries whose class is still unknown: {len(by_cls.get('unknown', []))}")
    out.append("- CIVL ranking is the ranking when the page was fetched (December 2026), "
               "not at the event.\n")

    out.append("## Entries by class\n")
    out.append("| Class | Entries | Share | Unique pilots | Ranked | Median rank | Middle half of ranks |")
    out.append("| --- | --- | --- | --- | --- | --- | --- |")
    for cls in CLASSES + ["unknown"]:
        rs = by_cls.get(cls, [])
        ranks = sorted(r["rank"] for r in rs if r["rank"] is not None)
        q = statistics.quantiles(ranks, n=4) if len(ranks) >= 4 else []
        out.append(f"| {cls} | {len(rs)} | {pct(len(rs), total)} | "
                   f"{len({r['civl_id'] for r in rs if r['civl_id']})} | {len(ranks)} | "
                   f"{statistics.median(ranks):.0f} | " if ranks else
                   f"| {cls} | {len(rs)} | {pct(len(rs), total)} | 0 | 0 | n/a | ")
        out[-1] += f"{q[0]:.0f} to {q[2]:.0f} |" if q else "n/a |"

    if len(seasons) > 1:
        out.append("\n## Season by season\n")
        out.append("| Season | Events | Entries | " + " | ".join(CLASSES) +
                   " | Median rank D | Median rank CCC |")
        out.append("| --- | --- | --- | " + " | ".join("---" for _ in CLASSES) + " | --- | --- |")
        for season in seasons:
            rs = [r for r in entries if r["season"] == season]
            c = Counter(r["cls"] for r in rs)
            med = {}
            for cls in ("D", "CCC"):
                ranks = [r["rank"] for r in rs if r["cls"] == cls and r["rank"] is not None]
                med[cls] = f"{statistics.median(ranks):.0f}" if ranks else "n/a"
            out.append(f"| {season} | {len({r['event_slug'] for r in rs})} | {len(rs)} | " +
                       " | ".join(pct(c[k], len(rs)) for k in CLASSES) +
                       f" | {med['D']} | {med['CCC']} |")

    # EN-D split by line count: modern two-liners may sit much closer to CCC.
    d_rows = by_cls.get("D", [])
    out.append("\n## EN-D by line count\n")
    out.append(f"Line counts come from `{lines_file().name}`, kept by hand with a source per "
               "model.\n")
    out.append("| EN-D | Entries | Share of D | Pilots | Median rank | Middle half of ranks |")
    out.append("| --- | --- | --- | --- | --- | --- |")
    for label, val in (("two-liner", "2"), ("three-liner", "3"), ("line count unknown", "")):
        rs = [r for r in d_rows if r["lines"] == val]
        ranks = sorted(r["rank"] for r in rs if r["rank"] is not None)
        q = statistics.quantiles(ranks, n=4) if len(ranks) >= 4 else []
        out.append(f"| {label} | {len(rs)} | {pct(len(rs), len(d_rows))} | "
                   f"{len({r['civl_id'] for r in rs if r['civl_id']})} | "
                   f"{f'{statistics.median(ranks):.0f}' if ranks else 'n/a'} | "
                   f"{f'{q[0]:.0f} to {q[2]:.0f}' if q else 'n/a'} |")
    if len(seasons) > 1:
        out.append("\n| Season | D entries | Two-liner | Three-liner | Unknown |")
        out.append("| --- | --- | --- | --- | --- |")
        for season in seasons:
            rs = [r for r in d_rows if r["season"] == season]
            c = Counter(r["lines"] for r in rs)
            out.append(f"| {season} | {len(rs)} | {pct(c['2'], len(rs))} | "
                       f"{pct(c['3'], len(rs))} | {pct(c[''], len(rs))} |")
    unknown = Counter(" ".join(model_key(r)).strip() or "model not given"
                      for r in d_rows if not r["lines"])
    out.append("\nMost common EN-D models with no line count yet: " + ", ".join(
        f"{m} ({n})" for m, n in unknown.most_common(8)) + "\n")

    # Pilots seen on more than one class: each is their own control in part 2.
    by_pilot = defaultdict(list)
    for r in entries:
        if r["civl_id"] and r["cls"]:
            by_pilot[r["civl_id"]].append(r)
    out.append("\n## Pilots who flew more than one class\n")
    out.append("Each such pilot can be compared with themselves, which removes skill "
               "better than the CIVL ranking can.\n")
    out.append("| Classes | Pilots | Moved up (first entry on the lower class) | "
               "Moved down | Both in one season |")
    out.append("| --- | --- | --- | --- | --- |")
    for lo, hi in (("C", "D"), ("D", "CCC"), ("C", "CCC")):
        up = down = same = 0
        for rs in by_pilot.values():
            lo_rs = [r for r in rs if r["cls"] == lo]
            hi_rs = [r for r in rs if r["cls"] == hi]
            if not lo_rs or not hi_rs:
                continue
            first_lo = min(r["start_date"] for r in lo_rs)
            first_hi = min(r["start_date"] for r in hi_rs)
            if {r["season"] for r in lo_rs} & {r["season"] for r in hi_rs}:
                same += 1
            if first_lo < first_hi:
                up += 1
            elif first_hi < first_lo:
                down += 1
        n = up + down + sum(
            1 for rs in by_pilot.values()
            if any(r["cls"] == lo for r in rs) and any(r["cls"] == hi for r in rs)
            and min(r["start_date"] for r in rs if r["cls"] == lo)
            == min(r["start_date"] for r in rs if r["cls"] == hi))
        out.append(f"| {lo} and {hi} | {n} | {up} | {down} | {same} |")

    out.append("\n## Class share by CIVL ranking band\n")
    bands = [name for _, _, name in RANK_BANDS] + ["unranked"]
    out.append("| Band | Entries | " + " | ".join(CLASSES) + " | unknown |")
    out.append("| --- | --- | " + " | ".join("---" for _ in CLASSES) + " | --- |")
    for b in bands:
        rs = [r for r in entries if band(r["rank"]) == b]
        c = Counter(r["cls"] or "unknown" for r in rs)
        out.append(f"| {b} | {len(rs)} | " +
                   " | ".join(pct(c[k], len(rs)) for k in CLASSES + ["unknown"]) + " |")

    out.append("\n## Most flown models, D and CCC\n")
    for cls in ["D", "CCC"]:
        c = Counter(model_key(r) for r in by_cls.get(cls, []))
        out.append(f"**{cls}:** " + ", ".join(
            f"{lookup[k]['manufacturer']} {lookup[k]['model']} ({n})" for k, n in c.most_common(12)) + "\n")

    out.append("## Entries per event\n")
    out.append("| Event | Start | Country | Pilots | D | CCC |")
    out.append("| --- | --- | --- | --- | --- | --- |")
    ev = defaultdict(list)
    for r in entries:
        ev[(r["start_date"], r["event_slug"], r["country"])].append(r)
    for (start, slug, country), rs in sorted(ev.items()):
        c = Counter(r["cls"] for r in rs)
        out.append(f"| {slug} | {start} | {country} | {len(rs)} | {c['D']} | {c['CCC']} |")

    name = (srcs[0].stem.replace("registrations", "stats") if len(srcs) == 1 else
            f"airtribune_stats_{seasons[0]}-{seasons[-1]}_cat2")
    report = srcs[0].with_name(name + ".md")
    report.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"Wrote {lookup_path.name} ({len(lookup)} models) and {report.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
