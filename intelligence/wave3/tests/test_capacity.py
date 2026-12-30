import io,csv,math
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import expect
from conftest import base,visit,capture,read
def current(p):
    with p.expect_download() as info:p.click('#impactCsv')
    return next(csv.DictReader(io.StringIO(info.value.path().read_text(encoding='utf-8-sig'))))
def test_capacity_records(points):
    known=[f for f in points if f.get('capacity')]
    assert len(known)>=95
    for f in known:
        c=f['capacity']
        assert 0<=c['it_mw']<=c['operating_mw']<=c['buildout_mw']
        assert abs(c['buildout_mw']-f['mw'])<=.500001
        assert c['path'].startswith('/data-center-') and c['path'].endswith('.html')
    assert not [f for f in points if not f['mw'] and f.get('capacity')]
def test_operating_vs_buildout(view,points):
    p=view
    active=next(f for f in points if f.get('capacity') and f['capacity']['operating_mw']>0 and f['capacity']['buildout_mw']>2000)
    plan=next(f for f in points if f.get('capacity') and f['capacity']['operating_mw']==0 and f['capacity']['buildout_mw']>2000)
    unknown=next(f for f in points if not f['mw'] and not f['grid'])
    visit(p,'/tools/compare?ids='+','.join(f['id'] for f in [active,plan,unknown]))
    assert p.locator('.pairedTrack').count()==2
    assert p.locator('.capacity.noData').count()==1
    assert 'DEFAULT' not in p.locator('#comparison').inner_text()
    capture(p,'phase-comparison')
    with p.expect_download() as info:p.click('#siteCsv')
    rows=list(csv.DictReader(io.StringIO(info.value.path().read_text(encoding='utf-8-sig'))))
    assert len(rows)==3 and float(rows[1]['operating_site_mw'])==0 and rows[2]['operating_site_mw']==''
    p.locator('.siteLinks a').first.click()
    expect(p.locator('#phase')).to_have_value('operating')
    a=current(p)
    assert float(a['site_mw'])==active['capacity']['operating_mw']
    assert math.isclose(float(a['energy_mwh_year']),float(a['site_mw'])*8760*.8)
    p.select_option('#phase','buildout')
    b=current(p)
    assert float(b['site_mw'])==active['capacity']['buildout_mw']>2000
    p.click('[data-rejection=dry]')
    c=current(p)
    assert c['site_mw']==b['site_mw'] and c['energy_mwh_year']==b['energy_mwh_year']
    assert float(c['direct_water_l_day'])<float(b['direct_water_l_day'])/30
    capture(p,'buildout-impact')
    visit(p,p.url.removeprefix(base))
    assert current(p)==c
    p.select_option('#phase','it')
    d=current(p)
    assert float(d['it_mw'])==active['capacity']['it_mw']
    assert math.isclose(float(d['site_mw']),active['capacity']['it_mw']*1.12)
    visit(p,'/tools/impact?id='+plan['id'])
    expect(p.locator('#phase')).to_have_value('buildout')
    p.select_option('#phase','operating')
    z=current(p)
    assert all(float(z[k])==0 for k in ('site_mw','it_mw','energy_mwh_year','direct_water_l_day','backup_units','operating_jobs'))
    assert 'NaN' not in p.locator('main').inner_text()
    visit(p,'/tools/impact?id='+unknown['id'])
    assert p.locator('#phaseSelect').is_hidden()
    assert p.locator('#phase').input_value()=='custom'
    assert 'Unreported' in p.locator('#siteCapacity').inner_text()
    visit(p,'/tools/impact?mw=300')
    p.select_option('#type','dry')
    assert float(current(p)['site_mw'])==336
def test_comparison_phone(view):
    p=view
    p.set_viewport_size({'width':390,'height':844})
    visit(p,'/tools/compare')
    p.fill('#finder','Fairwater Wisconsin')
    p.press('#finder','Enter')
    expect(p.locator('#comparison h2')).to_have_count(1)
    p.fill('#finder','Hyperion')
    p.press('#finder','Enter')
    expect(p.locator('#comparison h2')).to_have_count(2)
    p.click('[data-replace="0"]')
    p.fill('#finder','Colossus 2')
    p.press('#finder','Enter')
    expect(p.locator('#comparison h2').first).to_contain_text('Colossus 2')
    assert len(parse_qs(urlsplit(p.url).query)['ids'][0].split(','))==2
    p.locator('.siteLinks a').first.click()
    p.wait_for_selector('#siteCapacity .powerPair')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    capture(p,'impact-phone')
