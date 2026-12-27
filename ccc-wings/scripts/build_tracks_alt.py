"""Parse the kept raw archives into compact tracks with altitude, for incident detection.

Reads ~/data/jaap-para/igc/ (written by fetch_igc.py); needs no network. For every
pilot it keeps both altitudes from each IGC B record, one fix every SAMPLE_S seconds,
the glider named in the header, and the ground elevation where the file carries
Airtribune's GND extension field. The raw archives stay as they are, so this can be
rerun with other choices at any time.

Usage:
  poetry run python scripts/build_tracks_alt.py            # archives not yet parsed
  poetry run python scripts/build_tracks_alt.py --rebuild  # all of them

Output: ~/data/jaap-para/tracks_alt/<event slug>/<task date>-<archive id>.json.gz, a
gzipped JSON object: pilot name -> {"glider": header glider type, "file": member name,
"fixes": [[seconds after midnight UTC, lat, lon, GNSS altitude m, pressure altitude m,
ground elevation m]]}. A value the file does not have is null. No tracks gives {}.
"""

import argparse
import gzip
import json
import sys
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from archives import FORMATS, igc_files, pilot_name  # noqa: E402
from paths import igc_dir, tracks_alt_dir  # noqa: E402

SAMPLE_S = 2
WORKERS = 6


def extensions(line: str) -> dict[str, tuple[int, int]]:
    """Field code -> (start, end) slice of a B record, from an IGC I record."""
    out = {}
    try:
        for k in range(int(line[1:3])):
            spec = line[3 + 7 * k:10 + 7 * k]
            out[spec[4:7]] = (int(spec[0:2]) - 1, int(spec[2:4]))
    except ValueError:
        pass
    return out


def parse_igc_alt(text: str) -> tuple[str, str, list[list]]:
    """(pilot name, glider type, fixes) sampled every SAMPLE_S seconds."""
    pilot, glider, fixes, last_t, day, ext = "", "", [], -10**9, 0, {}
    for line in text.splitlines():
        if line.startswith("HFPLT"):
            pilot = line.split(":", 1)[-1].strip()
        elif line.startswith(("HFGTY", "HPGTY")):
            glider = line.split(":", 1)[-1].strip()
        elif line.startswith("I"):
            ext = extensions(line)
        elif line.startswith("B") and len(line) >= 35 and line[24] in "AV":
            try:
                t = int(line[1:3]) * 3600 + int(line[3:5]) * 60 + int(line[5:7])
                lat = int(line[7:9]) + int(line[9:14]) / 60000
                lon = int(line[15:18]) + int(line[18:23]) / 60000
                p_alt = int(line[25:30])
                g_alt = int(line[30:35])
            except ValueError:
                continue
            gnd = None
            if "GND" in ext:
                a, b = ext["GND"]
                try:
                    gnd = int(line[a:b]) if len(line) >= b else None
                except ValueError:
                    gnd = None
            if line[14] == "S":
                lat = -lat
            if line[23] == "W":
                lon = -lon
            if lat == 0 and lon == 0:
                continue
            if fixes and t + day < fixes[-1][0] - 6 * 3600:
                day += 86400  # track crosses midnight UTC
            t += day
            if t - last_t >= SAMPLE_S:
                fixes.append([t, round(lat, 5), round(lon, 5), g_alt or None, p_alt or None, gnd])
                last_t = t
    return pilot, glider, fixes


def out_path(raw: Path) -> Path:
    return tracks_alt_dir() / raw.parent.name / f"{raw.stem}.json.gz"


def build(raw: Path) -> int:
    """Parse one kept archive. Returns the number of pilot tracks written."""
    tracks = {}
    for member, data in igc_files(raw):
        name, glider, fixes = parse_igc_alt(data.decode("latin-1"))
        name = pilot_name(name, member)
        if fixes and (name not in tracks or len(fixes) > len(tracks[name]["fixes"])):
            tracks[name] = {"glider": glider, "file": member, "fixes": fixes}
    path = out_path(raw)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".part")
    tmp.write_bytes(gzip.compress(json.dumps(tracks).encode()))
    tmp.replace(path)
    return len(tracks)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--rebuild", action="store_true", help="parse every archive again")
    args = ap.parse_args()
    raws = sorted(p for ext in FORMATS.values() for p in igc_dir().glob(f"*/*{ext}"))
    if not raws:
        raise SystemExit(f"No archives in {igc_dir()}: run fetch_igc.py first")
    todo = [r for r in raws if args.rebuild or not out_path(r).exists()
            or out_path(r).stat().st_mtime < r.stat().st_mtime]
    print(f"Archives: {len(raws)}; parsing {len(todo)} with {WORKERS} workers", flush=True)
    failed, tracks = [], 0
    with ProcessPoolExecutor(WORKERS) as pool:
        futures = {pool.submit(build, r): r for r in todo}
        for k, fut in enumerate(as_completed(futures), 1):
            r = futures[fut]
            try:
                n = fut.result()
                tracks += n
                if k % 25 == 0 or k == len(todo):
                    print(f"[{k}/{len(todo)}] {r.parent.name} {r.stem[:10]}: {n} tracks", flush=True)
            except Exception as exc:  # report, never drop silently
                failed.append((r, str(exc)))
                print(f"[{k}/{len(todo)}] {r}: FAILED {exc}", flush=True)
    print(f"Parsed {len(todo) - len(failed)} archives, {tracks} pilot tracks, into "
          f"{tracks_alt_dir()}; failed {len(failed)}")
    for r, why in failed:
        print("  failed:", r, why)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
