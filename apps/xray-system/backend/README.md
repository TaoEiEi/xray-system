# CUSDC X-Ray Backend

FastAPI service that exposes the Phase 1 frontend's data needs as JSON
endpoints, backed by the clinic's MOR (billing) and PCC (clinical) SQL
Server databases.

## Prerequisites

- This dev server connected to the clinic VPN (`openfortivpn@config`
  systemd service active). See `docs/ops/vpn-recovery.md` if the tunnel
  is down.
- ODBC Driver 18 for SQL Server installed system-wide.
- `uv` on PATH.
- `.env` populated from `.env.example` (real credentials, chmod 600).

## Install

```bash
cd apps/xray-system/backend
uv sync
```

## Run

```bash
uv run python run.py
```

Use `run.py` (not `uv run uvicorn …`) so OPENSSL_CONF is set before
libssl is initialized — SQL Server 2008's TLS 1.0 pre-login requires
our legacy OpenSSL config to load first. See `run.py`'s docstring for
the full story.

Server listens on port 8000 on every interface. The frontend's Vite dev
server is on 5173 and is CORS-allowed for the Tailscale IP + localhost.

## Smoke test the DB path (no FastAPI)

```bash
uv run python scripts/smoke_test.py
```

Expect version strings from both DBs.

## Test the endpoints

```bash
# Health — both DBs should report reachable
curl -s http://localhost:8000/api/health | jq

# Doctor's unverified cases (requires a bearer token — any value works)
curl -s -H "Authorization: Bearer demo" "http://localhost:8000/api/cases/todo?doctor_code=DR001" | jq | head -40

# Coordinator: all matched cases
curl -s -H "Authorization: Bearer demo" "http://localhost:8000/api/cases/all" | jq 'length'

# Unauthenticated → 401
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8000/api/cases/all
```

## Phase 2 MVP scope

Read-only case endpoints. Payment endpoints, real JWT auth, writes, and
automated tests are deferred — see `MVP-BOARD.md` and `PLAN.md`.

## TLS note for SQL Server 2008 (PCC)

`openssl_legacy.cnf` re-enables TLS 1.0 + SECLEVEL=0 for the legacy
server's TDS pre-login. Scoped to this process via `OPENSSL_CONF`.
Remove in Phase 3 when `dentdms` is migrated off SQL 2008.
