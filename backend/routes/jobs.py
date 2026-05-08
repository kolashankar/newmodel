from fastapi import APIRouter, HTTPException, Depends, Query
from bson import ObjectId

from core.db import db
from core.security import get_current_user

router = APIRouter()


def _serialize(j: dict) -> dict:
    return {
        "id": str(j["_id"]),
        "kind": j.get("kind"),
        "status": j.get("status"),
        "params": j.get("params", {}),
        "input_urls": j.get("input_urls", []),
        "result_urls": j.get("result_urls", []),
        "result_url": (j.get("result_urls") or [None])[0],
        "error": j.get("error"),
        "credits": j.get("credits", 1),
        "duration_ms": j.get("duration_ms"),
        "created_at": j.get("created_at"),
        "finished_at": j.get("finished_at"),
    }


@router.get("")
async def list_jobs(
    user: dict = Depends(get_current_user),
    kind: str | None = Query(None),
    status: str | None = Query(None),
    limit: int = Query(50, le=200),
    skip: int = Query(0, ge=0),
):
    query = {"user_id": user["id"]}
    if kind:
        query["kind"] = kind
    if status:
        query["status"] = status
    cursor = db().jobs.find(query).sort("created_at", -1).skip(skip).limit(limit)
    return [_serialize(d) async for d in cursor]


@router.get("/{job_id}")
async def get_job(job_id: str, user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(job_id):
        raise HTTPException(status_code=400, detail="Invalid job id")
    j = await db().jobs.find_one({"_id": ObjectId(job_id), "user_id": user["id"]})
    if not j:
        raise HTTPException(status_code=404, detail="Job not found")
    return _serialize(j)
