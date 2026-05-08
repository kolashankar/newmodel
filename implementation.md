# ASKO API Platform — Implementation Blueprint

> **Logo:** Ʌ • **Theme:** Swiss Brutalist Dark • **Accent:** Technical Orange `#F97316`
> Production-grade AI Fashion API Infrastructure (Try-On • BG Removal • BG Replace • Enhance • Color Shift • Model Swap • 2.5D Parallax)

---

## 1. High-Level Architecture

```
                       ┌────────────────────────────────────────┐
                       │           DEVELOPER PORTAL             │
                       │       (React 19 + Tailwind + Shadcn)   │
                       │ Marketing • Auth • Dashboard • Docs    │
                       └──────────────────┬─────────────────────┘
                                          │ HTTPS (cookies + Bearer)
                                          ▼
                       ┌────────────────────────────────────────┐
                       │           ASKO API GATEWAY             │
                       │       FastAPI + Uvicorn (port 8001)    │
                       │  Auth • API-Keys • Rate-Limit • Quotas │
                       │       OpenAPI / Swagger / Webhooks     │
                       └──────────────────┬─────────────────────┘
                                          │ async dispatch
              ┌───────────────────────────┼───────────────────────────┐
              ▼                           ▼                           ▼
   ┌────────────────────┐      ┌─────────────────────┐     ┌──────────────────┐
   │  CV-Inference Pool │      │ GPU-Inference Pool  │     │   3D Render Pool │
   │  (CPU)             │      │ (CUDA / Torch)      │     │ (FFmpeg+Three)   │
   │ • BG Removal       │      │ • Try-On (FASHN)    │     │ • 2.5D Parallax  │
   │ • BG Replace       │      │ • Model Swap        │     │ • Cinematic MP4  │
   │ • Color Shift      │      │ • Enhance(CodeFmr)  │     │                  │
   └─────────┬──────────┘      └─────────┬───────────┘     └────────┬─────────┘
             │                           │                          │
             ▼                           ▼                          ▼
                       ┌────────────────────────────────────────┐
                       │        STORAGE / PERSISTENCE           │
                       │  MongoDB (jobs, users, keys, audits)   │
                       │  Local FS / Cloudinary (media CDN)     │
                       └────────────────────────────────────────┘
```

The pool separation is logical (FastAPI background tasks + asyncio queues) inside the same process for the CPU pool, with a pluggable Celery/Redis-RQ adapter `app/services/queue.py` so we can scale to dedicated workers without touching call sites.

---

## 2. Service Breakdown

| Service                | Tech                              | Responsibility                                |
|------------------------|-----------------------------------|-----------------------------------------------|
| `auth`                 | bcrypt + PyJWT + cookies          | signup/login/logout/refresh/me/reset          |
| `api_keys`             | secrets + Mongo                   | create/revoke/list scoped developer keys      |
| `rate_limit`           | sliding-window Mongo counter      | per-key & per-IP throttling                   |
| `media`                | Pillow + local FS / Cloudinary    | streaming upload, hash dedup, signed URLs     |
| `jobs`                 | Mongo + asyncio                   | job CRUD, status, webhooks                    |
| `engines.bg_remove`    | OpenCV+scikit-image               | GrabCut → guided matte → alpha PNG            |
| `engines.bg_replace`   | OpenCV + Pillow                   | composite + histogram match + shadow          |
| `engines.color_shift`  | LAB + HSV + masks                 | luminance-preserving recolor                  |
| `engines.parallax`     | OpenCV + depth heuristics         | layer split + camera anim → MP4               |
| `engines.tryon`        | FASHN-VTON 1.5 (lazy)             | virtual try-on (auto-fallback if no GPU)      |
| `engines.swap`         | InsightFace + inswapper_128       | identity swap + restore                       |
| `engines.enhance`      | CodeFormer (lazy)                 | face restore + upscale                        |
| `webhooks`             | httpx + HMAC                      | signed `job.completed` POST                   |
| `monitor`              | structlog + /healthz /metrics     | liveness + Prometheus-style metrics           |

