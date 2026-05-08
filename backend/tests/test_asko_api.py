"""ASKO API end-to-end backend tests."""
import io
import os
import time
import pytest
import requests
from PIL import Image

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://51307c9a-52d6-4b20-99d7-ba4712d3265c.preview.emergentagent.com").rstrip("/")
DEMO_EMAIL = "demo@asko.dev"
DEMO_PWD = "DemoDeveloper@2026"


def _png_bytes(color=(255, 80, 30), size=(96, 96)) -> bytes:
    img = Image.new("RGB", size, color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    return s


@pytest.fixture(scope="module")
def auth_session(session):
    r = session.post(f"{BASE_URL}/api/auth/login",
                     json={"email": DEMO_EMAIL, "password": DEMO_PWD})
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return session


# ------- Health & status -------
def test_healthz():
    r = requests.get(f"{BASE_URL}/api/healthz")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


def test_root():
    r = requests.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    j = r.json()
    assert j["service"] == "ASKO API"
    assert len(j["engines"]) == 7


def test_v1_status():
    r = requests.get(f"{BASE_URL}/api/v1/status")
    assert r.status_code == 200
    j = r.json()
    assert j["mongo"] == "ok"
    assert len(j["engines"]) == 7
    for k in ["tryon", "bg-remove", "bg-replace", "enhance", "color-shift", "model-swap", "parallax"]:
        assert k in j["engines"]


# ------- Auth -------
def test_login_invalid():
    r = requests.post(f"{BASE_URL}/api/auth/login",
                      json={"email": DEMO_EMAIL, "password": "wrongpass"})
    assert r.status_code == 401


def test_login_demo_and_me(auth_session):
    r = auth_session.get(f"{BASE_URL}/api/auth/me")
    assert r.status_code == 200
    me = r.json()
    assert me["email"] == DEMO_EMAIL
    assert me["role"] == "developer"
    assert "id" in me


def test_register_new_user(session):
    email = f"test_{int(time.time())}@asko.dev"
    r = requests.post(f"{BASE_URL}/api/auth/register",
                      json={"email": email, "password": "TestPass@2026", "name": "TEST_user"})
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["email"] == email
    assert j["role"] == "developer"


def test_refresh_then_logout():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PWD})
    assert r.status_code == 200
    r2 = s.post(f"{BASE_URL}/api/auth/refresh")
    assert r2.status_code == 200
    r3 = s.post(f"{BASE_URL}/api/auth/logout")
    assert r3.status_code == 200
    r4 = s.get(f"{BASE_URL}/api/auth/me")
    assert r4.status_code == 401


# ------- API keys -------
@pytest.fixture(scope="module")
def api_key(auth_session):
    r = auth_session.post(f"{BASE_URL}/api/keys", json={"name": "TEST_key"})
    assert r.status_code == 200, r.text
    j = r.json()
    assert "plaintext" in j
    assert j["plaintext"].startswith("asko_live_")
    assert "id" in j
    return j


def test_keys_list(auth_session, api_key):
    r = auth_session.get(f"{BASE_URL}/api/keys")
    assert r.status_code == 200
    keys = r.json()
    assert any(k["id"] == api_key["id"] for k in keys)


def test_api_key_auth_on_inference(api_key):
    files = {"image": ("a.png", _png_bytes(), "image/png")}
    headers = {"X-API-Key": api_key["plaintext"]}
    r = requests.post(f"{BASE_URL}/api/v1/bg-remove", files=files, headers=headers)
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["status"] == "succeeded"
    assert j["result_url"].startswith("/static/results/")


def test_api_key_invalid():
    files = {"image": ("a.png", _png_bytes(), "image/png")}
    r = requests.post(f"{BASE_URL}/api/v1/bg-remove",
                      files=files, headers={"X-API-Key": "asko_live_bad_key"})
    assert r.status_code == 401


# ------- Inference endpoints -------
def test_bg_remove(auth_session):
    files = {"image": ("a.png", _png_bytes(), "image/png")}
    r = auth_session.post(f"{BASE_URL}/api/v1/bg-remove", files=files)
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["status"] == "succeeded"
    assert j["kind"] == "bg-remove"
    # verify static is reachable
    res = requests.get(f"{BASE_URL}{j['result_url']}")
    assert res.status_code == 200
    assert res.headers.get("content-type", "").startswith("image/")


