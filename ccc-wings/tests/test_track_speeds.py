"""Tests for the course progress in scripts/track_speeds.py, on invented tracks.

Run: poetry run python -m unittest discover tests
"""

import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import track_speeds as ts  # noqa: E402


def out_and_return(leg_m: float, gap_m: float, step_m: float = 500) -> list[tuple[float, float]]:
    """A route east along y=0 to x=leg_m, then back west along y=gap_m."""
    n = int(leg_m // step_m)
    out = [(i * step_m, 0.0) for i in range(n + 1)]
    back = [(leg_m - i * step_m, gap_m) for i in range(n + 1)]
    return out + back


def fly(path: list[tuple[float, float]], kmh: float) -> list[tuple[int, tuple[float, float]]]:
    """Fixes every 10 s along a polyline at a constant ground speed."""
    v = kmh / 3.6
    fixes, t = [], 0
    for a, b in zip(path, path[1:]):
        seg = ts.dist(a, b)
        k = 0
        while k * v * ts.SAMPLE_S < seg:
            f = k * v * ts.SAMPLE_S / seg
            fixes.append((t, (a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]))))
            t += ts.SAMPLE_S
            k += 1
    fixes.append((t, path[-1]))
    return fixes


def on_course_kmh(route, track) -> float:
    cum = [0.0]
    for a, b in zip(route, route[1:]):
        cum.append(cum[-1] + ts.dist(a, b))
    prog = ts.progress(route, cum, track)
    m1, m2 = ts.PROGRESS_FROM * cum[-1], ts.PROGRESS_TO * cum[-1]
    t1, t2 = ts.time_at(prog, m1), ts.time_at(prog, m2)
    return (m2 - m1) / (t2 - t1) * 3.6


class ProgressOnFoldedRoute(unittest.TestCase):
    def test_pilot_on_outbound_leg_is_not_matched_to_the_return_leg(self):
        # Legs 1.5 km apart. The pilot flies out 1 km north of the route line, nearer the
        # return leg than the outbound one, and comes back on the route line. Before the
        # fix the pilot was matched to the return leg past the end of the timed stretch
        # before reaching its start, so the whole stretch took seconds (as in real tasks).
        route = out_and_return(10_000, 1_500)
        path = [(0.0, 1_000.0), (10_000.0, 1_000.0), (10_000.0, 1_500.0), (0.0, 1_500.0)]
        kmh = on_course_kmh(route, fly(path, 30))
        # The timed stretch is 10.75 km of route; the pilot, turning 1 km inside the
        # route's 1.5 km crossing, flies 9.75 km of it. Before the fix: over 1,000 km/h.
        self.assertAlmostEqual(kmh, 30 * 10.75 / 9.75, delta=0.5)

    def test_pilot_is_not_stuck_behind_pre_start_loops(self):
        # Before the start the reference pilot wandered 5 km west and back (the route folds
        # on itself), then flew 40 km east. This pilot circles over launch for 20 minutes
        # and flies east. A fold rule alone left such pilots stuck near launch, as on
        # srs-2025-4 2025-09-05 where 103 of 111 timed pilots stalled 2.7 km in.
        route = ([(-k * 500.0, 0.0) for k in range(11)] + [(-5000.0 + k * 500, 0.0) for k in range(1, 11)]
                 + [(k * 500.0, 0.0) for k in range(1, 81)])
        cum = [0.0]
        for a, b in zip(route, route[1:]):
            cum.append(cum[-1] + ts.dist(a, b))
        # Circling 1.5 km south of launch, so the first fix matches the start of the route.
        circle = [(300 * math.cos(a / 10 * 2 * math.pi), -1500 + 300 * math.sin(a / 10 * 2 * math.pi))
                  for a in range(11)]
        loiter = fly([(-300.0, -1500.0)] + circle * 32, 30)   # about 20 minutes
        t0 = loiter[-1][0] + ts.SAMPLE_S
        course = [(t0 + t, p) for t, p in fly([(300.0, -1500.0), (41_000.0, -1500.0)], 30)]
        prog = ts.progress(route, cum, loiter + course)
        self.assertGreater(prog[-1][1], 0.95 * cum[-1])
        self.assertAlmostEqual(on_course_kmh(route, loiter + course), 30, delta=2)

    def test_thermalling_near_the_return_leg_does_not_cross_the_fold(self):
        # As above, but the pilot thermals for 30 minutes on the way out, nearer the return
        # leg than the outbound one. Time alone would let the fix jump to the return leg
        # (task medians of 50 to 60 km/h); the outbound leg is still in reach, so it may not.
        route = out_and_return(10_000, 1_500)
        circle = [(4_000 + 200 * math.cos(a / 10 * 2 * math.pi),
                   1_100 + 200 * math.sin(a / 10 * 2 * math.pi)) for a in range(11)]
        out_ = fly([(0.0, 1_000.0), (4_000.0, 1_000.0)], 30)
        t1 = out_[-1][0] + ts.SAMPLE_S
        thermal = [(t1 + t, p) for t, p in fly(circle * 70, 30)]   # about 30 minutes
        t2 = thermal[-1][0] + ts.SAMPLE_S
        rest = [(t2 + t, p) for t, p in
                fly([(4_000.0, 1_000.0), (10_000.0, 1_000.0), (10_000.0, 1_500.0), (0.0, 1_500.0)], 30)]
        cum = [0.0]
        for a, b in zip(route, route[1:]):
            cum.append(cum[-1] + ts.dist(a, b))
        prog = ts.progress(route, cum, out_ + thermal + rest)
        at_end_of_thermal = max(m for t, m in prog if t <= t2)
        self.assertLess(at_end_of_thermal, 6_000)   # still on the way out, about 4 km in

    def test_straight_route_is_unchanged(self):
        route = [(i * 500.0, 0.0) for i in range(101)]
        kmh = on_course_kmh(route, fly([(0.0, 300.0), (50_000.0, 300.0)], 40))
        self.assertAlmostEqual(kmh, 40, delta=1)

    def test_pilot_cutting_the_turn_point_still_progresses(self):
        # Turning 1.5 km short of the far end still counts the pilot along the return leg.
        route = out_and_return(25_000, 1_000)
        path = [(0.0, 0.0), (23_500.0, 0.0), (23_500.0, 1_000.0), (0.0, 1_000.0)]
        cum = [0.0]
        for a, b in zip(route, route[1:]):
            cum.append(cum[-1] + ts.dist(a, b))
        prog = ts.progress(route, cum, fly(path, 30))
        self.assertGreater(prog[-1][1], 0.95 * cum[-1])


if __name__ == "__main__":
    unittest.main()
