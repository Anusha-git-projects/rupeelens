from fastapi import Request
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from .config import get_settings

class Base(DeclarativeBase):
    pass

def normalize_database_url(url: str) -> str:
    if url.startswith('postgres://'):
        return 'postgresql+psycopg://' + url[len('postgres://'):]
    if url.startswith('postgresql://'):
        return 'postgresql+psycopg://' + url[len('postgresql://'):]
    return url

def make_engine(url: str | None = None):
    db_url = normalize_database_url(url or get_settings().database_url)
    connect_args = {'check_same_thread': False} if db_url.startswith('sqlite') else {}
    if db_url.startswith('postgresql+psycopg://'):
        from sqlalchemy.pool import NullPool
        return create_engine(db_url, poolclass=NullPool, connect_args={'prepare_threshold': None})
    return create_engine(db_url, connect_args=connect_args, pool_pre_ping=True)

engine = make_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

def get_db(request: Request):
    from .guest import guest_session
    if request.url.path != '/api/auth/login':
        guest = guest_session(request)
        if guest is not None:
            with guest as db:
                yield db
            return
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
