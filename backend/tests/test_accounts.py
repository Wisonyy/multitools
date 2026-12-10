import io
from datetime import timedelta

import pikepdf
import pytest
from fastapi.testclient import TestClient

from app import accounts, config, storage
from app.db import SessionLocal, StoredFile, init_db, utcnow
from app.main import app

ORIGIN = {"Origin": "http://localhost:5173"}


def pdf_bytes() -> bytes:
    pdf = pikepdf.new()
    pdf.add_blank_page()
    out = io.BytesIO()
    pdf.save(out)
    return out.getvalue()


def fake_google(sub="111", email="ana@example.com", verified=True):
    def verify(credential):
        if credential != "x" * 30:
            raise ValueError("firma no válida")
        return {"iss": "https://accounts.google.com", "sub": sub, "email": email, "email_verified": verified, "name": "Ana"}

    return verify


@pytest.fixture
def client(monkeypatch):
    init_db()
    monkeypatch.setattr(accounts, "verify_google_credential", fake_google())
    # La cookie es «Secure»: el cliente de pruebas usa https para que se envíe
    with TestClient(app, base_url="https://testserver") as c:
        yield c


def login(c, **kw):
    if kw:
        accounts.verify_google_credential = fake_google(**kw)
    return c.post("/api/auth/google", json={"credential": "x" * 30}, headers=ORIGIN)


def test_me_without_session(client):
    r = client.get("/api/auth/me")
    assert r.json() == {"enabled": True, "googleClientId": config.GOOGLE_CLIENT_ID, "user": None}


def test_login_sets_httponly_cookie_and_hashes_token(client):
    r = login(client)
    assert r.status_code == 200
    assert r.json()["user"] == {"email": "ana@example.com", "name": "Ana"}
    cookie = r.headers["set-cookie"]
    assert "HttpOnly" in cookie and "Secure" in cookie and "samesite=lax" in cookie.lower() and "Path=/api" in cookie
    token = client.cookies.get("mt_session")
    with SessionLocal() as db:
        from app.db import AuthSession

        stored = [s.token_hash for s in db.query(AuthSession)]
    assert token not in stored  # solo se guarda el hash
    assert client.get("/api/auth/me").json()["user"]["email"] == "ana@example.com"


def test_login_rejects_bad_token_unverified_email_and_foreign_origin(client):
    assert client.post("/api/auth/google", json={"credential": "y" * 30}, headers=ORIGIN).status_code == 401
    assert login(client, sub="222", verified=False).status_code == 401
    r = client.post("/api/auth/google", json={"credential": "x" * 30}, headers={"Origin": "https://evil.example"})
    assert r.status_code == 403


def test_save_list_download_delete(client):
    login(client, sub="333", email="luis@example.com")
    data = pdf_bytes()
    r = client.post("/api/files", files={"file": ("../../Mi informe?.pdf", data, "application/pdf")}, data={"tool": "unir-pdf"}, headers=ORIGIN)
    assert r.status_code == 200, r.text
    saved = r.json()
    assert saved["name"] == "Mi informe_.pdf"
    assert saved["tool"] == "unir-pdf"

    # En disco está cifrado
    raw = (config.FILES_DIR / f"{saved['id']}.bin").read_bytes()
    assert b"%PDF" not in raw

    listing = client.get("/api/files").json()
    assert [f["id"] for f in listing["files"]] == [saved["id"]]
    assert listing["used"] == len(data) and listing["ttlDays"] == 5

    got = client.get(f"/api/files/{saved['id']}")
    assert got.content == data
    assert got.headers["content-disposition"].startswith("attachment;")
    assert "sandbox" in got.headers["content-security-policy"]

    assert client.delete(f"/api/files/{saved['id']}", headers=ORIGIN).json() == {"ok": True}
    assert client.get(f"/api/files/{saved['id']}").status_code == 404
    assert not (config.FILES_DIR / f"{saved['id']}.bin").exists()


def test_rejects_disguised_and_unknown_files(client):
    login(client, sub="444")
    fake = client.post("/api/files", files={"file": ("virus.pdf", b"MZ\x90\x00 not a pdf", "application/pdf")}, headers=ORIGIN)
    assert fake.status_code == 400 and "no corresponde" in fake.json()["detail"]
    exe = client.post("/api/files", files={"file": ("programa.exe", b"MZ\x90\x00", "application/octet-stream")}, headers=ORIGIN)
    assert exe.status_code == 400


def test_quota(client, monkeypatch):
    login(client, sub="555")
    monkeypatch.setattr(config, "USER_QUOTA_BYTES", 2000)
    first = client.post("/api/files", files={"file": ("a.txt", b"a" * 1500, "text/plain")}, headers=ORIGIN)
    assert first.status_code == 200
    second = client.post("/api/files", files={"file": ("b.txt", b"b" * 1000, "text/plain")}, headers=ORIGIN)
    assert second.status_code == 409 and "espacio" in second.json()["detail"]


def test_users_cannot_see_each_other_files(client):
    login(client, sub="666", email="a@example.com")
    file_id = client.post("/api/files", files={"file": ("nota.txt", b"secreto", "text/plain")}, headers=ORIGIN).json()["id"]
    client.post("/api/auth/logout", headers=ORIGIN)
    assert client.get("/api/files").status_code == 401

    login(client, sub="777", email="b@example.com")
    assert client.get(f"/api/files/{file_id}").status_code == 404
    assert client.delete(f"/api/files/{file_id}", headers=ORIGIN).status_code == 404
    assert client.get("/api/files").json()["files"] == []


def test_expired_files_are_purged(client):
    login(client, sub="888")
    file_id = client.post("/api/files", files={"file": ("viejo.txt", b"hola", "text/plain")}, headers=ORIGIN).json()["id"]
    with SessionLocal() as db:
        record = db.get(StoredFile, file_id)
        record.expires_at = utcnow() - timedelta(minutes=1)
        db.commit()
    assert client.get(f"/api/files/{file_id}").status_code == 404  # caducado: ya no se sirve
    assert accounts.purge_now() >= 1
    assert not (config.FILES_DIR / f"{file_id}.bin").exists()
    with SessionLocal() as db:
        assert db.get(StoredFile, file_id) is None


def test_delete_account_removes_everything(client):
    login(client, sub="999")
    file_id = client.post("/api/files", files={"file": ("x.txt", b"x", "text/plain")}, headers=ORIGIN).json()["id"]
    assert client.delete("/api/auth/account", headers=ORIGIN).json() == {"ok": True}
    assert client.get("/api/auth/me").json()["user"] is None
    assert not (config.FILES_DIR / f"{file_id}.bin").exists()


def test_safe_name():
    assert storage.safe_name("C:\\Users\\x\\doc.pdf") == "doc.pdf"
    assert storage.safe_name("a\x00b\nc.txt") == "abc.txt"
    assert storage.safe_name("") == "archivo"
