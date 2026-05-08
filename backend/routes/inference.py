"""All 7 inference endpoints. Auth via cookie/JWT or X-API-Key header."""
import time
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, File, UploadFile, Form, HTTPException, BackgroundTasks
from PIL import Image
from io import BytesIO

from core.db import db
from core.security import get_user_by_api_key_or_jwt
from services.storage import save_upload, save_image_result, save_video_result, open_image_from_bytes
from services.webhook_dispatch import fire_webhook
from engines.bg_remove import remove_background
from engines.bg_replace import replace_background
from engines.color_shift import shift_color
from engines.parallax import render_parallax
from engines.tryon import run_tryon
from engines.swap import run_swap
from engines.enhance import enhance as enhance_image

router = APIRouter()


CREDIT_COST = {
    "tryon": 10, "bg-remove": 1, "bg-replace": 2, "enhance": 4,
    "color-shift": 2, "model-swap": 6, "parallax": 5,
}


async def _record_job(user, kind, params, input_urls, result_urls, duration_ms, status="succeeded", error=None, engine=None):
    doc = {
        "user_id": user["id"],
        "api_key_id": user.get("_api_key_id"),
        "kind": kind,
        "status": status,
        "params": params,
        "input_urls": input_urls,
        "result_urls": result_urls,
        "result_url": result_urls[0] if result_urls else None,
        "engine": engine,
        "error": error,
        "credits": CREDIT_COST.get(kind, 1),
        "duration_ms": duration_ms,
        "created_at": datetime.now(timezone.utc),
        "finished_at": datetime.now(timezone.utc),
    }
    res = await db().jobs.insert_one(doc)
    doc["_id"] = res.inserted_id
    return doc


async def _dispatch_webhooks(bg: BackgroundTasks, user_id: str, job_doc: dict):
    cursor = db().webhooks.find({"user_id": user_id, "active": True})
    async for w in cursor:
        events = w.get("events", [])
        evt = "job.completed" if job_doc.get("status") == "succeeded" else "job.failed"
        if evt not in events:
            continue
        payload = {
            "event": evt,
            "job": {
                "id": str(job_doc["_id"]),
                "kind": job_doc["kind"],
                "status": job_doc["status"],
                "result_url": job_doc.get("result_url"),
                "credits": job_doc.get("credits"),
            },
        }
        bg.add_task(fire_webhook, w["url"], w["secret"], payload)


def _read_image(file: UploadFile) -> tuple[bytes, Image.Image]:
    raw = file.file.read()
    try:
        img = Image.open(BytesIO(raw)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail=f"Invalid image: {file.filename}")
    return raw, img


def _job_response(job_doc: dict, engine: str | None = None) -> dict:
    return {
        "id": str(job_doc["_id"]),
        "kind": job_doc["kind"],
        "status": job_doc["status"],
        "engine": engine or job_doc.get("engine"),
        "result_url": job_doc.get("result_url"),
        "credits": job_doc.get("credits"),
        "duration_ms": job_doc.get("duration_ms"),
        "created_at": job_doc["created_at"].isoformat() if job_doc.get("created_at") else None,
    }


# --------------------------- Try-On ---------------------------
@router.post("/tryon", summary="Virtual Try-On")
async def api_tryon(
    bg: BackgroundTasks,
    person: UploadFile = File(...),
    garment: UploadFile = File(...),
    category: str = Form("tops", description="tops | bottoms | full-outfit"),
    user: dict = Depends(get_user_by_api_key_or_jwt),
):
    t0 = time.time()
    p_raw, p_img = _read_image(person)
    g_raw, g_img = _read_image(garment)
    _, p_url = save_upload(p_raw, "png")
    _, g_url = save_upload(g_raw, "png")
    out, engine = run_tryon(p_img, g_img, category)
    _, r_url = save_image_result(out, "png")
    dur = int((time.time() - t0) * 1000)
    job = await _record_job(user, "tryon", {"category": category},
                            [p_url, g_url], [r_url], dur, engine=engine)
    await _dispatch_webhooks(bg, user["id"], job)
    return _job_response(job, engine=engine)


# --------------------------- BG Remove ---------------------------
@router.post("/bg-remove", summary="Background Removal")
async def api_bg_remove(
    bg: BackgroundTasks,
    image: UploadFile = File(...),
    user: dict = Depends(get_user_by_api_key_or_jwt),
):
    t0 = time.time()
    raw, img = _read_image(image)
    _, in_url = save_upload(raw, "png")
    out = remove_background(img)
    _, r_url = save_image_result(out, "png")
    dur = int((time.time() - t0) * 1000)
    job = await _record_job(user, "bg-remove", {}, [in_url], [r_url], dur, engine="opencv-grabcut")
    await _dispatch_webhooks(bg, user["id"], job)
    return _job_response(job, engine="opencv-grabcut")


