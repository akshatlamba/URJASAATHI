"""
URJASATHI Offline Training, Calibration & Evaluation Entry Point.

Delegates to the modular Stage 2 multi-task pipeline in `backend/ml/pipeline/`.
Preserves backward-compatible CLI invocation:
    python -m ml.train
"""

from __future__ import annotations

from pathlib import Path

from .pipeline.evaluate import train_and_evaluate_stage2

BACKEND_ROOT = Path(__file__).resolve().parent.parent
PROCESSED_DIR = BACKEND_ROOT / "data" / "processed"
ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"


def train_and_evaluate(
    processed_dir: Path = PROCESSED_DIR,
    out_dir: Path = ARTIFACTS_DIR,
) -> dict:
    metrics = train_and_evaluate_stage2(
        processed_dir=processed_dir,
        out_dir=out_dir,
        model_version="v2.5-calibrated",
        dataset_label="synthetic-v1-1600",
        is_synthetic=True,
    )
    print(
        f"Trained & evaluated {metrics['model_version']} -> "
        f"macro_f1={metrics['macro_f1']}, safety_recall={metrics['safety_recall']}, "
        f"time_mae={metrics['time_mae_hours']}h"
    )
    return metrics


if __name__ == "__main__":
    train_and_evaluate()
