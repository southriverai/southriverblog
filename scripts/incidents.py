"""Hours flown and incident candidates per pilot-task, from the tracks with altitude.

Part 3 of the plan: how often each glider class ends a flight in an incident, per hour
flown. No incident reports are used. A reserve throw, a spin or a collapse that is not
recovered ends the same way in a track: the pilot stops flying forward and drops
straight to the ground. That is what this looks for.

An incident candidate is a flight whose last descent ends on the ground after a stretch
of at least DROP_MIN_S seconds sinking at DROP_VZ m/s or faster (10 s averages), losing
at least DROP_MIN_M metres, that is one of two kinds:

- reserve: ground speed under RESERVE_MAX_GS km/h on average. The pilot has stopped
  flying forward and drifts down with the wind, as under a reserve or in a stalled or
  spinning wing.
- fast drop: sinking at FAST_VZ m/s or faster at some point, whatever the ground speed.
  A spiral that goes into the ground, or an autorotation after a collapse.

and in either case
- the stretch ends within END_GAP_S seconds and END_HEIGHT_M metres of where the track
  comes to rest, so a pilot who spirals or B-stalls down high up and then lands normally
  does not match,
- and it holds no altitude jump faster than GLITCH_MS m/s between two fixes, which a
  falling paraglider does not reach but a GNSS altitude glitch does.

A steep circling approach to a landing field (about 5 m/s down at 50 km/h, as some
pilots on fast wings fly into goal) is neither kind. Over the last 30 s before coming to
rest no normal landing seen in the tracks sinks faster than about 3 m/s on average.
Turning is recorded but not used: under a reserve or in a spinning wing the GNSS
heading turns as much as in a spiral.

Only the end of a flight is read, so only there must the altitude be sound: over the
last FINAL_S seconds before the pilot stops moving. Most loggers record both pressure
and GNSS altitude. Pressure altitude is used when it has at most MAX_GLITCHES jumps
faster than GLITCH_MS m/s there, else GNSS altitude when that is clean. Trackers
without a barometer, common at some events, show GNSS altitude excursions of 50 to 120 m that last a few fixes; for a track with no clean altitude a
running median over DESPIKE_FIXES fixes removes them. A track still glitchy near the
end after that is left out of both the hours and the candidates,
so every class is measured on the same footing; flights.csv keeps it with the reason,
so the share left out can be compared between classes.

A reserve descent and a deliberate one (big ears or a B-stall in strong wind) look much
the same: 5 to 7 m/s down, drifting at 15 to 20 km/h. What sets an incident apart is how
it starts, with a plunge of ONSET_VZ m/s or faster as the wing collapses or spins, and
that it ends wherever the pilot came down rather than in the field the others land in.
grade() sorts candidates on those two points into likely and possible, and marks
tracker artefacts: a gap between fixes, or a gap the tracker filled with a straight
line, which reads as a steady descent.

Thresholds were set by looking at the tracks of the first 40 task archives and then at
every candidate of the full set; every candidate should still be checked by eye
(incident_model.py plots them).

Exposure is the time airborne, from takeoff to landing as flight_span finds them: some
trackers also record the drive to launch, walking, or the drive back. Hike-and-fly
events are left out, since their pilots walk as much as they fly.

Usage:
  poetry run python scripts/incidents.py            # every task cached in tracks_alt/
  poetry run python scripts/incidents.py --events bst2026

Writes ~/data/jaap-para/incidents/flights.csv (one row per matched pilot-task, counted
or left out with the reason, and its candidate grade) and candidates.csv (one row per
candidate). Run incident_model.py for the report.
"""

import argparse
import csv
import gzip
import json
import math
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import incidents_dir, lines_file, pages_dir, registrations_dir, tracks_alt_dir  # noqa: E402
from raw_stats import build_lookup, model_key, norm_class  # noqa: E402
from track_speeds import match, registrations  # noqa: E402

