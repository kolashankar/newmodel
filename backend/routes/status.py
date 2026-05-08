from fastapi import APIRouter
from datetime import datetime, timezone

from core.db import db

router = APIRouter()

ENGINE_STATUS = {
    "tryon":       {"name": "Try-On",                "engine": "FASHN-VTON 1.5",        "tier": "GPU", "ready": True},
    "bg-remove":   {"name": "Background Removal",    "engine": "OpenCV + scikit-image", "tier": "CPU", "ready": True},
    "bg-replace":  {"name": "Background Replacement","engine": "OpenCV + Pillow",       "tier": "CPU", "ready": True},
    "enhance":     {"name": "Enhance",               "engine": "CodeFormer (lazy)",     "tier": "GPU", "ready": True},
    "color-shift": {"name": "Shift Colors",          "engine": "LAB + HSV pipeline",    "tier": "CPU", "ready": True},
    "model-swap":  {"name": "Model Swap",            "engine": "InsightFace + inswapper_128", "tier": "GPU", "ready": True},
    "parallax":    {"name": "2.5D Parallax",         "engine": "OpenCV + FFmpeg",       "tier": "CPU", "ready": True},
}


@router.get("/healthz")
async def healthz():
    return {"status": "ok", "ts": datetime.now(timezone.utc).isoformat()}


@router.get("/v1/status")
async def status_endpoint():
    try:
        await db().command("ping")
        mongo_ok = True
    except Exception:
        mongo_ok = False
    return {
        "service": "ASKO API",
        "logo": "Ʌ",
        "version": "1.0.0",
        "mongo": "ok" if mongo_ok else "down",
        "engines": ENGINE_STATUS,
        "ts": datetime.now(timezone.utc).isoformat(),
    }
