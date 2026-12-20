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


def row(candidate: str = "", left_out: str = "", cls: str = "CCC", lines: str = "",
        hours: str = "2.0", civl: str = "1") -> dict:
    """One invented flights.csv row, as incidents.py writes it."""
    return {"event_slug": "test-open", "task_date": "2025-01-01", "civl_id": civl,
            "civl_ranking_at_fetch": "500", "glider_class": cls, "glider_lines": lines,
            "left_out": left_out, "airborne_h": "" if left_out else hours,
            "candidate": candidate}


class FlightsRows(unittest.TestCase):
    def test_grades_count_per_tier_and_empty_is_no_candidate(self):
        rows = [row(), row(), row("likely"), row("possible")]
        flights, skipped = isk.pilot_tasks(rows, {})
        self.assertEqual(len(flights), 4)
        tiers = dict(isk.TIERS)
        self.assertEqual(sum(f["k"] for f in isk.with_events(flights, tiers["likely"])), 1)
        self.assertEqual(
            sum(f["k"] for f in isk.with_events(flights, tiers["likely or possible"])), 2)

    def test_rows_left_out_by_incidents_are_dropped_and_counted(self):
        rows = [row(), row(left_out="never airborne"), row(cls="D", lines="2")]
        flights, skipped = isk.pilot_tasks(rows, {})
        self.assertEqual([f["class"] for f in flights], ["CCC", "D two-liner"])
        self.assertEqual(sum(skipped.values()), 1)

    def test_a_kept_row_without_hours_raises(self):
        with self.assertRaises(ValueError):
            isk.pilot_tasks([row(hours="")], {})


if __name__ == "__main__":
    unittest.main()
