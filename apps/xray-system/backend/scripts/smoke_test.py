"""
Smoke test — verify ODBC 18 + pyodbc + the Fortinet VPN can reach both
clinic MSSQL servers. Prints SELECT @@VERSION + identity info. Does not
print or log passwords.

Run from apps/xray-system/backend/:
    uv run python scripts/smoke_test.py
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

from dotenv import load_dotenv

# NOTE: do NOT import pyodbc at module level. msodbcsql18 loads libssl at
# import time, and libssl reads OPENSSL_CONF exactly once then. For the
# OPENSSL_CONF we set inside load_env() to take effect, pyodbc must be
# imported AFTER load_env() runs — i.e. inside probe().


BACKEND_ROOT = Path(__file__).resolve().parent.parent


def load_env() -> None:
    env_path = BACKEND_ROOT / ".env"
    if not env_path.exists():
        sys.exit(
            f"ERROR: {env_path} not found.\n"
            "Copy .env.example to .env and fill in credentials."
        )
    load_dotenv(env_path)

    # Allow TLS 1.0/1.1 for SQL Server 2008's TDS pre-login handshake.
    # Must be set before pyodbc triggers libssl initialization; scoped to
    # this Python process only via OPENSSL_CONF — no system-wide change.
    legacy_conf = BACKEND_ROOT / "openssl_legacy.cnf"
    if legacy_conf.exists() and "OPENSSL_CONF" not in os.environ:
        os.environ["OPENSSL_CONF"] = str(legacy_conf)


def conn_string(prefix: str) -> str:
    host = os.environ[f"MSSQL_{prefix}_HOST"]
    port = os.environ[f"MSSQL_{prefix}_PORT"]
    db = os.environ[f"MSSQL_{prefix}_DB"]
    user = os.environ[f"MSSQL_{prefix}_USER"]
    pwd = os.environ[f"MSSQL_{prefix}_PWD"]
    trust = os.environ.get("MSSQL_TRUST_SERVER_CERT", "yes")
    encrypt = os.environ.get(f"MSSQL_{prefix}_ENCRYPT", "optional")

    return (
        "DRIVER={ODBC Driver 18 for SQL Server};"
        f"SERVER={host},{port};DATABASE={db};"
        f"UID={user};PWD={pwd};"
        f"Encrypt={encrypt};TrustServerCertificate={trust};"
    )


def probe(label: str, prefix: str) -> bool:
    import pyodbc  # lazy — after OPENSSL_CONF was set in load_env()

    print(f"\n=== {label} ({prefix}) ===")
    try:
        with pyodbc.connect(conn_string(prefix), timeout=10) as cxn:
            cur = cxn.cursor()
            cur.execute(
                "SELECT @@VERSION AS version, DB_NAME() AS db_name, "
                "SUSER_SNAME() AS login_name, "
                "IS_SRVROLEMEMBER('sysadmin') AS is_sysadmin"
            )
            row = cur.fetchone()
            version_line = row.version.splitlines()[0]
            print(f"  version     : {version_line}")
            print(f"  database    : {row.db_name}")
            print(f"  login       : {row.login_name}")
            print(f"  is_sysadmin : {row.is_sysadmin}")
        return True
    except Exception as e:
        print(f"  FAILED: {type(e).__name__}: {e}")
        return False


def main() -> int:
    load_env()
    ok_mor = probe("MOR / cudent_staging (billing)", "MOR")
    ok_pcc = probe("PCC / dentdms (clinical)", "PCC")
    if ok_mor and ok_pcc:
        print("\nAll checks passed.")
        return 0
    print("\nOne or more checks FAILED — see output above.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
