# Phase 1 — Project Setup (step by step)

**Goal:** get all three parts (website, backend, database) running on your laptop and talking
to each other. At the end, http://localhost:5173/status shows four green "Working" badges.

**Time needed:** about 1–2 hours the first time.

---

## Step 1 — Install the software (each team member)

| Software | Why | Download | Check it works (type in terminal) |
|----------|-----|----------|-----------------------------------|
| **VS Code** | Code editor | code.visualstudio.com | — |
| **Python 3.11 or 3.12** | Runs the backend | python.org/downloads | `python --version` |
| **Node.js 20 LTS or 22 LTS** | Runs the React website | nodejs.org | `node -v` and `npm -v` |
| **MySQL Server 8 + MySQL Workbench** | Database + visual tool | dev.mysql.com/downloads/installer | open Workbench |
| **Git** | Version control / GitHub | git-scm.com | `git --version` |

**Windows tips**
- When installing Python, tick **"Add python.exe to PATH"** on the first screen.
- In the MySQL installer choose "Developer Default" (or "Server only" + "Workbench").
  **Write down the root password** you choose.
- After installing, close and reopen VS Code so it sees the new programs.

Useful VS Code extensions: *Python*, *ES7+ React snippets*, *Prettier*.

---

## Step 2 — Open the project

1. Unzip `agriconnect-ai.zip` to a simple path, e.g. `C:\projects\agriconnect-ai`
   (avoid spaces and OneDrive folders).
2. VS Code → **File → Open Folder** → choose `agriconnect-ai`.
3. Open a terminal inside VS Code: **Terminal → New Terminal**.

You should see this structure in the left sidebar:

```
agriconnect-ai/
├── backend/      ← Python FastAPI
├── frontend/     ← React website
└── docs/         ← guides
```

---

## Step 3 — Create the MySQL database

1. Open **MySQL Workbench** → click your **Local instance** → enter the root password.
2. **File → Open SQL Script** → choose `backend/scripts/create_database.sql`.
3. Change `change_this_password` to a password of your own (keep it simple for the demo,
   e.g. `Agri@2026`).
4. Click the ⚡ lightning button to run it. The bottom panel should show green ticks and
   `agriconnect_db`.

---

## Step 4 — Set up and run the backend

In the VS Code terminal:

```bash
cd backend
```

**Create a virtual environment** (a private box for this project's Python packages):

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

You will now see `(venv)` at the start of the terminal line. **Always activate the venv
before running backend commands.**

> Windows error "running scripts is disabled"? Run this once in PowerShell, then try again:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

**Install packages:**

```bash
pip install -r requirements.txt
```

**Create your `.env` file** (your private settings):

```bash
# Windows
copy .env.example .env
# macOS / Linux
cp .env.example .env
```

Open `backend/.env` and change:
- `DB_PASSWORD=` → the password you set in Step 3
- `JWT_SECRET_KEY=` → a random value. Generate one with:
  `python -c "import secrets; print(secrets.token_hex(32))"`

**Create all the database tables** using Alembic migrations:

```bash
alembic revision --autogenerate -m "create all tables"
alembic upgrade head
```

The first command reads our models and writes a migration file into `alembic/versions/`.
The second command runs it and creates the tables. In Workbench, right-click
`agriconnect_db` → **Refresh All** — you should see 22 tables plus `alembic_version`.

**Start the backend:**

```bash
uvicorn app.main:asgi_app --reload --port 8000
```

You should see `Uvicorn running on http://127.0.0.1:8000`. Leave this terminal open.

**Test it:** open these in your browser:
- http://localhost:8000 → a welcome message
- http://localhost:8000/docs → interactive API documentation (judges love this page)
- http://localhost:8000/api/health → `"database": "ok"`

---

## Step 5 — Set up and run the frontend

Open a **second terminal** (click **+** in the terminal panel) — the backend keeps running in
the first one.

```bash
cd frontend
npm install
```

Create the frontend `.env`:

```bash
# Windows
copy .env.example .env
# macOS / Linux
cp .env.example .env
```

Start the website:

```bash
npm run dev
```

Open **http://localhost:5173** — you will see the AgriConnect AI homepage.

---

## Step 6 — Test Phase 1

1. Click **System Status** in the footer (or go to http://localhost:5173/status).
2. All four rows should say **✓ Working**: Frontend, Backend, Database, Live server.
3. Shrink the browser window narrow — the menu becomes a ☰ button (mobile view works).
4. Click each menu link — each shows its "Phase N" page.

✅ **Phase 1 complete!**

---

## Common errors and fixes

| Error message | Meaning | Fix |
|---------------|---------|-----|
| `'python' is not recognized` | Python not on PATH | Reinstall Python with "Add to PATH" ticked, or use `py` instead of `python` |
| `Access denied for user 'agriconnect_user'` | Wrong DB password | Make `DB_PASSWORD` in `.env` match the SQL script, restart uvicorn |
| `Can't connect to MySQL server on 'localhost'` | MySQL not running | Windows: open **Services**, start **MySQL80**. Mac: start it in System Settings → MySQL |
| `Unknown database 'agriconnect_db'` | Step 3 not run | Run `create_database.sql` in Workbench |
| `ModuleNotFoundError: No module named 'fastapi'` | venv not active | Run the activate command again, then `pip install -r requirements.txt` |
| `ModuleNotFoundError: No module named 'app'` | Wrong folder | Run uvicorn/alembic from inside `backend/` |
| Status page: Backend ✕ "Network Error" | Backend stopped, or wrong URL | Check terminal 1 is running; check `VITE_API_URL` in `frontend/.env`; restart `npm run dev` after editing `.env` |
| `Port 8000 is already in use` | Old server still running | Close the other terminal, or use `--port 8001` and update `VITE_API_URL` |
| `npm ERR! code ENOENT` | Not in frontend folder | `cd frontend` first |
| Alembic: "Target database is not up to date" | Migration not applied | Run `alembic upgrade head` |

Stuck? Copy the **full error text** from the terminal and ask your mentor — the last 10 lines
are usually the important ones.

---

## Step 7 — Put it on GitHub (recommended now)

```bash
cd ..            # back to agriconnect-ai/
git init
git add .
git commit -m "Phase 1: project setup"
```

Then create an empty repository on github.com and follow its "push an existing repository"
instructions. **Check that `.env` files are NOT listed on GitHub** — `.gitignore` prevents this.

---

## What we built in Phase 1 (to explain to judges)

- A **3-tier architecture**: React frontend, FastAPI backend, MySQL database.
- **All 22 database tables** designed with keys, relationships and safety rules
  (e.g. the database itself prevents a crop from being sold twice).
- **Migrations** with Alembic, so every teammate gets identical tables.
- A **Socket.IO live server**, ready for real-time bidding in Phase 7.
- **Secrets kept in `.env`**, never in code.
- A **status page** that proves everything is connected.

**Next: Phase 2 — the full responsive landing page.**
