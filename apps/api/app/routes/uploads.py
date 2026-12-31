from fastapi import Request
import os, shutil
from tempfile import TemporaryDirectory
from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session
from ..config import get_settings
from ..database import get_db
from ..deps import get_current_user
from ..models import Account, ImportBatch, Transaction, User
from ..services.imports import preview_rows, confirm_rows
router = APIRouter(prefix='/uploads', tags=['uploads'])
@router.post('')
def upload(request: Request, source_type: str = Form(...), account_id: int | None = Form(None), files: list[UploadFile] = File(...), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if request.state.owner_type == 'demo': raise HTTPException(403, 'Demo uploads are disabled')
    if request.state.owner_type == 'guest':
        if len(files) > 3 or sum(file.size or 0 for file in files) > 2_000_000:
            raise HTTPException(413, 'Guest uploads support up to three files and 2 MB total')
    from ..parsers import parser_for
    settings = get_settings(); batches = []
    account = db.query(Account).filter(Account.id == account_id, Account.user_id == user.id).first() if account_id else None
    if account_id is not None and account is None:
        raise HTTPException(404, 'Account not found')
    user_dir = os.path.join(settings.upload_dir, str(user.id)); os.makedirs(user_dir, exist_ok=True)
    for file in files:
        try:
            parser = parser_for(file.filename)
            with TemporaryDirectory(dir=user_dir) as folder:
                path = os.path.join(folder, 'statement' + Path(file.filename).suffix.lower())
                with open(path, 'wb') as out:
                    shutil.copyfileobj(file.file, out)
                parsed = parser.parse(path, source_type)
            rows = preview_rows(db, user.id, parsed, source_type, file.filename, account)
            if not rows:
                raise ValueError('The parser found no transaction rows in this file.')
            batch = ImportBatch(user_id=user.id, account_id=account_id, source_type=source_type, source_file_name=file.filename, parsed_rows=rows, errors=[], status='preview')
        except Exception as exc:
            batch = ImportBatch(user_id=user.id, account_id=account_id, source_type=source_type, source_file_name=file.filename, parsed_rows=[], errors=[str(exc)], status='failed')
        db.add(batch); db.commit(); db.refresh(batch); batches.append(batch)
    return batches
@router.get('')
def list_uploads(db: Session = Depends(get_db), user: User = Depends(get_current_user)): return db.query(ImportBatch).filter(ImportBatch.user_id == user.id).order_by(ImportBatch.id.desc()).all()
@router.get('/{batch_id}')
def get_upload(batch_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    batch = db.query(ImportBatch).filter(ImportBatch.id == batch_id, ImportBatch.user_id == user.id).first();
    if not batch: raise HTTPException(404, 'Not found')
    return batch
@router.post('/{batch_id}/confirm')
def confirm(batch_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    batch = db.query(ImportBatch).filter(ImportBatch.id == batch_id, ImportBatch.user_id == user.id).first();
    if not batch: raise HTTPException(404, 'Not found')
    if batch.status == 'imported': raise HTTPException(409, 'This batch has already been imported')
    if batch.errors: raise HTTPException(422, detail={'message': 'This batch has parser errors and cannot be confirmed', 'errors': batch.errors})
    if not batch.parsed_rows: raise HTTPException(422, 'This batch contains no parsed transactions')
    inserted = confirm_rows(db, user.id, batch.id, batch.parsed_rows)
    batch.status = 'imported'
    db.commit()
    last = db.query(Transaction.transaction_date).filter_by(
        user_id=user.id, import_batch_id=batch.id
    ).order_by(Transaction.transaction_date.desc()).first()
    return {'inserted': inserted, 'batch_id': batch.id,
            'latest_month': last[0].strftime('%Y-%m') if last else None}
@router.delete('/{batch_id}')
def delete(batch_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    batch = db.query(ImportBatch).filter(ImportBatch.id == batch_id, ImportBatch.user_id == user.id).first();
    if not batch: raise HTTPException(404, 'Not found')
    db.delete(batch); db.commit(); return {'ok': True}
