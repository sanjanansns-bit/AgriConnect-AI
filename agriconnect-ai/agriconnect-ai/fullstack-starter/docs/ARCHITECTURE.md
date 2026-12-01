# AgriConnect AI — Architecture & Development Plan

This document is the "map" of the whole project. Read it once with your team before writing code.

---

## 1. The big picture (in simple words)

AgriConnect AI has **three parts** that talk to each other:

| Part | What it is | Technology | Runs at |
|------|-----------|------------|---------|
| **Frontend** | The website people see and click | React + Vite + React Router + Chart.js | http://localhost:5173 |
| **Backend** | The "brain" — rules, security, AI, live bidding | Python FastAPI + Socket.IO | http://localhost:8000 |
| **Database** | Where everything is permanently saved | MySQL 8 (via SQLAlchemy ORM) | localhost:3306 |

The frontend **never** talks to MySQL directly. It always asks the backend, and the backend checks
who you are (JWT token) and what you are allowed to do (role: farmer / buyer / admin).

### Architecture diagram

```mermaid
flowchart LR
    subgraph Browser["User's browser"]
        UI["React website<br/>(pages, charts, chat)"]
        Voice["Web Speech API<br/>(voice in / voice out)"]
    end

    subgraph Backend["FastAPI backend (Python)"]
        API["REST API<br/>/api/..."]
        WS["Socket.IO server<br/>(live bids & notifications)"]
        Auth["JWT auth +<br/>role checks"]
        Svc["Services<br/>bidding · wallet · rewards"]
        AI["AI services<br/>AgriBot (LLM + fallback)<br/>price prediction (scikit-learn)"]
    end

    DB[("MySQL database")]
    LLM["LLM API<br/>(optional, key in .env)"]
    Data["Sample market datasets<br/>(CSV, clearly labelled)"]

    UI -- "HTTP + JWT" --> API
    UI <-- "WebSocket events" --> WS
    Voice --- UI
    API --> Auth --> Svc
    API --> AI
    Svc --> DB
    WS --> Svc
    AI --> DB
    AI -. "if key configured" .-> LLM
    Data -- "seed script" --> DB
```

### How one live bid travels through the system

1. Buyer clicks **Place Bid** → frontend sends `POST /api/bids` with the JWT token.
2. Backend checks: is this a buyer? Is the listing still open? Is the amount higher than the
   current highest bid and at least the farmer's minimum price? Is the quantity valid?
3. Backend saves the bid in `bids` and a row in `bid_history`, inside one database transaction.
4. Backend emits a Socket.IO event `bid:new` to the room `product_<id>`.
5. Every browser watching that product (the farmer + other buyers) updates instantly.
6. The farmer gets a row in `notifications` and a live `notification:new` event.

This is **real** live bidding — nothing is faked in the browser.

---

## 2. Final folder structure