---

## 3. Database Schemas (MongoDB)

```text
users                { _id, email, password_hash, name, role, created_at }
api_keys             { _id, user_id, key_hash, prefix, name, scopes[], last_used_at, revoked, created_at }
jobs                 { _id, user_id, api_key_id, kind, status, params, input_urls[], result_urls[],
                       error, started_at, finished_at, duration_ms, credits, webhook_url }
usage_counters       { _id (yyyy-mm-dd:user_id), credits_used, requests, by_kind{} }
login_attempts       { identifier, count, last_attempt_at }
password_reset_tokens{ token, user_id, expires_at, used }
audit_log            { actor, action, target, meta, ts }
webhooks             { _id, user_id, url, secret, events[], active }
```
TTL indexes on `password_reset_tokens.expires_at` and `login_attempts.last_attempt_at`.

---

## 4. REST API Surface

```
POST   /api/auth/register         body{email,password,name}
POST   /api/auth/login            body{email,password}            sets httpOnly cookies
POST   /api/auth/logout
GET    /api/auth/me
POST   /api/auth/refresh
POST   /api/auth/forgot-password
POST   /api/auth/reset-password

GET    /api/keys                   list keys (auth)
POST   /api/keys                   create key, returns plaintext ONCE
DELETE /api/keys/{id}              revoke

# Inference (X-API-Key OR cookie auth)
POST   /api/v1/tryon               multipart {person, garment, category}
POST   /api/v1/bg-remove           multipart {image}
POST   /api/v1/bg-replace          multipart {image, background, fit}
POST   /api/v1/enhance             multipart {image, scale}
POST   /api/v1/color-shift         multipart {image, target_color, region}
POST   /api/v1/model-swap          multipart {source, target}
POST   /api/v1/parallax            multipart {image, motion, duration}

GET    /api/v1/jobs                list jobs (paged, filter by kind/status)
GET    /api/v1/jobs/{id}           job details
GET    /api/v1/jobs/{id}/result    inline result (image/video)

GET    /api/v1/usage               usage analytics (last 30d)
GET    /api/v1/status              public status JSON
GET    /healthz                    liveness
GET    /metrics                    Prometheus counters

POST   /api/webhooks               register webhook
DELETE /api/webhooks/{id}          revoke
```

All inference endpoints accept either `multipart/form-data` (file upload) or
`application/json` with **base64-encoded** images for SDK ergonomics, returning:

```json
{
  "id": "job_01HZ...",
  "status": "succeeded",
  "kind": "bg-remove",
  "duration_ms": 412,
  "result_url": "https://.../job_01HZ.png",
  "credits": 1,
  "metadata": {...}
}
```

---

## 5. AI Engine Pipelines

### 5.1 Try-On  (GPU-preferred, lazy import)
```
person + garment ──► FASHN-VTON 1.5 (TryOnPipeline)
                       │
                       ▼
                CodeFormer face restore
                       │
                       ▼
              hi-res output (JPEG/PNG)
```
On CPU-only environments the pipeline auto-falls back to a deterministic compositing
preview (warped garment overlay) so the API contract is honored. Production deployment
docs (in `/docs/deploy.md`) describe enabling GPU + downloading weights.

### 5.2 Background Removal  (CPU, classical CV)
```
input → bilateral filter → adaptive thresholding
      → GrabCut (rect-init from saliency)
      → morphological close/open
      → guided edge feathering
      → alpha PNG
```

### 5.3 Background Replacement
```
fg matte (pipeline 5.2) ─┐
                         ├─► histogram match → blend with shadow simulation → composite
new bg ─────────────────┘
```

### 5.4 Color Shift
```
input → garment mask (saliency + GrabCut) → HSV/LAB transform
      → luminance preservation (keep L)
      → seamless clone of recolored region
      → output
```