SMOOTH_FIXES = 5          # 10 s at the 2 s sampling of tracks_alt/
STILL_GS_KMH = 3          # standing still: under this ground speed (10 s average) ...
STILL_MIN_S = 60          # ... for at least this long splits a track into stretches
FLYING_GS_KMH = 12        # flying, not walking: faster than this over the ground ...
FLYING_VZ_MS = 1.5        # ... or climbing or sinking faster than this
DROP_VZ = -4.0
DROP_MIN_S = 16
GLITCH_MS = 30
MAX_GLITCHES = 2
DESPIKE_FIXES = 11        # running median over 22 s, for altitude with short excursions
FINAL_S = 900             # altitude must be clean over the last 15 minutes of flight
DROP_MIN_M = 60
RESERVE_MAX_GS = 25
FAST_VZ = -8.0
END_GAP_S = 30
END_HEIGHT_M = 40
MIN_FIXES = 150           # five minutes
MIN_FLIGHT_S = 600        # a flight shorter than this is not counted (not a task flight)
MAX_GAP_S = 8             # no gap between fixes longer than this around a candidate ...
GAP_LOOKBACK_S = 60       # ... from this long before its descent to the landing
FLAT_SHARE = 0.9          # altitude this straight is a gap filled in by the tracker
ONSET_LOOKBACK_S = 120    # how far before the descent to look for its onset
ONSET_VZ = -8.0           # a sudden onset: sinking this fast in the run-up or the descent
FIELD_KM = 1.0            # a landing field: at least FIELD_PILOTS other pilots of the task ...
FIELD_PILOTS = 10         # ... landed within FIELD_KM of the same point
WORKERS = 6


def glitches(t: np.ndarray, alt: np.ndarray) -> int:
    """Altitude jumps faster than GLITCH_MS m/s between two fixes."""
    dt = np.diff(t)
    dt[dt <= 0] = 1
    return int((np.abs(np.diff(alt)) / dt > GLITCH_MS).sum())


def despike(alt: np.ndarray) -> np.ndarray:
    """Running median over DESPIKE_FIXES fixes, ends padded with the edge values."""
    h = DESPIKE_FIXES // 2
    padded = np.concatenate([np.full(h, alt[0]), alt, np.full(h, alt[-1])])
    return np.median(np.lib.stride_tricks.sliding_window_view(padded, DESPIKE_FIXES), axis=1)


def flight_span(t: np.ndarray, gs: np.ndarray, alt: np.ndarray) -> tuple[int, int] | None:
    """(takeoff, landing) fix indices of the task flight, or None if there is none.

    Some trackers record the drive up to launch, a walk, or the drive back after landing.
    The track is split wherever the pilot stands still for STILL_MIN_S seconds or more;
    the flight is the stretch that reaches the highest altitude, since in a task the
    pilot climbs above launch and a car ride does not. Within it, takeoff and landing are
    the first and last fixes faster than walking (see FLYING_GS_KMH, FLYING_VZ_MS)."""
    still = gs < STILL_GS_KMH
    stops, i = [], 0
    while i < len(still):
        if still[i]:
            j = i
            while j + 1 < len(still) and still[j + 1]:
                j += 1
            if t[j + 1] - t[i] >= STILL_MIN_S:
                stops.append((i, j))
            i = j + 1
        else:
            i += 1
    bounds, start = [], 0
    for a, b in stops:
        if a > start:
            bounds.append((start, a))
        start = b + 1
    if start < len(gs):
        bounds.append((start, len(gs)))
    if not bounds:
        return None
    a, b = max(bounds, key=lambda ab: alt[ab[0]:ab[1] + 1].max())
    vz = smooth(np.diff(alt) / np.maximum(np.diff(t), 1))
    flying = np.flatnonzero((gs[a:b] > FLYING_GS_KMH) | (np.abs(vz[a:b]) > FLYING_VZ_MS)) + a
    return (int(flying[0]), int(flying[-1])) if len(flying) >= 2 else None


