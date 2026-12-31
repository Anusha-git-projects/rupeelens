from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from .regional import region, REGIONS
from fastapi.middleware.cors import CORSMiddleware
from .config import get_settings
from .database import Base, engine, SessionLocal
from .seed import ensure_users
from .routes import exchange, auth, accounts, uploads, transactions, dashboard, insights, budgets, rules, reports, integrations, assistant

settings = get_settings()
settings.validate_runtime()

@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.is_production:
        # The Vercel build initializes the private database before promotion.
        yield
        return
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try: ensure_users(db)
    finally: db.close()
    yield

app = FastAPI(lifespan=lifespan, title='RupeeLens API', version='0.1.0')
@app.middleware("http")
async def regional_context(request, call_next):
    code = request.query_params.get("region", "IN")
    if code not in REGIONS:
        return JSONResponse({"detail": "Unknown country"}, status_code=422)
    token = region.set(code)
    try:
        return await call_next(request)
    finally:
        region.reset(token)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)
app.include_router(exchange.router, prefix="/api")
app.include_router(auth.router, prefix='/api')
app.include_router(accounts.router, prefix='/api')
app.include_router(uploads.router, prefix='/api')
app.include_router(transactions.router, prefix='/api')
app.include_router(dashboard.router, prefix='/api')
app.include_router(insights.router, prefix='/api')
app.include_router(budgets.router, prefix='/api')
app.include_router(rules.router, prefix='/api')
app.include_router(reports.router, prefix='/api')
app.include_router(integrations.router, prefix='/api')
app.include_router(assistant.router, prefix='/api')

@app.get('/api/health')
def health(): return {'ok': True, 'service': 'rupeelens', 'env': settings.app_env}
