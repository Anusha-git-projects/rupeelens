import json
from contextvars import ContextVar
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError

from .models import User

REGIONS = json.loads(Path(__file__).with_name('regions.json').read_text())
region = ContextVar('region', default='IN')


def currency():
    return REGIONS[region.get()]['currency']


def money(amount):
    return f'{currency()} {amount:,.2f}'


def workspace(db, owner):
    # Existing foreign keys keep pointing at the original Indian ledger.
    # Other ledgers have a non-login principal, scoped to the signed-in owner.
    code = region.get()
    if code == 'IN':
        return owner
    key = f'ledger:{owner.id}:{code}'
    query = db.query(User).filter_by(username=key, account_type='ledger')
    account = query.first()
    if account is None:
        account = User(username=key, password_hash='!', role='ledger', account_type='ledger')
        db.add(account)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            account = query.first()
            if account is None:
                raise HTTPException(409, 'Workspace unavailable')
    return account
