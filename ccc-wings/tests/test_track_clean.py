"""Tests for scripts/track_clean.py, on invented tracks.

Run: poetry run python -m unittest discover tests
"""

import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import track_clean as tc  # noqa: E402

LAT0, LON0 = 46.0, 8.0


def fix(t: int, x: float, y: float) -> list:
    """A cached fix [t, lat, lon] at x metres east and y metres north of LAT0, LON0."""
    return [t, LAT0 + y / 111_320, LON0 + x / (111_320 * math.cos(math.radians(LAT0)))]


def leg(t0: int, x0: float, kmh: float, seconds: int, step: int = 10) -> list:
    """Fixes every `step` s moving east at kmh from x0 (kmh 0 stands still)."""
    return [fix(t0 + s, x0 + kmh / 3.6 * s, 0.0) for s in range(0, seconds, step)]


def circling(t0: int, x0: float, seconds: int) -> list:
    """Thermalling: 100 m circles every 20 s, sampled every 10 s, drifting east."""
    return [fix(t0 + s, x0 + 50 * math.cos(math.pi * s / 10) + s * 1.0,
                50 * math.sin(math.pi * s / 10)) for s in range(0, seconds, 10)]


class Spikes(unittest.TestCase):
    def test_one_fix_spike_is_dropped(self):
        track = leg(0, 0, 30, 600)
        track[30] = fix(track[30][0], 5_000, 5_000)
        cleaned, c = tc.clean_track(track)
        self.assertEqual(c.spikes, 1)
        self.assertEqual(len(cleaned), len(track) - 1)
        self.assertNotIn(track[30], cleaned)

    def test_repeated_timestamp_is_dropped(self):
        track = leg(0, 0, 30, 600)
        track.insert(10, list(track[9]))
        cleaned, c = tc.clean_track(track)
        self.assertEqual(c.spikes, 1)
        self.assertEqual(len(cleaned), len(track) - 1)

    def test_first_fix_far_off_is_dropped(self):
        track = [fix(0, -50_000, 0)] + leg(10, 0, 30, 600)
        cleaned, c = tc.clean_track(track)
        self.assertEqual(c.spikes, 1)
        self.assertEqual(cleaned[0], track[1])

    def test_clean_flight_is_untouched(self):
        track = circling(0, 0, 1800) + leg(1800, 1800, 35, 3600)
        cleaned, c = tc.clean_track(track)
        self.assertEqual(cleaned, track)
        self.assertEqual((c.spikes, c.vehicle_rides, c.cut_fixes), (0, 0, 0))


class VehicleRides(unittest.TestCase):
    def test_retrieve_is_cut_back_to_the_landing(self):
        flight = circling(0, 0, 1800) + leg(1800, 1800, 30, 3600)    # lands at x = 31.8 km
        x_land, t_land = 1800 + 30_000, 5400
        packing = leg(t_land, x_land, 0, 600)                     # 10 minutes in the field
        lane = leg(t_land + 600, x_land, 40, 300)                 # slow farm lane, 3.3 km
        road = leg(t_land + 900, x_land + 3_333, 90, 1200)        # main road, 30 km
        cleaned, c = tc.clean_track(flight + packing + lane + road)
        self.assertEqual(c.vehicle_rides, 1)
        self.assertEqual(cleaned[-1], packing[0])                 # ends where the pilot landed
        self.assertEqual(c.cut_fixes, len(packing) - 1 + len(lane) + len(road))

    def test_shuttle_to_launch_is_cut_from_the_start(self):
        shuttle = leg(0, -40_000, 90, 1600)                       # 40 km by bus
        wait = leg(1600, 0, 0, 1200)                              # 20 minutes on launch
        flight = circling(2800, 0, 1800) + leg(4600, 1800, 30, 3600)
        cleaned, c = tc.clean_track(shuttle + wait + flight)
        self.assertEqual(c.vehicle_rides, 1)
        self.assertEqual(cleaned[-1], flight[-1])
        self.assertLessEqual(cleaned[0][0], wait[0][0] + 10)       # starts at the end of the ride
        self.assertGreaterEqual(cleaned[0][0], shuttle[-1][0])

    def test_pickup_without_a_stop_is_cut_at_the_ride(self):
        flight = leg(0, 0, 30, 3600)
        road = leg(3600, 30_000, 90, 1200)
        cleaned, c = tc.clean_track(flight + road)
        self.assertEqual(c.vehicle_rides, 1)
        self.assertLessEqual(cleaned[-1][0], road[0][0])
        self.assertGreaterEqual(cleaned[-1][0], flight[-1][0])

    def test_fast_downwind_glide_is_not_a_vehicle(self):
        # 70 km/h ground speed with a tailwind for 5 minutes: fast, but a wing.
        track = circling(0, 0, 1200) + leg(1200, 1200, 70, 300) + circling(1500, 7_000, 1200)
        cleaned, c = tc.clean_track(track)
        self.assertEqual(c.vehicle_rides, 0)
        self.assertEqual(cleaned, track)


if __name__ == "__main__":
    unittest.main()
