"""FastAPI entry point for the CUSDC X-Ray backend."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db import ping_mor, ping_pcc
from app.db_app import init_app_db
from app.routers import admin, auth, cases, doctors, export, payment, resolve
from app.schemas import HealthResponse


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Ensure App DB schema exists on startup.
    init_app_db()
    yield


app = FastAPI(
    title="CUSDC X-Ray API",
    version="0.2.0",
    description="Phase 2 — case endpoints + real auth backed by App DB (SQLite).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router)
app.include_router(doctors.router)
app.include_router(cases.router)
app.include_router(resolve.router)
app.include_router(payment.router)
app.include_router(export.router)
app.include_router(admin.router)


@app.get("/api/health", response_model=HealthResponse, tags=["health"])
def health() -> HealthResponse:
    if settings.app_mode == "dev":
        # Fixtures are always "reachable"; surface the mode so anyone
        # looking at /api/health knows the data is synthetic.
        return HealthResponse(status="ok", mor="reachable", pcc="reachable")
    mor_ok = ping_mor()
    pcc_ok = ping_pcc()
    overall = "ok" if mor_ok and pcc_ok else "degraded"
    return HealthResponse(
        status=overall,
        mor="reachable" if mor_ok else "unreachable",
        pcc="reachable" if pcc_ok else "unreachable",
    )


@app.get("/api/config/public", tags=["config"])
def public_config() -> dict:
    """Client-visible config. Exposes only non-sensitive values."""
    return {"admin_contact_text": settings.admin_contact_text}
