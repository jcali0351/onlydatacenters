"""Create a small map from the 2024 Census cartographic boundaries, 1:20m.
https://www2.census.gov/geo/tiger/GENZ2024/shp/
Download cb_2024_us_{county,state}_20m.zip to dev/ and install pyshp.
"""
import json,math,shapefile
from pathlib import Path

def build():
    result={}
    for kind in ('state','county'):
        with shapefile.Reader('dev/cb_2024_us_'+kind+'_20m.zip') as src:
            for rec in src.iterShapeRecords():
                code=rec.record.STUSPS
                if code in ('HI','AK','GU','PR','VI','MP','AS'):continue
                if kind=='county' and not rec.record.NAMELSAD.endswith(' County'):continue
                if kind=='county' and (code,rec.record.NAME) not in {('OR','Washington'),('VA','Fairfax'),('VA','Loudoun'),
                        ('VA','Prince William'),('GA','Floyd'),('AZ','Pima'),('CO','Denver')}:continue
                geom=rec.shape.__geo_interface__
                polygons=geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]
                paths=[]
                for area in polygons:
                    pts=[]
                    for x,y,*_ in area[0]:
                        point=[round(x,2),round(y,2)]
                        if not pts or math.dist(pts[-1],point)>.045:pts.append(point)
                    if len(pts)>=3:paths.append(pts)
                name=code if kind=='state' else code+'/'+rec.record.NAMELSAD
                result[name]=paths
    if len(result)!=56:raise ValueError(len(result))
    dest=Path('wave5/static')
    dest.mkdir(exist_ok=True)
    (dest/'borders.js').write_text('globalThis.ODCContinentalUS='+json.dumps(result,sort_keys=True,separators=(',',':'))+';\n',encoding='utf8')
if __name__=='__main__':build()
