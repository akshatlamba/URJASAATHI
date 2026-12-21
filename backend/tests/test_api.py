from __future__ import annotations

import os
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

# Point tests at an isolated temporary SQLite database before importing app
_TMP_DIR = tempfile.TemporaryDirectory()
_TEST_DB = Path(_TMP_DIR.name) / "test_urjasathi.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"
os.environ["SEED_DEMO_DATA"] = "true"

from app.database import engine  # noqa: E402
from app.main import create_app  # noqa: E402


class UrjasathiBackendTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.app = create_app()
        cls.client_cm = TestClient(cls.app)
        cls.client = cls.client_cm.__enter__()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client_cm.__exit__(None, None, None)
        engine.dispose()
        _TMP_DIR.cleanup()

    def test_01_health(self) -> None:
        r = self.client.get("/health")
        self.assertEqual(r.status_code, 200)
        data = r.json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["database"], "sqlite")

    def test_02_auth_login_success_and_me(self) -> None:
        r = self.client.post(
            "/auth/login",
            json={
                "email": "operator@demo.urjasathi.in",
                "password": "demo123",
                "role": "OPERATOR",
            },
        )
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(body["user"]["name"], "Neha Sharma")
        self.assertEqual(body["user"]["role"], "OPERATOR")
        self.assertTrue(body["token"])

        me = self.client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {body['token']}"},
        )
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["email"], "operator@demo.urjasathi.in")

    def test_03_auth_consumer_number_login(self) -> None:
        r = self.client.post(
            "/auth/login",
            json={
                "email": "4821773015",
                "password": "demo123",
                "role": "CONSUMER",
            },
        )
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["user"]["name"], "Ravi Kumar")

    def test_04_auth_wrong_password_and_role_mismatch(self) -> None:
        bad = self.client.post(
            "/auth/login",
            json={
                "email": "operator@demo.urjasathi.in",
                "password": "wrong",
                "role": "OPERATOR",
            },
        )
        self.assertEqual(bad.status_code, 401)
        self.assertEqual(bad.json()["detail"], "Incorrect email or password")

        mismatch = self.client.post(
            "/auth/login",
            json={
                "email": "consumer@demo.urjasathi.in",
                "password": "demo123",
                "role": "OPERATOR",
            },
        )
        self.assertEqual(mismatch.status_code, 403)
        self.assertEqual(mismatch.json()["detail"], "This account is not an Operator account")

    def test_05_list_complaints_sorted_safety_first(self) -> None:
        r = self.client.get("/api/complaints")
        self.assertEqual(r.status_code, 200)
        items = r.json()
        self.assertGreaterEqual(len(items), 14)
        # First two must be safety-flagged hazards
        self.assertTrue(items[0]["safety_flag"])
        self.assertTrue(items[1]["safety_flag"])
        self.assertEqual(items[0]["id"], "DEMO-101")

    def test_06_submit_safety_complaint_overrides_confidence(self) -> None:
        r = self.client.post(
            "/api/complaints",
            json={
                "text": "Electric pole near school gate sparking heavily since morning",
                "consumer_account": "4821 7730 15",
                "location": {
                    "lat": 28.9845,
                    "lng": 77.0189,
                    "label": "Sector 14 Sub-Division",
                },
            },
        )
        self.assertEqual(r.status_code, 201)
        created = r.json()
        self.assertTrue(created["safety_flag"])
        self.assertEqual(created["priority"], "URGENT")
        self.assertEqual(created["category"], "SAFETY")
        self.assertIsNotNone(created["safety_rule"])
        self.assertTrue(created["needs_review"])
        self.assertGreaterEqual(len(created["reasons"]), 1)

    def test_07_review_escalation_writes_audit_log(self) -> None:
        login_res = self.client.post(
            "/auth/login",
            json={
                "email": "admin@demo.urjasathi.in",
                "password": "demo123",
                "role": "ADMIN",
            },
        )
        token = login_res.json()["token"]

        rev = self.client.post(
            "/api/complaints/DEMO-101/review",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "complaint_id": "DEMO-101",
                "action": "ESCALATE",
                "category": "SAFETY",
                "office": "Sector 14 Sub-Division",
                "priority": "URGENT",
                "comment": "Dispatching safety crew immediately",
            },
        )
        self.assertEqual(rev.status_code, 200)
        updated = rev.json()
        self.assertEqual(updated["status"], "IN_PROGRESS")
        self.assertEqual(updated["priority"], "URGENT")
        self.assertFalse(updated["needs_review"])

        audit = self.client.get(
            "/api/audit-log",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(audit.status_code, 200)
        top = audit.json()[0]
        self.assertEqual(top["complaint_id"], "DEMO-101")
        self.assertEqual(top["final_decision"], "Escalated")
        self.assertEqual(top["reviewer"], "Arjun Mehta")
        self.assertTrue(top["changed"])

    def test_08_false_alarm_requires_reason(self) -> None:
        op_login = self.client.post(
            "/auth/login",
            json={
                "email": "operator@demo.urjasathi.in",
                "password": "demo123",
                "role": "OPERATOR",
            },
        )
        op_headers = {"Authorization": f"Bearer {op_login.json()['token']}"}

        empty = self.client.post(
            "/api/complaints/DEMO-104/false-alarm",
            headers=op_headers,
            json={"reason": " "},
        )
        self.assertEqual(empty.status_code, 422)

        ok = self.client.post(
            "/api/complaints/DEMO-104/false-alarm",
            headers=op_headers,
            json={"reason": "Telecom fiber cable, confirmed non-live by crew"},
        )
        self.assertEqual(ok.status_code, 200)
        self.assertFalse(ok.json()["safety_flag"])
        self.assertEqual(ok.json()["status"], "RESOLVED")

    def test_09_dashboard_stats_and_model_metrics(self) -> None:
        adm_login = self.client.post(
            "/auth/login",
            json={
                "email": "admin@demo.urjasathi.in",
                "password": "demo123",
                "role": "ADMIN",
            },
        )
        adm_headers = {"Authorization": f"Bearer {adm_login.json()['token']}"}

        stats = self.client.get("/api/dashboard/stats", headers=adm_headers)
        self.assertEqual(stats.status_code, 200)
        s = stats.json()
        self.assertGreaterEqual(s["total_count"], 15)
        self.assertIn("SUPPLY", s["by_category"])
        self.assertEqual(len(s["daily_volume"]), 7)

        metrics = self.client.get("/api/model/metrics", headers=adm_headers)
        self.assertEqual(metrics.status_code, 200)
        self.assertEqual(metrics.json()["confidence_threshold"], 0.75)

        upd = self.client.patch(
            "/api/model/threshold",
            headers=adm_headers,
            json={"confidence_threshold": 0.85},
        )
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.json()["confidence_threshold"], 0.85)

    def test_10_trained_artifact_serving_and_fallback_reasons(self) -> None:
        from app.ml.predictor import get_active_model_source, predict_complaint

        self.assertEqual(get_active_model_source(), "artifact")
        res = predict_complaint(
            text="Duplicate electricity invoice issued with wrong commercial tariff slab",
            consumer_account="4821 7730 15",
        )
        self.assertEqual(res.category, "BILLING")
        self.assertFalse(res.safety_flag)
        self.assertGreater(res.predicted_hours, 0)
        self.assertGreaterEqual(len(res.reasons), 1)

    def test_11_photo_upload_and_fetch(self) -> None:
        # 1x1 valid PNG pixel
        tiny_png_b64 = (
            "data:image/png;base64,"
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII="
        )
        bad = self.client.post(
            "/api/uploads/photo",
            json={"data_url": "data:text/plain;base64,aGVsbG8="},
        )
        self.assertEqual(bad.status_code, 400)

        up = self.client.post(
            "/api/uploads/photo",
            json={"data_url": tiny_png_b64, "filename": "pole.png"},
        )
        self.assertEqual(up.status_code, 201)
        body = up.json()
        self.assertTrue(body["url"].startswith("/api/uploads/"))
        self.assertEqual(body["content_type"], "image/png")

        fetched = self.client.get(body["url"])
        self.assertEqual(fetched.status_code, 200)
        self.assertEqual(fetched.headers["content-type"], "image/png")

        # Cleanup created test file
        from app.routers.uploads import UPLOADS_DIR

        test_file = UPLOADS_DIR / body["filename"]
        if test_file.exists():
            test_file.unlink()

    def test_12_otp_send_and_verify(self) -> None:
        bad_phone = self.client.post("/api/otp/send", json={"phone": "12345"})
        self.assertIn(bad_phone.status_code, (400, 422))

        sent = self.client.post("/api/otp/send", json={"phone": "98204 51920"})
        self.assertEqual(sent.status_code, 200)
        data = sent.json()
        self.assertTrue(data["sent"])
        self.assertTrue(data["demo_mode"])
        code = data["demo_code"]
        self.assertEqual(len(code), 4)

        wrong = self.client.post(
            "/api/otp/verify",
            json={"phone": "98204 51920", "code": "0000" if code != "0000" else "9999"},
        )
        self.assertEqual(wrong.status_code, 400)

        ok = self.client.post(
            "/api/otp/verify",
            json={"phone": "98204 51920", "code": code},
        )
        self.assertEqual(ok.status_code, 200)
        self.assertTrue(ok.json()["verified"])

    def test_13_rbac_rejects_unauthenticated_and_wrong_role(self) -> None:
        # Unauthenticated calls must return 401
        self.assertEqual(self.client.get("/api/dashboard/stats").status_code, 401)
        self.assertEqual(self.client.get("/api/audit-log").status_code, 401)
        self.assertEqual(self.client.get("/api/users").status_code, 401)
        self.assertEqual(
            self.client.patch("/api/model/threshold", json={"confidence_threshold": 0.7}).status_code,
            401,
        )

        # Consumer token must receive 403 on operator/admin/technician endpoints
        con = self.client.post(
            "/auth/login",
            json={"email": "consumer@demo.urjasathi.in", "password": "demo123", "role": "CONSUMER"},
        )
        con_headers = {"Authorization": f"Bearer {con.json()['token']}"}
        self.assertEqual(self.client.get("/api/dashboard/stats", headers=con_headers).status_code, 403)
        self.assertEqual(self.client.get("/api/audit-log", headers=con_headers).status_code, 403)
        self.assertEqual(
            self.client.post(
                "/api/complaints/DEMO-101/review",
                headers=con_headers,
                json={"action": "ACCEPT"},
            ).status_code,
            403,
        )

        # Operator token must receive 403 on admin-only endpoints
        op = self.client.post(
            "/auth/login",
            json={"email": "operator@demo.urjasathi.in", "password": "demo123", "role": "OPERATOR"},
        )
        op_headers = {"Authorization": f"Bearer {op.json()['token']}"}
        self.assertEqual(self.client.get("/api/users", headers=op_headers).status_code, 403)
        self.assertEqual(self.client.get("/api/audit-log", headers=op_headers).status_code, 403)
        self.assertEqual(
            self.client.patch(
                "/api/model/threshold",
                headers=op_headers,
                json={"confidence_threshold": 0.7},
            ).status_code,
            403,
        )

        # Technician token allowed on technician completion, blocked from admin
        tech = self.client.post(
            "/auth/login",
            json={"email": "technician@demo.urjasathi.in", "password": "demo123", "role": "TECHNICIAN"},
        )
        tech_headers = {"Authorization": f"Bearer {tech.json()['token']}"}
        self.assertEqual(self.client.get("/api/users", headers=tech_headers).status_code, 403)
        self.assertEqual(
            self.client.post(
                "/api/technician/tasks/DEMO-102/complete",
                headers=tech_headers,
                json={"notes": "Billing verified and resolved in field test"},
            ).status_code,
            200,
        )


if __name__ == "__main__":
    unittest.main()
