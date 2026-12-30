"""Package the public CMS capacity split. No contacts, coordinates, or private fields."""
from datetime import date
import json, math, re, sys
from pathlib import Path
def build(dc):
    def load(name):return json.loads((dc/(name+'.json')).read_bytes())
    published=date.fromisoformat(load('summary')['updated'])
    pages=load('pages')['site']
    rows={}
    for r in load('ai'):
        slug=r['slug']
        link=pages.get(slug,'')
        if not re.fullmatch(r'data-center-[a-z0-9-]+\.html',link) or not (dc.parent/link).is_file():continue
        if slug in rows:raise ValueError('Duplicate site ID')
        now,full,it=(r[k] for k in ('power_mw','power_mw_planned','it_power_mw'))
        if not all(isinstance(v,(int,float)) and math.isfinite(v) for v in (now,full,it)):continue
        if not 0<=it<=now<=full or full<=0:continue
        rows[slug]=dict(name=r['name'],status=r['status'],operating_mw=now,buildout_mw=full,it_mw=it,path='/'+link)
    if not rows:raise ValueError('No matching CMS facility pages')
    places={}
    for file in (dc/'sites').glob('*.json'):
        for r in json.loads(file.read_bytes()):
            if not r.get('name') or not r.get('city') or not r.get('cc'):continue
            places[r['id']]=[r['cc'],r['name'],r['city']]
    return dict(as_of=published.isoformat(),sites=rows,localities=places)
if __name__=='__main__':
    output=Path(__file__).resolve().parents[1]/'wave3/capacity.json'
    data=build(Path(sys.argv[1]).resolve())
    output.write_text(json.dumps(data,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n',encoding='utf8')
    print(data['as_of'],len(data['sites']),'published campus records')
