"""2.5D Parallax — depth-illusion MP4 generated from a single image.

Pipeline:
  1. Foreground matte (BG removal) → near layer
  2. Saliency-weighted midground band → mid layer
  3. Original (inpainted minimally) → far layer
  4. Per-frame perspective transform + camera path (subtle orbit)
  5. Encode to MP4 via imageio-ffmpeg
"""
from __future__ import annotations
import math
import cv2
import numpy as np
from PIL import Image
import imageio.v2 as imageio
from .bg_remove import remove_background


def _make_layers(img_pil: Image.Image):
    rgba = remove_background(img_pil)
    fg = np.array(rgba)
    rgb = np.array(img_pil.convert("RGB"))
    alpha = fg[..., 3]

    # Mid: dilated subject - subject (forms a "shoulder" band)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (35, 35))
    dil = cv2.dilate(alpha, k, iterations=2)
    mid = cv2.subtract(dil, alpha)
    mid = cv2.GaussianBlur(mid, (15, 15), 0)

    # Far: inpaint the foreground hole on the original
    inpaint_mask = (alpha > 5).astype(np.uint8) * 255
    far = cv2.inpaint(rgb, inpaint_mask, 9, cv2.INPAINT_TELEA)
    return rgb, far, mid, alpha


def _warp(layer: np.ndarray, dx: float, dy: float, scale: float = 1.0) -> np.ndarray:
    h, w = layer.shape[:2]
    M = np.float32([[scale, 0, dx], [0, scale, dy]])
    warped = cv2.warpAffine(layer, M, (w, h), borderMode=cv2.BORDER_REFLECT_101)
    return warped


def render_parallax(
    img_pil: Image.Image,
    motion: str = "orbit",
    duration: float = 3.0,
    fps: int = 24,
    out_path: str | None = None,
) -> str:
    rgb, far, mid, alpha = _make_layers(img_pil)
    h, w = rgb.shape[:2]
    n_frames = max(8, int(duration * fps))

    if out_path is None:
        out_path = "/tmp/parallax.mp4"

    writer = imageio.get_writer(out_path, fps=fps, codec="libx264", quality=8, macro_block_size=2)
    try:
        for i in range(n_frames):
            t = i / max(1, n_frames - 1)
            phase = t * 2.0 * math.pi
            if motion == "orbit":
                dx = math.sin(phase) * 18.0
                dy = math.cos(phase) * 6.0
            elif motion == "zoom":
                dx, dy = 0.0, 0.0
            else:  # "pan"
                dx = (t - 0.5) * 36.0
                dy = 0.0

            far_w = _warp(far, dx * 0.3, dy * 0.3, scale=1.02)
            mid_w = _warp(mid, dx * 0.6, dy * 0.6)
            fg_w = _warp(rgb, dx * 1.0, dy * 1.0, scale=(1.05 if motion == "zoom" else 1.0))
            a_w = _warp(alpha, dx * 1.0, dy * 1.0)

            mid_a = (mid_w[..., None] / 255.0) * 0.35
            comp = far_w.astype(np.float32) * (1 - mid_a) + far_w.astype(np.float32) * mid_a  # mid darken (subtle)
            a = (a_w[..., None] / 255.0)
            comp = comp * (1 - a) + fg_w.astype(np.float32) * a
            frame = np.clip(comp, 0, 255).astype(np.uint8)
            writer.append_data(frame)
    finally:
        writer.close()
    return out_path
