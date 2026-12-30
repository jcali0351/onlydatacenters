"""Offline authoring only. Source frames stay outside the repository."""
import argparse
from pathlib import Path
import subprocess
import shutil
import json
import hashlib

HERE=Path(__file__).resolve().parent
CLASSES=('compute_rack','network_optics','liquid_cooling','power_800v_ups',
         'transformer_substation','generation_backup','metering_acoustics','enclosure_floor',
         'network_switch','power_distribution','cooling_manifold','battery_storage')


def run(args):
    return subprocess.run(args,check=True,stdout=subprocess.PIPE).stdout


def bake(slug,work,exe,root):
    job=work/slug
    job.mkdir(parents=True,exist_ok=True)
    with (job/'render.log').open('wb') as log:
        subprocess.run([exe,'-b','--factory-startup','--python-exit-code','1','--python',
                        str(HERE/'equipment.py'),'--',slug,str(work),'all'],stdout=log,stderr=subprocess.STDOUT,check=True)
    movie=root/'media/categories'/(slug+'.mp4')
    poster=movie.with_suffix('.webp')
    mesh=root/'models/glb'/(slug+'.glb')
    mesh.parent.mkdir(parents=True,exist_ok=True)
    movie.parent.mkdir(parents=True,exist_ok=True)
    assert len(list(job.glob('???.png')))==192
    shutil.copyfile(job/(slug+'.glb'),mesh)
    ff=['ffmpeg','-nostdin','-v','error','-y']
    run(ff+['-i',str(job/'000.png'),'-c:v','libwebp','-quality','90','-compression_level','6',str(poster)])
    for rate in (1600,1400,1200):
        common=ff+['-framerate','24','-i',str(job/'%03d.png'),'-an','-c:v','libx264','-threads','6',
                   '-pix_fmt','yuv420p','-g','96','-b:v',str(rate)+'k','-preset','slow',
                   '-passlogfile',str(job/'encode')]
        run(common+['-pass','1','-f','null','-'])
        run(common+['-pass','2','-movflags','+faststart',str(movie)])
        if movie.stat().st_size<1800000:break
    info=json.loads(run(['ffprobe','-v','error','-show_streams','-of','json',str(movie)]))['streams']
    assert len(info)==1 and info[0]['codec_name']=='h264' and float(info[0]['duration'])==8
    assert movie.stat().st_size<1800000 and mesh.stat().st_size<650000
    print(slug,[(x.name,x.stat().st_size,hashlib.sha256(x.read_bytes()).hexdigest()[:12]) for x in (movie,mesh,poster)],flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    parser.add_argument('--blender',default='blender')
    parser.add_argument('--output',type=Path,default=HERE.parents[1]/'static')
    parser.add_argument('--only',nargs='+',choices=CLASSES,default=CLASSES)
    options=parser.parse_args()
    for key in options.only:
        bake(key,options.work.resolve(),options.blender,options.output.resolve())
