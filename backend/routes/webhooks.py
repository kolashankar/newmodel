from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field, HttpUrl
from bson import ObjectId
import secrets

from core.db import db
from core.security import get_current_user

router = APIRouter()


class WebhookIn(BaseModel):
    url: HttpUrl
    events: list[str] = Field(default_factory=lambda: ["job.completed", "job.failed"])


def _serialize(d: dict, secret: str | None = None) -> dict:
    out = {
        "id": str(d["_id"]),
        "url": d["url"],
        "events": d.get("events", []),
        "active": d.get("active", True),
        "created_at": d.get("created_at"),
    }
    if secret is not None:
        out["secret"] = secret
    return out


@router.get("")
async def list_webhooks(user: dict = Depends(get_current_user)):
    cursor = db().webhooks.find({"user_id": user["id"]}).sort("created_at", -1)
    return [_serialize(d) async for d in cursor]


@router.post("")
async def create_webhook(body: WebhookIn, user: dict = Depends(get_current_user)):
    secret = "whsec_" + secrets.token_urlsafe(24)
    doc = {
        "user_id": user["id"],
        "url": str(body.url),
        "events": body.events,
        "secret": secret,
        "active": True,
        "created_at": datetime.now(timezone.utc),
    }
    res = await db().webhooks.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize(doc, secret=secret)


@router.delete("/{wid}")
async def delete_webhook(wid: str, user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(wid):
        raise HTTPException(status_code=400, detail="Invalid id")
    r = await db().webhooks.delete_one({"_id": ObjectId(wid), "user_id": user["id"]})
    if r.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}
