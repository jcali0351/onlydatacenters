"""Convert only the locally reviewed files in the provenance manifest."""
import hashlib,json,sqlite3,sys
from pathlib import Path
from PIL import Image,ImageOps

ROOT=Path(__file__).resolve().parents[1]
SIZES={480:'local_webp_thumb',1200:'local_webp_stage',2400:'local_webp_loupe'}
DEST=ROOT/'static/img/hardware'
def dhash(img):
    gray=img.convert('L').resize((9,8),Image.Resampling.LANCZOS)
    return sum((gray.getpixel((x,y))>gray.getpixel((x+1,y)))<<(x+8*y) for y in range(8) for x in range(8))
def convert(raw,folder=DEST):
    folder.mkdir(exist_ok=True,parents=True)
    fingerprints=[]
    for asset in json.loads((ROOT/'data/media.json').read_bytes()):
        path=raw/asset['file']
        if path.resolve().parent!=raw.resolve() or hashlib.sha256(path.read_bytes()).hexdigest()!=asset['sha256']:
            raise ValueError('Source integrity mismatch')
        if not all(asset.get(key) for key in ('license_code','source_url','license_url','attribution_text')):
            raise ValueError('Incomplete rights record')
        with Image.open(path) as source:
            if source.width*source.height>40000000:raise ValueError('Oversized master')
            rgb=ImageOps.exif_transpose(source).convert('RGB')
            code=dhash(rgb)
            if any((code^other).bit_count()<=3 for other in fingerprints):
                raise ValueError('Near duplicate. Review before adding.')
            fingerprints.append(code)
            if rgb.width<max(SIZES):raise ValueError('A higher resolution original is required')
            for width in SIZES:
                target=folder/f"{asset['media_id']}-{width}.webp"
                frame=rgb.resize((width,round(width*rgb.height/rgb.width)),Image.Resampling.LANCZOS)
                frame.info.clear()
                frame.save(target,'WEBP',quality=90,method=6,exif=b'',icc_profile=b'',xmp=b'')
                check(target,width)
                print(target.name,target.stat().st_size)
def check(path,width):
    with Image.open(path) as img:
        img.load()
        if img.format!='WEBP' or img.width!=width or img.getexif() or any(img.info.get(k) for k in ('xmp','icc_profile','exif')):
            raise ValueError('Invalid image or metadata')
        return img.height
def register(db):
    from .seed_hardware import upsert,AS_OF
    with db:
        for r in json.loads((ROOT/'data/media.json').read_bytes()):
            rec={k:r[k] for k in ('media_id','sku_id','view_angle','license_code','source_url','attribution_text')}
            for w,col in SIZES.items():
                name=f"{r['media_id']}-{w}.webp"
                height=check(DEST/name,w)
                rec[col]='/static/img/hardware/'+name
            rec.update(width_px=w,height_px=height,added_at_utc=AS_OF)
            upsert(db,'hardware_media_assets',rec)

if __name__=='__main__':convert(Path(sys.argv[1]))
