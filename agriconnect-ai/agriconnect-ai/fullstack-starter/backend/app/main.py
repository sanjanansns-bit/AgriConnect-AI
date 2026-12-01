"""
Entry point of the backend.

Run with:   uvicorn app.main:asgi_app --reload --port 8000

`app`      = the FastAPI application (REST API)
`asgi_app` = FastAPI + Socket.IO combined (this is what uvicorn runs)
"""
import logging
from pathlib import Path

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.routers import health
from app.sockets import sio

logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(name)s: %(message)s")

app = FastAPI(
    title="AgriConnect AI API",
    description="Farmer-to-market direct trading and live bidding platform",
    version="0.1.0",
)

# Allow the React website (different port) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded product images at /uploads/<filename>
upload_dir = Path(settings.UPLOAD_DIR)
upload_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")

# ---- Routers (each phase adds more here) ----
app.include_router(health.router)


@app.get("/", tags=["Health"])
def root():
    return {"message": "AgriConnect AI backend is running. Open /docs for the API documentation."}


# Combine REST API and Socket.IO into one server
asgi_app = socketio.ASGIApp(sio, other_asgi_app=app, socketio_path="socket.io")
