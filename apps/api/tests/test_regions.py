from app.routes.exchange import parse_rates


def test_isolated_regions_and_statement_conventions(client, main_headers):
    for code, csv, month, value, currency in [
        ('DE', 'Datum;Beschreibung;Betrag\n04.03.2026;Cafe;1.234,56', '2026-03', 1234.56, 'EUR'),
        ('US', 'Date,Description,Amount\n04/03/2026,Cafe,"1,234.56"', '2026-04', 1234.56, 'USD'),
        ('AU', 'Date,Description,Amount\n04/03/2026,Cafe,400', '2026-03', 400, 'AUD'),
        ('FR', 'Date;Libellé;Montant\n04/03/2026;Cafe;55,90', '2026-03', 55.9, 'EUR'),
    ]:
        query = '?region=' + code
        preview = client.post('/api/uploads'+query, headers=main_headers, data={'source_type':'Bank Statement'},
                              files={'files':('bank.csv',csv.encode(),'text/csv')})
        assert preview.status_code == 200
        batch = preview.json()[0]
        assert batch['status'] == 'preview', batch['errors']
        result = client.post(f'/api/uploads/{batch["id"]}/confirm'+query,headers=main_headers)
        assert result.json()['latest_month'] == month
        assert client.get('/api/dashboard/summary'+query+'&month='+month,headers=main_headers).json()['total_spend']==value
        assert currency in client.get('/api/reports/export.csv'+query,headers=main_headers).text
    assert client.get('/api/transactions',headers=main_headers).json()==[]
    assert len(client.get('/api/transactions?region=DE',headers=main_headers).json())==1
    assert client.get('/api/transactions?region=EU',headers=main_headers).status_code==422


def test_owner_and_budget_are_scoped(client,main_headers,demo_headers):
    payload={'month':'2026-06','category':'Overall','amount':700}
    assert client.post('/api/budgets?region=IE',json=payload,headers=main_headers).is_success
    assert client.get('/api/budgets?region=IE',headers=main_headers).json()[0]['amount']==700
    assert client.get('/api/budgets?region=IE',headers=demo_headers).json()==[]
    assert client.get('/api/budgets?region=DE',headers=main_headers).json()==[]
    assert client.get('/api/auth/me?region=IE',headers=main_headers).json()['username']=='main'


def test_ecb_xml():
    data=parse_rates(b'<root><Cube time="2026-03-01"><Cube currency="USD" rate="1.2"/></Cube></root>')
    assert data=={'date':'2026-03-01','rates':{'EUR':1,'USD':1.2}}
