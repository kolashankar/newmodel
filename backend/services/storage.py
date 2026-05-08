import os
import shutil
import hashlib
import secrets
from datetime import datetime, timezone
from pathlib import Path
from PIL import Image
from io import BytesIO

STORAGE_DIR = Path(os.environ.get("STORAGE_DIR", "/app/storage"))
UPLOAD_DIR = STORAGE_DIR / "uploads"
RESULT_DIR = STORAGE_DIR / "results"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
RESULT_DIR.mkdir(parents=True, exist_ok=True)

PUBLIC_BASE = "/static"


def _sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()[:24]


def save_upload(content: bytes, ext: str = "png") -> tuple[str, str]:
    """Returns (absolute_path, public_url)."""
    digest = _sha256_bytes(content)
    name = f"{digest}.{ext.lstrip('.')}"
    path = UPLOAD_DIR / name
    if not path.exists():
        path.write_bytes(content)
    return str(path), f"{PUBLIC_BASE}/uploads/{name}"


def save_image_result(img: Image.Image, ext: str = "png") -> tuple[str, str]:
    rid = f"{datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')}-{secrets.token_hex(4)}"
    name = f"{rid}.{ext.lstrip('.')}"
    path = RESULT_DIR / name
    img.save(path, format=ext.upper() if ext.upper() in ("PNG", "JPEG", "WEBP") else "PNG")
    return str(path), f"{PUBLIC_BASE}/results/{name}"


def save_video_result(src_path: str, ext: str = "mp4") -> tuple[str, str]:
    rid = f"{datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')}-{secrets.token_hex(4)}"
    name = f"{rid}.{ext}"
    path = RESULT_DIR / name
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    shutil.move(src_path, str(path))
    return str(path), f"{PUBLIC_BASE}/results/{name}"


def open_image_from_bytes(b: bytes) -> Image.Image:
    return Image.open(BytesIO(b))