# --------------------------- BG Replace ---------------------------
@router.post("/bg-replace", summary="Background Replacement")
async def api_bg_replace(
    bg: BackgroundTasks,
    image: UploadFile = File(...),
    background: UploadFile = File(...),
    fit: str = Form("cover"),
    user: dict = Depends(get_user_by_api_key_or_jwt),
):
    t0 = time.time()
    p_raw, p_img = _read_image(image)
    b_raw, b_img = _read_image(background)
    _, in_url = save_upload(p_raw, "png")
    _, bg_url = save_upload(b_raw, "png")
    out = replace_background(p_img, b_img, fit)
    _, r_url = save_image_result(out, "png")
    dur = int((time.time() - t0) * 1000)
    job = await _record_job(user, "bg-replace", {"fit": fit}, [in_url, bg_url], [r_url], dur, engine="opencv-composite")
    await _dispatch_webhooks(bg, user["id"], job)
    return _job_response(job, engine="opencv-composite")


# --------------------------- Color Shift ---------------------------
@router.post("/color-shift", summary="Garment Color Shift")
async def api_color_shift(
    bg: BackgroundTasks,
    image: UploadFile = File(...),
    target_color: str = Form(..., description="Hex color e.g. #FF0044"),
    region: str = Form("full", description="top | bottom | full"),
    user: dict = Depends(get_user_by_api_key_or_jwt),
):
    t0 = time.time()
    raw, img = _read_image(image)
    _, in_url = save_upload(raw, "png")
    out = shift_color(img, target_color, region)
    _, r_url = save_image_result(out, "png")
    dur = int((time.time() - t0) * 1000)
    job = await _record_job(user, "color-shift",
                            {"target_color": target_color, "region": region},
                            [in_url], [r_url], dur, engine="lab-chroma-shift")
    await _dispatch_webhooks(bg, user["id"], job)
    return _job_response(job, engine="lab-chroma-shift")


# --------------------------- Enhance ---------------------------
@router.post("/enhance", summary="Photo Enhance / Upscale")
async def api_enhance(
    bg: BackgroundTasks,
    image: UploadFile = File(...),
    scale: int = Form(2),
    user: dict = Depends(get_user_by_api_key_or_jwt),
):
    t0 = time.time()
    raw, img = _read_image(image)
    _, in_url = save_upload(raw, "png")
    out = enhance_image(img, scale)
    _, r_url = save_image_result(out, "png")
    dur = int((time.time() - t0) * 1000)
    job = await _record_job(user, "enhance", {"scale": scale}, [in_url], [r_url], dur, engine="codeformer-fallback")
    await _dispatch_webhooks(bg, user["id"], job)
    return _job_response(job, engine="codeformer-fallback")


# --------------------------- Model Swap ---------------------------
@router.post("/model-swap", summary="Identity / Model Swap")
async def api_swap(
    bg: BackgroundTasks,
    source: UploadFile = File(..., description="Source face image"),
    target: UploadFile = File(..., description="Target body / scene image"),
    user: dict = Depends(get_user_by_api_key_or_jwt),
):
    t0 = time.time()
    s_raw, s_img = _read_image(source)
    t_raw, t_img = _read_image(target)
    _, s_url = save_upload(s_raw, "png")
    _, t_url = save_upload(t_raw, "png")
    out, engine = run_swap(s_img, t_img)
    _, r_url = save_image_result(out, "png")
    dur = int((time.time() - t0) * 1000)
    job = await _record_job(user, "model-swap", {}, [s_url, t_url], [r_url], dur, engine=engine)
    await _dispatch_webhooks(bg, user["id"], job)
    return _job_response(job, engine=engine)


# --------------------------- 2.5D Parallax ---------------------------
@router.post("/parallax", summary="2.5D Cinematic Parallax")
async def api_parallax(
    bg: BackgroundTasks,
    image: UploadFile = File(...),
    motion: str = Form("orbit", description="orbit | zoom | pan"),
    duration: float = Form(3.0),
    user: dict = Depends(get_user_by_api_key_or_jwt),
):
    t0 = time.time()
    raw, img = _read_image(image)
    _, in_url = save_upload(raw, "png")
    tmp = render_parallax(img, motion=motion, duration=duration)
    _, r_url = save_video_result(tmp, "mp4")
    dur = int((time.time() - t0) * 1000)
    job = await _record_job(user, "parallax",
                            {"motion": motion, "duration": duration},
                            [in_url], [r_url], dur, engine="depth-layered-render")
    await _dispatch_webhooks(bg, user["id"], job)
    return _job_response(job, engine="depth-layered-render")
