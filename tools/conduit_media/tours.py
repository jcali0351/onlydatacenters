"""Make 24 s silent, chapter-aligned tours with separate wide and portrait takes."""
from pathlib import Path
import subprocess
import argparse
import json
from bake import HERE, run

TOURS={
    'tour-power':[
        ('transformer_substation','Substation','A transformer steps the incoming voltage down for distribution across the site.'),
        ('power_800v_ups','Power conversion','Power electronics convert the supply and help keep the load energized through interruptions.'),
        ('power_distribution','Distribution','A metered outlet strip splits a circuit among individual loads at the rack.')],
    'tour-cooling':[
        ('liquid_cooling','Heat exchange','A coolant distribution unit transfers heat from the equipment loop to the building loop.'),
        ('cooling_manifold','Manifold','Paired headers distribute coolant to each branch and collect the warmer return flow.'),
        ('compute_rack','Rack connections','Flexible lines let individual trays connect to a shared cooling circuit.')],
    'tour-optics':[
        ('enclosure_floor','Rack frame','Mounting rails support the equipment and leave space for cable paths.'),
        ('network_switch','Switch fabric','A switch directs traffic between servers and other switches through its front ports.'),
        ('network_optics','Optical link','A transceiver converts electrical signals to light and reverses the process at the receiving end.')],
    'tour-campus':[
        ('metering_acoustics','Metering','A power quality monitor records how the electrical supply changes over time.'),
        ('battery_storage','Stored energy','Battery modules can support critical loads during a short interruption.'),
        ('generation_backup','Standby generation','A standby generator can carry the load once the engine has started and the supply has stabilized.')]
}


def chapter(slug,orientation,work,blender):
    base=work/orientation
    folder=base/slug
    folder.mkdir(parents=True,exist_ok=True)
    if len(list(folder.glob('???.png')))!=192:
        with (folder/'camera.log').open('wb') as log:
            subprocess.run([blender,'-b','--factory-startup','--python-exit-code','1','--python',
                            str(HERE/'equipment.py'),'--',slug,str(base),orientation],stdout=log,stderr=subprocess.STDOUT,check=True)
    assert len(list(folder.glob('???.png')))==192
    print('Take complete',orientation,slug,flush=True)
    return folder


def bake(name,work,blender,output):
    output.mkdir(parents=True,exist_ok=True)
    for orientation in ('wide','tall'):
        dirs=[chapter(k,orientation,work,blender) for k,_,_ in TOURS[name]]
        ff=['ffmpeg','-v','error','-nostdin','-y']
        movie=output/(name+'-'+orientation+'.mp4')
        run(ff+['-i',str(dirs[0]/'000.png'),'-c:v','libwebp','-quality','89','-compression_level','6',str(movie.with_suffix('.webp'))])
        cmd=ff.copy()
        for d in dirs:
            cmd+=['-framerate','24','-i',str(d/'%03d.png')]
        run(cmd+['-filter_complex','[0:v][1:v][2:v]concat=n=3:v=1:a=0[out]','-map','[out]',
                 '-an','-threads','6','-c:v','libx264','-preset','slow','-crf','19','-maxrate','2100k',
                 '-bufsize','3000k','-g','96','-force_key_frames','0,8,16','-pix_fmt','yuv420p',
                 '-movflags','+faststart',str(movie)])
        streams=json.loads(run(['ffprobe','-v','error','-show_streams','-of','json',str(movie)]))['streams']
        assert len(streams)==1 and streams[0]['codec_name']=='h264' and float(streams[0]['duration'])==24
        print(movie.name,movie.stat().st_size,flush=True)
    spec={'chapters':[dict(title=t,note=n) for _,t,n in TOURS[name]]}
    (output/(name+'.json')).write_text(json.dumps(spec,indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    parser.add_argument('--blender',default='blender')
    parser.add_argument('--only',nargs='+',choices=TOURS.keys(),default=list(TOURS))
    parser.add_argument('--output',type=Path,default=HERE.parents[1]/'static/media/tours')
    args=parser.parse_args()
    for name in args.only:
        bake(name,args.work.resolve(),args.blender,args.output.resolve())
