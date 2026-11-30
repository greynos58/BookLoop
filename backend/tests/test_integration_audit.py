"""Comprehensive backend integration tests covering Auth, Books, Requests, and Audit fixes."""

import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app
from app.models.book_model import get_books_collection
from app.models.request_model import get_requests_collection
from app.models.user_model import get_users_collection


class FullIntegrationAuditTestCase(unittest.TestCase):
    """End-to-end backend tests across Auth, Book CRUD, and Exchange Requests."""

    EMAIL_A = "audit.student.a@bookloop.edu"
    EMAIL_B = "audit.student.b@bookloop.edu"
    PASSWORD = "AuditUser2026!"

    @classmethod
    def setUpClass(cls):
        cls.app = create_app()
        cls.app.config["TESTING"] = True
        cls.client = cls.app.test_client()

    def setUp(self):
        self._cleanup()

    def tearDown(self):
        self._cleanup()

    def _cleanup(self):
        with self.app.app_context():
            users_col = get_users_collection()
            books_col = get_books_collection()
            reqs_col = get_requests_collection()

            user_ids = [
                d["_id"]
                for d in users_col.find(
                    {"email": {"$in": [self.EMAIL_A, self.EMAIL_B]}}, {"_id": 1}
                )
            ]
            if user_ids:
                book_ids = [
                    b["_id"]
                    for b in books_col.find({"owner_id": {"$in": user_ids}}, {"_id": 1})
                ]
                if book_ids:
                    reqs_col.delete_many(
                        {
                            "$or": [
                                {"requested_book_id": {"$in": book_ids}},
                                {"offered_book_id": {"$in": book_ids}},
                            ]
                        }
                    )
                reqs_col.delete_many(
                    {
                        "$or": [
                            {"requester_id": {"$in": user_ids}},
                            {"owner_id": {"$in": user_ids}},
                        ]
                    }
                )
                books_col.delete_many({"owner_id": {"$in": user_ids}})
                users_col.delete_many({"_id": {"$in": user_ids}})

    def _register_and_headers(self, name: str, email: str):
        res = self.client.post(
            "/api/auth/register",
            json={
                "full_name": name,
                "email": email,
                "university": "Audit University",
                "password": self.PASSWORD,
            },
        )
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        return data["user"], {"Authorization": f"Bearer {data['token']}"}

    def test_health_and_auth_no_secret_leak(self):
        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.get_json()["database"]["status"], "connected")

        user_a, headers_a = self._register_and_headers("Audit A", self.EMAIL_A)
        self.assertNotIn("password_hash", user_a)
        self.assertNotIn("password", user_a)

        # Duplicate email blocked
        dup = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Audit A Dup",
                "email": self.EMAIL_A.upper(),
                "password": self.PASSWORD,
            },
        )
        self.assertEqual(dup.status_code, 409)

        me = self.client.get("/api/auth/me", headers=headers_a)
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.get_json()["user"]["email"], self.EMAIL_A)

    def test_price_nan_inf_bool_rejected(self):
        _, headers_a = self._register_and_headers("Audit A", self.EMAIL_A)
        for bad_price in ("nan", "inf", "-inf", True, -5):
            res = self.client.post(
                "/api/books",
                headers=headers_a,
                json={
                    "title": "Edge Price Book",
                    "author": "Validator",
                    "category": "Computer Science",
                    "course_code": "AUD101",
                    "description": "Testing finite numeric price validation.",
                    "condition": "Good",
                    "exchange_type": "Sell",
                    "price": bad_price,
                    "campus": "North Campus",
                },
            )
            self.assertEqual(res.status_code, 400, f"Price {bad_price!r} must fail 400")

    def test_full_books_ownership_and_exchange_lifecycle(self):
        _, headers_a = self._register_and_headers("Audit A", self.EMAIL_A)
        _, headers_b = self._register_and_headers("Audit B", self.EMAIL_B)

        # Student A creates Book A1 (target) and Book A2 (for delete cleanup check)
        b1_res = self.client.post(
            "/api/books",
            headers=headers_a,
            json={
                "title": "Compiler Design",
                "author": "Alfred Aho",
                "category": "Computer Science",
                "course_code": "AUD401",
                "description": "Dragon book in great condition for compiler course.",
                "condition": "Like New",
                "exchange_type": "Exchange",
                "campus": "Engineering Hall",
            },
        )
        self.assertEqual(b1_res.status_code, 201)
        b1_id = b1_res.get_json()["book"]["id"]

        b2_res = self.client.post(
            "/api/books",
            headers=headers_a,
            json={
                "title": "Discrete Structures",
                "author": "Kenneth Rosen",
                "category": "Mathematics",
                "course_code": "AUD201",
                "description": "Textbook for discrete mathematics.",
                "condition": "Good",
                "exchange_type": "Sell",
                "price": 15,
                "campus": "Math Building",
            },
        )
        self.assertEqual(b2_res.status_code, 201)
        b2_id = b2_res.get_json()["book"]["id"]

        # Student B cannot edit or delete Student A's book
        self.assertEqual(
            self.client.put(
                f"/api/books/{b1_id}",
                headers=headers_b,
                json={
                    "title": "Tampered",
                    "author": "Someone",
                    "category": "Computer Science",
                    "course_code": "AUD401",
                    "description": "Unauthorized edit attempt.",
                    "condition": "Good",
                    "exchange_type": "Free",
                    "campus": "Nowhere",
                },
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.delete(f"/api/books/{b1_id}", headers=headers_b).status_code,
            403,
        )

        # Student B searches and views Book A1
        search_res = self.client.get("/api/books?q=AUD401")
        self.assertEqual(search_res.status_code, 200)
        self.assertTrue(any(b["id"] == b1_id for b in search_res.get_json()["books"]))

        # Student B sends a Simple request on Book A2, then Student A deletes Book A2 -> pending request becomes Rejected
        req_b2 = self.client.post(
            "/api/requests",
            headers=headers_b,
            json={
                "requested_book_id": b2_id,
                "request_type": "Simple",
                "message": "Interested in buying Discrete Structures.",
            },
        )
        self.assertEqual(req_b2.status_code, 201)
        req_b2_id = req_b2.get_json()["request"]["id"]

        del_b2 = self.client.delete(f"/api/books/{b2_id}", headers=headers_a)
        self.assertEqual(del_b2.status_code, 200)
        req_b2_after = self.client.get(
            f"/api/requests/{req_b2_id}", headers=headers_b
        )
        self.assertEqual(req_b2_after.status_code, 200)
        self.assertEqual(req_b2_after.get_json()["request"]["status"], "Rejected")

        # Student B creates Book B1 and sends Book-for-Book Exchange on Book A1
        bb_res = self.client.post(
            "/api/books",
            headers=headers_b,
            json={
                "title": "Computer Architecture",
                "author": "David Patterson",
                "category": "Computer Science",
                "course_code": "AUD310",
                "description": "Clean copy available for CS swap.",
                "condition": "Mint",
                "exchange_type": "Exchange",
                "campus": "Main Library",
            },
        )
        self.assertEqual(bb_res.status_code, 201)
        bb_id = bb_res.get_json()["book"]["id"]

        ex_res = self.client.post(
            "/api/requests",
            headers=headers_b,
            json={
                "requested_book_id": b1_id,
                "request_type": "Exchange",
                "offered_book_id": bb_id,
                "message": "Swap Computer Architecture for Compiler Design?",
            },
        )
        self.assertEqual(ex_res.status_code, 201)
        ex_id = ex_res.get_json()["request"]["id"]

        # Student A accepts the exchange request -> both books marked Exchanged
        acc_res = self.client.put(f"/api/requests/{ex_id}/accept", headers=headers_a)
        self.assertEqual(acc_res.status_code, 200)
        self.assertEqual(acc_res.get_json()["request"]["status"], "Accepted")
        self.assertEqual(
            self.client.get(f"/api/books/{b1_id}").get_json()["book"]["status"],
            "Exchanged",
        )
        self.assertEqual(
            self.client.get(f"/api/books/{bb_id}").get_json()["book"]["status"],
            "Exchanged",
        )


if __name__ == "__main__":
    unittest.main()
