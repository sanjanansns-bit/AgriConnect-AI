"""
Socket.IO server for real-time features.

Rooms (groups of connected browsers):
- product_<id> : everyone watching one listing's live bidding screen
- user_<id>    : one user's personal notifications

Phase 1 sets up connecting and joining rooms. Phase 7 emits real bid events from
the bidding service using the helper functions at the bottom of this file.
"""
import logging

import socketio

from app.core.config import settings

logger = logging.getLogger("agriconnect.sockets")

sio = socketio.AsyncServer(async_mode="asgi", cors_allowed_origins=settings.cors_origins)


@sio.event
async def connect(sid, environ, auth):
    logger.info("Socket connected: %s", sid)
    await sio.emit("server:welcome", {"message": "Connected to AgriConnect live server"}, to=sid)


@sio.event
async def disconnect(sid):
    logger.info("Socket disconnected: %s", sid)


@sio.on("product:join")
async def join_product_room(sid, data):
    """Browser opens a listing's live bidding page -> join its room."""
    product_id = int((data or {}).get("product_id", 0))
    if product_id > 0:
        await sio.enter_room(sid, f"product_{product_id}")
        await sio.emit("product:joined", {"product_id": product_id}, to=sid)


@sio.on("product:leave")
async def leave_product_room(sid, data):
    product_id = int((data or {}).get("product_id", 0))
    if product_id > 0:
        await sio.leave_room(sid, f"product_{product_id}")


@sio.on("ping:check")
async def ping_check(sid, data):
    """Used by the Phase 1 status page to prove real-time messaging works."""
    await sio.emit("pong:check", {"ok": True, "echo": data}, to=sid)


# ---- Helpers used by services in later phases ----

async def broadcast_to_product(product_id: int, event: str, payload: dict) -> None:
    await sio.emit(event, payload, room=f"product_{product_id}")


async def notify_user(user_id: int, event: str, payload: dict) -> None:
    await sio.emit(event, payload, room=f"user_{user_id}")
