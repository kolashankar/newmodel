from dotenv import load_dotenv
load_dotenv()

import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from core.db import init_db, close_db, db
from core.seed import seed_admin
from routes import auth, keys, jobs, inference, webhooks, status, usage

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(name)s | %(message)s")
log = logging.getLogger("asko")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await seed_admin(db())
    log.info("ASKO API ready")
    yield
    await close_db()


app = FastAPI(
    title="ASKO API",
    version="1.0.0",
    description="Production-grade AI fashion API infrastructure. Try-On • BG Remove • BG Replace • Enhance • Color Shift • Model Swap • 2.5D Parallax.",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

storage_dir = os.environ["STORAGE_DIR"]
os.makedirs(f"{storage_dir}/uploads", exist_ok=True)
os.makedirs(f"{storage_dir}/results", exist_ok=True)
app.mount("/static", StaticFiles(directory=storage_dir), name="static")

# Routers — every API path MUST be prefixed with /api
app.include_router(auth.router,        prefix="/api/auth",        tags=["auth"])
app.include_router(keys.router,        prefix="/api/keys",        tags=["api-keys"])
app.include_router(jobs.router,        prefix="/api/v1/jobs",     tags=["jobs"])
app.include_router(usage.router,       prefix="/api/v1/usage",    tags=["usage"])
app.include_router(webhooks.router,    prefix="/api/webhooks",    tags=["webhooks"])
app.include_router(status.router,      prefix="/api",             tags=["status"])
app.include_router(inference.router,   prefix="/api/v1",          tags=["inference"])


@app.get("/api/")
async def root():
    return {
        "service": "ASKO API",
        "version": "1.0.0",
        "logo": "Ʌ",
        "docs": "/api/docs",
        "engines": ["tryon", "bg-remove", "bg-replace", "enhance", "color-shift", "model-swap", "parallax"],
    }
