"""Produce a reviewable engine overlay. No network or database access. Never edit the locked test."""
from pathlib import Path
import ast
import hashlib
import sys

BASELINE={'main.py':'8e2a6bfa60e14e533eb45041b9f3bae7a1ea5250db9ba029d3da3572ad16c4a8',
          'scheduler.py':'ada83755158d87692582c8cc0c0bdc53a11fcef347a8390e5bd73c96cc7b3b34',
          'live_harvester.py':'2481308476b71f34faa238ab8d1815fac8d1635bec9b1d76b5cab228c9c813c0',
          'live_connectors.py':'30753c1d8f7b9474ca55501a90755ab0d0c9cc33f2f0a7fc14c74d55c0b1fe3d'}
LOCK='5f67b9984f7e95a6b26a48e11a1d2466ef062fc8c5bd7883ba20554231093d31'

def replace_method(src,name,body):
    node,=[n for n in ast.walk(ast.parse(src)) if isinstance(n,ast.FunctionDef) and n.name==name]
    lines=src.splitlines(keepends=True)
    return ''.join(lines[:node.body[0].lineno-1])+(' '*(node.col_offset+4))+body+'\n'+''.join(lines[node.end_lineno:])

def overlay(root,target):
    assert hashlib.sha256((root/'test_peeringdb_filters.py').read_bytes()).hexdigest()==LOCK
    target.mkdir(exist_ok=False)
    for name,digest in BASELINE.items():
        data=(root/name).read_bytes()
        if hashlib.sha256(data).hexdigest()!=digest:raise RuntimeError('Source drift: '+name)
        src=data.decode()
        if name=='main.py':
            src=src.replace('PeeringDB enrichment, ','').replace('    pdb_res = harvester.harvest_peeringdb(country=country, limit=limit)\n','')
            src=src.replace('        "peeringdb": pdb_res,\n','')
            for route in ('sync_peeringdb_endpoint','ingest_peeringdb_endpoint'):
                src=replace_method(src,route,"raise HTTPException(status_code=410,detail='Source retired')")
        if name=='scheduler.py':
            a=src.index('            "peeringdb_sync": {')
            b=src.index('            },',a)+len('            },\n')
            src=src[:a]+src[b:]
            a=src.index('            elif job_name == "peeringdb_sync":')
            b=src.index('            elif job_name == "live_news_radar":',a)
            src=src[:a]+src[b:]
        if name=='live_harvester.py':
            src=replace_method(src,'harvest_peeringdb',"raise RuntimeError('Source retired')")
        if name=='live_connectors.py':
            for method in ('ingest_peeringdb','ingest_peeringdb_region'):
                src=replace_method(src,method,"raise RuntimeError('Source retired')")
            src=src.replace('        clean_params = {k: v for k, v in (params or {}).items() if v is not None}',
                """        host_name = (httpx.URL(url).host or '').lower().rstrip('.')
        if host_name == 'peeringdb.com' or host_name.endswith('.peeringdb.com'):
            raise RuntimeError('Source retired')
        clean_params = {k: v for k, v in (params or {}).items() if v is not None}""")
            node,=[n for n in ast.parse(src).body if isinstance(n,ast.ClassDef) and n.name=='PeeringDBConnector']
            getter,=[n for n in node.body if isinstance(n,ast.FunctionDef) and n.name=='_http_get_json']
            lines=src.splitlines(keepends=True)
            lines[getter.body[0].lineno-1:getter.end_lineno]=["        raise RuntimeError('Source retired')\n"]
            src=''.join(lines)
        compile(src,name,'exec')
        (target/name).write_text(src,encoding='utf8')

if __name__=='__main__':overlay(Path(sys.argv[1]),Path(sys.argv[2]))
