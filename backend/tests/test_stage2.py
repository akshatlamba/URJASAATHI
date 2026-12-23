from __future__ import annotations

import csv
import os
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

_TMP_DIR = tempfile.TemporaryDirectory()
_TEST_DB = Path(_TMP_DIR.name) / "test_stage2.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"
os.environ["SEED_DEMO_DATA"] = "true"

from app import database as app_db  # noqa: E402
from app.main import create_app  # noqa: E402
from app.ml.predictor import predict_complaint, reload_model_bundle  # noqa: E402
from app.ml.safety_rules import evaluate_safety_rule_metrics  # noqa: E402
from app.seed import seed_database  # noqa: E402
from ml.pipeline.validation import load_mapping_config, validate_and_split  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402


class UrjasathiStage2Test(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp_dir = tempfile.TemporaryDirectory()
        db_path = Path(cls.tmp_dir.name) / "test_stage2.db"
        cls.orig_engine = app_db.engine
        cls.orig_session_local = app_db.SessionLocal

        cls.engine = create_engine(
            f"sqlite:///{db_path.as_posix()}",
            connect_args={"check_same_thread": False},
            future=True,
        )
        cls.session_local = sessionmaker(bind=cls.engine, autoflush=False, autocommit=False, expire_on_commit=False)

        app_db.engine = cls.engine
        app_db.SessionLocal = cls.session_local

        from app import main as app_main
        app_main.engine = cls.engine
        app_main.SessionLocal = cls.session_local

        app_db.Base.metadata.create_all(bind=cls.engine)
        with cls.session_local() as db:
            seed_database(db)

        cls.app = create_app()

        def _override_get_db():
            db = cls.session_local()
            try:
                yield db
            finally:
                db.close()

        cls.app.dependency_overrides[app_db.get_db] = _override_get_db
        cls.client_cm = TestClient(cls.app)
        cls.client = cls.client_cm.__enter__()

        cls.op_token = cls._login("operator@demo.urjasathi.in", "OPERATOR")
        cls.adm_token = cls._login("admin@demo.urjasathi.in", "ADMIN")
        cls.tech_token = cls._login("technician@demo.urjasathi.in", "TECHNICIAN")
        cls.con_token = cls._login("consumer@demo.urjasathi.in", "CONSUMER")

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client_cm.__exit__(None, None, None)
        cls.app.dependency_overrides.clear()
        cls.engine.dispose()
        app_db.engine = cls.orig_engine
        app_db.SessionLocal = cls.orig_session_local
        cls.tmp_dir.cleanup()

    @classmethod
    def _login(cls, email: str, role: str) -> str:
        r = cls.client.post("/auth/login", json={"email": email, "password": "demo123", "role": role})
        assert r.status_code == 200, r.text
        return r.json()["token"]

    def _hdr(self, token: str) -> dict[str, str]:
        return {"Authorization": f"Bearer {token}"}

    def test_01_four_prediction_capabilities_and_safety_metrics(self) -> None:
        reload_model_bundle()
        res = predict_complaint(
            text="No power in Sector 14 market since morning, transformer tripped",
            consumer_account="4821 7730 15",
            location_label="Sector 14 Sub-Division",
        )
        self.assertEqual(res.category, "SUPPLY")
        self.assertTrue(res.subtype)
        self.assertTrue(res.recommended_office)
        self.assertTrue(res.office_reason)
        self.assertGreater(res.predicted_hours, 0)
        self.assertGreaterEqual(res.breach_probability, 0.0)
        self.assertLessEqual(res.breach_probability, 1.0)
        self.assertIn("not an official", res.estimate_disclaimer.lower())

        safety_m = evaluate_safety_rule_metrics(
            y_true_is_safety=[True, True, False, False],
            texts=[
                "Electric pole sparking near school gate",
                "Live wire hanging over bus shelter",
                "Billing invoice amount doubled this month",
                "Smart meter LCD screen is blank",
            ],
        )
        self.assertEqual(safety_m["tp"], 2)
        self.assertEqual(safety_m["fn"], 0)
        self.assertEqual(safety_m["fp"], 0)
        self.assertEqual(safety_m["recall"], 1.0)

    def test_02_column_mapping_and_hidden_test_cutoff_guard(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            raw_csv = Path(td) / "synthetic_mapped.csv"
            with raw_csv.open("w", encoding="utf-8", newline="") as f:
                w = csv.DictWriter(
                    f,
                    fieldnames=[
                        "cid", "ts", "desc", "cat", "unit", "closed_by", "resolved_at", "hrs"
                    ],
                )
                w.writeheader()
                w.writerow({
                    "cid": "S-1", "ts": "2026-01-10T10:00:00+05:30",
                    "desc": "No supply in feeder", "cat": "power interruption", "unit": "Unit-A",
                    "closed_by": "LEAK", "resolved_at": "2026-01-10T14:00:00+05:30", "hrs": "4.0",
                })
                w.writerow({
                    "cid": "S-2-HIDDEN", "ts": "2026-02-15T10:00:00+05:30",
                    "desc": "Hidden period row", "cat": "billing", "unit": "Unit-B",
                    "closed_by": "LEAK", "resolved_at": "2026-02-16T10:00:00+05:30", "hrs": "24.0",
                })
                w.writerow({
                    "cid": "S-1", "ts": "2026-01-10T10:00:00+05:30",
                    "desc": "Duplicate id", "cat": "voltage", "unit": "Unit-A",
                    "closed_by": "LEAK", "resolved_at": "2026-01-10T14:00:00+05:30", "hrs": "2.0",
                })

            mapping = {
                "required_columns": {
                    "id": "cid", "submitted_at": "ts", "text": "desc", "category": "cat", "office": "unit"
                },
                "optional_columns": {"actual_hours": "hrs"},
                "leakage_columns_to_drop": ["closed_by", "resolved_at"],
                "category_value_map": {"power interruption": "SUPPLY", "billing": "BILLING", "voltage": "SUPPLY"},
                "hidden_test_cutoff_iso": "2026-02-01T00:00:00+05:30",
            }
            split = validate_and_split(raw_csv, mapping=mapping, out_dir=Path(td) / "out")
            rep = split.quality_report
            self.assertEqual(rep["clean_row_count"], 1)
            self.assertEqual(rep["hidden_test_rows_excluded"], 1)
            self.assertEqual(rep["duplicates_removed"], 1)
            self.assertEqual(sorted(rep["leakage_columns_dropped"]), ["closed_by", "resolved_at"])

    def test_03_full_verified_resolution_and_reopen_lifecycle(self) -> None:
        # 1. Consumer files Unicode (Hindi + English) complaint
        created_res = self.client.post(
            "/api/complaints",
            json={
                "text": "बिजली के खंभे से चिंगारी निकल रही है near Sector 14 school gate sparking",
                "consumer_account": "4821 7730 15",
                "original_language": "hi",
                "location": {"lat": 28.9846, "lng": 77.0190, "label": "Sector 14 Sub-Division"},
            },
        )
        self.assertEqual(created_res.status_code, 201)
        cid = created_res.json()["id"]
        self.assertEqual(created_res.json()["lifecycle_stage"], "AI_ANALYSED")
        self.assertEqual(created_res.json()["original_language"], "hi")
        self.assertTrue(created_res.json()["safety_flag"])

        # 2. Officer reviews & overrides -> records structured feedback (never auto-retrains)
        rev = self.client.post(
            f"/api/complaints/{cid}/review",
            headers=self._hdr(self.op_token),
            json={"action": "CORRECT", "office": "Sector 14 Sub-Division", "comment": "Confirmed priority"},
        )
        self.assertEqual(rev.status_code, 200)

        fbk = self.client.get("/api/feedback", headers=self._hdr(self.op_token))
        self.assertEqual(fbk.status_code, 200)
        matching = [item for item in fbk.json()["items"] if item["complaint_id"] == cid]
        self.assertGreaterEqual(len(matching), 1)
        self.assertFalse(matching[0]["approved_for_retraining"])

        # 3. Officer assigns field crew
        asgn = self.client.post(
            f"/api/complaints/{cid}/assign",
            headers=self._hdr(self.op_token),
            json={"assigned_to": "Rajesh Kumar", "notes": "Immediate dispatch"},
        )
        self.assertEqual(asgn.status_code, 200)
        self.assertEqual(asgn.json()["lifecycle_stage"], "ASSIGNED")

        # 4. Field technician completes -> MUST NOT auto-close to RESOLVED or clear safety_flag
        tech_done = self.client.post(
            f"/api/technician/tasks/{cid}/complete",
            headers=self._hdr(self.tech_token),
            json={
                "notes": "Isolated feeder and replaced sparking insulator",
                "proof_photo_url": "/evidence/school-pole-spark.png",
                "checklist_completed": ["PPE", "LOTO"],
            },
        )
        self.assertEqual(tech_done.status_code, 200)
        self.assertEqual(tech_done.json()["lifecycle_stage"], "FIELD_COMPLETED_PENDING_VERIFICATION")
        self.assertEqual(tech_done.json()["status"], "IN_PROGRESS")
        self.assertTrue(tech_done.json()["safety_flag"])
        self.assertTrue(tech_done.json()["verification_required"])

        # 5. Consumer cannot perform department verification (403)
        bad_verify = self.client.post(
            f"/api/complaints/{cid}/verify",
            headers=self._hdr(self.con_token),
            json={"outcome": "VERIFIED", "notes": "Trying self verify"},
        )
        self.assertEqual(bad_verify.status_code, 403)

        # 6. Consumer cannot confirm BEFORE department verification (409)
        early_confirm = self.client.post(
            f"/api/complaints/{cid}/confirm",
            headers=self._hdr(self.con_token),
            json={"outcome": "CONFIRMED", "notes": "Too early"},
        )
        self.assertEqual(early_confirm.status_code, 409)

        # 7. Operator performs department verification
        dept_ver = self.client.post(
            f"/api/complaints/{cid}/verify",
            headers=self._hdr(self.op_token),
            json={"outcome": "VERIFIED", "notes": "Supervisor verified photo & voltage test", "clear_safety_flag": True},
        )
        self.assertEqual(dept_ver.status_code, 200)
        self.assertEqual(dept_ver.json()["lifecycle_stage"], "DEPARTMENT_VERIFIED")
        self.assertFalse(dept_ver.json()["safety_flag"])

        # 8. Consumer confirms -> CONSUMER_CONFIRMED -> RESOLVED
        confirm = self.client.post(
            f"/api/complaints/{cid}/confirm",
            headers=self._hdr(self.con_token),
            json={"outcome": "CONFIRMED", "notes": "Supply safe and stable now"},
        )
        self.assertEqual(confirm.status_code, 200)
        self.assertEqual(confirm.json()["lifecycle_stage"], "RESOLVED")
        self.assertEqual(confirm.json()["status"], "RESOLVED")

        # 9. Consumer reopens -> preserves full earlier history
        reopen = self.client.post(
            f"/api/complaints/{cid}/reopen",
            headers=self._hdr(self.con_token),
            json={"reason": "Minor sparking reappeared after rain"},
        )
        self.assertEqual(reopen.status_code, 200)
        self.assertEqual(reopen.json()["lifecycle_stage"], "REOPENED")
        self.assertEqual(reopen.json()["reopen_count"], 1)

        hist = self.client.get(f"/api/complaints/{cid}/history")
        self.assertEqual(hist.status_code, 200)
        stages = [e["to_stage"] for e in hist.json()["events"]]
        self.assertIn("AI_ANALYSED", stages)
        self.assertIn("FIELD_COMPLETED_PENDING_VERIFICATION", stages)
        self.assertIn("DEPARTMENT_VERIFIED", stages)
        self.assertIn("CONSUMER_CONFIRMED", stages)
        self.assertIn("RESOLVED", stages)
        self.assertIn("REOPENED", stages)

        # Evidence linked cleanly
        ev = self.client.get(f"/api/complaints/{cid}/evidence")
        self.assertEqual(ev.status_code, 200)
        self.assertGreaterEqual(len(ev.json()), 1)

    def test_04_duplicates_clusters_sla_and_languages(self) -> None:
        dups = self.client.get("/api/complaints/DEMO-101/duplicates", headers=self._hdr(self.op_token))
        self.assertEqual(dups.status_code, 200)
        self.assertIn("candidates", dups.json())

        clusters = self.client.get("/api/intelligence/clusters", headers=self._hdr(self.op_token))
        self.assertEqual(clusters.status_code, 200)
        self.assertGreaterEqual(clusters.json()["count"], 1)
        cl = clusters.json()["clusters"][0]
        self.assertIn("not proof", cl["notice"].lower())

        cl_rev = self.client.post(
            "/api/intelligence/clusters/review",
            headers=self._hdr(self.op_token),
            json={"item_key": cl["cluster_id"], "decision": "NEEDS_FIELD_CHECK", "notes": "Verify feeder load"},
        )
        self.assertEqual(cl_rev.status_code, 200)

        sla = self.client.get("/api/sla/summary", headers=self._hdr(self.op_token))
        self.assertEqual(sla.status_code, 200)
        self.assertIn("confirmed_breached_count", sla.json())
        self.assertIn("predicted_high_risk_count", sla.json())
        self.assertIn("not an official", sla.json()["disclaimer"].lower())

        langs = self.client.get("/api/languages")
        self.assertEqual(langs.status_code, 200)
        entries = langs.json()["languages"]
        self.assertGreaterEqual(len(entries), 22)
        operational = [l["code"] for l in entries if l["status"] == "operational"]
        self.assertEqual(sorted(operational), ["en", "hi"])

    def test_05_security_headers_and_template_loads(self) -> None:
        r = self.client.get("/health")
        self.assertEqual(r.headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(r.headers.get("x-frame-options"), "DENY")
        tpl = load_mapping_config(Path(__file__).resolve().parent.parent / "ml" / "column_mapping.template.json")
        self.assertIn("required_columns", tpl)
        self.assertIn("hidden_test_cutoff_iso", tpl)


if __name__ == "__main__":
    unittest.main()
