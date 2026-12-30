from functools import lru_cache
from threading import Lock

from jwt import InvalidTokenError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import QueuePool

from .config import get_settings
from .database import Base
from .models import User
from .security import decode_token
from .seed import seed_demo_data, seed_global_rules

_lock = Lock()


@lru_cache(maxsize=32)
def _workspace(session_id, samples):
    # One connection per temporary guest database. Queue concurrent requests
    # so two transactions cannot share the connection at the same time.
    engine = create_engine(
        'sqlite://', poolclass=QueuePool, pool_size=1, max_overflow=0,
        connect_args={'check_same_thread': False},
    )
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        seed_global_rules(db)
        guest = User(id=1, username='Guest', password_hash='!', role='guest', account_type='guest')
        db.add(guest)
        db.commit()
        if samples:
            seed_demo_data(db, guest)
    return engine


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
        samples = claims.get('samples', True)
        engine = _workspace(claims['jti'], samples)
    # Keep the workspace alive until all requests using it have finished.
    return Session(engine, info={'samples': samples})
