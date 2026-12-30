import os
import secrets
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'apps/api'))

if len(os.environ.get('JWT_SECRET', '')) < 32:
    raise RuntimeError('A private signing secret is required')

os.environ.update(JWT_COOKIE_SECURE='true', UPLOAD_DIR=tempfile.gettempdir())
if os.environ.get('DATABASE_URL') and (os.environ.get('MAIN_PASSWORD_HASH') or os.environ.get('MAIN_PASSWORD')):
    os.environ['APP_ENV'] = 'production'
    os.environ['CORS_ORIGINS'] = 'https://' + os.environ['VERCEL_URL']
else:
    os.environ.update(APP_ENV='guest-only', MAIN_PASSWORD=secrets.token_urlsafe(40),
                      DATABASE_URL='sqlite:///' + tempfile.mkdtemp() + '/empty.db')

from app.main import app
from app.database import Base, SessionLocal, engine
from app.seed import ensure_users

# Vercel may skip ASGI lifespan events.
Base.metadata.create_all(engine)
with SessionLocal() as db:
    ensure_users(db)
