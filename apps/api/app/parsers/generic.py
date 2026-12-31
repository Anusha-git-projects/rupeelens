import csv
import re
from datetime import date

import pandas as pd
import pdfplumber

from .base import BaseParser, ParsedTransaction
from ..services.normalization import parse_amount, parse_date

DATE_KEYS = ['date','datum','buchungstag','fecha','data','päiväys', 'transaction date', 'txn date', 'tran date', 'value date']
POSTING_DATE_KEYS = ['posting date', 'post date', 'settlement date', 'value date']
DESC_KEYS = [
    'description', 'beschreibung', 'verwendungszweck', 'omschrijving', 'libellé', 'concepto', 'descrizione', 'narration', 'details', 'transaction details', 'transaction remarks',
    'remarks', 'particulars', 'activity', 'merchant', 'payee payer', 'payee/payer',
    'payee', 'payer'
]
DEBIT_KEYS = ['debit', 'debit amount', 'withdrawal', 'withdrawal amt', 'withdrawal amount', 'paid out', 'money out', 'spent', 'dr']
CREDIT_KEYS = ['credit', 'credit amount', 'deposit', 'deposit amt', 'deposit amount', 'paid in', 'money in', 'received', 'cr']
AMOUNT_KEYS = ['amount','betrag','montant','bedrag','importe','importo','kwota', 'transaction amount', 'amount inr', 'amount (inr)', 'amount rs']
REF_KEYS = ['reference', 'reference no', 'ref no', 'utr', 'utr no', 'transaction id', 'txn id', 'rrn', 'wallet txn id', 'cheque/ref no']
DIRECTION_KEYS = ['type', 'txn type', 'transaction type', 'dr/cr', 'debit/credit', 'debit credit', 'cr/dr']


def _norm(value) -> str:
    return re.sub(r'[^a-z0-9]+', ' ', str(value or '').strip().lower()).strip()


def _find(cols, keys):
    normalized = [(_norm(c), c) for c in cols]
    normalized_keys = [_norm(k) for k in keys]
    for key in normalized_keys:
        for low, original in normalized:
            tokens = low.split()
            if len(key) <= 2:
                if low == key or key in tokens:
                    return original
            elif low == key or low.endswith(f' {key}') or low.startswith(f'{key} ') or key in low:
                return original
    return None


def _value(row, col):
    if col is None:
        return None
    value = row.get(col)
    if pd.isna(value):
        return None
    text = str(value).strip()
    if text.lower() in {'', 'nan', 'none', 'null', '-'}:
        return None
    return value


def _text_value(row, col) -> str:
    value = _value(row, col)
    return '' if value is None else str(value).strip()


def _direction_from_text(*values) -> str | None:
    text = ' '.join(str(v or '') for v in values).lower()
    if re.search(r'\b(cr|credit|received|deposit|money in)\b', text):
        return 'credit'
    if re.search(r'\b(dr|debit|paid|spent|withdrawal|money out)\b', text):
        return 'debit'
    return None


def _amount_with_direction(value):
    text = str(value or '').strip()
    direction = _direction_from_text(text)
    amount = parse_amount(text)
    if amount < 0:
        direction = 'debit' if direction != 'credit' else 'credit'
        amount = abs(amount)
    return abs(amount), direction


def _read_csv(path: str) -> pd.DataFrame:
    with open(path, newline='', encoding='utf-8-sig') as handle:
        first = handle.readline()
        handle.seek(0)
        delimiter = ';' if first.count(';') > first.count(',') else ','
        rows = list(csv.reader(handle, delimiter=delimiter))
    if not rows:
        return pd.DataFrame()
    header = [cell.strip() for cell in rows[0]]
    data = rows[1:]
    normalized_header = [_norm(cell) for cell in header]
    if 'transaction details' in normalized_header and 'type' in normalized_header and 'amount' in normalized_header:
        type_index = normalized_header.index('type')
        repaired_header = header[:type_index] + ['VPA'] + header[type_index:]
        repaired_rows = []
        for row in data:
            if len(row) == len(repaired_header):
                repaired_rows.append(row)
            elif len(row) == len(header):
                repaired_rows.append(row[:type_index] + [''] + row[type_index:])
            else:
                repaired_rows.append(row[:len(repaired_header)])
        return pd.DataFrame(repaired_rows, columns=repaired_header)
    return pd.read_csv(path, sep=delimiter, dtype=str, engine='python', encoding='utf-8-sig', on_bad_lines='skip')


