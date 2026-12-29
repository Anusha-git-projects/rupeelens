import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'apps/api'))

import os
import secrets
import shutil
import tempfile
from functools import lru_cache

from fastapi import Request
from sqlalchemy.orm import Session
from sqlalchemy import create_engine
from sqlalchemy.pool import NullPool

root = Path(tempfile.mkdtemp())
template = root / 'sample.db'
os.environ.update(
    APP_ENV='preview', DATABASE_URL='sqlite:///' + str(template),
    MAIN_USERNAME=secrets.token_hex(24), MAIN_PASSWORD=secrets.token_hex(48),
    JWT_COOKIE_SECURE='true', JWT_SECRET=os.environ['JWT_SECRET'],
)

from app.main import app
from app.database import Base, SessionLocal, engine, get_db
from app.security import decode_token
from app.seed import ensure_users

# Initialize on cold start even on hosts without ASGI lifespan events.
Base.metadata.create_all(engine)
with SessionLocal() as db:
    ensure_users(db)


@lru_cache(maxsize=32)
def sandbox(session_id):
    folder = tempfile.TemporaryDirectory(dir=root)
    path = Path(folder.name) / 'demo.db'
    shutil.copyfile(template, path)
    return folder, create_engine('sqlite:///' + str(path), poolclass=NullPool)


def preview_db(request: Request):
    token = request.cookies.get('rupeelens_session')
    auth = request.headers.get('authorization', '')
    if auth.lower().startswith('bearer '):
        token = auth[7:]
    if token and request.url.path != '/api/auth/login':
        try:
            session_id = decode_token(token)['jti']
        except Exception:
            session_id = None
        if session_id:
            folder, connection = sandbox(session_id)
            with Session(connection) as db:
                yield db
            return
    with SessionLocal() as db:
        yield db


app.dependency_overrides[get_db] = preview_db
