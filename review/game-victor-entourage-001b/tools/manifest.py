"""python manifest.py : writes manifest.json from the files themselves. Run from the repository root after check.cjs."""
import json,hashlib,os,struct
D='review/game-victor-entourage-001b/'
SRC={'companion-tang':('Meshy_AI_Martial_Arts_Enforcer_20270101_image-to-3d-texture.glb','63566e6ae3dec1b73cac58afda80c77ff6f2b51cdcc271b555dc35c02518da28',55198104,1006430),
'companion-evening':('Meshy_AI_Evening_Gala_Character_20270101_image-to-3d-texture.glb','5c2ead527965bd8274344ba090b4c2dc91cee5497e5de9be1b0e14ef43c669e9',42396368,764360)}
def sha(p):return hashlib.sha256(open(p,'rb').read()).hexdigest()
out={'asset':'GAME-VICTOR-ENTOURAGE-ASSET-001B','status':'review only, not loaded by the game','axes':'glTF, metres, +Y up, faces +Z, feet on y=0','companions':{}}
for n,(f,h,b,t) in SRC.items():
    if not os.path.exists(D+f'assets/{n}.glb'):continue
    ck=json.load(open(D+n+'-check.json'));lev=[]
    for l in('','-lod1','-lod2'):
        p=D+f'assets/{n}{l}.glb';r=ck[n+l];px=[m for m in r['maps'] if m]
        lev.append({'file':os.path.basename(p),'bytes':os.path.getsize(p),'sha256':sha(p),'triangles':r['tris'],'vertices':r['verts'],'colour_normal_roughness_px':r['maps'],'texture_memory_mb':round(sum(m*m*4*4/3 for m in px)/2**20,1)})
    bl=D+f'source/{n}.blend'
    out['companions'][n]={'source':{'file':f,'bytes':b,'sha256':h,'triangles':t,'origin':'Meshy image-to-3D, supplied by John H. as a fictional adult. Not altered, not in the repository.'},
     'levels':lev,'height_m':ck[n]['height'],'bones':ck[n]['bones'],'clips':json.load(open(D+f'source/{n}-clips.json')),'blend':{'file':os.path.basename(bl),'bytes':os.path.getsize(bl),'sha256':sha(bl)}}
out['motion']={'Walk':'retargeted from the Walking clip in cms/cast/security.glb, generated for this project in Meshy (cms/campus3d-assets.md); copy in source/walk-capture.json','Idle, TurnLeft, TurnRight, Greet':'original, written in tools/rig.py'}
out['cost']='no paid call, download, installation or outside service'
json.dump(out,open(D+'manifest.json','w'),indent=1)
for n,c in out['companions'].items():
    for l in c['levels']:print(l['file'],l['bytes'],l['triangles'],l['texture_memory_mb'],'MB')
