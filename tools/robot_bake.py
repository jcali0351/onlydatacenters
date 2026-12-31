# robot_bake.py full-parts.glb shells.glb out.glb size cage : new UVs on the shells, color + normals + metal/rough baked from the full model
import bpy,sys,math
full,low,out,size,cage=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),float(sys.argv[5])
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
def imp(f):
    a=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f);return{o.name.split('.')[0]:o for o in bpy.data.objects if o not in a and o.type=='MESH'}
H=imp(full);
for o in H.values():o.name='hi_'+o.name
L=imp(low);n=len(L);off={}
# spread parts apart so rays never hit a neighbour
for k,name in enumerate(L):
    for o in(H[name],L[name]):o.location.x+=k*3
hm=list(H.values())[0].data.materials[0]
for o in L.values():
    o.data.materials.clear()
    for p in o.data.polygons:p.use_smooth=True
bpy.ops.object.select_all(action='DESELECT')
for o in L.values():o.select_set(True)
bpy.context.view_layer.objects.active=list(L.values())[0];bpy.ops.object.shade_auto_smooth(angle=math.radians(42)) if hasattr(bpy.ops.object,'shade_auto_smooth') else None
for o in L.values():
    for m in list(o.modifiers):bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.object.select_all(action='DESELECT')
for o in L.values():o.select_set(True)
bpy.context.view_layer.objects.active=list(L.values())[0];bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.0025);bpy.ops.object.mode_set(mode='OBJECT')
mt=bpy.data.materials.new('shell');mt.use_nodes=True;N=mt.node_tree;B=next(x for x in N.nodes if x.type=='BSDF_PRINCIPLED')
for o in L.values():o.data.materials.append(mt)
im={k:bpy.data.images.new(k,size,size,alpha=False,float_buffer=False,is_data=k!='color') for k in('color','normal','mr')};nd={}
for k,i in im.items():x=N.nodes.new('ShaderNodeTexImage');x.image=i;nd[k]=x
s.render.engine='CYCLES';s.cycles.samples=4;s.render.bake.use_selected_to_active=True;s.render.bake.cage_extrusion=cage;s.render.bake.max_ray_distance=cage*2.2;s.render.bake.margin=8
T=hm.node_tree;P=next(x for x in T.nodes if x.type=='BSDF_PRINCIPLED');O=next(x for x in T.nodes if x.type=='OUTPUT_MATERIAL');em=T.nodes.new('ShaderNodeEmission')
def src(name):
    l=P.inputs[name].links;return l[0].from_socket if l else None
def bake(img,kind):
    N.nodes.active=nd[img]
    for name in L:
        bpy.ops.object.select_all(action='DESELECT');H[name].select_set(True);L[name].select_set(True);bpy.context.view_layer.objects.active=L[name]
        bpy.ops.object.bake(type=kind,use_clear=(name==list(L)[0]),margin=8) if kind!='NORMAL' else bpy.ops.object.bake(type='NORMAL',use_clear=(name==list(L)[0]),normal_space='TANGENT',margin=8)
bake('normal','NORMAL')
T.links.new(em.outputs[0],O.inputs[0]);T.links.new(src('Base Color'),em.inputs[0]);bake('color','EMIT')
c=T.nodes.new('ShaderNodeCombineColor');c.inputs[0].default_value=1
for k,nm in((1,'Roughness'),(2,'Metallic')):
    q=src(nm)
    if q:T.links.new(q,c.inputs[k])
    else:c.inputs[k].default_value=P.inputs[nm].default_value
T.links.new(c.outputs[0],em.inputs[0]);bake('mr','EMIT')
N.links.new(nd['color'].outputs[0],B.inputs['Base Color']);nm=N.nodes.new('ShaderNodeNormalMap');N.links.new(nd['normal'].outputs[0],nm.inputs[1]);N.links.new(nm.outputs[0],B.inputs['Normal']);sp=N.nodes.new('ShaderNodeSeparateColor');N.links.new(nd['mr'].outputs[0],sp.inputs[0]);N.links.new(sp.outputs[1],B.inputs['Roughness']);N.links.new(sp.outputs[2],B.inputs['Metallic'])
for i in im.values():i.pack()
for k,name in enumerate(L):L[name].location.x-=k*3;L[name].name=name+'_mid';L[name].data.name=name+'_mid'
for o in list(H.values()):bpy.data.objects.remove(o)
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=False,export_image_format='JPEG',export_jpeg_quality=88)
print('baked',{o.name:len(o.data.polygons) for o in L.values()})
