import ssl
import time

import certifi
from urllib.request import urlopen
from xml.etree import ElementTree

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix='/exchange', tags=['exchange'])
FEED = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'
_cache = None


def parse_rates(raw):
    root = ElementTree.fromstring(raw)
    day = next(element for element in root.iter() if 'time' in element.attrib)
    rates = {row.attrib['currency']: float(row.attrib['rate']) for row in day if float(row.attrib['rate']) > 0}
    if not rates:
        raise ValueError('Missing exchange rates')
    return {'date': day.attrib['time'], 'rates': {'EUR': 1, **rates}}


@router.get('/rates')
def exchange_rates():
    global _cache
    if _cache and time.monotonic() - _cache[0] < 3600:
        return _cache[1]
    try:
        with urlopen(FEED, timeout=6, context=ssl.create_default_context(cafile=certifi.where())) as response:
            result = parse_rates(response.read(64000))
    except (OSError, ValueError, KeyError, StopIteration, ElementTree.ParseError):
        raise HTTPException(503, 'ECB reference unavailable. Enter a reference rate manually.') from None
    _cache = time.monotonic(), result
    return result
