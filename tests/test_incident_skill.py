"""Tests for the standardisation in scripts/incident_skill.py, on invented flights.

Run: poetry run python -m unittest discover tests
"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import incident_skill as isk  # noqa: E402


def flights(cls: str, stratum: str, hours: float, candidates: int, n: int = 100) -> list[dict]:
    """n pilot-tasks of equal hours, the first `candidates` of them candidates."""
    return [{"class": cls, "s": stratum, "h": hours / n, "k": int(i < candidates)}
            for i in range(n)]


class ExactIntervals(unittest.TestCase):
    def test_poisson_interval_matches_published_values(self):
        # Garwood intervals: 0 events -> (0, 3.689); 5 events -> (1.6235, 11.6683).
        lo, hi = isk.poisson_ci(0)
        self.assertEqual(lo, 0.0)
        self.assertAlmostEqual(hi, 3.6889, places=3)
        lo, hi = isk.poisson_ci(5)
        self.assertAlmostEqual(lo, 1.6235, places=3)
        self.assertAlmostEqual(hi, 11.6683, places=3)

    def test_ratio_with_no_events_on_the_base_side_has_only_a_lower_bound(self):
        point, lo, hi = isk.ratio_of_sirs(7, 5.0, 0, 3.0)
        self.assertIsNone(point)
        self.assertIsNone(hi)
        self.assertGreater(lo, 0.5)

    def test_equal_rates_give_a_ratio_of_one(self):
        point, lo, hi = isk.ratio_of_sirs(10, 10.0, 10, 10.0)
        self.assertAlmostEqual(point, 1.0)
        self.assertLess(lo, 1.0)
        self.assertGreater(hi, 1.0)


class Standardise(unittest.TestCase):
    def test_skill_mix_explains_a_crude_difference(self):
        # Risky pilots have 3x the rate whatever they fly. CCC is mostly flown by risky
        # pilots, so its crude rate is higher, but each stratum's rate is the same on both
        # wings: after standardising, both SIRs are 1.
        data = (flights("CCC", "risky", 9_000, 27) + flights("CCC", "safe", 1_000, 1)
                + flights("D two-liner", "risky", 1_000, 3) + flights("D two-liner", "safe", 9_000, 9))
        res = isk.standardise(data, lambda f: f["s"])
        self.assertGreater(res["CCC"]["crude"], 2 * res["D two-liner"]["crude"])
        for c in ("CCC", "D two-liner"):
            self.assertAlmostEqual(res[c]["sir"][0], 1.0, places=6)

    def test_a_wing_effect_within_strata_survives(self):
        # Same pilots on both wings, CCC twice the rate in every stratum.
        data = (flights("CCC", "a", 5_000, 20) + flights("CCC", "b", 5_000, 10)
                + flights("D two-liner", "a", 5_000, 10) + flights("D two-liner", "b", 5_000, 5))
        res = isk.standardise(data, lambda f: f["s"])
        ratio = res["CCC"]["sir"][0] / res["D two-liner"]["sir"][0]
        self.assertAlmostEqual(ratio, 2.0, places=6)


if __name__ == "__main__":
    unittest.main()
