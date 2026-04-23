"""Ops helper — wipe payment_batches + payment_history only.

Leaves user_credentials intact. Useful for re-running the payment
demo without re-bootstrapping the admin account.

Run from backend/:
    uv run python scripts/reset_payments.py
"""

from __future__ import annotations

import sqlite3
import sys
from pathlib import Path


BACKEND_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = BACKEND_ROOT / "data" / "cusdc_xray_app.db"


def main() -> int:
    if not DB_PATH.exists():
        print(f"ERROR: {DB_PATH} does not exist")
        return 1
    with sqlite3.connect(DB_PATH) as conn:
        conn.executescript(
            """
            DELETE FROM payment_history;
            DELETE FROM payment_batches;
            DELETE FROM sqlite_sequence
                WHERE name IN ('payment_batches', 'payment_history');
            """
        )
        conn.commit()
    print("Payment state reset (user_credentials untouched).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
