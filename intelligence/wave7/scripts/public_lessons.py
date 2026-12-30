"""Build a stand-alone classroom reference file. Never open the candidate or production database."""
import json,sqlite3,sys
from pathlib import Path
from contextlib import closing
from . import seed_wave7 as seed

FERC='https://www.ferc.gov/sites/default/files/2026-06/EL26-67-000.pdf'
FOIA='https://www.foia.gov/how-to.html'
ORDER='https://www.ferc.gov/cost-transparency-customer-protection'
GUIDE='https://odcmatrix.com/legal/covenants#method'
USAGE='Hypothetical contract. This is a modeling assumption, not a utility quote or a binding rate.'
def rows():
    for key,title,td,gen,exit_rule,n in [
        ('a','Example A · flexible',.50,.50,'none',0),
        ('b','Example B · firm',.85,.85,'capped_months',36),
        ('c','Example C · split floors',.85,.60,'full_remaining_term',0)]:
        yield seed.TARIFF,dict(slug=key,utility=title,jurisdiction='Model',schedule='Illustrative terms',
            docket='FERC cost allocation background',min_trigger=1,trigger_basis='meter_mw',
            trigger_operator='>=',min_load_factor=0,min_demand_ratchet_td=td,min_demand_ratchet_gen=gen,
            term_years=20,ramp_years=3,ratchet_resets_on_peak=1,upfront_fee_per_mw_usd=0,
            collateral_months=12 if key=='b' else 0,exit_fee_rule=exit_rule,exit_fee_cap_months=n,
            contract_traps_json='[]',summary_public=f'{td:.0%} delivery floor and {gen:.0%} generation floor. '+USAGE,
            summary_counsel='The example starts at 1 MW. Exit assumption · '+exit_rule.replace('_',' ')+
                (f' ({n} months).' if n else '.')+' The linked document describes cost issues only.',source_url=ORDER)
    # Original alternative clauses. Do not attach a government endorsement to the draft or its costs.
    for clause in seed.clauses():
        yield seed.CLAUSE,dict(clause,precedent_jurisdiction='Teaching example',
            precedent_citation='Original draft · assumptions and limits',source_url=GUIDE)
    for code,title,url in [('FED','the federal Freedom of Information Act',FOIA),
            ('OH','Ohio Revised Code § 149.43',seed.SOURCES['OH']),
            ('VA','Virginia Code § 2.2-3704',seed.SOURCES['VA'])]:
        yield seed.REGIME,dict(slug='records-'+code,jurisdiction=code,regime_kind='records',
            citation=title,source_url=url,summary='Confirm eligibility and agency procedure before sending.',
            response_rule='Please confirm receipt and indicate the expected response date.',
            fee_rule='Please send a fee estimate before incurring costs.',
            disclosure_rule='Electronic delivery is preferred.')
    for code,title,summary,url in [
        ('EU','Delegated Regulation (EU) 2024/1364','Review the definitions and boundaries for annual energy and water reporting.',seed.SOURCES['eu']),
        ('DE','EnEfG § 11','Compare the commissioning date and check exceptions before applying an energy reuse target.',seed.SOURCES['de']),
        ('US-FED','FERC · Large load proceedings','Review how costs are allocated when large customers connect to the grid.',ORDER)]:
        yield seed.REGIME,dict(slug='policy-'+code,jurisdiction=code,regime_kind='policy',citation=title,
            summary=summary,source_url=url)
    for slug,number,title,party,note,source in [
        ('pjm','EL26-67-000','PJM large-load proceeding','PJM Interconnection',
         'A federal inquiry into transmission service for large loads. The order requests a response. It does not specify a tariff for any campus.',FERC),
        ('interconnection','RM26-4','Interconnection of large loads',None,
         'The commission maintains this record for its large-load interconnection proceeding. Check the latest filings and dates on the docket page.','https://ferc.gov/rm26-4')]:
        yield seed.DOCKET,dict(slug='filing-'+slug,docket_id=number,jurisdiction='US-FED',
            docket_type='interconnection',project=title,applicant=party,evidence_note=note,
            confidence_tier='confirmed_filing',source_url=source)

def build(path):
    if path.suffix!='.lessons' or path.exists():raise ValueError('Provide a fresh .lessons output path')
    with closing(sqlite3.connect(path)) as db:
        db.executescript(seed.MIGRATION.read_text(encoding='utf8'))
        db.execute('PRAGMA journal_mode=DELETE')
        with db:
            db.execute('CREATE TABLE public_lessons(version INTEGER NOT NULL)')
            db.execute('INSERT INTO public_lessons VALUES(1)')
            for t,r in rows():
                assert t in seed.TABLES[:4] and r['source_url'].startswith('https://')
                r['record_status']='study'
                db.execute('INSERT INTO '+t+' ('+','.join(r)+') VALUES ('+','.join('?' for _ in r)+')',list(r.values()))
        assert db.execute('PRAGMA integrity_check').fetchone()==('ok',)
        assert not db.execute('SELECT count(*) FROM staging_legal_candidates').fetchone()[0]
        print('Public classroom file',[(t,db.execute('SELECT count(*) FROM '+t).fetchone()[0]) for t in seed.TABLES[:4]])

if __name__=='__main__':build(Path(sys.argv[1]))
