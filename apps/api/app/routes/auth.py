from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from ..config import get_settings
from ..database import get_db
from ..deps import get_current_user
from ..models import User
from ..schemas import LoginRequest, TokenResponse
from ..security import verify_password, create_access_token

router = APIRouter(prefix='/auth', tags=['auth'])

def _set_session_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=settings.jwt_cookie_name,
        value=token,
        max_age=60 * 60 * 12,
        httponly=True,
        secure=settings.jwt_cookie_secure,
        samesite=settings.jwt_cookie_samesite,
        domain=settings.jwt_cookie_domain,
        path='/',
    )

@router.post('/login', response_model=TokenResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    settings = get_settings()
    if settings.app_env == 'guest-only':
        raise HTTPException(503, 'Personal sign-in requires a connected private database.')
    if settings.is_production and payload.username != settings.main_username:
        raise HTTPException(401, 'Invalid credentials')
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or user.account_type == "ledger" or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail='Invalid credentials')
    token = create_access_token(user.id, user.username, user.role, user.account_type)
    _set_session_cookie(response, token)
    return {'access_token': token, 'user': {'id': user.id, 'username': user.username, 'role': user.role, 'account_type': user.account_type}}

@router.post('/logout')
def logout(response: Response):
    settings = get_settings()
    response.delete_cookie(key=settings.jwt_cookie_name, domain=settings.jwt_cookie_domain, path='/')
    return {'ok': True}

@router.get('/me')
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {'id': user.id, 'username': user.username, 'role': user.role, 'account_type': user.account_type, 'samples': db.info.get('samples', False)}

@router.post('/guest', response_model=TokenResponse)
def start_guest(response: Response, samples: bool = False):
    token = create_access_token(1, 'Guest', 'guest', 'guest', samples=samples)
    _set_session_cookie(response, token)
    return {'access_token': token, 'user': {'id': 1, 'username': 'Guest', 'role': 'guest', 'account_type': 'guest', 'samples': samples}}


@router.get('/availability')
def availability():
    return {'personal': get_settings().app_env != 'guest-only'}
