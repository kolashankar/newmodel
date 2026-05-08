from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from bson import ObjectId

from core.db import db
from core.security import generate_api_key, get_current_user

router = APIRouter()


class CreateKeyIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    scopes: list[str] = Field(default_factory=lambda: ["inference:*"])


def _serialize(doc: dict, plaintext: str | None = None) -> dict:
    out = {
        "id": str(doc["_id"]),
        "name": doc.get("name"),
        "prefix": doc.get("prefix"),
        "scopes": doc.get("scopes", []),
        "last_used_at": doc.get("last_used_at"),
        "revoked": doc.get("revoked", False),
        "created_at": doc.get("created_at"),
        "masked": f"asko_live_{doc.get('prefix')}_••••••••••••",
    }
    if plaintext is not None:
        out["plaintext"] = plaintext
    return out


@router.get("")
async def list_keys(user: dict = Depends(get_current_user)):
    cursor = db().api_keys.find({"user_id": user["id"]}).sort("created_at", -1)
    return [_serialize(d) async for d in cursor]


@router.post("")
async def create_key(body: CreateKeyIn, user: dict = Depends(get_current_user)):
    plaintext, prefix, digest = generate_api_key()
    doc = {
        "user_id": user["id"],
        "name": body.name,
        "scopes": body.scopes,
        "prefix": prefix,
        "key_hash": digest,
        "revoked": False,
        "created_at": datetime.now(timezone.utc),
        "last_used_at": None,
    }
    res = await db().api_keys.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _serialize(doc, plaintext=plaintext)


@router.delete("/{key_id}")
async def revoke_key(key_id: str, user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(key_id):
        raise HTTPException(status_code=400, detail="Invalid key id")
    res = await db().api_keys.update_one(
        {"_id": ObjectId(key_id), "user_id": user["id"]},
        {"$set": {"revoked": True}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Key not found")
    return {"ok": True}
