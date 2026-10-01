from app.parsers.generic import PDFParser


def _item(x, y, text, score=0.99):
    return {'x': x, 'y': y, 'text': text, 'score': score}


def test_ocr_layout_reconstructs_hsbc_opentext_rows():
    items = [
        _item(100, 100, 'Date'),
        _item(300, 100, 'Transaction Details'),
        _item(850, 100, 'Deposits'),
        _item(1050, 100, 'Withdrawals'),
        _item(1300, 100, 'Balance'),
        _item(100, 150, '19Feb2026'),
        _item(300, 150, 'BALANCE BROUGHT FORWARD'),
        _item(300, 180, 'UPI20260219000393547'),
        _item(300, 210, 'ANUSHA MANOJ GAHUKAR'),
        _item(850, 210, '5,500.00'),
        _item(1300, 210, '212,480.98'),
        _item(300, 250, 'UPI20260219000578515'),
        _item(300, 280, 'CRED Club'),
        _item(1050, 280, '6,297.00'),
        _item(1300, 280, '206,183.98'),
        _item(300, 320, 'Balance Carried Forward'),
    ]

    rows, last_date = PDFParser()._rows_from_ocr_items(items)

    assert last_date == '19Feb2026'
    assert len(rows) == 2
    assert rows[0]['description'] == 'UPI20260219000393547 ANUSHA MANOJ GAHUKAR'
    assert rows[0]['direction'] == 'credit'
    assert rows[0]['amount'] == '5,500.00'
    assert rows[1]['direction'] == 'debit'
    assert rows[1]['reference'] == 'UPI20260219000578515'


def test_ocr_layout_carries_date_between_statement_pages():
    items = [
        _item(300, 100, 'Transaction Details'),
        _item(850, 100, 'Deposits'),
        _item(1050, 100, 'Withdrawals'),
        _item(1300, 100, 'Balance'),
        _item(300, 160, 'IMPS'),
        _item(300, 190, '605418968515'),
        _item(300, 220, 'LATENT BRIDGE PRIVATE'),
        _item(850, 220, '48,134.00'),
        _item(1300, 220, '250,817.98'),
    ]

    rows, last_date = PDFParser()._rows_from_ocr_items(items, '23Feb2026')

    assert last_date == '23Feb2026'
    assert rows[0]['direction'] == 'credit'
    assert rows[0]['reference'] == '605418968515'