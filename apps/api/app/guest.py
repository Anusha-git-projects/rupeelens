import shutil
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Lock

from jwt import InvalidTokenError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import NullPool

from .config import get_settings
from .database import Base
from .models import User
from .security import decode_token
from .seed import seed_demo_data, seed_global_rules

_lock = Lock()


@lru_cache(maxsize=1)
def _template():
    folder = TemporaryDirectory()
    path = Path(folder.name) / 'sample.db'
    engine = create_engine('sqlite:///' + str(path), poolclass=NullPool)
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        seed_global_rules(db)
        guest = User(id=1, username='Guest', password_hash='!', role='guest', account_type='guest')
        db.add(guest)
        db.commit()
        seed_demo_data(db, guest)
    return folder, path


@lru_cache(maxsize=32)
def _workspace(session_id):
    _, template = _template()
    folder = TemporaryDirectory()
    path = Path(folder.name) / 'guest.db'
    shutil.copyfile(template, path)
    return folder, create_engine('sqlite:///' + str(path), poolclass=NullPool)


def guest_session(request):
    auth = request.headers.get('authorization', '')
    token = auth[7:] if auth.lower().startswith('bearer ') else request.cookies.get(get_settings().jwt_cookie_name)
    if not token:
        return None
    try:
        claims = decode_token(token)
    except InvalidTokenError:
        return None
    if claims.get('account_type') != 'guest' or not claims.get('jti'):
        return None
    with _lock:
        folder, engine = _workspace(claims['jti'])
    # Keep the workspace alive until all requests using it have finished.
    return Session(engine, info={'workspace': folder})