def test_bg_replace(auth_session):
    files = {
        "image": ("a.png", _png_bytes((255, 0, 0)), "image/png"),
        "background": ("b.png", _png_bytes((0, 0, 255)), "image/png"),
    }
    r = auth_session.post(f"{BASE_URL}/api/v1/bg-replace", files=files, data={"fit": "cover"})
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "succeeded"


def test_color_shift(auth_session):
    files = {"image": ("a.png", _png_bytes(), "image/png")}
    r = auth_session.post(f"{BASE_URL}/api/v1/color-shift",
                          files=files, data={"target_color": "#FF0044", "region": "full"})
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "succeeded"


def test_enhance(auth_session):
    files = {"image": ("a.png", _png_bytes(), "image/png")}
    r = auth_session.post(f"{BASE_URL}/api/v1/enhance", files=files, data={"scale": 2})
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["status"] == "succeeded"
    assert j["kind"] == "enhance"


def test_tryon(auth_session):
    files = {
        "person": ("p.png", _png_bytes((230, 200, 180), (192, 256)), "image/png"),
        "garment": ("g.png", _png_bytes((20, 60, 200)), "image/png"),
    }
    r = auth_session.post(f"{BASE_URL}/api/v1/tryon", files=files, data={"category": "tops"})
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "succeeded"


def test_model_swap(auth_session):
    files = {
        "source": ("s.png", _png_bytes((230, 200, 180)), "image/png"),
        "target": ("t.png", _png_bytes((220, 190, 170)), "image/png"),
    }
    r = auth_session.post(f"{BASE_URL}/api/v1/model-swap", files=files)
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "succeeded"


def test_parallax(auth_session):
    files = {"image": ("a.png", _png_bytes(color=(120, 80, 200), size=(192, 256)), "image/png")}
    r = auth_session.post(f"{BASE_URL}/api/v1/parallax",
                          files=files, data={"motion": "orbit", "duration": 1.5})
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["status"] == "succeeded"
    assert j["result_url"].endswith(".mp4")
    res = requests.get(f"{BASE_URL}{j['result_url']}")
    assert res.status_code == 200


# ------- Jobs -------
def test_jobs_list_and_get(auth_session):
    r = auth_session.get(f"{BASE_URL}/api/v1/jobs")
    assert r.status_code == 200
    jobs = r.json()
    assert isinstance(jobs, list)
    assert len(jobs) >= 1
    jid = jobs[0]["id"]
    r2 = auth_session.get(f"{BASE_URL}/api/v1/jobs/{jid}")
    assert r2.status_code == 200
    assert r2.json()["id"] == jid


def test_jobs_filter_by_kind(auth_session):
    r = auth_session.get(f"{BASE_URL}/api/v1/jobs", params={"kind": "bg-remove"})
    assert r.status_code == 200
    for j in r.json():
        assert j["kind"] == "bg-remove"


# ------- Usage -------
def test_usage(auth_session):
    r = auth_session.get(f"{BASE_URL}/api/v1/usage")
    assert r.status_code == 200
    j = r.json()
    assert "total_requests" in j
    assert "total_credits" in j
    assert "by_kind" in j
    assert isinstance(j["daily"], list)
    assert j["total_requests"] >= 1


# ------- Webhooks -------
def test_webhook_crud(auth_session):
    r = auth_session.post(f"{BASE_URL}/api/webhooks",
                          json={"url": "https://example.com/hook", "events": ["job.completed"]})
    assert r.status_code == 200, r.text
    j = r.json()
    assert "secret" in j and j["secret"].startswith("whsec_")
    wid = j["id"]

    r2 = auth_session.get(f"{BASE_URL}/api/webhooks")
    assert r2.status_code == 200
    assert any(w["id"] == wid for w in r2.json())

    r3 = auth_session.delete(f"{BASE_URL}/api/webhooks/{wid}")
    assert r3.status_code == 200

    r4 = auth_session.get(f"{BASE_URL}/api/webhooks")
    assert not any(w["id"] == wid for w in r4.json())


# ------- API key revoke (last) -------
def test_revoke_api_key(auth_session, api_key):
    r = auth_session.delete(f"{BASE_URL}/api/keys/{api_key['id']}")
    assert r.status_code == 200
    # using revoked key should fail
    files = {"image": ("a.png", _png_bytes(), "image/png")}
    r2 = requests.post(f"{BASE_URL}/api/v1/bg-remove",
                       files=files, headers={"X-API-Key": api_key["plaintext"]})
    assert r2.status_code == 401
