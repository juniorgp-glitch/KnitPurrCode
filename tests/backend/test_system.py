from fastapi.testclient import TestClient

from backend.core.config import Settings, get_settings
from backend.main import app


def fake_settings() -> Settings:
    return Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_publishable_key="sb_publishable_test",
        supabase_secret_key="sb_secret_test",
    )


app.dependency_overrides[get_settings] = fake_settings
client = TestClient(app)


def test_health_reports_configured_services():
    response = client.get("/api/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["services"] == {"supabase": True, "openai": False}


def test_public_config_never_exposes_secrets():
    response = client.get("/api/config")

    assert response.status_code == 200
    body = response.json()
    assert body["supabase_publishable_key"] == "sb_publishable_test"
    assert "sb_secret_test" not in response.text


def test_frontend_is_served():
    response = client.get("/")

    assert response.status_code == 200
    assert "KnitPurrCode" in response.text
