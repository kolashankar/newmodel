"""Model Swap — InsightFace + inswapper_128 with safe fallback.

Production: download `inswapper_128.onnx` and InsightFace `buffalo_l` pack,
set MODEL_SWAP_WEIGHTS_DIR to the folder.

Fallback: we attempt face detection via OpenCV's Haar cascade and apply
a Poisson seamless clone of the source face onto the target. This keeps the
API live everywhere while respecting the contract.
"""
from __future__ import annotations
import os
import logging
import cv2
import numpy as np
from PIL import Image

log = logging.getLogger("asko.swap")

_SWAPPER = None
_SWAPPER_FAILED = False


def _maybe_load_swapper():
    global _SWAPPER, _SWAPPER_FAILED
    if _SWAPPER is not None or _SWAPPER_FAILED:
        return _SWAPPER
    weights_dir = os.environ.get("MODEL_SWAP_WEIGHTS_DIR", "/app/weights/swap")
    onnx = os.path.join(weights_dir, "inswapper_128.onnx")
    if not os.path.exists(onnx):
        _SWAPPER_FAILED = True
        return None
    try:
        import insightface  # type: ignore
        from insightface.app import FaceAnalysis  # type: ignore
        app = FaceAnalysis(name="buffalo_l", root=weights_dir)
        app.prepare(ctx_id=0, det_size=(640, 640))
        swapper = insightface.model_zoo.get_model(onnx)
        _SWAPPER = (app, swapper)
        return _SWAPPER
    except Exception as e:  # noqa: BLE001
        log.warning("Model-swap unavailable, fallback: %s", e)
        _SWAPPER_FAILED = True
        return None


def _detect_face(img_bgr: np.ndarray):
    cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    cascade = cv2.CascadeClassifier(cascade_path)
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    faces = cascade.detectMultiScale(gray, scaleFactor=1.15, minNeighbors=5, minSize=(60, 60))
    if len(faces) == 0:
        return None
    return max(faces, key=lambda r: r[2] * r[3])


def _fallback_swap(source: Image.Image, target: Image.Image) -> Image.Image:
    src = cv2.cvtColor(np.array(source.convert("RGB")), cv2.COLOR_RGB2BGR)
    tgt = cv2.cvtColor(np.array(target.convert("RGB")), cv2.COLOR_RGB2BGR)
    src_face = _detect_face(src)
    tgt_face = _detect_face(tgt)
    if src_face is None or tgt_face is None:
        return target

    sx, sy, sw, sh = src_face
    tx, ty, tw, th = tgt_face
    src_crop = src[sy:sy + sh, sx:sx + sw]
    src_resized = cv2.resize(src_crop, (tw, th), interpolation=cv2.INTER_CUBIC)
    mask = np.full((th, tw), 255, dtype=np.uint8)
    center = (tx + tw // 2, ty + th // 2)
    try:
        out = cv2.seamlessClone(src_resized, tgt, mask, center, cv2.NORMAL_CLONE)
    except cv2.error:
        out = tgt.copy()
        out[ty:ty + th, tx:tx + tw] = src_resized
    return Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))


def run_swap(source: Image.Image, target: Image.Image) -> tuple[Image.Image, str]:
    pair = _maybe_load_swapper()
    if pair is not None:
        try:
            app, swapper = pair
            tgt_bgr = cv2.cvtColor(np.array(target.convert("RGB")), cv2.COLOR_RGB2BGR)
            src_bgr = cv2.cvtColor(np.array(source.convert("RGB")), cv2.COLOR_RGB2BGR)
            src_faces = app.get(src_bgr)
            tgt_faces = app.get(tgt_bgr)
            if src_faces and tgt_faces:
                out = swapper.get(tgt_bgr, tgt_faces[0], src_faces[0], paste_back=True)
                return Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)), "inswapper_128"
        except Exception as e:  # noqa: BLE001
            log.warning("Insightface swap failed, fallback: %s", e)
    return _fallback_swap(source, target), "seamless-clone-fallback"
