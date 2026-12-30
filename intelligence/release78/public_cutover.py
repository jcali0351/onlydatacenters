"""Run from the timestamped backup on each host. Activate the engine before the site."""
from pathlib import Path
import subprocess, hashlib, socket, http.client, sys, os, json, time, tempfile, fcntl
root=Path(__file__).resolve().parent
lock=(root/'gate.lock').open('a')
fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
role=sys.argv[1]
web=role=='web'
domain='odcmatrix.com' if web else 'onlydatacenters.tenshisystems.com'
prefix='' if web else '/intel'
caddy=Path('/etc/caddy/Caddyfile')
original=(root/'Caddyfile').read_bytes()
candidate=(root/'candidate').read_bytes()
changes=[(caddy,original,candidate)]
if web:
    for rel,src in [('brand/tools/tools.js','public-tools.js'),('tools.html','public-tools.html')]:
        changes.append((Path('/var/www/odcmatrix')/rel,(root/'web'/rel).read_bytes(),(root/src).read_bytes()))

def require(value,reason):
    if not value:raise RuntimeError(reason)

def update(path,before,after):
    require(path.is_file() and not path.is_symlink() and path.read_bytes()==before,'Concurrent update '+str(path))
    info=path.stat()
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as output:
        output.write(after)
        output.flush()
        os.fchown(output.fileno(),info.st_uid,info.st_gid)
        os.fchmod(output.fileno(),info.st_mode & 0o777)
        os.fsync(output.fileno())
    os.replace(output.name,path)
    if path==caddy:subprocess.run(['systemctl','reload','caddy'],check=True)

def rollback():
    for p,old,new in reversed(changes):
        if p.read_bytes()==new:update(p,new,old)
    print('Restored previous version',role,flush=True)

def check(path,marker=b'',body=None):
    conn=http.client.HTTPSConnection(domain,timeout=10)
    conn._create_connection=lambda *a,**kw: socket.create_connection(('127.0.0.1',443),timeout=10)
    try:
        conn.request('POST' if body else 'GET',prefix+path,body=json.dumps(body) if body else None,
                     headers={'Content-Type':'application/json'} if body else {})
        res=conn.getresponse()
        require(res.status==200,str(res.status)+' '+path)
        content=res.read(256 if path.startswith('/api/v1/stream') else 4000000)
        require(content and marker in content,'Unexpected response '+path)
        print('pass',path,flush=True)
    finally:conn.close()

if __name__=='__main__':
    if sys.argv[2]=='undo':
        rollback()
        sys.exit()
    require(sys.argv[2]=='publish' and role in ('web','engine'),'Unrecognized operation')
    require(hashlib.sha256(candidate).hexdigest()==sys.argv[3],'Candidate changed')
    if web:
        require(hashlib.sha256(changes[1][2]).hexdigest()==sys.argv[4],'Tools file changed')
        require(changes[2][2]==changes[2][1].replace(b'tools.js?v=4068136520',b'tools.js?v='+sys.argv[4][:10].encode()),'Tools shell changed')
    for p,old,new in changes:require(p.read_bytes()==old,'Baseline changed '+str(p))
    try:
        update(*changes[0])
        time.sleep(1)
        for path,marker in [('/health',b'"ok":true'),('/twin',b'id="world"'),('/api/v1/twin/pack.bin',b'ODC8'),
              ('/tech/hardware',b'id="inventory"'),('/tools/bom-studio',b'id="inventory"'),
              ('/tech/vendors',b'id="inventory"'),('/api/v1/twin/observations',b'"seismic"'),
              ('/api/v1/stream?channel=observations',b'event: readings'),('/wave9/wave9-twin.js',b'ODCViewport')]:
            check(path,marker)
        check('/api/v1/foundry/check',b'"low_cents":55800',{'items':[{'sku_id':'ubiquiti-usp-pdu-pro','quantity':2}]})
        for path in ['/sim/800v-sst','/orbital/sentinel','/tools/fiscal-ledger','/intel/globe','/mcp']:check(path)
        if web:
            check('/forum',b'id="join"')
            check('/jobs/')
            for row in changes[1:]:update(*row)
            check('/tools.html',b'tools.js?v='+sys.argv[4][:10].encode())
            check('/brand/tools/tools.js',b'"/tools/bom-studio"')
        print('Release healthy',role)
    except BaseException:
        rollback()
        raise
