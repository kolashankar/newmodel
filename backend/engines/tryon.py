"""Try-On Engine — FASHN-VTON 1.5 wrapper with safe CPU/no-weights fallback.

In a GPU production deployment this loads `fashn_vton.TryOnPipeline`
(weights downloaded via `python scripts/download_weights.py --weights-dir ./weights`).

In CPU/preview environments without weights, we provide a deterministic
fallback that warps the garment onto the person's torso so the API contract
and downstream wiring stays identical.
"""
from __future__ import annotations
import os
import logging
import cv2
import numpy as np
from PIL import Image
from .bg_remove import remove_background

log = logging.getLogger("asko.tryon")

_PIPE = None
_PIPE_FAILED = False


def _maybe_load_pipeline():
    global _PIPE, _PIPE_FAILED
    if _PIPE is not None or _PIPE_FAILED:
        return _PIPE
    weights = os.environ.get("FASHN_WEIGHTS_DIR", "/app/weights")
    if not os.path.isdir(weights) or not os.path.exists(os.path.join(weights, "model.safetensors")):
        _PIPE_FAILED = True
        return None
    try:
        import torch  # noqa: F401
        from fashn_vton import TryOnPipeline
        _PIPE = TryOnPipeline(weights_dir=weights)
        log.info("FASHN-VTON 1.5 pipeline loaded from %s", weights)
        return _PIPE
    except Exception as e:  # noqa: BLE001
        log.warning("Falling back to compositing — could not load FASHN: %s", e)
        _PIPE_FAILED = True
        return None


def _composite_fallback(person: Image.Image, garment: Image.Image, category: str) -> Image.Image:
    """Deterministic body-aware compositing fallback (used when GPU/weights unavailable)."""
    person_rgb = np.array(person.convert("RGB"))
    h, w = person_rgb.shape[:2]
    garment_rgba = remove_background(garment)
    g = np.array(garment_rgba)

    # Region by category
    if category in ("bottoms", "bottom"):
        y0, y1 = int(h * 0.50), int(h * 0.95)
        target_h = y1 - y0
        target_w = int(w * 0.55)
        x0 = int((w - target_w) / 2)
    elif category in ("one-pieces", "full-outfit", "full_outfit", "one_piece"):
        y0, y1 = int(h * 0.18), int(h * 0.92)
        target_h = y1 - y0
        target_w = int(w * 0.72)
        x0 = int((w - target_w) / 2)
    else:  # tops
        y0, y1 = int(h * 0.18), int(h * 0.62)
        target_h = y1 - y0
        target_w = int(w * 0.66)
        x0 = int((w - target_w) / 2)

    # Aspect-correct fit of garment within region
    gh, gw = g.shape[:2]
    scale = min(target_w / gw, target_h / gh)
    nw, nh = max(2, int(gw * scale)), max(2, int(gh * scale))
    g_resized = cv2.resize(g, (nw, nh), interpolation=cv2.INTER_CUBIC)
    cy = y0 + (target_h - nh) // 2
    cx = x0 + (target_w - nw) // 2

    canvas = person_rgb.copy()
    rgb_layer = g_resized[..., :3]
    a = (g_resized[..., 3:4] / 255.0)
    region = canvas[cy:cy + nh, cx:cx + nw].astype(np.float32)
    blended = region * (1 - a) + rgb_layer.astype(np.float32) * a
    canvas[cy:cy + nh, cx:cx + nw] = np.clip(blended, 0, 255).astype(np.uint8)
    return Image.fromarray(canvas)


CATEGORY_MAP = {
    "top": "tops", "tops": "tops",
    "bottom": "bottoms", "bottoms": "bottoms",
    "full-outfit": "one-pieces", "full_outfit": "one-pieces",
    "one-piece": "one-pieces", "one-pieces": "one-pieces",
}


def run_tryon(person: Image.Image, garment: Image.Image, category: str = "tops") -> tuple[Image.Image, str]:
    """Returns (result_image, engine_used)."""
    cat = CATEGORY_MAP.get((category or "").lower().strip(), "tops")
    pipe = _maybe_load_pipeline()
    if pipe is not None:
        try:
            result = pipe(person_image=person.convert("RGB"),
                          garment_image=garment.convert("RGB"),
                          category=cat)
            return result.images[0], "fashn-vton-1.5"
        except Exception as e:  # noqa: BLE001
            log.warning("FASHN inference failed, falling back: %s", e)
    return _composite_fallback(person, garment, cat), "compositing-fallback"
