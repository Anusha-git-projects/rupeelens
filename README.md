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

## Demo Login

Choose **Explore demo dashboard** with the default demo credentials (`demo` / `demo123`). Fresh installations include May and June 2026. Open Reports to compare purchases, then change the month and open Budgets to edit a limit. Existing databases keep their data.

Demo visitors share a sample account. Changes are visible to other visitors. Uploads are disabled there. Personal accounts open on the current month. Uploaded statements are processed in temporary storage and parsed previews are saved in the database.

## Main User

Set `MAIN_USERNAME` and either `MAIN_PASSWORD` or `MAIN_PASSWORD_HASH` in `.env`. The main account starts empty. Do not commit real credentials.

## Verification

```powershell
npm run check
```

The check builds the TypeScript frontend and runs pytest. For a browser walkthrough, run these commands in the activated virtual environment after building. The script serves the build on loopback port 8765 with a disposable SQLite database.

```powershell
python -m pip install playwright
python -m playwright install chromium
python apps/api/smoke.py
```

## Vercel portfolio demo

The root Vercel build enables demo-only sign-in. Set a random secret of at least 32 characters in `JWT_SECRET` for each deployed environment. The root requirements file is for this lightweight demo. Use `apps/api/requirements.txt` for local development.

Each signed-in visitor edits a temporary copy of the sample data. Edits can reset on cold starts, instance changes or cache eviction. No personal accounts or statement uploads are available on the portfolio deployment. The full app requires separate persistent infrastructure and the settings described in `docs/deployment.md`.
