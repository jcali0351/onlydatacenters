import sys,json,struct,io,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
f=sys.argv[1];er=int(sys.argv[2]) if len(sys.argv)>2 else 3
b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32,5122:np.int16}[a['componentType']];c={'SCALAR':1,'VEC2':2}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0) or c*np.dtype(t).itemsize
    r=np.stack([np.frombuffer(B,t,c,o+k*s) for k in range(a['count'])]).astype(float)
    return r/np.iinfo(t).max if a.get('normalized') else r
p=j['meshes'][0]['primitives'][0];uv=acc(p['attributes']['TEXCOORD_0']);I=acc(p['indices']).astype(int).reshape(-1,3)
bt=j['materials'][p.get('material',0)]['pbrMetallicRoughness']['baseColorTexture'];ext=bt.get('extensions',{}).get('KHR_texture_transform')
if ext:uv=uv*np.array(ext.get('scale',[1,1]))+np.array(ext.get('offset',[0,0]))
im=j['images'][j['textures'][bt['index']]['source']];v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);img=Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB');W,H=img.size
m=Image.new('L',(W,H));d=ImageDraw.Draw(m)
for t in uv[I]:d.polygon([(x*W,y*H) for x,y in t],fill=255)
M=np.array(m)>0;E=nd.binary_erosion(M,iterations=er);px=np.array(img);ix=nd.distance_transform_edt(~E,return_distances=False,return_indices=True);out=px[ix[0],ix[1]]
print('covered',M.mean().round(2),'uv',uv.min(0).round(2),uv.max(0).round(2))
q=io.BytesIO();Image.fromarray(out).save(q,'JPEG',quality=88);q=q.getvalue()
# rebuild the binary with the new picture at the end
parts=[];pos=0
for k,w in enumerate(j['bufferViews']):
    dt=q if k==im['bufferView'] else B[w.get('byteOffset',0):w.get('byteOffset',0)+w['byteLength']];pad=b'\0'*(-pos%4);parts.append(pad+dt);w['byteOffset']=pos+len(pad);w['byteLength']=len(dt);pos+=len(pad)+len(dt)
nb=b''.join(parts);nb+=b'\0'*(-len(nb)%4);j['buffers']=[{'byteLength':len(nb)}];im['mimeType']='image/jpeg'
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(nb))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(nb),b'BIN\0')+nb)