```
agriconnect-ai/
├── README.md                    ← project overview + setup (for GitHub)
├── .gitignore                   ← stops secrets / node_modules from being uploaded
├── docs/
│   ├── ARCHITECTURE.md          ← this file
│   ├── PHASE-1-GUIDE.md         ← step-by-step guide for Phase 1
│   └── API.md                   ← API documentation (grows each phase)
│
├── backend/
│   ├── requirements.txt         ← Python packages
│   ├── .env.example             ← template for secrets (copy to .env)
│   ├── alembic.ini              ← migration tool settings
│   ├── alembic/                 ← database migrations (version history of tables)
│   │   ├── env.py
│   │   ├── script.py.mako
│   │   └── versions/
│   ├── scripts/
│   │   └── create_database.sql  ← creates the empty MySQL database + user
│   ├── uploads/                 ← product images saved here (not uploaded to GitHub)
│   ├── data/                    ← sample market price CSVs           (Phase 11)
│   └── app/
│       ├── main.py              ← starts FastAPI + Socket.IO
│       ├── sockets.py           ← real-time events (live bidding)
│       ├── core/
│       │   ├── config.py        ← reads settings from .env
│       │   ├── database.py      ← MySQL connection + sessions
│       │   ├── security.py      ← password hashing + JWT          (Phase 4)
│       │   ├── deps.py          ← "current user" + role checks     (Phase 4)
│       │   └── reward_rules.py  ← configurable reward points rules (Phase 10)
│       ├── models/              ← SQLAlchemy tables (one file per area)
│       │   ├── user.py          ← users, farmer_profiles, buyer_profiles, otp_verifications
│       │   ├── product.py       ← agricultural_products, product_images
│       │   ├── bidding.py       ← bids, bid_history, transactions
│       │   ├── notification.py  ← notifications
│       │   ├── reward.py        ← reward_points, reward_history
│       │   ├── equipment.py     ← equipment_products, company_offers, shopping_cart, orders, order_items
│       │   ├── wallet.py        ← buyer_wallets, wallet_transactions
│       │   ├── market.py        ← market_prices, market_predictions
│       │   └── admin.py         ← complaints
│       ├── schemas/             ← request/response shapes (Pydantic)  (Phase 4+)
│       ├── routers/             ← API endpoints, one file per feature
│       │   └── health.py        ← /api/health (Phase 1)
│       ├── services/            ← business logic (bidding, wallet, rewards) (Phase 6+)
│       ├── ai/                  ← AgriBot, LLM client, fallback bot, price model (Phase 8, 11)
│       └── seed/                ← demo data loader                    (Phase 3+)
│
└── frontend/
    ├── package.json             ← JavaScript packages
    ├── vite.config.js
    ├── index.html
    ├── .env.example
    └── src/
        ├── main.jsx             ← React starts here
        ├── App.jsx              ← all routes (pages)
        ├── styles/theme.css     ← colours, spacing, fonts
        ├── services/api.js      ← talks to the backend
        ├── components/          ← reusable pieces (Navbar, Footer, cards...)
        ├── context/             ← AuthContext, LanguageContext   (Phase 4, 9)
        ├── i18n/                ← en.json, kn.json, hi.json       (Phase 9)
        └── pages/               ← one file per screen
            ├── farmer/          ← farmer dashboard screens        (Phase 5)
            ├── buyer/           ← buyer dashboard screens         (Phase 5)
            └── admin/           ← admin screens                   (Phase 13)
```

