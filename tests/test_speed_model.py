"""Tests for the joint pilot-and-task model in scripts/speed_model.py, on invented pilots.

Run: poetry run python -m unittest discover tests
"""

import math
import random
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import speed_model as sm  # noqa: E402

C_EFFECT, CCC_EFFECT = -0.05, 0.03  # log speed against a two-liner D


def invented_season(seed: int = 7) -> list[dict]:
    """Weak fields of C pilots, strong fields of D and CCC pilots, and movers who mostly fly C
    in the weak fields and D in the strong ones, as the real C pilots mostly do. Some strong
    pilots switch between D and CCC. Speeds carry a task level, a pilot level and the
    wing, plus a little noise."""
    rng = random.Random(seed)
    rows = []
    weak, strong, movers = ([f"{k}{i}" for i in range(40)] for k in "wsm")
    skill = ({p: rng.gauss(-0.08, 0.03) for p in weak} | {p: rng.gauss(0.06, 0.03) for p in strong}
             | {p: rng.gauss(0.0, 0.03) for p in movers})
    for t in range(40):
        level = math.log(30) + rng.gauss(0, 0.1)
        weak_field = t % 2 == 0
        pool = rng.sample(weak if weak_field else strong, 25) + rng.sample(movers, 10)
        for p in pool:
            if p[0] == "w":
                cls = "C"
            elif p[0] == "m":
                # mostly C in weak fields, now and then D there too
                cls = "C" if weak_field and (int(p[1:]) + t) % 5 else "D two-liner"
            else:
                cls = "CCC" if (int(p[1:]) + t // 2) % 2 else "D two-liner"
            wing = {"C": C_EFFECT, "D two-liner": 0.0, "CCC": CCC_EFFECT}[cls]
            speed = math.exp(level + skill[p] + wing + rng.gauss(0, 0.01))
            rows.append({"civl_id": p, "task": f"t{t}", "task_date": f"2025-{1 + t // 4:02d}-{1 + t % 4:02d}",
                         "group": cls, "speed_kmh": f"{speed:.4f}", "ratio": None})
    by_task = {}
    for r in rows:
        by_task.setdefault(r["task"], []).append(float(r["speed_kmh"]))
    for r in rows:
        speeds = sorted(by_task[r["task"]])
        r["ratio"] = float(r["speed_kmh"]) / speeds[len(speeds) // 2]
    return rows


class JointModelTest(unittest.TestCase):
    def test_recovers_class_effects_across_fields_of_different_strength(self):
        fe = sm.fit_pilot_task_effects(invented_season(), experience=False)
        self.assertAlmostEqual(fe["effect"]["C"], C_EFFECT, delta=0.01)
        self.assertAlmostEqual(fe["effect"]["CCC"], CCC_EFFECT, delta=0.01)

    def test_task_median_is_fooled_by_the_fields(self):
        # The reason for the joint model: against the task median, C looks better and
        # CCC worse than they are, because C is flown in weak fields and CCC in strong.
        fe = sm.fit_pilot_effects(invented_season())
        self.assertGreater(fe["effect"]["C"], C_EFFECT + 0.03)

    def test_levels_rebuild_the_speeds(self):
        rows = invented_season()
        fe = sm.fit_pilot_task_effects(rows, experience=False)
        worst = max(abs(math.log(float(r["speed_kmh"])) - fe["task_level"][r["task"]]
                        - fe["pilot_level"][r["civl_id"]] - fe["effect"][r["group"]])
                    for r in rows)
        self.assertLess(worst, 0.05)

    def test_base_class_can_be_c(self):
        fe = sm.fit_pilot_task_effects(invented_season(), base="C", experience=False)
        self.assertAlmostEqual(fe["effect"]["D two-liner"], -C_EFFECT, delta=0.01)
        self.assertEqual(fe["effect"]["C"], 0.0)

    def test_effects_by_stratum(self):
        # Same effects in both strata here, so each stratum recovers them.
        rows = invented_season()
        fe = sm.fit_pilot_task_effects(rows, experience=False,
                                       stratum=lambda r: "weak" if r["civl_id"][0] == "w" else "other")
        self.assertAlmostEqual(fe["effect"][("CCC", "other")], CCC_EFFECT, delta=0.01)
        self.assertAlmostEqual(fe["effect"][("C", "other")], C_EFFECT, delta=0.01)
        self.assertNotIn(("CCC", "weak"), fe["effect"])  # weak pilots never fly CCC



if __name__ == "__main__":
    unittest.main()
