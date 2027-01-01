"""Step 1 of 2. blender -b --factory-startup --python prep.py -- SOURCE.glb WORKDIR NAME HEIGHT_M
Reads the supplied model (never writes to it), stands it on the floor at true height, makes three levels of detail,
unwraps each and bakes colour, roughness and normals from the full model. Saves WORKDIR/NAME-prep.blend and the pictures."""
import bpy,sys,os,json,time
import numpy as np
from mathutils import Matrix
src,wd,name,H=sys.argv[-4:];H=float(H);t0=time.time()
TIGHT=name=='gala'   # hair lies close to skin: at full detail look only a few mm for the colour
LEV=[(16000,2048),(5200,1024),(1600,512)]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
hi=[o for o in bpy.data.objects if o.type=='MESH'][0];S=bpy.context.scene
bpy.context.view_layer.objects.active=hi;hi.select_set(True);bpy.ops.object.transform_apply()
me=hi.data;n=len(me.vertices);P=np.empty(n*3,np.float32);me.vertices.foreach_get('co',P);P=P.reshape(-1,3)
lo,up=P.min(0),P.max(0);k=H/(up[2]-lo[2]);head=P[P[:,2]>lo[2]+.9*(up[2]-lo[2])];cx=(head[:,0].min()+head[:,0].max())/2
hi.data.transform(Matrix.Scale(k,4)@Matrix.Translation((-cx,-(lo[1]+up[1])/2,-lo[2])));hi.name='High'
def tris(o):return sum(len(p.vertices)-2 for p in o.data.polygons)
# the face and hands keep more triangles than cloth
def levels():
    base=hi.copy();base.data=hi.data.copy();S.collection.objects.link(base);base.data.materials.clear()
    import bmesh
    b=bmesh.new();b.from_mesh(base.data);bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-5);print('welded',len(b.verts),'open edges',sum(len(e.link_faces)!=2 for e in b.edges));b.to_mesh(base.data);b.free()
    m=len(base.data.vertices);Q=np.empty(m*3,np.float32);base.data.vertices.foreach_get('co',Q);Q=Q.reshape(-1,3)
    face=(Q[:,2]>.855*H)
    hand=(np.abs(Q[:,0])>.155*H)&(Q[:,2]<.515*H)&(Q[:,2]>.38*H)
    g=base.vertex_groups.new(name='cloth');fw=(face|hand)
    for w,sel in((1.0,~fw),(.35,fw)):g.add(np.nonzero(sel)[0].tolist(),w,'REPLACE')
    out=[];prev=base
    for i,(T,_) in enumerate(LEV):
        o=prev.copy();o.data=prev.data.copy();o.name=o.data.name=f'LOD{i}';S.collection.objects.link(o)
        for _ in range(4):
            if tris(o)<=T*1.02:break
            d=o.modifiers.new('d','DECIMATE');d.ratio=T/tris(o);d.use_collapse_triangulate=True;d.vertex_group='cloth' if i<2 and tris(o)<40*T and tris(o)<200000 else '';d.vertex_group_factor=1
            bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.modifier_apply(modifier='d')
        print(o.name,tris(o));out.append(o);prev=o
    bpy.data.objects.remove(base);return out
L=levels();print('levels',round(time.time()-t0))
S.render.engine='CYCLES';S.cycles.samples=4
pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='OPTIX';pr.get_devices()
for d in pr.devices:d.use=d.type=='OPTIX'
S.cycles.device='GPU'
mat=hi.data.materials[0];nt=mat.node_tree;bs=[x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'][0];out=[x for x in nt.nodes if x.type=='OUTPUT_MATERIAL'][0];em=nt.nodes.new('ShaderNodeEmission')
def feed(sock):
    i=bs.inputs[sock]
    for l in list(em.inputs['Color'].links):nt.links.remove(l)
    if i.links:nt.links.new(i.links[0].from_socket,em.inputs['Color'])
    else:
        v=i.default_value;em.inputs['Color'].default_value=(v,)*3+(1,) if isinstance(v,float) else v
S.render.bake.use_selected_to_active=True;S.render.bake.cage_extrusion=.012;S.render.bake.max_ray_distance=.03;S.render.bake.margin=12
for i,o in enumerate(L):
    near=TIGHT and i==0;S.render.bake.cage_extrusion=.004 if near else .012;S.render.bake.max_ray_distance=.009 if near else .03
    R=LEV[i][1];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    for u in list(o.data.uv_layers):o.data.uv_layers.remove(u)
    o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.002,area_weight=.3)
    bpy.ops.object.mode_set(mode='OBJECT')
    # the face gets more of the picture than the cloth: scale its islands, then pack
    uv=o.data.uv_layers[0].data;c=o.data.vertices
    for p in o.data.polygons:
        s=sum(c[v].co.z for v in p.vertices)/len(p.vertices)
        p.select=s>.865*H and sum(c[v].co.y for v in p.vertices)/len(p.vertices)<.02
    bpy.ops.object.mode_set(mode='EDIT');S.tool_settings.use_uv_select_sync=True;bpy.ops.uv.select_linked() if False else None
    bpy.context.view_layer.update()
    bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.003,rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    for p in o.data.polygons:p.use_smooth=True
    m=bpy.data.materials.new(f'{name}-{i}');m.use_nodes=True;o.data.materials.append(m);N=m.node_tree
    b=[x for x in N.nodes if x.type=='BSDF_PRINCIPLED'][0];im={}
    for key,typ in(('color','EMIT'),('rough','EMIT'),('metal','EMIT'),('normal','NORMAL')):
        g=bpy.data.images.new(f'{name}-{i}-{key}',R,R,alpha=False);g.colorspace_settings.name='sRGB' if key=='color' else 'Non-Color';im[key]=g
        t=N.nodes.new('ShaderNodeTexImage');t.image=g;t.name=key;N.nodes.active=t
        if typ=='EMIT':feed({'color':'Base Color','rough':'Roughness','metal':'Metallic'}[key]);nt.links.new(em.outputs[0],out.inputs[0])
        else:nt.links.new(bs.outputs[0],out.inputs[0])
        bpy.ops.object.select_all(action='DESELECT');hi.select_set(True);o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.bake(type=typ);g.filepath_raw=f'{wd}/{name}-{i}-{key}.png';g.file_format='PNG';g.save()
    print('baked',i,tris(o),round(time.time()-t0))
bpy.data.objects.remove(hi);bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=f'{wd}/{name}-prep.blend');print('DONE',round(time.time()-t0))
