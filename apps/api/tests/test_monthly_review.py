def test_budget_replaces_limit_for_same_user_and_month(client, main_headers, demo_headers):
    payload = {'month': '2026-06', 'category': 'Overall', 'amount': 100}
    for amount in (100, 250):
        response = client.post('/api/budgets', json={**payload, 'amount': amount}, headers=main_headers)
        assert response.status_code == 200
    budgets = client.get('/api/budgets', headers=main_headers).json()
    assert [b['amount'] for b in budgets] == [250]
    url = '/api/reports/monthly?month=2026-06'
    assert client.get(url, headers=main_headers).json()['budget_limit'] == 250
    assert client.get(url, headers=demo_headers).json()['budget_limit'] == 65000
    for invalid in ({'amount': -1}, {'amount': 0}, {'month': '2026-13'}):
        assert client.post('/api/budgets', json={**payload, **invalid}, headers=main_headers).status_code == 422


def test_report_and_export_at_year_boundary(client, main_headers):
    for day in ['2026-12-31', '2027-01-01']:
        payload = {'transaction_date': day, 'amount': 120, 'description_raw': 'ZOMATO'}
        assert client.post('/api/transactions/manual', json=payload, headers=main_headers).is_success
    for route in ('transactions', 'reports/export.csv', 'reports/monthly'):
        url = '/api/' + route + '?month='
        assert client.get(url+'2026-13', headers=main_headers).status_code == 422
        response = client.get(url+'2026-12', headers=main_headers)
        assert response.is_success
        assert '2027-01-01' not in response.text
        if route == 'reports/monthly':
            assert response.json()['transaction_count'] == 1
            assert response.json()['total_spend'] == 120
        else:
            assert '2026-12-31' in response.text
