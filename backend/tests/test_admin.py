"""Backend tests for role-based access control and admin dashboard endpoints."""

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
from app.services.admin_service import seed_admin_account


class AdminPermissionsAndEndpointsTestCase(unittest.TestCase):
    """Verify student role enforcement, admin seeding, and admin-only endpoints."""

    STUDENT_EMAIL = "unittest.student@bookloop.edu"
    ADMIN_EMAIL = "unittest.admin@bookloop.edu"
    PASSWORD = "TestUser2026!"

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

            test_users = list(
                users_col.find(
                    {"email": {"$in": [self.STUDENT_EMAIL, self.ADMIN_EMAIL]}},
                    {"_id": 1},
                )
            )
            user_ids = [doc["_id"] for doc in test_users]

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

    def _register_student_and_get_token(self):
        res = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Unit Test Student",
                "email": self.STUDENT_EMAIL,
                "university": "BookLoop U",
                "password": self.PASSWORD,
                "role": "admin",  # Must be ignored; user must become 'student'
            },
        )
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertEqual(data["user"]["role"], "student")
        return data["user"], data["token"]

    def _seed_admin_and_login(self):
        with self.app.app_context():
            seed_result = seed_admin_account(
                email=self.ADMIN_EMAIL,
                password=self.PASSWORD,
                full_name="Unit Test Admin",
            )
            self.assertEqual(seed_result["user"]["role"], "admin")

        res = self.client.post(
            "/api/auth/login",
            json={"email": self.ADMIN_EMAIL, "password": self.PASSWORD},
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["user"]["role"], "admin")
        return data["user"], data["token"]

    def test_registration_always_assigns_student_role(self):
        user, _ = self._register_student_and_get_token()
        self.assertEqual(user["role"], "student")

    def test_seed_admin_rejects_missing_credentials(self):
        with self.app.app_context():
            with self.assertRaises(ValueError):
                seed_admin_account(email="", password=self.PASSWORD)
            with self.assertRaises(ValueError):
                seed_admin_account(email=self.ADMIN_EMAIL, password="short")

    def test_unauthenticated_cannot_access_admin_endpoints(self):
        for method, path in [
            ("GET", "/api/admin/stats"),
            ("GET", "/api/admin/users"),
            ("GET", "/api/admin/users/000000000000000000000000"),
            ("GET", "/api/admin/books"),
            ("DELETE", "/api/admin/books/000000000000000000000000"),
            ("GET", "/api/admin/requests"),
        ]:
            res = self.client.open(path, method=method)
            self.assertEqual(res.status_code, 401, f"{method} {path} should return 401")

    def test_student_forbidden_from_all_admin_endpoints(self):
        student_user, student_token = self._register_student_and_get_token()
        headers = {"Authorization": f"Bearer {student_token}"}

        for method, path in [
            ("GET", "/api/admin/stats"),
            ("GET", "/api/admin/users"),
            ("GET", f"/api/admin/users/{student_user['id']}"),
            ("GET", "/api/admin/books"),
            ("DELETE", "/api/admin/books/000000000000000000000000"),
            ("GET", "/api/admin/requests"),
        ]:
            res = self.client.open(path, method=method, headers=headers)
            self.assertEqual(res.status_code, 403, f"{method} {path} should return 403")

    def test_admin_can_view_stats_users_books_requests_and_delete_book(self):
        student_user, student_token = self._register_student_and_get_token()
        _, admin_token = self._seed_admin_and_login()

        student_headers = {"Authorization": f"Bearer {student_token}"}
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        # Student creates a book listing
        book_res = self.client.post(
            "/api/books",
            headers=student_headers,
            json={
                "title": "Admin Test Algorithms",
                "author": "Test Author",
                "category": "Computer Science",
                "course_code": "ADM101",
                "description": "Test listing created for admin dashboard verification.",
                "condition": "Good",
                "exchange_type": "Sell",
                "price": 18,
                "campus": "North Library",
            },
        )
        self.assertEqual(book_res.status_code, 201)
        book_id = book_res.get_json()["book"]["id"]

        # Admin stats
        stats_res = self.client.get("/api/admin/stats", headers=admin_headers)
        self.assertEqual(stats_res.status_code, 200)
        stats = stats_res.get_json()["stats"]
        for key in (
            "total_users",
            "total_books",
            "available_books",
            "total_requests",
            "pending_requests",
        ):
            self.assertIn(key, stats)
        self.assertGreaterEqual(stats["total_users"], 2)
        self.assertGreaterEqual(stats["total_books"], 1)

        # Admin users list & details never expose password_hash or token
        users_res = self.client.get("/api/admin/users", headers=admin_headers)
        self.assertEqual(users_res.status_code, 200)
        users_data = users_res.get_json()["users"]
        self.assertTrue(any(u["email"] == self.STUDENT_EMAIL for u in users_data))
        for u in users_data:
            self.assertNotIn("password_hash", u)
            self.assertNotIn("password", u)
            self.assertNotIn("token", u)

        detail_res = self.client.get(
            f"/api/admin/users/{student_user['id']}", headers=admin_headers
        )
        self.assertEqual(detail_res.status_code, 200)
        detail = detail_res.get_json()["user"]
        self.assertNotIn("password_hash", detail)
        self.assertEqual(detail["activity"]["books_count"], 1)

        # Admin requests filtering
        req_res = self.client.get("/api/admin/requests?status=Pending", headers=admin_headers)
        self.assertEqual(req_res.status_code, 200)
        bad_req_res = self.client.get("/api/admin/requests?status=Unknown", headers=admin_headers)
        self.assertEqual(bad_req_res.status_code, 400)

        # Admin lists & deletes book
        books_res = self.client.get("/api/admin/books", headers=admin_headers)
        self.assertEqual(books_res.status_code, 200)
        self.assertTrue(any(b["id"] == book_id for b in books_res.get_json()["books"]))

        del_res = self.client.delete(
            f"/api/admin/books/{book_id}", headers=admin_headers
        )
        self.assertEqual(del_res.status_code, 200)
        get_deleted = self.client.get(f"/api/books/{book_id}")
        self.assertEqual(get_deleted.status_code, 404)


if __name__ == "__main__":
    unittest.main()
