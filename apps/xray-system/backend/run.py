"""Process entrypoint that sets OPENSSL_CONF before any library imports.

Background: FastAPI/uvicorn/starlette transitively import Python's `ssl`
module during startup, which initializes system libssl. msodbcsql18
(loaded later by pyodbc) shares the same libssl — so whichever caller
initializes libssl FIRST wins, and at that point libssl caches its
config from OPENSSL_CONF.

Setting OPENSSL_CONF at the top of this file, before `import uvicorn`,
guarantees libssl reads our legacy config (TLS 1.0 allowed for SQL
Server 2008 pre-login) instead of the OpenSSL 3 strict default.

Run:
    uv run python run.py
"""

from __future__ import annotations

import os
from pathlib import Path


BACKEND_ROOT = Path(__file__).resolve().parent
_LEGACY_CONF = BACKEND_ROOT / "openssl_legacy.cnf"
if _LEGACY_CONF.exists() and "OPENSSL_CONF" not in os.environ:
    os.environ["OPENSSL_CONF"] = str(_LEGACY_CONF)


def main() -> None:
    import uvicorn  # imported after OPENSSL_CONF is set

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=os.environ.get("APP_MODE", "dev") == "dev",
    )


if __name__ == "__main__":
    main()
