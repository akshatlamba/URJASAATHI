"""
Reproducible CLI for Local URJASATHI Stage 2 Training & Evaluation.

Example (synthetic smoke test):
    python -m ml.pipeline.cli --processed-dir data/processed --out ml/artifacts --synthetic

Example (authorised local challenge dataset - NEVER share output with external AI):
    python -m ml.pipeline.cli ^
      --input C:\\secure-local\\discom_complaints.csv ^
      --mapping ml/column_mapping.template.json ^
      --hidden-test-cutoff 2026-02-01T00:00:00+05:30 ^
      --processed-dir data/local_processed ^
      --out ml/local_artifacts ^
      --version v2.6-local-team
"""

from __future__ import annotations

import argparse
from pathlib import Path

from .evaluate import train_and_evaluate_stage2
from .validation import load_mapping_config, validate_and_split

BACKEND_ROOT = Path(__file__).resolve().parent.parent.parent


def main() -> None:
    parser = argparse.ArgumentParser(description="URJASATHI Stage 2 local ML training pipeline")
    parser.add_argument("--input", type=Path, default=None, help="Raw CSV path (optional if --processed-dir already split)")
    parser.add_argument("--mapping", type=Path, default=None, help="Column mapping JSON path")
    parser.add_argument("--hidden-test-cutoff", type=str, default=None, help="ISO cutoff; rows >= cutoff are strictly excluded")
    parser.add_argument("--processed-dir", type=Path, default=BACKEND_ROOT / "data" / "processed")
    parser.add_argument("--out", type=Path, default=BACKEND_ROOT / "ml" / "artifacts")
    parser.add_argument("--version", type=str, default="v2.5-calibrated")
    parser.add_argument("--dataset-label", type=str, default="synthetic-v1-1600")
    parser.add_argument("--synthetic", action="store_true", help="Mark generated report explicitly as synthetic illustrative data")
    args = parser.parse_args()

    if args.input is not None:
        mapping = load_mapping_config(args.mapping)
        split = validate_and_split(
            raw_path=args.input,
            mapping=mapping,
            hidden_test_cutoff_iso=args.hidden_test_cutoff,
            out_dir=args.processed_dir,
        )
        print(
            f"Validated {split.quality_report['clean_row_count']} rows "
            f"(hidden_excluded={split.quality_report['hidden_test_rows_excluded']}, "
            f"dupes_dropped={split.quality_report['duplicates_removed']})"
        )

    metrics = train_and_evaluate_stage2(
        processed_dir=args.processed_dir,
        out_dir=args.out,
        model_version=args.version,
        dataset_label=args.dataset_label,
        is_synthetic=args.synthetic or (args.input is None),
    )
    print(
        f"Stage 2 training complete -> version={metrics['model_version']}, "
        f"macro_f1={metrics['macro_f1']}, safety_recall={metrics['safety_recall']}, "
        f"time_mae={metrics['time_mae_hours']}h"
    )


if __name__ == "__main__":
    main()