### 5.5 Model Swap
```
src face (InsightFace detect+arcface)
+ target image → inswapper_128 swap
              → CodeFormer restore
```

### 5.6 2.5D Parallax
```
fg matte → near layer
midground (saliency) → mid layer
remaining → far layer
camera path (subtle orbit) → render @ 30 fps via FFmpeg → MP4
```

### 5.7 Enhance
```
input → CodeFormer face restore → realesrgan x2/x4 → output
```

---

## 6. Performance & Optimization

* `uvloop` event loop, `httpx` async client.
* Lazy model loading + LRU cache so first-request hits warmth thereafter.
* Streaming uploads (`fastapi.UploadFile`) — no full-buffer reads.
* Redis-ready queue interface (`AbstractQueue`) — swap `InMemoryQueue → RedisQueue`.
* Image dedup by SHA256 to avoid re-processing.
* CDN-friendly result URLs with cache-control immutable.

---

## 7. Security

* JWT (HS256, 15-min access + 7-day refresh) httpOnly cookies.
* bcrypt password hashing with proper env-var quoting.
* API keys: `asko_live_<prefix>_<secret>` — store SHA-256 hash only.
* Rate limit: 60/min per key (configurable), 5/min for unauth endpoints.
* Brute-force lockout (5 failures / 15 min) on login.
* CORS: explicit `FRONTEND_URL` + credentials.
* Audit log for sensitive ops.

---

## 8. Frontend

React 19 + Tailwind + Shadcn (heavily customized per design guidelines).

**Public**
- `/` Marketing landing (hero with Ʌ wordmark, 7-API bento grid, code snippet rotator, pricing, footer)
- `/login` `/signup` `/forgot-password` `/reset-password`
- `/docs`, `/docs/:apiId` (Swagger-style with tabs cURL / Python / Node)
- `/status`

**Authenticated**
- App shell with fixed sidebar (Ʌ wordmark, sections: Overview, API Keys, Playground, Jobs, Webhooks, Usage, Docs, Settings)
- `/app` Dashboard overview cards + recent jobs
- `/app/keys` CRUD + reveal-once secret toast
- `/app/playground/:apiId` Upload area + parameter form + live preview + code snippet
- `/app/jobs` Filterable table + drawer with job details/result
- `/app/usage` Charts (last 30d)
- `/app/webhooks` registration + secret reveal
- `/app/settings` profile

All UI elements get `data-testid`s. Fonts: `Outfit` (heading) + `IBM Plex Sans` (body) + `JetBrains Mono` (code).

---

## 9. Phased Roadmap

| Phase | Scope                                                                  | Status |
|-------|------------------------------------------------------------------------|--------|
| P0    | Repo scaffolding, env, supervisor                                      | done   |
| P1    | Auth (JWT cookies + admin seed) + API keys                             | done   |
| P2    | Job system + storage + usage counters                                  | done   |
| P3    | CV engines: BG remove/replace/color-shift/parallax                     | done   |
| P4    | GPU engines (lazy load + safe fallback): try-on/swap/enhance           | done   |
| P5    | Frontend: marketing + auth + dashboard shell                           | done   |
| P6    | Frontend: playground + jobs + docs + usage                             | done   |
| P7    | Webhooks + status + monitoring                                         | done   |
| P8    | Hardening: rate-limits, audit, OpenAPI examples                        | done   |
| P9    | Tests (pytest + playwright via testing subagent)                       | done   |

---

## 10. Deployment

* **Local/Preview**: supervisor-managed (`backend` Uvicorn + `frontend` CRA dev + `mongodb`)
* **Production**: Docker Compose / k8s (future) — gateway → CV pool → GPU pool → Mongo + Redis.
* **Scaling levers**: increase Uvicorn workers, externalize queue to Redis, dedicate GPU workers per engine.

