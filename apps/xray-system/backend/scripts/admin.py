"""Admin CLI — bootstrap + user management for the CUSDC X-Ray App DB.

Run from the backend directory:
    uv run python scripts/admin.py <command> [args]

Commands:
    init-admin      — create the very first admin user (refuses if one exists)
    create-user     — create any user (doctor or admin)
    reset-password  — reset a user's password; forces change on next login
    list-users      — dump all users
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path


BACKEND_ROOT = Path(__file__).resolve().parent.parent


# Set OPENSSL_CONF before any import that may initialize libssl (same
# rationale as run.py — the CLI doesn't hit MSSQL but shares config).
_LEGACY_CONF = BACKEND_ROOT / "openssl_legacy.cnf"
if _LEGACY_CONF.exists() and "OPENSSL_CONF" not in os.environ:
    os.environ["OPENSSL_CONF"] = str(_LEGACY_CONF)

sys.path.insert(0, str(BACKEND_ROOT))

from app.db_app import init_app_db  # noqa: E402
from app.services import auth_service  # noqa: E402


def _cmd_init_admin(args: argparse.Namespace) -> int:
    init_app_db()
    if auth_service.admin_exists():
        print(
            "ERROR: an admin already exists. Use 'reset-password' to change "
            "its password, or 'create-user --role admin' to add another."
        )
        return 1
    try:
        auth_service.create_user(args.username, args.password, role="admin")
    except ValueError as e:
        print(f"ERROR: {e}")
        return 1
    print(
        f"Admin '{args.username}' created with must_change=1. "
        "Log in via the UI and change the password on first login."
    )
    return 0


def _cmd_create_user(args: argparse.Namespace) -> int:
    init_app_db()
    try:
        auth_service.create_user(
            args.identifier,
            args.password,
            role=args.role,
            display_name=args.display_name or None,
            doctor_xray_code=args.doctor_xray_code or None,
        )
    except ValueError as e:
        print(f"ERROR: {e}")
        return 1
    print(
        f"User '{args.identifier}' (role={args.role}) created with must_change=1. "
        "They will be forced to change the password on first login."
    )
    return 0


def _cmd_reset_password(args: argparse.Namespace) -> int:
    init_app_db()
    try:
        auth_service.reset_password(args.identifier, args.password)
    except ValueError as e:
        print(f"ERROR: {e}")
        return 1
    print(
        f"Password for '{args.identifier}' reset to the provided value. "
        "must_change=1 — they will be forced to change it on next login."
    )
    return 0


def _cmd_list_users(_args: argparse.Namespace) -> int:
    init_app_db()
    users = auth_service.list_users()
    if not users:
        print("(no users)")
        return 0
    print(
        f"{'IDENTIFIER':25s}  {'ROLE':7s}  {'XRAY_CODE':15s}  "
        f"{'DISPLAY_NAME':20s}  {'MUST_CHANGE':11s}  LAST_LOGIN"
    )
    for u in users:
        mc = "yes" if u["must_change"] else "no"
        last = (u["last_login_at"] or "never")[:16]
        xray = u.get("doctor_xray_code") or "—"
        name = (u.get("display_name") or "—")[:20]
        print(
            f"{u['identifier']:25s}  {u['role']:7s}  {xray:15s}  "
            f"{name:20s}  {mc:11s}  {last}"
        )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(prog="admin.py", description=__doc__)
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_init = sub.add_parser("init-admin", help="Create the first admin user")
    p_init.add_argument("--username", required=True)
    p_init.add_argument("--password", required=True)
    p_init.set_defaults(func=_cmd_init_admin)

    p_create = sub.add_parser("create-user", help="Create any user")
    p_create.add_argument("--identifier", required=True)
    p_create.add_argument("--password", required=True)
    p_create.add_argument(
        "--role", choices=["doctor", "manager", "admin"], default="doctor"
    )
    p_create.add_argument("--display-name", default="", help="Display name shown in sidebar")
    p_create.add_argument(
        "--doctor-xray-code",
        default="",
        help="MOR xray code (required for doctor role)",
    )
    p_create.set_defaults(func=_cmd_create_user)

    p_reset = sub.add_parser(
        "reset-password", help="Reset a user's password (forces change)"
    )
    p_reset.add_argument("--identifier", required=True)
    p_reset.add_argument("--password", required=True)
    p_reset.set_defaults(func=_cmd_reset_password)

    p_list = sub.add_parser("list-users", help="List all users")
    p_list.set_defaults(func=_cmd_list_users)

    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
