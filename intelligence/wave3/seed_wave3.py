import json,sqlite3,sys,hashlib
from pathlib import Path
home=Path(__file__).resolve().parent
def before(db):
    def fp(table):
        digest=hashlib.sha256()
        for row in db.execute('SELECT * FROM '+table+' ORDER BY rowid'):
            digest.update(repr(tuple(row)).encode())
        return digest.hexdigest()
    return {k:fp(k) for k in ('facilities','facility_grid_metrics','field_spotter_submissions','facility_proposals','kg_entities','kg_edges','regulatory_pipeline')}
def refresh_reference(db,data):
    # Only revise a field if it still equals the exact previous seed value.
    columns={'status':3,'spec':10,'source':11,'model_note':12}
    systems={row[0]:row for row in data['systems']}
    topics={row[0]:row for row in data['topics']}
    for key,column,prior in data.get('previous',[]):
        if column=='engineer':
            db.execute("UPDATE tech_components SET engineer=? WHERE slug=? AND engineer=?",(topics[key][4],key,prior))
        else:
            value=systems[key][columns[column]]
            db.execute(f"UPDATE hardware_systems SET {column}=? WHERE slug=? AND {column}=?",(value,key,prior))

def seed(file):
    path=Path(file).resolve(strict=True)
    db=sqlite3.connect(path,timeout=20)
    try:
        assert db.execute("SELECT 1 FROM schema_migrations WHERE version='002'").fetchone()
        prior=before(db)
        assert db.execute("PRAGMA integrity_check").fetchall()==[('ok',)]
        db.executescript((home/'migrations/003_tech_and_tools_catalog.sql').read_text())
        data=json.loads((home/'wave3/seed.json').read_text())
        with db:
            for row in data['systems']:
                key,vendor,name,state,scope,cooling,kw,bus,lb,modes,spec,src,note,fabric=row
                db.execute("INSERT OR IGNORE INTO hardware_systems VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    (key,vendor,name,state,scope,cooling,kw,bus,lb,json.dumps(modes),spec,src,note))
                for link in fabric.split('|'):
                    db.execute('INSERT OR IGNORE INTO hardware_interconnects VALUES (?,?)',(key,link))
            for row in data['topics']:
                tab='metrics_glossary' if row[1]=='Metrics' else 'tech_components'
                db.execute('INSERT OR IGNORE INTO '+tab+' VALUES (?,?,?,?,?,?,?)',row)
            refresh_reference(db,data)
            assert prior==before(db),'Existing records changed during migration'
        assert db.execute('pragma integrity_check').fetchall()==[('ok',)]
        print('Existing record fingerprints match. integrity_check ok')
        for name in ('facilities','hardware_systems','hardware_interconnects','tech_components','metrics_glossary'):
            print(name,db.execute('select count(*) from '+name).fetchone()[0])
    finally:db.close()
if __name__=='__main__': seed(sys.argv[1])
