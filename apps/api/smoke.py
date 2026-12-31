"""Run against the built web app and a disposable database."""
import os
import tempfile
import threading
import time
from pathlib import Path

import uvicorn
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from playwright.sync_api import sync_playwright, expect


def exercise(browser, port):
    page = browser.new_page(viewport={'width': 1440, 'height': 960})
    errors = []
    page.on('response', lambda r: print(r.status, r.url, flush=True) if r.status >= 400 else None)
    page.on('requestfailed', lambda r: print(r.failure, r.url, flush=True))
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and not r.url.endswith('/auth/me') else None)
    page.goto(f'http://127.0.0.1:{port}/login')
    page.get_by_label('Include Indian sample data',exact=False).check()
    page.get_by_text('Continue as guest').click()
    expect(page.get_by_text('Sample data only')).to_be_visible()
    expect(page.get_by_label('Reporting month')).to_have_value('2026-06')
    page.get_by_label('Country',exact=True).select_option('DE')
    expect(page.get_by_role('heading',name='Germany spending')).to_be_visible()
    expect(page.get_by_text('No transactions for',exact=False)).to_be_visible()
    page.locator('nav:visible a[href="/move"]').click()
    page.get_by_role('checkbox').first.check()
    expect(page.get_by_text('1 of 6')).to_be_visible()
    page.locator('nav:visible a[href="/tax"]').click()
    page.get_by_label('Annual taxable income',exact=False).fill('100000')
    expect(page.get_by_role('heading',name='30.864',exact=False)).to_be_visible()
    page.route('**/api/exchange/rates*', lambda route: route.fulfill(
        json={'rates':{'EUR':1,'INR':90}, 'date':'2026-06-01'}))
    page.locator('nav:visible a[href="/transfer"]').click()
    page.get_by_label('Total paid',exact=False).fill('1000')
    page.get_by_label('Provider rate',exact=False).fill('88')
    page.get_by_label('Flat fee',exact=False).fill('5')
    expect(page.get_by_role('heading',name='87.560',exact=False)).to_be_visible()
    page.locator('nav:visible a[href="/"]').click()
    page.get_by_label('Country',exact=True).select_option('IN')
    expect(page.get_by_text('Sample data only')).to_be_visible()
    for path in ['upload','transactions','insights','budgets','revisit','accounts','rules','integrations','settings','reports']:
        page.locator(f'nav:visible a[href="/{path}"]').click()
        page.wait_for_load_state('networkidle')
        assert page.url.endswith('/'+path)
    expect(page.get_by_text('Purchases by category')).to_be_visible()
    expect(page.get_by_text('Changes shown against', exact=False)).to_be_visible()
    page.get_by_label('Reporting month').fill('2026-05')
    page.locator('nav:visible a[href="/budgets"]').click()
    expect(page.get_by_label('Reporting month')).to_have_value('2026-05')
    page.set_viewport_size({'width':390,'height':844})
    page.get_by_role('button',name='More',exact=True).click()
    expect(page.get_by_role('dialog')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.get_by_role('dialog')).to_be_hidden()
    page.get_by_placeholder('Budget amount').fill('500')
    page.get_by_role('button',name='Save').click()
    expect(page.get_by_text('over budget',exact=False)).to_be_visible()
    page.get_by_role('button',name='Logout').click()
    expect(page.get_by_text('Continue as guest')).to_be_visible()
    page.get_by_label('Username').fill('owner-test')
    page.get_by_label('Password',exact=True).fill('local-smoke-password')
    page.get_by_role('button',name='Show password').click()
    expect(page.locator('#password')).to_have_attribute('type','text')
    page.get_by_role('button',name='Hide password').click()
    page.get_by_role('button',name='Sign in',exact=True).click()
    expect(page.get_by_text('Personal account').filter(visible=True)).to_be_visible()
    page.get_by_role('button',name='Logout').click()
    page.get_by_text('Continue as guest').click()
    expect(page.get_by_text('No transactions for',exact=False)).to_be_visible()
    expect(page.get_by_text('Sample data only')).to_have_count(0)
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    response = page.request.post('http://127.0.0.1:'+str(port)+'/api/uploads', multipart={
        'source_type':'UPI CSV/XLSX',
        'files':{'name':'test.csv','mimeType':'text/csv','buffer':b'date,description,amount\n2026-04-19,ZOMATO,75'},
    })
    batch = response.json()[0]
    result = page.request.post(f'http://127.0.0.1:{port}/api/uploads/{batch["id"]}/confirm')
    assert result.json()['latest_month'] == '2026-04'
    page.get_by_label('Reporting month').fill('2026-04')
    expect(page.get_by_text('1 transaction recorded',exact=False)).to_be_visible()
    expect(page.get_by_text('Sample data only')).to_have_count(0)
    assert not errors, errors


def run():
    from app.main import app
    from app.database import engine
    web = Path(__file__).resolve().parents[1] / 'web' / 'dist'
    app.mount('/assets', StaticFiles(directory=web/'assets'))

    @app.get('/{path:path}')
    def spa(path: str):
        return FileResponse(web/'index.html')

    server = uvicorn.Server(uvicorn.Config(app, host='127.0.0.1', port=0, log_level='warning'))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    try:
        for _ in range(150):
            if server.started:
                break
            time.sleep(.1)
        assert server.started
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel=os.getenv('BROWSER_CHANNEL'))
            exercise(browser, server.servers[0].sockets[0].getsockname()[1])
            browser.close()
    finally:
        server.should_exit = True
        thread.join(timeout=10)
        engine.dispose()


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as folder:
        os.environ.update(DATABASE_URL='sqlite:///'+str(Path(folder)/'test.db'),
                          APP_ENV='development', MAIN_USERNAME='owner-test', MAIN_PASSWORD='local-smoke-password',
                          MAIN_PASSWORD_HASH='', DEMO_USERNAME='demo', DEMO_PASSWORD='demo123',
                          DEMO_PASSWORD_HASH='', JWT_COOKIE_SECURE='false', JWT_COOKIE_DOMAIN='')
        run()
