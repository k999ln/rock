#!/usr/bin/env python3
"""Reproducible mii design estimates; no device I/O or physical acceptance."""
import argparse
import itertools
import json
import math
from pathlib import Path


def timing_budget(clearance_m, gain, static_eye_m, reference_m, other_exit_m,
                  speed_mps, stages_ms):
    """Fixed-face, one-axis sensitivity only. None means unknown, never zero.

    Stage bounds must form a non-overlapping exposure-to-last-light interval.
    This cannot certify a sensor, predict motion or authorize physical output.
    """
    result = {"physicalAccepted": False, "opticalOutputAllowed": False}
    values = [clearance_m, gain, static_eye_m, reference_m, other_exit_m, speed_mps]
    if not isinstance(stages_ms, dict) or not stages_ms:
        raise ValueError("nonempty stage budget required")
    values += list(stages_ms.values())
    if any(v is not None and (type(v) not in (int, float) or not math.isfinite(v)
                             or v < 0 or v > 1e9) for v in values):
        raise ValueError("bounded finite nonnegative values required")
    if gain == 0 or clearance_m == 0:
        raise ValueError("positive clearance and gain required")
    if any(v is None for v in values):
        return {**result, "status": "UNKNOWN", "reason": "unmeasured input"}
    age_ms = sum(stages_ms.values())
    exit_error_m = gain * (static_eye_m + reference_m + speed_mps * age_ms / 1000) + other_exit_m
    margin_m = clearance_m - exit_error_m
    residual_eye_m = (clearance_m - other_exit_m) / gain - static_eye_m - reference_m
    # No finite time allowance is inferred from a stationary hypothesis.
    age_limit_ms = max(0, residual_eye_m) * 1000 / speed_mps if speed_mps > 0 else None
    boundary = math.isclose(margin_m, 0, abs_tol=1e-12, rel_tol=0)
    status = "BOUNDARY_UNKNOWN" if boundary else ("ASSUMPTION_INSIDE" if margin_m > 0 else "OUTSIDE")
    return {**result, "status": status, "exposure_to_last_light_ms": round(age_ms, 6),
            "exit_error_m": round(exit_error_m, 9), "remaining_margin_m": round(margin_m, 9),
            "strict_age_limit_ms": None if age_limit_ms is None else round(age_limit_ms, 6)}


def hold_up_capacitance(load_w, duration_s, efficiency, upper_v, lower_v):
    """Ideal stored-energy comparison; ignores ESR, tolerance, aging and inrush."""
    values = (load_w, duration_s, efficiency, upper_v, lower_v)
    if any(type(v) not in (int, float) or not math.isfinite(v) or v <= 0 or v > 1e6 for v in values):
        raise ValueError("bounded positive finite values required")
    if efficiency > 1 or upper_v <= lower_v:
        raise ValueError("efficiency or voltage window invalid")
    return 2 * load_w * duration_s / (efficiency * (upper_v ** 2 - lower_v ** 2))