class DataFrameParser(BaseParser):
    def rows_from_df(self, df: pd.DataFrame, source_type: str) -> list[ParsedTransaction]:
        df = _prepare_df(df)
        if df.empty:
            return []

        date_col = _find(df.columns, DATE_KEYS)
        posting_col = _find(df.columns, POSTING_DATE_KEYS)
        if posting_col == date_col:
            posting_col = _find([c for c in df.columns if c != date_col], POSTING_DATE_KEYS)
        desc_col = _find(df.columns, DESC_KEYS)
        debit_col = _find(df.columns, DEBIT_KEYS)
        credit_col = _find(df.columns, CREDIT_KEYS)
        amount_col = _find(df.columns, AMOUNT_KEYS)
        ref_col = _find(df.columns, REF_KEYS)
        direction_col = _find(df.columns, DIRECTION_KEYS)

        if not date_col or not desc_col:
            raise ValueError('Could not infer date and description columns')

        parsed = []
        for _, row in df.iterrows():
            try:
                debit = parse_amount(_value(row, debit_col)) if _value(row, debit_col) is not None else 0
                credit = parse_amount(_value(row, credit_col)) if _value(row, credit_col) is not None else 0
                amount = 0.0
                direction = _direction_from_text(_value(row, direction_col))

                if debit:
                    amount = abs(debit)
                    direction = 'debit'
                elif credit:
                    amount = abs(credit)
                    direction = 'credit'
                elif amount_col:
                    amount, amount_direction = _amount_with_direction(_value(row, amount_col))
                    direction = direction or amount_direction or 'debit'

                if not amount:
                    continue

                raw_description = _text_value(row, desc_col)
                reference = _text_value(row, ref_col) or None
                parsed.append(
                    ParsedTransaction(
                        transaction_date=parse_date(row[date_col]),
                        posting_date=parse_date(row[posting_col]) if posting_col and _value(row, posting_col) is not None else None,
                        description_raw=raw_description,
                        amount=abs(amount),
                        direction=direction or 'debit',
                        merchant_raw=raw_description,
                        reference_id=reference,
                        payment_mode=_mode(source_type),
                    )
                )
            except Exception:
                continue
        return parsed


def _prepare_df(df: pd.DataFrame) -> pd.DataFrame:
    df = df.dropna(how='all').copy()
    df.columns = [str(c).strip() for c in df.columns]
    unnamed = [c for c in df.columns if str(c).lower().startswith('unnamed')]
    if unnamed:
        df = df.drop(columns=unnamed)
    return df


def _mode(source_type: str) -> str:
    value = source_type.lower()
    if 'upi' in value: return 'upi'
    if 'credit' in value or 'card' in value: return 'credit_card'
    if 'bank' in value: return 'bank'
    return 'manual'


class CSVParser(DataFrameParser):
    def parse(self, path: str, source_type: str):
        return self.rows_from_df(_read_csv(path), source_type)


class XLSXParser(DataFrameParser):
    def parse(self, path: str, source_type: str):
        return self.rows_from_df(pd.read_excel(path, dtype=str), source_type)


