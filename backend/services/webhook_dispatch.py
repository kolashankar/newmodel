import os
import hmac
import hashlib
import json
import logging
import httpx

log = logging.getLogger("asko.webhooks")


async def fire_webhook(url: str, secret: str, payload: dict) -> bool:
    body = json.dumps(payload, default=str).encode("utf-8")
    sig = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    headers = {
        "Content-Type": "application/json",
        "X-ASKO-Signature": f"sha256={sig}",
    }
    timeout = float(os.environ.get("WEBHOOK_TIMEOUT_SECONDS", "10"))
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            r = await client.post(url, content=body, headers=headers)
            return r.status_code < 400
    except Exception as e:  # noqa: BLE001
        log.warning("Webhook delivery failed: %s", e)
        return False
