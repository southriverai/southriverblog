"""Clean a paragliding track before measuring it: GPS spikes and vehicle rides.

A track here is the cached form track_speeds.py keeps: [seconds, latitude, longitude], one
fix about every 10 s, with no altitude. The idea comes from clean_tracklog() in
southriverai/paraai (paraai/tools_tracklogbody.py), which gates altitude spikes with a
Kalman filter and cuts the track after landing. Without altitude both are done on
horizontal speed instead:

1. Spikes: a fix that jumps out and straight back, faster than SPIKE_KMH both ways while
   its neighbours are close, is a GPS glitch and is dropped. So are repeated timestamps.
2. Vehicle rides: a run of VEHICLE_S above VEHICLE_KMH is a car or bus, not a paraglider.
   A survey of 47,742 cached tracks (2026-12-20) found such a run in 3,803 of them (8%):
   loggers left on for the shuttle up or the retrieve. A retrieve along the course road
   gave a land-out false progress, and moved its end point, which goal detection uses. The
   track is split at each run and the piece with the most flying kept. Where a ride
   follows that piece, its tail is cut back to the landing: the start of the last stop
   (STOP_S within STOP_RADIUS_M) before the ride, if there is one within LANDING_LOOKBACK_S.

Every removal is counted in the returned Cleaning, so nothing is dropped silently.
Landings without a ride after them are left alone: a pilot sitting in a field does not
move along the course. A slow ride that never reaches VEHICLE_KMH is not caught.
"""

import math
from dataclasses import dataclass

SPIKE_KMH = 150           # a jump out and back faster than this is a GPS glitch
VEHICLE_KMH = 80          # sustained ground speed above this is a car, not a wing ...
VEHICLE_S = 120           # ... when it lasts this long
FLYING_KMH = (15, 80)     # step speeds counted as flying when choosing which piece to keep
STOP_RADIUS_M = 50        # staying this close to one spot for STOP_S is standing still
STOP_S = 120
LANDING_LOOKBACK_S = 30 * 60  # how far before a ride to look for the landing stop


@dataclass
class Cleaning:
    spikes: int = 0          # fixes dropped as GPS spikes or repeated timestamps
    vehicle_rides: int = 0   # vehicle runs found
    cut_fixes: int = 0       # fixes removed with the rides (before or after the flight)

    def add(self, other: "Cleaning") -> None:
        self.spikes += other.spikes
        self.vehicle_rides += other.vehicle_rides
        self.cut_fixes += other.cut_fixes


def kmh(a, b) -> float | None:
    """Ground speed between two fixes [t, lat, lon]; None for a non-increasing time."""
    dt = b[0] - a[0]
    if dt <= 0:
        return None
    dx = (b[2] - a[2]) * 111_320 * math.cos(math.radians(a[1]))
    dy = (b[1] - a[1]) * 111_320
    return math.hypot(dx, dy) / dt * 3.6


def drop_spikes(fixes: list) -> tuple[list, int]:
    """Drop repeated timestamps and one-fix spikes out and back. Returns (fixes, dropped)."""
    out = []
    for f in fixes:
        if out and f[0] <= out[-1][0]:
            continue
        out.append(f)
    dropped = len(fixes) - len(out)
    kept = []
    for k, f in enumerate(out):
        prev, nxt = (kept[-1] if kept else None), (out[k + 1] if k + 1 < len(out) else None)
        if (prev and nxt and kmh(prev, f) > SPIKE_KMH and kmh(f, nxt) > SPIKE_KMH
                and kmh(prev, nxt) <= SPIKE_KMH):
            dropped += 1
            continue
        kept.append(f)
    # The first and last fix have one neighbour: dropped when they alone are far off.
    if len(kept) > 2 and kmh(kept[0], kept[1]) > SPIKE_KMH >= kmh(kept[1], kept[2]):
        kept.pop(0)
        dropped += 1
    if len(kept) > 2 and kmh(kept[-2], kept[-1]) > SPIKE_KMH >= kmh(kept[-3], kept[-2]):
        kept.pop()
        dropped += 1
    return kept, dropped


def vehicle_runs(fixes: list) -> list[tuple[int, int]]:
    """(first, last) fix indices of each run lasting VEHICLE_S above VEHICLE_KMH."""
    runs, start = [], None
    for k in range(len(fixes) - 1):
        fast = (kmh(fixes[k], fixes[k + 1]) or 0) > VEHICLE_KMH
        if fast and start is None:
            start = k
        if start is not None and (not fast or k == len(fixes) - 2):
            end = k + 1 if fast else k
            if fixes[end][0] - fixes[start][0] >= VEHICLE_S:
                runs.append((start, end))
            start = None
    return runs


def flying_seconds(fixes: list) -> float:
    return sum(b[0] - a[0] for a, b in zip(fixes, fixes[1:])
               if FLYING_KMH[0] <= (kmh(a, b) or 0) <= FLYING_KMH[1])


def metres(a, b) -> float:
    dx = (b[2] - a[2]) * 111_320 * math.cos(math.radians(a[1]))
    dy = (b[1] - a[1]) * 111_320
    return math.hypot(dx, dy)


def landing_before(fixes: list, end: int) -> int:
    """Index where the last stop before fixes[end] begins (STOP_S spent within
    STOP_RADIUS_M of one spot), looking back LANDING_LOOKBACK_S; end if there is none."""
    t_end, k = fixes[end][0], end
    while k > 0 and t_end - fixes[k][0] <= LANDING_LOOKBACK_S:
        j = k
        while j > 0 and metres(fixes[j - 1], fixes[k]) <= STOP_RADIUS_M:
            j -= 1
        if fixes[k][0] - fixes[j][0] >= STOP_S:
            return j
        k = j - 1 if j < k else k - 1
    return end


def cut_vehicle_rides(fixes: list) -> tuple[list, int, int]:
    """Keep the piece of the track with the most flying between vehicle rides, trimmed back
    to the landing where a ride follows it. Returns (fixes, rides, fixes removed)."""
    runs = vehicle_runs(fixes)
    if not runs:
        return fixes, 0, 0
    bounds, prev_end = [], 0
    for s, e in runs:
        bounds.append((prev_end, s))
        prev_end = e
    bounds.append((prev_end, len(fixes) - 1))
    first, last = max(bounds, key=lambda b: flying_seconds(fixes[b[0]:b[1] + 1]))
    if last < len(fixes) - 1:  # a ride follows: end the flight at the landing before it
        last = max(first, landing_before(fixes, last))
    kept = fixes[first:last + 1]
    return kept, len(runs), len(fixes) - len(kept)


def clean_track(fixes: list) -> tuple[list, Cleaning]:
    fixes, spikes = drop_spikes(fixes)
    fixes, rides, cut = cut_vehicle_rides(fixes)
    return fixes, Cleaning(spikes=spikes, vehicle_rides=rides, cut_fixes=cut)
