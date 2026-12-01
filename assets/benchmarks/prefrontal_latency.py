"""Benchmark the public six-row taxonomy replay. Run with its checkout on sys.path.

Run: python -B prefrontal_latency.py --checkout /path/to/pinned/prefrontal
Uses the real registry, native adapter, CLI boundary and synthetic replay.
"""
import argparse
import json
from math import ceil
from pathlib import Path
import platform
from random import Random
import sqlite3
from statistics import median
import sys
from tempfile import TemporaryDirectory
from time import perf_counter_ns


def summarize(samples):
    ordered = sorted(samples)
    return {"n": len(samples), "median_ms": round(median(samples), 2),
            "p95_ms": round(ordered[ceil(len(samples) * 0.95) - 1], 2),
            "min_ms": round(ordered[0], 2), "max_ms": round(ordered[-1], 2)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkout", required=True, type=Path)
    parser.add_argument("--samples", default=60, type=int)
    parser.add_argument("--warmups", default=10, type=int)
    parser.add_argument("--replays", default=35, type=int)
    parser.add_argument("--replay-warmups", default=5, type=int)
    args = parser.parse_args()
    if min(args.samples, args.replays) < 1 or min(args.warmups, args.replay_warmups) < 0:
        parser.error("need positive timed sample counts and nonnegative warmups")
    sys.path.insert(0, str(args.checkout.resolve(strict=True)))
    from pilot.composable_cli import CLI
    from pilot.composable_native import execute_native
    from pilot.composable_registry import ComposableRegistry
    from pilot.taxonomy_demo import LEFT, RIGHT, SELECTORS, WORKSPACE, run_demo

    actor = "agent"
    rng = Random(20261201)
    compare_line = json.dumps({"operation": "context.compare", "workspace": WORKSPACE,
                               "left": LEFT, "right": RIGHT, "selectors": SELECTORS})
    with TemporaryDirectory(prefix="prefrontal-latency-") as scratch:
        report = run_demo(scratch)
        source = Path(report["source_root"])
        people = json.loads(Path(report["principals"]).read_text(encoding="utf-8"))
        expected = report["comparison"]["after_release"]
        with ComposableRegistry(report["database"], source, people) as registry:
            def resolve():
                return registry.resolve(actor, WORKSPACE, LEFT, SELECTORS)

            def native():
                return execute_native(registry, actor, resolve(), source)

            def compare():
                return registry.compare(actor, WORKSPACE, LEFT, RIGHT, SELECTORS)

            port = CLI(report["database"], source, report["principals"], actor)
            try:
                def compare_cli():
                    return port.execute_line(compare_line)

                actions = {
                    "canonical_slice_resolve": (resolve, lambda b: b["measure"]["id"] == LEFT
                                               and b["catalog_revision"] == 2),
                    "approved_slice_resolve_and_native": (native, lambda r: r["value"] == 2
                                                          and r["unit"] == "orders"),
                    "comparison_policy_metadata": (compare, lambda r: r == expected
                                               and r["reason"] == "reviewed_side_by_side"
                                               and not r["execution_authorized"]),
                    "comparison_policy_cli_in_process": (compare_cli, lambda r: r["ok"]
                                                        and r["result"] == expected),
                }
                by_action = {key: [] for key in actions}
                for i in range(args.warmups + args.samples):
                    order = list(actions)
                    rng.shuffle(order)
                    for key in order:
                        action, check = actions[key]
                        start = perf_counter_ns()
                        result = action()
                        duration = (perf_counter_ns() - start) / 1_000_000
                        if not check(result):
                            raise RuntimeError("Unexpected result for " + key)
                        if i >= args.warmups:
                            by_action[key].append(duration)
            finally:
                port.close()
        by_action["full_automated_two_release_replay"] = []
        for i in range(args.replay_warmups + args.replays):
            start = perf_counter_ns()
            report = run_demo(scratch)  # fresh files/database, existing Python process
            duration = (perf_counter_ns() - start) / 1_000_000
            if report["comparison"]["after_release"]["reason"] != "reviewed_side_by_side":
                raise RuntimeError("Unexpected replay result")
            if i >= args.replay_warmups:
                by_action["full_automated_two_release_replay"].append(duration)
    print(json.dumps({"runtime": {"os": platform.system(), "os_release": platform.release(),
                                   "architecture": platform.machine(), "python": platform.python_version(),
                                   "python_implementation": platform.python_implementation(),
                                   "sqlite": sqlite3.sqlite_version}, "serial": True,
                      "warmups_per_read_path": args.warmups, "replay_warmups": args.replay_warmups,
                      "percentile": "nearest-rank p95", "stats": {
                          key: summarize(samples) for key, samples in by_action.items()}}, indent=2))


if __name__ == "__main__":
    main()
