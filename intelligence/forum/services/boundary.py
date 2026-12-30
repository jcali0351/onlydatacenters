"""Small per-client request budgets. One server process behind the site's loopback proxy."""
import hashlib,json,secrets,time
from collections import OrderedDict
from threading import Lock
from fastapi import HTTPException

LOCK=Lock()
BUDGET=OrderedDict()
SALT=secrets.token_bytes(32)

def accept(request,limit):
    minute=int(time.monotonic()/60)
    key=(minute,request.url.path,hashlib.blake2s(request.client.host.encode(),key=SALT,digest_size=12).digest())
    with LOCK:
        while BUDGET and next(iter(BUDGET))[0]<minute:BUDGET.popitem(last=False)
        if BUDGET.get(key,0)>=limit or (key not in BUDGET and len(BUDGET)>=10000):
            raise HTTPException(429,'Try again later.',headers={'Retry-After':'60'})
        BUDGET[key]=BUDGET.get(key,0)+1

async def message(request):
    if request.headers.get('content-type','').partition(';')[0].strip().lower()!='application/json':
        raise HTTPException(415)
    buf=bytearray()
    async for piece in request.stream():
        if len(buf)+len(piece)>16384:raise HTTPException(413)
        buf.extend(piece)
    data=json.loads(buf)
    json.dumps(data,ensure_ascii=False,allow_nan=False).encode()
    return data
