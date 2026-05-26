"""Backend API tests for Mini CRM."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") if os.environ.get("REACT_APP_BACKEND_URL") else "https://lead-manager-123.preview.emergentagent.com"
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@crm.com"
ADMIN_PASSWORD = "Admin@123"


@pytest.fixture(scope="session")
def token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "access_token" in data
    assert data["user"]["email"] == ADMIN_EMAIL
    return data["access_token"]


@pytest.fixture(scope="session")
def auth_headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ---------------- Auth ----------------
class TestAuth:
    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"}, timeout=15)
        assert r.status_code == 401

    def test_me_without_token(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401

    def test_me_with_token(self, auth_headers):
        r = requests.get(f"{API}/auth/me", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body["email"] == ADMIN_EMAIL
        assert "id" in body


# ---------------- Public Leads ----------------
class TestPublicLead:
    def test_create_public_lead(self):
        suffix = uuid.uuid4().hex[:6]
        payload = {
            "name": f"TEST_Public_{suffix}",
            "email": f"test_public_{suffix}@example.com",
            "phone": "+1234567890",
            "company": "TestCo",
            "source": "Website",
            "message": "hello from contact form",
        }
        r = requests.post(f"{API}/public/leads", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["name"] == payload["name"]
        assert data["email"] == payload["email"]
        assert data["status"] == "New"
        assert "id" in data


# ---------------- Admin Leads CRUD ----------------
class TestLeadsCRUD:
    created_id = None

    def test_create_lead(self, auth_headers):
        suffix = uuid.uuid4().hex[:6]
        payload = {
            "name": f"TEST_Admin_{suffix}",
            "email": f"test_admin_{suffix}@example.com",
            "phone": "+19999999999",
            "company": "AdminCorp",
            "source": "Manual",
        }
        r = requests.post(f"{API}/leads", headers=auth_headers, json=payload, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["name"] == payload["name"]
        assert data["status"] == "New"
        TestLeadsCRUD.created_id = data["id"]

    def test_get_single_lead(self, auth_headers):
        assert TestLeadsCRUD.created_id
        r = requests.get(f"{API}/leads/{TestLeadsCRUD.created_id}", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        assert r.json()["id"] == TestLeadsCRUD.created_id

    def test_list_leads(self, auth_headers):
        r = requests.get(f"{API}/leads", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        leads = r.json()
        assert isinstance(leads, list)
        assert any(l["id"] == TestLeadsCRUD.created_id for l in leads)

    def test_list_leads_filters(self, auth_headers):
        r = requests.get(f"{API}/leads?status=New&sort=newest", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        for l in r.json():
            assert l["status"] == "New"

    def test_list_leads_search(self, auth_headers):
        r = requests.get(f"{API}/leads?search=TEST_Admin", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        assert any(l["id"] == TestLeadsCRUD.created_id for l in r.json())

    def test_update_status_valid(self, auth_headers):
        r = requests.patch(
            f"{API}/leads/{TestLeadsCRUD.created_id}/status",
            headers=auth_headers,
            json={"status": "Contacted"},
            timeout=15,
        )
        assert r.status_code == 200
        assert r.json()["status"] == "Contacted"
        # verify persisted
        g = requests.get(f"{API}/leads/{TestLeadsCRUD.created_id}", headers=auth_headers, timeout=15)
        assert g.json()["status"] == "Contacted"

    def test_update_status_invalid(self, auth_headers):
        r = requests.patch(
            f"{API}/leads/{TestLeadsCRUD.created_id}/status",
            headers=auth_headers,
            json={"status": "BOGUS"},
            timeout=15,
        )
        assert r.status_code == 400

    def test_add_note(self, auth_headers):
        r = requests.post(
            f"{API}/leads/{TestLeadsCRUD.created_id}/notes",
            headers=auth_headers,
            json={"content": "TEST note content"},
            timeout=15,
        )
        assert r.status_code == 200
        note = r.json()
        assert note["content"] == "TEST note content"
        # verify persisted in lead.notes
        g = requests.get(f"{API}/leads/{TestLeadsCRUD.created_id}", headers=auth_headers, timeout=15)
        notes = g.json()["notes"]
        assert any(n["content"] == "TEST note content" for n in notes)

    def test_export_csv(self, auth_headers):
        r = requests.get(f"{API}/leads/export/csv", headers=auth_headers, timeout=20)
        assert r.status_code == 200, f"CSV export failed: {r.status_code} {r.text[:200]}"
        assert "text/csv" in r.headers.get("Content-Type", "")
        assert "Name,Email" in r.text or "Name" in r.text.splitlines()[0]

    def test_delete_lead(self, auth_headers):
        r = requests.delete(f"{API}/leads/{TestLeadsCRUD.created_id}", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        g = requests.get(f"{API}/leads/{TestLeadsCRUD.created_id}", headers=auth_headers, timeout=15)
        assert g.status_code == 404


# ---------------- Analytics ----------------
class TestAnalytics:
    def test_summary(self, auth_headers):
        r = requests.get(f"{API}/analytics/summary", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        for key in ["total", "new", "contacted", "converted", "conversion_rate", "timeseries", "sources"]:
            assert key in d
        assert isinstance(d["timeseries"], list)
        assert len(d["timeseries"]) == 7


# ---------------- Activity ----------------
class TestActivity:
    def test_activity_log(self, auth_headers):
        r = requests.get(f"{API}/activity", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        logs = r.json()
        assert isinstance(logs, list)
        if len(logs) >= 2:
            # newest first
            assert logs[0]["created_at"] >= logs[-1]["created_at"]
