# AgriConnect AI — API Documentation

Interactive docs are generated automatically at **http://localhost:8000/docs** while the
backend is running. This file is the written summary and grows with each phase.

Base URL: `http://localhost:8000`

## Health (Phase 1)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | none | Welcome message |
| GET | `/api/health` | none | Backend, database and AI mode status |

Example response of `GET /api/health`:

```json
{
  "app": "AgriConnect AI",
  "backend": "ok",
  "database": "ok",
  "database_message": "Connected to MySQL 8.0.36",
  "ai_mode": "fallback (no API key set)",
  "demo_otp_mode": true,
  "server_time": "2026-11-30T07:00:00+00:00"
}
```

## Socket.IO events (Phase 1)

Connect to `http://localhost:8000` with the Socket.IO client.

| Direction | Event | Payload | Purpose |
|-----------|-------|---------|---------|
| server → client | `server:welcome` | `{message}` | Sent on connect |
| client → server | `ping:check` | any | Connection test |
| server → client | `pong:check` | `{ok, echo}` | Reply to `ping:check` |
| client → server | `product:join` | `{product_id}` | Watch a listing's live bids |
| client → server | `product:leave` | `{product_id}` | Stop watching |

Coming in later phases: `/api/auth/*` (Phase 4), `/api/products/*` (Phase 6),
`/api/bids/*` and `bid:new`, `bid:accepted` events (Phase 7), `/api/chat` (Phase 8),
`/api/rewards/*`, `/api/equipment/*` (Phase 10), `/api/market/*` (Phase 11),
`/api/wallet/*` (Phase 12), `/api/notifications/*`, `/api/admin/*` (Phase 13).
