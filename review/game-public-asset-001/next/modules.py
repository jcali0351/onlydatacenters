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
for name,lod in [(n,i) for n in ("duct","curb") for i in (0,1)]:
 b.ops.object.select_all(action="SELECT");b.ops.object.delete()
 v=[];fs=[];cs=[];mi=[]
 def box(x,y,z,w,d,h,c=ink,angle=0):
  k=len(v)
  for i in range(8):
   X=w*((i&1)-.5);Z=h*((i>>2)-.5);v.append((x+X*m.cos(angle)-Z*m.sin(angle),-y-d*((i>>1&1)-.5),z+Z*m.cos(angle)+X*m.sin(angle)))
  for f in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):
   fs.append([k+j for j in f]);mi.append(c if isinstance(c,int) else 0);cs.append(paint(c if isinstance(c,str) else white))

 if name=='duct':
  box(0,0,0,3,.94,.59,"92a1ab")
  for i in (-1,1):
   box(0,i*.473,0,2.99,.012,.565,1)
   box(0,i*.481,.263,3,.022,.034,steel)
   box(0,i*.481,-.263,3,.022,.034,steel)
   x=1.474*i
   box(x,0,0,.052,1.026,.678,rim)
   box(x-i*.034,0,0,.024,1.043,.692,"b7c5cf")
   box(i*.91,0,-.33,.095,1.23,.064,rim)
   for j in (-1,1):
    box(i*.91,j*.562,.15,.023,.023,.98,steel)
    box(i*.91,j*.562,.635,.136,.11,.024,rim)
    if not lod:
     for h in [-.38,-.282,.59]:box(i*.91,j*.562,h,.054,.055,.034,"647582")
     for h in range(7):box(x,j*.519,h*.09-.27,.026,.02,.026,"cfdae3")
  box(0,.49,.002,1.04,.036,.424,rim)
  box(0,.515,.002,.985,.02,.37,"b4c3cd")
  box(0,.534,.01,.66,.022,.213,"153b52")
  box(-.298,.55,.01,.048,.013,.19,"13c9f5")
  box(.017,.55,.01,.39,.013,.023,white)
  for i in [-1,1]:box(.182,.55,.01+i*.038,.119,.013,.024,white,i*-.73)
  if not lod:
   for x in [-.425,.425]:
    for z in [-.14,.14]:box(x,.54,z,.028,.028,.029,ink)
   for x in [-1.19,-.69,.69,1.19]:box(x,0,0,.025,.985,.618,"778894")
   for i in range(12):box(-.33+i*.06,0,-.302,.025,.51,.019,"394f5a")
 else:
  box(0,-.28,.096,2.998,.56,.2,2)
  box(0,.042,.078,3,.084,.156,2)
  box(0,.279,.003,3,.39,.006,"0d151a")
  box(0,.584,.009,3,.22,.018,2)
  for x in [-1,0,1]:
   box(x,-.093,.209,.99,.32,.035,2)
   for j in [-1,1]:
    box(x+j*.484,.276,.021,.031,.392,.032,rim)
    box(x,.276+j*.175,.021,.96,.031,.032,rim)
    if not lod:
     for k in [-1,1]:box(x+j*.436,.276+k*.172,.04,.031,.031,.012,steel)
   for j in range(9 if lod else 21):
    box(x-.44+j*(.11 if lod else .044),.276,.021,.053 if lod else .023,.329,.031,"455260")
   box(x,.276,.019,.94,.032,.033,rim)
   box(x,.087,.103,.38,.01,.065,"dba627")
   if not lod:
    for k in range(-3,4):box(x+k*.048,.094,.103,.019,.008,.069,"202933",-.46)
 mesh=b.data.meshes.new(name);mesh.from_pydata(v,[],fs);mesh.update()
 for a in mats:mesh.materials.append(a)
 col=mesh.color_attributes.new(name="Tint",type="BYTE_COLOR",domain="CORNER");uv=mesh.uv_layers.new()
 for p in mesh.polygons:
  p.material_index=mi[p.index]
  for i in p.loop_indices:
   x,y,z=v[mesh.loops[i].vertex_index];uv.data[i].uv=((x if abs(p.normal.x)<.5 else y)/2.7,(z if abs(p.normal.z)<.5 else y)/2.7);col.data[i].color_srgb=cs[p.index]
 ob=b.data.objects.new(name+"_LOD"+str(lod),mesh);b.context.collection.objects.link(ob);ob.select_set(True);b.context.view_layer.objects.active=ob
 if not lod:
  mod=ob.modifiers.new("Edge breaks","BEVEL");mod.width=.004;mod.segments=1;mod.harden_normals=True
  b.ops.object.modifier_apply(modifier=mod.name)
 b.ops.export_scene.gltf(filepath=os.path.abspath(name+str(lod)+'.glb'),export_format='GLB',export_yup=True)