def calculate():
    # All numerical choices below are comparison assumptions, not measured parts.
    camera_count, width, height, bits, fps = 6, 800, 700, 10, 60
    cone_half_angle_deg = 60
    covering_angle = math.degrees(math.acos(1 / math.sqrt(3)))
    stereo = []
    for focal_px in (200, 700):
        for distance_m in (0.5, 1, 2, 3):
            baseline_m, disparity_error_px = 0.06, 0.25
            stereo.append({
                "focal_px": focal_px, "distance_m": distance_m,
                "baseline_m": baseline_m, "disparity_error_px": disparity_error_px,
                "first_order_depth_error_mm": round(
                    1000 * distance_m ** 2 * disparity_error_px / (focal_px * baseline_m), 3
                ),
            })
    allocations_w = {"compute": 15, "six_camera_modules": 6,
                     "camera_bridges": 3, "audio": 1.5, "supervision": 0.5,
                     "wireless_average": 4, "cooling": 1}
    base_w = sum(allocations_w.values())
    series_cells, cell_nominal_v, capacity_ah = 4, 3.6, 3
    usable_fraction, efficiency = 0.8, 0.9
    nominal_wh = series_cells * cell_nominal_v * capacity_ah
    delivered_wh = nominal_wh * usable_fraction * efficiency
    input_continuous_budget_w = 20 * 3 * 0.8
    power = []
    for display_w in (0, 5, 15, 30):
        load_w = base_w + display_w
        input_w = load_w / efficiency
        power.append({"display_load_w": display_w, "regulated_load_w": load_w,
                      "battery_runtime_h": round(delivered_wh / load_w, 3),
                      "input_w_without_charging": round(input_w, 3),
                      "fits_assumed_input_budget": input_w <= input_continuous_budget_w,
                      "remaining_input_charge_budget_w": round(max(0, input_continuous_budget_w - input_w), 3),
                      "battery_current_a_at_assumed_12v": round(load_w / (12 * efficiency), 3)})
    # Logical specification only. It neither models hardware faults nor certifies safety.
    logical_rows = list(itertools.product((False, True), repeat=8))
    timing_stages = {"exposure_and_readout": 8, "transfer": 5, "inference": 6,
                     "dispatch_and_settle": 4, "scan_until_last_light": 3}
    timing_args = (0.03, 10, 0.001, 0.0005, 0, 0.5)
    return {
        "schema": "mii-hardware-estimates/1", "kind": "assumption_based_design_calculation",
        "physicalAccepted": False, "displayEngineSelected": False,
        "assumptionsAreMeasured": False,
        "timing": {
            "scope": "fixed-ceiling one-axis gain10 example; not general pupil-to-exit mapping",
            "priorDecision": "MII-OPT-ERROR-MAP-01",
            "clearance_after_frame_m": 0.03, "gain": 10,
            "assumed_static_eye_error_m": 0.001, "assumed_reference_error_m": 0.0005,
            "assumed_other_exit_error_m": 0, "assumed_speed_mps": 0.5,
            "assumed_nonoverlapping_stages_ms": timing_stages,
            "pipeline": timing_budget(*timing_args, timing_stages),
            "one_60hz_period_only": timing_budget(*timing_args, {"frame_period": 1000 / 60}),
            "unknown_other_error": timing_budget(0.03, 10, 0.001, 0.0005, None, 0.5, timing_stages),
            "unmeasured": ["pupil error envelope", "motion bound", "exposure clock mapping",
                           "calibration/target/aperture errors", "last-light timing", "face changes"],
        },
        "save_energy": {
            "assumed_save_load_w": 6.5, "assumed_duration_s": 2, "assumed_efficiency": 0.8,
            "load_energy_j": 13, "stored_energy_j": 16.25,
            "ideal_capacitance_f_at_5_25_to_4_75v": round(hold_up_capacitance(6.5, 2, 0.8, 5.25, 4.75), 6),
            "ideal_capacitance_f_at_16_to_12v": round(hold_up_capacitance(6.5, 2, 0.8, 16, 12), 6),
            "componentSelected": False, "powerLossRecoveryAccepted": False,
            "meaning": "stored-energy sensitivity only; no capacitor or shutdown-time rating",
        },
        "camera": {"count": camera_count, "usable_cone_half_angle_deg": cone_half_angle_deg,
                   "cube_axes_covering_angle_deg": round(covering_angle, 6),
                   "ideal_angular_margin_deg": round(cone_half_angle_deg - covering_angle, 6),
                   "physicalCoverageAccepted": False,
                   "raw_payload_gbps": camera_count * width * height * bits * fps / 1e9,
                   "payload_with_assumed_25_percent_overhead_gbps": camera_count * width * height * bits * fps * 1.25 / 1e9,
                   "focal_200_horizontal_fov_deg": round(math.degrees(2 * math.atan(width / 400)), 3),
                   "focal_200_vertical_fov_deg": round(math.degrees(2 * math.atan(height / 400)), 3)},
        "stereo": stereo,
        "baseline_for_10mm_at_3m_f200_m": 3 ** 2 * 0.25 / (200 * 0.01),
        "power": {"allocations_w": allocations_w, "base_w": base_w,
                  "nominal_battery_wh": nominal_wh, "usable_fraction": usable_fraction,
                  "conversion_efficiency": efficiency, "delivered_wh": round(delivered_wh, 3),
                  "input_continuous_budget_w": input_continuous_budget_w,
                  "max_display_w_under_assumptions_no_charge": round(input_continuous_budget_w * efficiency - base_w, 3),
                  "scenarios": power,
                  "unbudgeted": ["measured modem burst increment", "measured compute peak increment",
                                  "display inrush and actual rail", "cell aging/cold curves", "charging heat"]},
        "thermal": {"assumed_cylinder_diameter_m": 0.06, "height_m": 0.2,
                    "assumed_convection_w_per_m2_k": 8,
                    "model": "sidewall natural-convection sensitivity only; radiation/conduction omitted",
                    "temperature_rise_k": {str(w): round(w / (8 * math.pi * 0.06 * 0.2), 3) for w in (5, 10, 20)}},
        "serial_particle_scan": {"pixels_per_image": 256 * 256, "fps": 60,
                                 "sample_spacing_m": 0.001,
                                 "minimum_serial_sample_rate_per_s": 256 * 256 * 60,
                                 "path_speed_m_per_s_ignoring_flyback": 256 * 256 * 60 * 0.001,
                                 "meaning": "illustrative dense image, one moving scatterer; not all optical engines"},
        "logical_interlock": {"inputs": ["user_enable", "stop_released", "heartbeat_fresh", "calibration_valid",
                                          "temperature_ok", "power_ok", "output_feedback_ok", "engine_qualified"],
                              "combinations": len(logical_rows),
                              "enabled_combinations": sum(all(row) for row in logical_rows),
                              "hardwareFaultCoverageAccepted": False},
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="Compare saved calculation, no writes")
    args = parser.parse_args()
    result = calculate()
    assert result["camera"]["cube_axes_covering_angle_deg"] < 60
    assert result["power"]["base_w"] == 31
    assert result["logical_interlock"]["enabled_combinations"] == 1
    assert math.isclose(result["baseline_for_10mm_at_3m_f200_m"], 1.125)
    assert not result["power"]["scenarios"][-1]["fits_assumed_input_budget"]
    if args.check:
        stored = json.loads(Path(__file__).with_suffix(".json").read_text())
        if stored != result:
            raise SystemExit("mii hardware estimates differ; review assumptions before updating")
        print("mii hardware estimates: PASS (arithmetic only; physical acceptance false)")
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
