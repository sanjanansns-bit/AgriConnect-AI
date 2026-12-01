# 🌾 AgriConnect AI

**An intelligent farmer-to-market direct trading and live bidding platform.**

Farmers list their crops; buyers (retailers, wholesalers, companies, consumers) compete with live
bids — like a stock market. The farmer compares offers and accepts the best one. AgriBot, an AI
assistant, helps in English, ಕನ್ನಡ and हिन्दी, by text or voice.

> Hackathon prototype. The buyer wallet is **simulated** — no real money is used. Market prices are
> **clearly labelled sample data** unless a live data source is configured.

## Features (planned across 14 phases)

- Free farmer registration, buyer registration, admin panel (JWT, role-based access, demo OTP)
- Crop listings with images · marketplace search and filters
- **Real-time competitive bidding** (Socket.IO) with accept/reject and transaction records
- AgriBot AI assistant (LLM with a working offline fallback) using real platform data
- Multilingual UI + voice input and read-aloud
- Farmer reward points (loyalty credits, not cash) · equipment marketplace
- Market intelligence dashboard + scikit-learn price estimates
- Simulated buyer prepaid wallet with receipts and refunds · notifications

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router, Chart.js, Socket.IO client |
| Backend | Python FastAPI, python-socketio, SQLAlchemy 2, Alembic |
| Database | MySQL 8 |
| AI / ML | LLM API (optional), rule-based fallback, scikit-learn |

## Project status

- [x] Phase 1 — Project setup, architecture, all database models, status page
- [ ] Phase 2 — Landing page
- [ ] Phases 3–14 — see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#5-development-plan-14-phases)

## Quick start

Requirements: Python 3.11/3.12, Node.js 20+, MySQL 8.

```bash
# 1. Database: run backend/scripts/create_database.sql in MySQL Workbench

# 2. Backend
cd backend
python -m venv venv
venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env           # macOS/Linux: cp .env.example .env  → then edit it
alembic revision --autogenerate -m "create all tables"
alembic upgrade head
uvicorn app.main:asgi_app --reload --port 8000

# 3. Frontend (new terminal)
cd frontend
npm install
copy .env.example .env           # macOS/Linux: cp .env.example .env
npm run dev
```

Open http://localhost:5173/status — every row should say **Working**.
API docs: http://localhost:8000/docs

Full beginner guide: [docs/PHASE-1-GUIDE.md](docs/PHASE-1-GUIDE.md)

## Documentation

- [Architecture, database design and development plan](docs/ARCHITECTURE.md)
- [Phase 1 setup guide](docs/PHASE-1-GUIDE.md)
- [API documentation](docs/API.md)

## Security

Secrets live only in `.env` files, which are excluded by `.gitignore`. Never commit passwords,
API keys or tokens.