def arrays(fixes: list[list]) -> tuple[np.ndarray, ...] | None:
    """Time, local x/y in metres, altitude, which altitude it is, the number of altitude
    glitches over the last FINAL_S seconds of flight (the part the detector reads) and
    the flight's (takeoff, landing) fix indices, None when there is no flight. None
    altogether when neither altitude is recorded.

    Pressure altitude when it is clean there, else GNSS altitude when that is, else
    the source with fewer glitches after a running median (see despike)."""
    a = np.array([[f[0], f[1], f[2],
                   np.nan if f[3] is None else f[3],
                   np.nan if f[4] is None else f[4]] for f in fixes], float)
    t, lat, lon, gnss, baro = a.T
    k = 111_320.0
    x = lon * k * math.cos(math.radians(float(np.median(lat))))
    y = lat * k
    dt = np.diff(t)
    dt[dt <= 0] = 1
    gs = smooth(np.hypot(np.diff(x), np.diff(y)) / dt * 3.6)
    # A rough altitude, sound enough to pick the flight out of the track, from whichever
    # source is recorded; the altitude used for detection is chosen below.
    rough = next((despike(np.where(np.isfinite(v), v, np.interp(t, t[np.isfinite(v)], v[np.isfinite(v)])))
                  for v in (baro, gnss) if np.isfinite(v).mean() > 0.95), None)
    if rough is None:
        return None
    span = flight_span(t, gs, rough)
    if span is None:
        return t, x, y, rough, "none", 0, None
    final = (t >= t[span[1]] - FINAL_S) & (t <= t[span[1]] + 60)

    usable = []
    for name, alt in (("pressure", baro), ("gnss", gnss)):
        ok = np.isfinite(alt)
        if ok.mean() > 0.95 and np.nanstd(alt) > 5:
            alt = np.where(ok, alt, np.interp(t, t[ok], alt[ok]))
            usable.append((glitches(t[final], alt[final]), name, alt))
    if not usable:
        return None
    clean = [u for u in usable if u[0] <= MAX_GLITCHES]
    if clean:
        n, source, alt = clean[0]
    else:
        # Loggers without a barometer often show GNSS altitude excursions of 50 to 120 m
        # that last a few fixes. A running median removes those and leaves a sustained
        # descent as it was (a median keeps any monotone stretch unchanged).
        _, source, alt = min(usable, key=lambda u: u[0])
        alt = despike(alt)
        source += ", despiked"
        n = glitches(t[final], alt[final])
    span = flight_span(t, gs, alt) or span
    return t, x, y, alt, source, n, span


def smooth(v: np.ndarray) -> np.ndarray:
    return np.convolve(v, np.ones(SMOOTH_FIXES) / SMOOTH_FIXES, "same")


def analyse_flight(fixes: list[list]) -> dict:
    """Airborne time and the strongest incident candidate for one track.

    Returns {"usable": False, "why": ...} for a track that cannot be read."""
    if len(fixes) < MIN_FIXES:
        return {"usable": False, "why": "short track"}
    arr = arrays(fixes)
    if arr is None:
        return {"usable": False, "why": "no altitude"}
    t, x, y, alt, source, n_glitches, span = arr
    if span is None:
        return {"usable": False, "why": "never airborne"}
    if n_glitches > MAX_GLITCHES:
        return {"usable": False, "why": "altitude glitches near the end"}
    dt = np.diff(t)
    dt[dt <= 0] = 1
    gs = smooth(np.hypot(np.diff(x), np.diff(y)) / dt * 3.6)
    raw_vz = np.diff(alt) / dt
    vz = smooth(raw_vz)
    heading = np.degrees(np.arctan2(np.diff(x), np.diff(y)))
    takeoff, land = span
    if t[land] - t[takeoff] < MIN_FLIGHT_S:
        return {"usable": False, "why": "flight under 10 minutes"}
    out = {"usable": True, "alt_source": source, "airborne_h": (t[land] - t[takeoff]) / 3600,
           "takeoff_t": int(t[takeoff]), "landing_t": int(t[land]),
           "landing_lat": round(float(fixes[land][1]), 5),
           "landing_lon": round(float(fixes[land][2]), 5), "candidate": None}
    rest_alt = float(np.median(alt[land + 1:land + 16])) if land + 1 < len(alt) else float(alt[-1])

    # Stretches of fast sink; keep the one that ends nearest the ground.
    fast = vz <= DROP_VZ
    i = takeoff
    while i <= land:
        if not fast[i]:
            i += 1
            continue
        j = i
        while j + 1 <= land and fast[j + 1]:
            j += 1
        dur = t[j + 1] - t[i]
        lost = alt[i] - alt[j + 1]
        turn = np.abs((np.diff(heading[i:j + 1]) + 180) % 360 - 180).sum() if j > i else 0.0
        gap = t[land] - t[j + 1]
        height = alt[j + 1] - rest_alt
        cand = {"start_t": int(t[i]), "duration_s": int(dur), "lost_m": round(float(lost)),
                "mean_vz": round(float(vz[i:j + 1].mean()), 1),
                "min_vz": round(float(vz[i:j + 1].min()), 1),
                "mean_gs": round(float(gs[i:j + 1].mean()), 1),
                "turn_deg": round(float(turn)), "end_gap_s": int(gap),
                "end_height_m": round(float(height)),
                "alt_before_m": round(float(alt[i] - rest_alt))}
        jump = float(np.abs(raw_vz[max(i - 2, 0):j + 3]).max())
        kind = ("reserve" if cand["mean_gs"] < RESERVE_MAX_GS else
                "fast drop" if cand["min_vz"] <= FAST_VZ else "")
        # The onset: the fastest sink in the run-up to the descent. A collapse or a spin
        # shows as a plunge of 8 m/s or more; a descent without one may be deliberate
        # (big ears or a B-stall in strong wind), so it is marked for checking by eye.
        lb = max(int(np.searchsorted(t, t[i] - ONSET_LOOKBACK_S)), takeoff)
        cand = {"kind": kind, **cand, "onset_vz": round(float(vz[lb:j + 1].min()), 1)}
        if (kind and dur >= DROP_MIN_S and lost >= DROP_MIN_M and jump <= GLITCH_MS
                and gap <= END_GAP_S and height <= END_HEIGHT_M):
            # Two tracker artefacts look just like a steady descent: a gap between fixes,
            # and GNSS altitude the tracker filled in with a straight line (every step the
            # same to a metre, which real GNSS altitude, noisy by several metres, never
            # is). Either makes the candidate an artefact, kept with the reason. Pressure
            # altitude is exempt: a steady descent really does read that evenly on it.
            g0 = int(np.searchsorted(t, t[i] - GAP_LOOKBACK_S))
            flat = (float(np.mean(np.abs(np.diff(alt[i:j + 2], 2)) <= 1))
                    if j > i and source.startswith("gnss") else 0.0)
            cand["artefact"] = ("gap in the track" if np.diff(t[g0:land + 2]).max() > MAX_GAP_S
                                else "altitude filled in by the tracker" if flat >= FLAT_SHARE
                                else "")
            out["candidate"] = cand
        i = j + 1
    return out