**Rule we follow:** routers only receive requests and return responses; all real rules (e.g. "no bid
below the highest bid") live in `services/`. This keeps code small, testable and easy to explain.

---

## 3. Database design

All tables are created from the SQLAlchemy models in `backend/app/models/`. Money uses
`DECIMAL(12,2)` (never float — floats cause rounding errors with money).

### Entity relationship diagram

```mermaid
erDiagram
    users ||--o| farmer_profiles : has
    users ||--o| buyer_profiles : has
    users ||--o{ agricultural_products : "farmer lists"
    agricultural_products ||--o{ product_images : has
    agricultural_products ||--o{ bids : receives
    users ||--o{ bids : "buyer places"
    bids ||--o{ bid_history : "every change logged"
    agricultural_products ||--o| transactions : "max one sale"
    bids ||--o| transactions : "accepted bid"
    users ||--o{ notifications : receives
    users ||--o| reward_points : "farmer balance"
    users ||--o{ reward_history : "farmer log"
    users ||--o| buyer_wallets : "buyer wallet"
    buyer_wallets ||--o{ wallet_transactions : logs
    users ||--o{ shopping_cart : has
    equipment_products ||--o{ shopping_cart : in
    users ||--o{ orders : places
    orders ||--o{ order_items : contains
    equipment_products ||--o{ order_items : "ordered as"
    users ||--o{ complaints : files
```

### Tables

| Table | Purpose | Important rules |
|-------|---------|-----------------|
| `users` | Every account (farmer, buyer, admin) | unique email + mobile, `role` column, preferred language |
| `farmer_profiles` | Village, district, state, crops grown | one per farmer (`user_id` unique) |
| `buyer_profiles` | Company, category (retailer/wholesaler/company/consumer), location | admin can mark verified |
| `otp_verifications` | Demo OTP codes | expires after a few minutes |
| `agricultural_products` | Crop listings | status: active / sold / closed / withdrawn; expected + minimum price per unit; auction end time |
| `product_images` | Uploaded photos | deleted automatically with the product |
| `bids` | Current bid of each buyer on each listing | **one row per buyer per listing** — raising a bid updates it |
| `bid_history` | Every placed/raised/accepted/rejected action | never deleted → full audit trail |
| `transactions` | Completed sale | `product_id` is UNIQUE → database itself blocks two accepted bids |
| `notifications` | In-app alerts | `is_read` flag for unread counts |
| `reward_points` | Farmer points balance | balance ≥ 0 |
| `reward_history` | Each point earned / redeemed | UNIQUE (farmer, action, reference) → no duplicate claims |
| `equipment_products` | Seeds, tools, machinery | `is_sample` flag shown as "Sample product" |
| `company_offers` | Sponsored discounts | `is_sample` flag |
| `shopping_cart` | Items in a user's cart | unique (user, product) |
| `orders` / `order_items` | Demo equipment orders | stores points used and status for tracking |
| `buyer_wallets` | Simulated prepaid balance | CHECK balance ≥ 0 |
| `wallet_transactions` | Deposits, payments, refunds | success / failed status, unique reference, `balance_after` |
| `market_prices` | Mandi prices | `source` + `is_sample` — sample data is always labelled |
| `market_predictions` | Model estimates | stores model name; shown as an estimate only |
| `complaints` | Reports handled by admin | open / in_review / resolved |

> We added three helper tables to the required list — `otp_verifications`, `order_items` and
> `complaints` — because demo OTP, multi-item orders and the admin complaints feature need them.

---

## 4. Key design decisions (good to explain to judges)

1. **Prices are per unit.** A bid of ₹22 on a listing in kg means ₹22/kg. Total = price × quantity.
2. **Two layers of safety for bidding.** The service code validates every bid, *and* the database
   has unique constraints, so even two clicks at the same millisecond cannot create two sales.
3. **Row locking.** When a bid is placed or accepted we lock the product row (`SELECT … FOR UPDATE`)
   so two buyers bidding at the same time are handled one after another.
4. **Simulated wallet, honestly labelled.** Every wallet screen says "Demo money — no real payment".
   A `PaymentProvider` interface lets a real sandbox (e.g. Razorpay test mode) be plugged in later.
5. **AI with fallback.** If `LLM_API_KEY` is empty, AgriBot uses a rule-based assistant that still
   answers from real database data (your bids, your points, sample prices).
6. **Languages.** All 22 scheduled languages are listed in the language registry; only English,
   ಕನ್ನಡ (Kannada) and हिन्दी (Hindi) are marked "available" with translations. The rest show
   "coming soon" — we do not claim they work.
7. **Honest data.** Market prices are loaded from clearly labelled sample CSVs unless a live
   data.gov.in / Agmarknet API key is configured. Predictions always say "estimate".

---

## 5. Development plan (14 phases)

| Phase | What we build | You can demo after it |
|-------|---------------|----------------------|
| 1 | Project setup, folder structure, backend + DB connection, all models, React shell | Website opens and shows "Backend ✓ Database ✓" |
| 2 | Full responsive landing page (hero, how it works, stats, testimonials, footer) | Beautiful homepage |
| 3 | Create tables with migrations + demo seed data | Tables visible in MySQL Workbench |
| 4 | Register / login for farmer, buyer, admin; JWT; demo OTP; profile edit | Accounts work, redirect by role |
| 5 | Farmer & buyer dashboards (cards, charts, sections) | Dashboards with real numbers |
| 6 | Product listing (add/edit/delete, image upload) + marketplace search & filters | Farmer lists tomatoes, buyer finds them |
| 7 | **Real-time bidding** (Socket.IO), accept/reject, transactions | Two buyers bidding live — the "wow" moment |
| 8 | AgriBot chatbot (LLM + fallback) using real platform data | Ask "who offered the highest price?" |
| 9 | Language system (EN/KN/HI) + voice input and read-aloud | Ask in Kannada by voice |
| 10 | Rewards dashboard + equipment marketplace, cart, demo orders | Redeem points on a sprayer |
| 11 | Market intelligence dashboard + scikit-learn price estimate | Charts + market recommendation |
| 12 | Buyer wallet: add demo funds, payments, receipts, refunds | Wallet flow |
| 13 | Notifications centre + admin dashboard | Admin manages everything |
| 14 | Testing, bug fixing, README, screenshots, GitHub push | Submission ready |

**Priority if time is short:** Phases 1 → 4 → 6 → 7 → 5 → 12 → 8 make the full end-to-end
demo (farmer lists → buyers bid live → farmer accepts → transaction + points). Do those first.

### Suggested team split (4 people)

- **Person A — Backend lead:** models, auth, bidding service, Socket.IO.
- **Person B — Frontend lead:** landing page, dashboards, bidding screen.
- **Person C — AI & data:** AgriBot, translations, voice, market dataset, price model.
- **Person D — Wallet, rewards, equipment, admin, testing and README/presentation.**

Everyone works on their own Git branch and merges into `main` after testing.
