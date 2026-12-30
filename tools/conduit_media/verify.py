"""Verify the encoded, silent assets. Run from a checkout with ffprobe available."""
import json
import subprocess
import struct
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[2]
gallery = root / 'static/media'
scenes = root / 'static/models/glb'


def check(path):
    gear = path.parent.name == 'categories'
    result = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(path)],
        check=True, capture_output=True, text=True,
    )
    info = json.loads(result.stdout)
    (stream,) = info['streams']
    assert stream['codec_type'] == 'video' and stream['codec_name'] in ('h264','av1')
    length = 8 if gear else 24
    assert abs(float(info['format']['duration']) - length) < .001
    assert stream['pix_fmt'] == 'yuv420p' and int(stream['nb_frames']) == 24*length
    assert (stream['height'] > stream['width']) == path.stem.endswith('-tall')
    poster = path.with_suffix('.webp')
    assert poster.read_bytes()[8:12] == b'WEBP'
    record = dict(asset=path.relative_to(root).as_posix(), size=path.stat().st_size,
                  width=stream['width'], height=stream['height'], seconds=length,
                  codec=stream['codec_name'], silent=True, frames=int(stream['nb_frames']),
                  poster_bytes=poster.stat().st_size)
    if gear:
        assert record['size'] < 1_800_000
        blob = (scenes / (path.stem+'.glb')).read_bytes()
        magic, version, size, block, kind = struct.unpack_from('<4sIII4s',blob)
        assert magic==b'glTF' and kind==b'JSON' and version==2 and size==len(blob)<650_000
        doc=json.loads(blob[20:20+block])
        assert 'KHR_draco_mesh_compression' in doc['extensionsRequired']
        assert all('KHR_draco_mesh_compression' in p['extensions'] for m in doc['meshes'] for p in m['primitives'])
        assert all('uri' not in x for x in doc['buffers'])
        record.update(model_bytes=size, parts=sum('mesh' in n for n in doc['nodes']))
    else:
        name = path.stem.rsplit('-',1)[0]
        chapters = json.loads((path.parent / (name+'.json')).read_bytes())['chapters']
        assert len(chapters)==3 and all(c['title'] and c['note'] for c in chapters)
        for aspect in ('wide','tall'):
            assert (path.parent/(name+'-'+aspect+'.mp4')).is_file()
    return record


if __name__=='__main__':
    items=sorted(gallery.glob('categories/*.mp4'))+sorted(gallery.glob('tours/*.mp4'))
    results=[check(file) for file in items]
    assert len([r for r in results if 'parts' in r])>=12
    assert len(results)>=20
    print(json.dumps(results,indent=2))
