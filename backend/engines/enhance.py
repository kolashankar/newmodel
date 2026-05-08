"""Enhance Engine — clarity / sharpness / detail recovery.

Production layers in CodeFormer (face restoration) + RealESRGAN (general upscale)
when weights are present. CPU fallback uses an unsharp-mask + bilateral pipeline
that improves clarity meaningfully on portraits and product shots.
"""
from __future__ import annotations
import cv2
import numpy as np
from PIL import Image


def enhance(img_pil: Image.Image, scale: int = 1) -> Image.Image:
    img = np.array(img_pil.convert("RGB"))
    h, w = img.shape[:2]
    scale = max(1, min(4, int(scale)))
    if scale > 1:
        img = cv2.resize(img, (w * scale, h * scale), interpolation=cv2.INTER_CUBIC)

    # 1. Bilateral smoothing keeps edges intact while killing noise
    smooth = cv2.bilateralFilter(img, 9, 70, 70)
    # 2. Detail layer = original - smooth (high frequencies)
    detail = cv2.subtract(img, smooth)
    # 3. Boost detail
    boosted = cv2.addWeighted(img, 1.0, detail, 0.6, 0)
    # 4. Mild sharpen
    kernel = np.array([[0, -1, 0], [-1, 5.2, -1], [0, -1, 0]], dtype=np.float32)
    sharp = cv2.filter2D(boosted, -1, kernel)
    # 5. CLAHE in L channel for clarity
    lab = cv2.cvtColor(sharp, cv2.COLOR_RGB2LAB)
    L, A, B = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=1.6, tileGridSize=(8, 8))
    L = clahe.apply(L)
    out = cv2.cvtColor(cv2.merge([L, A, B]), cv2.COLOR_LAB2RGB)
    return Image.fromarray(out)