class PDFParser(DataFrameParser):
    _DATE_RE = re.compile(r'^\d{1,2}[A-Za-z]{3}\d{4}$')
    _AMOUNT_RE = re.compile(r'^(?:INR)?[\d,]+\.\d{2}$')
    _OCR_HEADERS = {'date', 'transaction details', 'deposits', 'withdrawals', 'balance'}

    def parse(self, path: str, source_type: str):
        text_rows = self._extract_text_rows(path)
        if text_rows:
            return self.rows_from_df(pd.DataFrame(text_rows), source_type)

        ocr_rows = self._extract_ocr_rows(path)
        if not ocr_rows:
            raise ValueError(
                'No transactions could be extracted from this PDF. It may be password-protected '
                'or use an unsupported image layout. Try the bank CSV/XLSX export.'
            )
        return [
            ParsedTransaction(
                transaction_date=parse_date(row['date']),
                description_raw=row['description'],
                amount=parse_amount(row['amount']),
                direction=row['direction'],
                merchant_raw=row['description'],
                reference_id=row['reference'],
                payment_mode=_mode(source_type),
                parser_confidence=row['ocr_confidence'],
            )
            for row in ocr_rows
        ]

    def _extract_text_rows(self, path: str) -> list[dict]:
        rows = []
        line_re = re.compile(r'^(?P<date>\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{1,2}-\d{1,2})\s+(?P<body>.+?)\s+(?P<amount>[\(]?[₹RsINR\s,.\d-]+[\)]?\s*(?:Cr|CR|Dr|DR)?)\s*(?P<ref>[A-Z0-9-]{4,})?$')
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages:
                for line in (page.extract_text() or '').splitlines():
                    match = line_re.match(line.strip())
                    if not match:
                        continue
                    rows.append({
                        'date': match.group('date'),
                        'description': match.group('body').strip(),
                        'amount': match.group('amount').strip(),
                        'reference': match.group('ref'),
                    })
        return rows

    def _extract_ocr_rows(self, path: str) -> list[dict]:
        try:
            from rapidocr import RapidOCR
        except ImportError as exc:
            raise ValueError(
                'This PDF uses image-rendered text. Install the RapidOCR dependencies to parse it.'
            ) from exc

        ocr = RapidOCR()
        rows = []
        current_date = None
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages:
                image = page.to_image(resolution=180, antialias=True).original
                result = ocr(image)
                items = []
                if result.boxes is not None:
                    for box, text, score in zip(result.boxes, result.txts, result.scores):
                        items.append({
                            'x': float(box[:, 0].mean()),
                            'y': float(box[:, 1].mean()),
                            'text': str(text).strip(),
                            'score': float(score),
                        })
                page_rows, current_date = self._rows_from_ocr_items(items, current_date)
                rows.extend(page_rows)
        return rows

    def _rows_from_ocr_items(self, items: list[dict], current_date: str | None = None):
        headers = {
            item['text'].lower(): item
            for item in items
            if item['text'].lower() in self._OCR_HEADERS
        }
        required = {'transaction details', 'deposits', 'withdrawals', 'balance'}
        if not required.issubset(headers):
            return [], current_date

        description_x = headers['transaction details']['x']
        deposits_x = headers['deposits']['x']
        withdrawals_x = headers['withdrawals']['x']
        header_y = headers['transaction details']['y']
        description_limit = (description_x + deposits_x) / 2
        pending_description = []
        pending_scores = []
        rows = []

        for item in sorted(items, key=lambda value: (value['y'], value['x'])):
            text = item['text']
            compact = text.replace(' ', '')
            x = item['x']
            if item['y'] <= header_y + 25:
                continue
            if self._DATE_RE.match(compact):
                current_date = compact
                continue
            if 'balance carried forward' in text.lower():
                break
            if description_x - 80 < x < description_limit:
                if text.upper() not in {'INR', '(DR=DEBIT)'}:
                    pending_description.append(text)
                    pending_scores.append(item['score'])
                continue
            if not self._AMOUNT_RE.match(compact):
                continue

            deposit_distance = abs(x - deposits_x)
            withdrawal_distance = abs(x - withdrawals_x)
            if min(deposit_distance, withdrawal_distance) >= 90:
                continue
            description = ' '.join(pending_description)
            pending_description = []
            ocr_confidence = min([item['score'], *pending_scores]) if pending_scores else item['score']
            pending_scores = []
            description = re.sub(r'^BALANCE BROUGHT FORWARD\s*', '', description, flags=re.IGNORECASE).strip()
            if not current_date or not description:
                continue
            reference_match = re.search(r'\b(?:UPI|IMPS|NEFT|RTGS)?\d{10,}\b', description, re.IGNORECASE)
            rows.append({
                'date': current_date,
                'description': description,
                'amount': compact,
                'direction': 'credit' if deposit_distance < withdrawal_distance else 'debit',
                'reference': reference_match.group(0) if reference_match else None,
                'ocr_confidence': ocr_confidence,
            })
        return rows, current_date

def parser_for(filename: str) -> BaseParser:
    low = filename.lower()
    if low.endswith('.csv'): return CSVParser()
    if low.endswith(('.xlsx', '.xls')): return XLSXParser()
    if low.endswith('.pdf'): return PDFParser()
    raise ValueError('Unsupported file type')
