# RupeeLens

RupeeLens is a personal finance intelligence dashboard for Indian users. It normalizes credit card, UPI, bank, and manual spends; excludes transfers and card payments from real spend; learns merchant rules from corrections; and presents spend awareness in a premium fintech UI.

## Local Setup

```powershell
Copy-Item .env.example .env
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r apps/api/requirements.txt
npm ci
uvicorn app.main:app --app-dir apps/api --reload --port 8000
```

In a second terminal at the repository root, start the web app.

```powershell
npm run dev
```

Set `VITE_API_URL=http://localhost:8000/api` for local frontend development if you run the API separately. For cross-origin local dev keep `JWT_COOKIE_SECURE=false` and include the Vite origin in `CORS_ORIGINS`.

## Guest access

Choose **Continue as guest** to start an empty workspace. Check **Include sample data** before entering to explore May and June 2026. Guests can edit budgets and import fictional data. Each guest session uses its own temporary database. Hosting restarts, eviction or a different server instance can reset edits. Guest uploads are limited to three files and 2 MB per request.

## Main User

Set `MAIN_USERNAME` and either `MAIN_PASSWORD` or `MAIN_PASSWORD_HASH` in `.env`. The main account starts empty. Do not commit real credentials.

## Verification

```powershell
npm run check
```

The check builds the TypeScript frontend and runs pytest. For a browser walkthrough, run these commands in the activated virtual environment after building. The script serves the build on an available loopback port with a disposable SQLite database.

```powershell
python -m pip install playwright
python -m playwright install chromium
python apps/api/smoke.py
```

## Vercel

Use a private random `JWT_SECRET` in every environment. For production, configure the Neon `DATABASE_URL`, `MAIN_USERNAME` and a bcrypt `MAIN_PASSWORD_HASH` in Vercel. Personal sign-in stays unavailable without persistent storage and credentials. Never put secrets in frontend variables. Production uses the root Python requirements. Scanned image OCR requires the full local Python dependencies.

The GitHub workflow runs the production web build, API tests and a browser walkthrough on pushes and pull requests.