def load_classes():
    reg_files = sorted(registrations_dir().glob("airtribune_registrations_*_cat2.csv"))
    if not reg_files:
        raise SystemExit(f"No registration CSVs in {registrations_dir()}: run collect_airtribune.py first")
    rows = [r for f in reg_files for r in csv.DictReader(f.open(encoding="utf-8"))]
    for r in rows:
        r["label_cls"] = norm_class(r["glider_certification"])
    lines = {tuple(r["model_key"].split("/", 1)): r["lines"]
             for r in csv.DictReader(lines_file().open(encoding="utf-8"))}
    return build_lookup(rows), lines


_CTX = {}


def analyse_task_file(f: Path) -> tuple[list[dict], list[dict], dict[str, int]]:
    """Rows for flights.csv and candidates.csv from one task's tracks, and the count of
    tracks without a registration match. Runs in a worker process."""
    if not _CTX:
        _CTX["lookup"], _CTX["lines"] = load_classes()
    lookup, lines = _CTX["lookup"], _CTX["lines"]
    slug, date = f.parent.name, f.name[:10]
    page = pages_dir() / f"{slug}.html"
    regs = registrations(page.read_text(encoding="utf-8")) if page.exists() else {}
    flights, cands, skipped = [], [], {}
    for name, v in json.loads(gzip.decompress(f.read_bytes())).items():
        reg = match(name, regs)
        if reg is None:
            skipped["no registration match"] = skipped.get("no registration match", 0) + 1
            continue
        info = lookup.get(model_key(reg)) if reg["glider_model"] else None
        cls = info["class"] if info and info["trusted"] else norm_class(reg["glider_certification"])
        res = analyse_flight(v["fixes"])
        row = {"event_slug": slug, "task_date": date, "civl_id": reg["civl_id"],
               "pilot_name": reg["name"], "civl_ranking_at_fetch": reg["rank"],
               "glider_class": cls, "glider_lines": lines.get(model_key(reg), ""),
               "glider_model_key": "/".join(model_key(reg)),
               # left_out: why the track is not counted (empty when it is), so the
               # share left out can be compared between classes.
               "left_out": "" if res["usable"] else res["why"],
               "alt_source": res.get("alt_source", ""),
               "airborne_h": f"{res['airborne_h']:.3f}" if res["usable"] else "",
               "landing_t": res.get("landing_t", ""),
               "landing_lat": res.get("landing_lat", ""), "landing_lon": res.get("landing_lon", ""),
               "candidate": ""}
        if not res["usable"]:
            skipped[res["why"]] = skipped.get(res["why"], 0) + 1
        flights.append(row)
        if res.get("candidate"):
            cands.append({**{k: row[k] for k in ("event_slug", "task_date", "civl_id",
                                                  "pilot_name", "glider_class", "glider_lines",
                                                  "glider_model_key")},
                          "igc_name": name, **res["candidate"]})
    return flights, cands, skipped


