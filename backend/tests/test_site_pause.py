"""Whole-site pause gate."""
import os
import sys

from fastapi import FastAPI
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import site_pause  # noqa: E402


def client():
    app = FastAPI()
    app.middleware("http")(site_pause.gate)

    @app.get("/api/")
    def root():
        return {"ok": 1}

    @app.get("/api/terminal/spot")
    def spot():
        return {"spot": 1}

    @app.post("/api/cron/x")
    def cron():
        return {"ran": True}
    return TestClient(app)


def test_paused_by_default(monkeypatch):
    monkeypatch.delenv("SITE_PAUSED", raising=False)
    assert site_pause.paused()
    c = client()
    assert c.get("/api/").status_code == 200                              # health probe stays up
    r = c.get("/api/terminal/spot")
    assert r.status_code == 503 and "rebuilt" in r.json()["detail"]


def test_schedulers_get_a_quiet_200_not_a_failure(monkeypatch):
    monkeypatch.delenv("SITE_PAUSED", raising=False)
    r = client().post("/api/cron/x", headers={"X-Cron-Key": "anything"})
    assert r.status_code == 200 and r.json()["paused"] is True            # the job body never ran


def test_resumes_with_the_flag(monkeypatch):
    for v in ("0", "false", "off", "no"):
        monkeypatch.setenv("SITE_PAUSED", v)
        assert not site_pause.paused()
        c = client()
        assert c.get("/api/terminal/spot").json() == {"spot": 1}
        assert c.post("/api/cron/x", headers={"X-Cron-Key": "k"}).json() == {"ran": True}
