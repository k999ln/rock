"""Offline engineering checks: no GPIO, camera, optical source or radio I/O."""
import importlib.util
import math
from pathlib import Path
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "docs/avocado-mini-r5/hardware-feasibility.py"
SPEC = importlib.util.spec_from_file_location("mii_hardware_budget", SOURCE)
BUDGET = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(BUDGET)


class HardwareBudgetTests(unittest.TestCase):
    def timing(self, age_ms, **changes):
        args = dict(clearance_m=.03, gain=10, static_eye_m=.001,
                    reference_m=.0005, other_exit_m=0, speed_mps=.5,
                    stages_ms={"total": age_ms})
        args.update(changes)
        return BUDGET.timing_budget(**args)

    def test_strict_boundary_does_not_pass(self):
        self.assertEqual(self.timing(2.999)["status"], "ASSUMPTION_INSIDE")
        self.assertEqual(self.timing(3)["status"], "BOUNDARY_UNKNOWN")
        self.assertEqual(self.timing(3.001)["status"], "OUTSIDE")

    def test_last_light_age_not_arrival_age(self):
        self.assertEqual(self.timing(1)["status"], "ASSUMPTION_INSIDE")
        r = self.timing(1, stages_ms={"arrival": 1, "queue_and_scan": 3})
        self.assertEqual(r["status"], "OUTSIDE")
        self.assertEqual(r["exposure_to_last_light_ms"], 4)

    def test_missing_inputs_stay_unknown(self):
        for field in ["clearance_m", "gain", "static_eye_m", "reference_m", "other_exit_m", "speed_mps"]:
            with self.subTest(field=field):
                self.assertEqual(self.timing(1, **{field: None})["status"], "UNKNOWN")
        self.assertEqual(self.timing(None)["status"], "UNKNOWN")

    def test_invalid_numbers_cannot_look_inside(self):
        for field in ["clearance_m", "gain", "static_eye_m", "reference_m", "other_exit_m", "speed_mps"]:
            for value in [float("nan"), float("inf"), -1, True, "0"]:
                with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                    self.timing(1, **{field: value})
        for value in [float("nan"), -1, True]:
            with self.assertRaises(ValueError):
                self.timing(value)

    def test_invalid_geometry_and_empty_pipeline(self):
        for changes in [{"gain": 0}, {"clearance_m": 0}, {"stages_ms": {}}, {"stages_ms": []}]:
            with self.assertRaises(ValueError):
                self.timing(1, **changes)

    def test_zero_speed_does_not_issue_unlimited_lease(self):
        r = self.timing(1000, speed_mps=0)
        self.assertIsNone(r["strict_age_limit_ms"])
        self.assertFalse(r["opticalOutputAllowed"])

    def test_static_errors_can_exhaust_budget_without_motion(self):
        r = self.timing(0, static_eye_m=.004)
        self.assertEqual(r["status"], "OUTSIDE")
        self.assertEqual(r["strict_age_limit_ms"], 0)

    def test_gain_is_not_one_to_one(self):
        # Static 1.5mm + motion 13mm -> 145mm at the exit, not 14.5mm.
        r = self.timing(26)
        self.assertAlmostEqual(r["exit_error_m"], .145)
        self.assertAlmostEqual(r["remaining_margin_m"], -.115)
        self.assertEqual(r["status"], "OUTSIDE")

    def test_all_outcomes_keep_physical_output_disabled(self):
        for age in [None, 0, 3, 26]:
            r = self.timing(age)
            self.assertIs(r["physicalAccepted"], False)
            self.assertIs(r["opticalOutputAllowed"], False)

    def test_capacitor_conserves_energy_under_assumptions(self):
        for high, low in [(5.25, 4.75), (16, 12)]:
            c = BUDGET.hold_up_capacitance(6.5, 2, .8, high, low)
            delivered = .5 * c * (high ** 2 - low ** 2) * .8
            self.assertAlmostEqual(delivered, 13)
        self.assertAlmostEqual(BUDGET.hold_up_capacitance(6.5, 2, .8, 5.25, 4.75), 6.5)

    def test_invalid_energy_window_rejected(self):
        for args in [(6.5, 2, .8, 5, 5), (6.5, 2, .8, 4, 5),
                     (6.5, 2, 0, 16, 12), (6.5, 2, 1.1, 16, 12),
                     (math.nan, 2, .8, 16, 12), (True, 2, .8, 16, 12)]:
            with self.assertRaises(ValueError):
                BUDGET.hold_up_capacitance(*args)


if __name__ == "__main__":
    unittest.main()
