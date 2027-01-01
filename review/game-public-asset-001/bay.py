import bpy as b, math as m, os
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
def mat(n,metal=0):
 a=b.data.materials.new(n);a.use_nodes=True;t=a.node_tree;bs=t.nodes.get("Principled BSDF");bs.inputs["Metallic"].default_value=metal
 if n=="steel":q=t.nodes.new("ShaderNodeVertexColor");q.layer_name="Tint"
 else:q=t.nodes.new("ShaderNodeTexImage");q.image=b.data.images.load(os.path.abspath(n+".jpg"))
 t.links.new(q.outputs[0],bs.inputs["Base Color"]);return a
mats=[mat("steel",.37),mat("metal",.24),mat("concrete")]
def paint(c):
 return [int(c[i:i+2],16)/255 for i in (0,2,4)]+[1]
ink="17232d";rim="354658";steel="89939d";white="eef6ff";yellow="ffb310";blue="008db9"
for lod in [0,1]:
 b.ops.object.select_all(action="SELECT");b.ops.object.delete()
 v=[];fs=[];cs=[];mi=[]
 def box(x,y,z,w,d,h,c=ink,angle=0):
  k=len(v)
  for i in range(8):
   X=w*((i&1)-.5);Z=h*((i>>2)-.5);v.append((x+X*m.cos(angle)-Z*m.sin(angle),-y-d*((i>>1&1)-.5),z+Z*m.cos(angle)+X*m.sin(angle)))
  for f in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):
   fs.append([k+j for j in f]);mi.append(c if isinstance(c,int) else 0);cs.append(paint(c if isinstance(c,str) else white))
 box(0,.12,3,8,.24,6,1)
 box(0,.26,.52,8,.12,1.04,2)
 box(0,.27,2.32,4.72,.12,4.64)
 box(0,.35,2.17,4.1,.06,4.24,"768797")
 for s in [-1,1]:
  box(s*2.23,.49,2.28,.34,.39,4.56,ink)
  box(s*2.26,.69,2.32,.036,.02,3.95,steel)
  box(s*2.23,.705,1.9,.065,.02,.62,yellow)
  box(s*3.88,.3,3,.2,.21,6,rim)
  box(s*2.65,1.06,.68,.18,.18,1.36,yellow)
  box(s*2.65,1.06,.08,.34,.32,.16,ink)
  for z in [1,1.21]:box(s*2.65,1.06,z,.19,.19,.102,ink)
  if not lod:
   for j in range(10):box(s*2.36,.696,.23+j*.44,.031,.025,.031,steel)
   for j in range(4):box(s*2.65+(j%2-.5)*.25,1.06+(j//2-.5)*.24,.17,.03,.03,.026,steel)
   box(s*3.18,.32,3.34,.045,.047,5.26,steel)
   for j in range(6):box(s*3.18,.35,1+j*.89,.10,.04,.04,ink)
 box(0,.49,4.49,4.8,.44,.37)
 box(0,.73,4.88,5.85,1.42,.125,rim)
 box(0,1.45,4.88,5.85,.06,.13,blue)
 box(0,.48,5.95,8,.98,.1,ink)
 box(0,.44,.09,4.12,.16,.18)
 for j in range(10 if lod else 31):
  box(0,.389,.23+j*(.4 if lod else .133),4.1,.022,.02,rim)
 for x in [-1.46,-.49,.49,1.46]:
  box(x,.416,2.47,.79,.079,.42)
  box(x,.464,2.47,.68,.025,.29,"194659")
  if not lod:box(x,.48,2.57,.65,.012,.03,"64c9e1")
 box(-3.08,.38,4.05,1.15,.12,1.14,ink)
 box(-3.08,.45,3.57,1.15,.02,.12,blue)
 for x,seg in [(-3.32,"abcdef"),(-2.85,"abcdg")]:
  for l,X,Z,W,H in [('a',0,.3,.33,.065),('b',.14,.15,.065,.29),('c',-.14,-.15,.065,.29),('d',0,-.3,.33,.065),('e',-.14,.15,.065,.29),('f',.14,-.15,.065,.29),('g',0,0,.33,.065)]:
   if l in seg:box(x+X,.46,4.1+Z,W,.02,H,white)
 box(3.18,.42,1.55,.62,.27,.93,rim);box(3.18,.56,1.55,.56,.04,.85,steel)
 box(3.18,.6,1.73,.4,.08,.21);box(3.18,.646,1.73,.33,.02,.12,"26f5ff")
 for j,c in enumerate(["44e999","ff5522",ink]):box(3.05+j*.13,.62,1.45,.078,.08,.078,c)
 if not lod:
  for i in range(5):box(3.18,.59,1.21+i*.032,.39,.028,.015)
  for x in [-1.55,0,1.55]:
   box(x,1,4.78,1.16,.26,.1);box(x,1,4.72,1.07,.21,.05,white)
  for j in range(17):box(-1.91+.239*j,.724,4.49,.095,.028,.32,yellow,.48)
 mesh=b.data.meshes.new("Bay02");mesh.from_pydata(v,[],fs);mesh.update()
 for a in mats:mesh.materials.append(a)
 col=mesh.color_attributes.new(name="Tint",type="BYTE_COLOR",domain="CORNER");uv=mesh.uv_layers.new()
 for p in mesh.polygons:
  p.material_index=mi[p.index]
  for i in p.loop_indices:
   x,y,z=v[mesh.loops[i].vertex_index];uv.data[i].uv=((x if abs(p.normal.x)<.5 else y)/2.7,(z if abs(p.normal.z)<.5 else y)/2.7);col.data[i].color_srgb=cs[p.index]
 ob=b.data.objects.new("Bay02_LOD"+str(lod),mesh);b.context.collection.objects.link(ob);ob.select_set(True);b.context.view_layer.objects.active=ob
 if not lod:
  mod=ob.modifiers.new("Edge breaks","BEVEL");mod.width=.009;mod.segments=1;mod.harden_normals=True
  b.ops.object.modifier_apply(modifier=mod.name)
 b.ops.export_scene.gltf(filepath=os.path.abspath('bay'+str(lod)+'.glb'),export_format='GLB',export_yup=True)
