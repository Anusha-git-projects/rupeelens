# RupeeLens

RupeeLens is a personal finance dashboard for everyday spending and planning a move abroad. It brings card, UPI, bank and manually entered transactions into one ledger, separates transfers and card payments from spending, and lets users apply merchant rules to future imports.

This portfolio edition credits [Mrityunjay Sahoo's original RupeeLens](https://github.com/mrisahoo1/rupeelens). It presents the app's student use cases through Anusha Gahukar's redesign and browser walkthrough.

[Live guest demo](https://rupeelens-anusha.vercel.app/) ? [Portfolio case study and six screenshots](portfolio/README.md)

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

Set a private random `JWT_SECRET` for each deployed environment. Vercel can run a public guest-only demo with this setting. To enable persistent personal sign-in on Vercel, configure the Neon `DATABASE_URL`, `MAIN_USERNAME` and a bcrypt `MAIN_PASSWORD_HASH` in Vercel. Personal sign-in stays unavailable without persistent storage and credentials. Never put secrets in frontend variables. Production uses the root Python requirements. Scanned image OCR requires the full local Python dependencies.

The GitHub workflow runs the production web build, API tests and a browser walkthrough on pushes and pull requests.

## International workspaces

Choose India, the United States, Australia or any EU member state from Country. Switching reloads the page and keeps each country's transactions, accounts, rules, budgets and uploads separate. Confirm edits before switching. Existing data and sample statements belong to India. A new country starts empty, even when two countries use EUR. The selection and moving checklist are tab-local and cleared on logout.

Imports expect amounts in the displayed currency. ISO dates are the safest option. US numeric dates use month first. Other ambiguous dates use day first. CSV accepts semicolon delimiters and common European headers. Validate the preview, particularly for unfamiliar statements. The parser does not automatically convert foreign currencies.

The income tax page uses the displayed year, tax base, and filing assumptions. Some schedules cover only the state or national share. Review official guidance and enter separate annual charges or credits where relevant. The estimate cannot determine treaty eligibility, residency, or a filing obligation. Moving checklists are prompts for students and workers to verify locally.

Send money compares an entered provider quote with the dated ECB reference or your own reference. The flat fee and percentage of the total are deducted before conversion, then receiving fees are deducted in the destination currency. No payment is made. The ECB feed is cached for one hour per server instance. If it is unavailable, supply a manual rate.

Run `node --experimental-strip-types apps/web/finance.test.mjs` on Node 22.13+ to check rate schedules and transfer costs. Regional API tests are part of pytest and the browser check includes switching countries.
