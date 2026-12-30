"""Build narrow Caddy allowlists for the engine and odcmatrix.com from the same manifest."""
from pathlib import Path
import json,sys

def block(manifest,edge):
    base='' if edge else '/intel'
    get=manifest['pages']+manifest['read']+manifest['dynamic']+manifest['aliases']
    out=[]
    for method,key,paths in [('GET','read',get),('POST','calculate',manifest['calculate'])]:
        name='@odc_hyperion_'+key
        out.append('\t'+name+' {')
        if not edge:out.append('\t\thost onlydatacenters.tenshisystems.com')
        out.append('\t\tmethod '+method)
        out.append('\t\tpath '+' '.join(base+path for path in paths))
        out.extend(['\t}', '\thandle '+name+' {', '\t\trequest_body {','\t\t\tmax_size 32768','\t\t}'])
        if edge:
            out+=['\t\trewrite * /intel{uri}', '\t\treverse_proxy https://onlydatacenters.tenshisystems.com {',
                  '\t\t\theader_up Host onlydatacenters.tenshisystems.com']
        else:
            out+=['\t\turi strip_prefix /intel', '\t\treverse_proxy 127.0.0.1:8108 {']
        for header in ('Authorization','Cookie','X-ODC-Key','X-Forwarded-Prefix'):
            out.append('\t\t\theader_up -'+header)
        out+=['\t\t\theader_down -Set-Cookie','\t\t}', '\t}']
    return '\n'.join(out)+'\n'

def candidate(before,manifest,edge):
    marker='\t@odc_evidence5_get {'
    if before.count(marker)!=1 or '@odc_hyperion_' in before:raise ValueError('Unrecognized baseline')
    if edge:
        cache='@normal_cache not path /forum '
        if before.count(cache)!=1:raise ValueError('Verify current cache policy')
        before=before.replace(cache,'@normal_cache not path /api/v1/stream /health /forum ')
    return before.replace(marker,block(manifest,edge)+marker)

if __name__=='__main__':
    manifest=json.loads(Path(__file__).with_name('public-routes.json').read_bytes())
    print(candidate(Path(sys.argv[1]).read_text(),manifest,sys.argv[2]=='web'),end='')
