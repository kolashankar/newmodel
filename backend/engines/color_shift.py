"""Color Shift Engine — Garment recolor preserving texture, shadows, highlights.

Steps:
  1. Detect garment region (saliency + GrabCut, optionally restricted to top/bottom)
  2. Convert to LAB color space
  3. Replace mean A/B chroma with target color's A/B (luminance L preserved)
  4. Re-clip and feather edges
"""
from __future__ import annotations
import cv2
import numpy as np
from PIL import Image
from .bg_remove import _grabcut, _saliency_rect, _refine_edges


def _hex_to_rgb(hexstr: str) -> tuple[int, int, int]:
    s = hexstr.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(ch * 2 for ch in s)
    return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)


def _region_mask(img_bgr: np.ndarray, region: str) -> np.ndarray:
    h, w = img_bgr.shape[:2]
    rect = _saliency_rect(img_bgr)
    mask = _grabcut(img_bgr, rect)
    mask = _refine_edges(mask, img_bgr)
    if region == "top":
        cut = np.zeros_like(mask)
        cut[: int(h * 0.55), :] = mask[: int(h * 0.55), :]
        mask = cut
    elif region == "bottom":
        cut = np.zeros_like(mask)
        cut[int(h * 0.45):, :] = mask[int(h * 0.45):, :]
        mask = cut
    return mask


def shift_color(img_pil: Image.Image, target_hex: str, region: str = "full") -> Image.Image:
    img = np.array(img_pil.convert("RGB"))
    img_bgr = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)

    mask = _region_mask(img_bgr, region)
    soft = cv2.GaussianBlur(mask, (5, 5), 0).astype(np.float32) / 255.0

    # Compute LAB target chroma
    tr, tg, tb = _hex_to_rgb(target_hex)
    target_pixel = np.uint8([[[tr, tg, tb]]])
    target_lab = cv2.cvtColor(target_pixel, cv2.COLOR_RGB2LAB)[0, 0]
    tA, tB = float(target_lab[1]), float(target_lab[2])

    lab = cv2.cvtColor(img, cv2.COLOR_RGB2LAB).astype(np.float32)
    a = lab[..., 1]
    b = lab[..., 2]

    # Blend chroma towards target where mask > 0 (luminance preserved)
    a_new = a * (1 - soft) + tA * soft
    b_new = b * (1 - soft) + tB * soft
    lab[..., 1] = np.clip(a_new, 0, 255)
    lab[..., 2] = np.clip(b_new, 0, 255)
    out = cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2RGB)
    return Image.fromarray(out)
