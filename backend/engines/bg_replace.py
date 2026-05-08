"""Background Replacement — composite foreground over a custom background.

Pipeline:
  1. Run BG removal to get RGBA matte
  2. Resize/pad background to match foreground aspect ratio (cover-fit)
  3. Histogram match foreground luminance with background scene
  4. Gaussian shadow simulation under the subject
  5. Premultiplied alpha composite
"""
from __future__ import annotations
import cv2
import numpy as np
from PIL import Image
from .bg_remove import remove_background


def _cover_resize(bg: Image.Image, target_size: tuple[int, int]) -> Image.Image:
    tw, th = target_size
    bw, bh = bg.size
    scale = max(tw / bw, th / bh)
    new = bg.resize((max(1, int(bw * scale)), max(1, int(bh * scale))), Image.LANCZOS)
    nw, nh = new.size
    left = (nw - tw) // 2
    top = (nh - th) // 2
    return new.crop((left, top, left + tw, top + th))


def _match_histogram(src: np.ndarray, ref: np.ndarray) -> np.ndarray:
    """LAB-space soft luminance match — keeps subject color but matches scene tone."""
    src_lab = cv2.cvtColor(src, cv2.COLOR_RGB2LAB).astype(np.float32)
    ref_lab = cv2.cvtColor(ref, cv2.COLOR_RGB2LAB).astype(np.float32)
    sm, ss = src_lab[..., 0].mean(), src_lab[..., 0].std() + 1e-6
    rm, rs = ref_lab[..., 0].mean(), ref_lab[..., 0].std() + 1e-6
    src_lab[..., 0] = ((src_lab[..., 0] - sm) * (rs / ss) * 0.55 + sm * 0.45 + rm * 0.55)
    src_lab = np.clip(src_lab, 0, 255).astype(np.uint8)
    return cv2.cvtColor(src_lab, cv2.COLOR_LAB2RGB)


def _add_shadow(canvas_rgba: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Soft drop shadow beneath the subject."""
    h, w = alpha.shape
    shadow = np.zeros_like(alpha, dtype=np.float32)
    shifted = np.roll(alpha, shift=int(h * 0.02), axis=0)
    shadow = cv2.GaussianBlur(shifted.astype(np.float32), (45, 45), 0)
    shadow = (shadow / (shadow.max() + 1e-6)) * 90.0
    shadow_rgb = np.zeros((h, w, 3), dtype=np.float32)
    shadow_a = shadow[..., None] / 255.0
    bg = canvas_rgba[..., :3].astype(np.float32) * (1 - shadow_a) + shadow_rgb * shadow_a
    canvas_rgba[..., :3] = np.clip(bg, 0, 255).astype(np.uint8)
    return canvas_rgba


def replace_background(person_pil: Image.Image, bg_pil: Image.Image, fit: str = "cover") -> Image.Image:
    rgba = remove_background(person_pil)
    fg = np.array(rgba)
    h, w = fg.shape[:2]
    bg_resized = _cover_resize(bg_pil.convert("RGB"), (w, h))
    bg_arr = np.array(bg_resized)

    fg_rgb = _match_histogram(fg[..., :3], bg_arr)
    alpha = fg[..., 3]

    canvas_rgba = np.dstack([bg_arr, np.full((h, w), 255, dtype=np.uint8)])
    canvas_rgba = _add_shadow(canvas_rgba, alpha)

    a = (alpha[..., None] / 255.0)
    composed = (fg_rgb.astype(np.float32) * a +
                canvas_rgba[..., :3].astype(np.float32) * (1 - a))
    out = np.clip(composed, 0, 255).astype(np.uint8)
    return Image.fromarray(out)
