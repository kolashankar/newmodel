import os
from datetime import datetime, timezone
from pathlib import Path
from core.security import hash_password, verify_password


async def seed_admin(database):
    email = os.environ.get("ADMIN_EMAIL", "admin@asko.dev")
    password = os.environ.get("ADMIN_PASSWORD", "AskoAdmin@2026")
    existing = await database.users.find_one({"email": email})
    if existing is None:
        await database.users.insert_one({
            "email": email,
            "password_hash": hash_password(password),
            "name": "ASKO Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc),
        })
    elif not verify_password(password, existing.get("password_hash", "")):
        await database.users.update_one(
            {"email": email},
            {"$set": {"password_hash": hash_password(password)}},
        )

    # also ensure a demo developer account
    demo_email = "demo@asko.dev"
    demo_pwd = "DemoDeveloper@2026"
    demo = await database.users.find_one({"email": demo_email})
    if demo is None:
        await database.users.insert_one({
            "email": demo_email,
            "password_hash": hash_password(demo_pwd),
            "name": "Demo Developer",
            "role": "developer",
            "created_at": datetime.now(timezone.utc),
        })
    elif not verify_password(demo_pwd, demo.get("password_hash", "")):
        await database.users.update_one(
            {"email": demo_email},
            {"$set": {"password_hash": hash_password(demo_pwd)}},
        )

    Path("/app/memory").mkdir(parents=True, exist_ok=True)
    creds = f"""# ASKO API — Test Credentials

## Admin
- email: `{email}`
- password: `{password}`
- role: admin

## Demo Developer
- email: `{demo_email}`
- password: `{demo_pwd}`
- role: developer

## Auth endpoints
- POST `/api/auth/register`
- POST `/api/auth/login`
- POST `/api/auth/logout`
- GET  `/api/auth/me`
- POST `/api/auth/refresh`
- POST `/api/auth/forgot-password`
- POST `/api/auth/reset-password`
"""
    Path("/app/memory/test_credentials.md").write_text(creds)
