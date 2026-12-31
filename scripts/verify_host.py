import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def verify():
    from fastapi.testclient import TestClient
    from api.index import app
    from app.database import Base, engine, SessionLocal
    from app.seed import ensure_users
    from app.models import User
    from app.config import get_settings

    settings = get_settings()
    assert settings.is_production or settings.app_env == 'guest-only'
    assert settings.jwt_cookie_secure
    if settings.is_production:
        Base.metadata.create_all(engine)
        with SessionLocal() as db:
            ensure_users(db)
            account = db.query(User).filter_by(username=settings.main_username, account_type='main').one()
            if os.environ.get('MAIN_PASSWORD_HASH'):
                assert account.password_hash == os.environ['MAIN_PASSWORD_HASH']
            assert len(account.password_hash) == 60

    with TestClient(app, base_url='https://testserver') as client:
        assert client.get('/api/auth/availability').json()['personal'] == settings.is_production
        assert client.post('/api/auth/guest').is_success
        assert client.get('/api/auth/me').json()['account_type'] == 'guest'
        files = [('files', ('sample.csv', b'date,description,amount\n2026-06-29,TEST CAFE,85', 'text/csv'))]
        result = client.post('/api/uploads', data={'source_type':'UPI CSV/XLSX'}, files=files)
        batch = result.json()[0]
        assert client.post('/api/uploads/'+str(batch['id'])+'/confirm').json()['inserted'] == 1
        assert client.post('/api/auth/guest').is_success
        assert client.get('/api/uploads').json() == []
    print(f'Verified {settings.app_env} configuration and guest import isolation')


if __name__ == '__main__':
    try:
        verify()
    except Exception as exc:
        print('Host check failed:', type(exc).__name__)
        raise SystemExit(1) from None
