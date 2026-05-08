from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends

from core.db import db
from core.security import get_current_user

router = APIRouter()


@router.get("")
async def usage(user: dict = Depends(get_current_user)):
    since = datetime.now(timezone.utc) - timedelta(days=30)
    pipeline = [
        {"$match": {"user_id": user["id"], "created_at": {"$gte": since}}},
        {"$group": {
            "_id": {
                "day": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}},
                "kind": "$kind",
            },
            "count": {"$sum": 1},
            "credits": {"$sum": "$credits"},
        }},
        {"$sort": {"_id.day": 1}},
    ]
    daily = {}
    by_kind = {}
    total_credits = 0
    total_requests = 0
    async for row in db().jobs.aggregate(pipeline):
        day = row["_id"]["day"]
        kind = row["_id"]["kind"]
        daily.setdefault(day, {"day": day, "requests": 0, "credits": 0})
        daily[day]["requests"] += row["count"]
        daily[day]["credits"] += row["credits"]
        by_kind[kind] = by_kind.get(kind, 0) + row["count"]
        total_requests += row["count"]
        total_credits += row["credits"]

    return {
        "total_requests": total_requests,
        "total_credits": total_credits,
        "by_kind": by_kind,
        "daily": list(daily.values()),
    }
