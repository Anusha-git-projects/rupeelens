from io import BytesIO

from reportlab.pdfgen import canvas


def test_empty_pdf_preview_is_failed_and_cannot_be_confirmed(client, main_headers):
    output = BytesIO()
    pdf = canvas.Canvas(output)
    pdf.showPage()
    pdf.save()

    response = client.post(
        '/api/uploads',
        headers=main_headers,
        data={'source_type': 'Bank Statement'},
        files=[('files', ('empty.pdf', output.getvalue(), 'application/pdf'))],
    )

    assert response.status_code == 200
    batch = response.json()[0]
    assert batch['status'] == 'failed'
    assert batch['parsed_rows'] == []
    assert batch['errors']

    confirm = client.post(f'/api/uploads/{batch["id"]}/confirm', headers=main_headers)
    assert confirm.status_code == 422


def test_imported_batch_cannot_be_confirmed_twice(client, main_headers):
    csv_data = 'Date,Description,Amount\n2026-06-01,Zomato,250\n'
    preview = client.post(
        '/api/uploads',
        headers=main_headers,
        data={'source_type': 'UPI CSV/XLSX'},
        files=[('files', ('sample.csv', csv_data.encode(), 'text/csv'))],
    ).json()[0]

    assert client.post(f'/api/uploads/{preview["id"]}/confirm', headers=main_headers).status_code == 200
    assert client.post(f'/api/uploads/{preview["id"]}/confirm', headers=main_headers).status_code == 409

def test_upload_uses_temporary_storage(client, main_headers, tmp_path, monkeypatch):
    from app.config import get_settings
    monkeypatch.setattr(get_settings(), 'upload_dir', str(tmp_path))
    files = [('files', ('sample.csv', b'Date,Description,Amount\n2026-06-01,Zomato,250\n', 'text/csv'))]
    data = {'source_type': 'UPI CSV/XLSX'}
    response = client.post('/api/uploads', headers=main_headers, data=data, files=files)
    assert response.json()[0]['status'] == 'preview'
    assert not any(path.is_file() for path in tmp_path.rglob('*'))
    data['account_id'] = '999999'
    assert client.post('/api/uploads', headers=main_headers, data=data, files=files).status_code == 404