def km_apart(a: dict, b: dict) -> float:
    lat = math.radians(float(a["landing_lat"]))
    return math.hypot((float(a["landing_lat"]) - float(b["landing_lat"])) * 111.32,
                      (float(a["landing_lon"]) - float(b["landing_lon"])) * 111.32 * math.cos(lat))


def grade(flights: list[dict], cands: list[dict]) -> None:
    """Grade each candidate in place and mark the flight it came from.

    likely: the descent starts with a sudden plunge (ONSET_VZ or faster) and ends away
    from any landing field, as after a collapse, a spin or a reserve throw.
    possible: a steady descent with no such onset, or one into a landing field, which
    may as well be big ears or a B-stall flown on purpose.
    artefact: a tracker gap or filled-in altitude (see analyse_flight); not counted."""
    by_task: dict[tuple, list[dict]] = {}
    for r in flights:
        if not r["left_out"]:
            by_task.setdefault((r["event_slug"], r["task_date"]), []).append(r)
    for c in cands:
        task = by_task.get((c["event_slug"], c["task_date"]), [])
        me = next(r for r in task if r["civl_id"] == c["civl_id"] and r["candidate"] == "")
        c["landed_with"] = sum(km_apart(me, r) < FIELD_KM for r in task if r is not me)
        c["grade"] = ("artefact" if c["artefact"] else
                      "likely" if c["onset_vz"] <= ONSET_VZ and c["landed_with"] < FIELD_PILOTS
                      else "possible")
        me["candidate"] = "" if c["grade"] == "artefact" else c["grade"]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--events", nargs="+")
    args = ap.parse_args()
    task_files = sorted(tracks_alt_dir().glob("*/*.json.gz"))
    if args.events:
        task_files = [f for f in task_files if f.parent.name in args.events]
    hike = sorted({f.parent.name for f in task_files if "hike" in f.parent.name})
    task_files = [f for f in task_files if f.parent.name not in hike]
    if hike:
        print(f"Left out as hike-and-fly events: {', '.join(hike)}")
    if not task_files:
        raise SystemExit(f"No tracks in {tracks_alt_dir()}: run fetch_igc.py, then build_tracks_alt.py")
    load_classes()  # fail here, not in a worker, if the registrations are missing

    flights, cands, skipped = [], [], {}
    with ProcessPoolExecutor(WORKERS) as pool:
        for fl, ca, sk in pool.map(analyse_task_file, task_files, chunksize=4):
            flights += fl
            cands += ca
            for k, v in sk.items():
                skipped[k] = skipped.get(k, 0) + v

    grade(flights, cands)
    out = incidents_dir()
    out.mkdir(parents=True, exist_ok=True)
    for fname, rows in (("flights.csv", flights), ("candidates.csv", cands)):
        with (out / fname).open("w", newline="", encoding="utf-8") as fh:
            w = csv.DictWriter(fh, fieldnames=list(rows[0]) if rows else ["event_slug"])
            w.writeheader()
            w.writerows(rows)
    used = [r for r in flights if not r["left_out"]]
    hours = sum(float(r["airborne_h"]) for r in used)
    print(f"Task archives: {len(task_files)}; pilot-tasks counted: {len(used)}, {hours:,.0f} h airborne; "
          f"candidates: {len(cands)} ("
          + ", ".join(f"{g} {sum(c['grade'] == g for c in cands)}" for g in ("likely", "possible", "artefact"))
          + ")")
    print("Tracks left out: " + (", ".join(f"{k} {v}" for k, v in sorted(skipped.items())) or "none"))
    print(f"Wrote {out / 'flights.csv'} and {out / 'candidates.csv'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
