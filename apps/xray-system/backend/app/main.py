"""FastAPI entry point for the CUSDC X-Ray backend."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db import ping_mor, ping_pcc
from app.routers import cases
from app.schemas import HealthResponse


app = FastAPI(
    title="CUSDC X-Ray API",
    version="0.1.0",
    description="Phase 2 MVP — read-only case endpoints backed by MOR + PCC.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(cases.router)


@app.get("/api/health", response_model=HealthResponse, tags=["health"])
def health() -> HealthResponse:
    mor_ok = ping_mor()
    pcc_ok = ping_pcc()
    overall = "ok" if mor_ok and pcc_ok else "degraded"
    return HealthResponse(
        status=overall,
        mor="reachable" if mor_ok else "unreachable",
        pcc="reachable" if pcc_ok else "unreachable",
    )
