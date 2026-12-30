"""Original, brand-neutral reference assemblies. Run in Blender's background process.
See README.md for the optional media authoring workflow. Nothing here runs on web requests.
"""
import bpy
import bmesh
from math import pi, sin, cos, radians
from mathutils import Matrix, Quaternion, Vector
from pathlib import Path
from functools import lru_cache
import sys
import json
import struct

args = sys.argv[sys.argv.index("--")+1:]
slug, directory, action = args[:3]
out = Path(directory)/slug
out.mkdir(parents=True,exist_ok=True)
scene = bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
M = {}
components = {}

def material(key, hexcolor, metal=.4, rough=.34, glow=0):
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    bs = mat.node_tree.nodes.get("Principled BSDF")
    rgb = [int(hexcolor[i:i+2],16)/255 for i in (0,2,4)]
    color = tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in rgb)+(1,)
    bs.inputs["Base Color"].default_value = color
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    if glow:
        bs.inputs["Emission Color"].default_value = color
        bs.inputs["Emission Strength"].default_value = glow
    M[key] = mat

material("steel","a5b6bd",.7,.32)
material("alloy","617282",.74)
material("case","364452",.48)
material("frame","202b36",.44,.34)
material("recess","0c141c",.2,.44)
material("rubber","1a2027",.02,.57)
material("ceramic","d8e4e2",.08,.32)
material("tin","d6dadd",.8,.25)
material("copper","d27742",.82,.3)
material("brass","dfa449",.81,.29)
material("control","0c3044",.28,.19)
material("supply","148cb4",.33,.34)
material("return","cf5332",.31)
material("accent","39bdd4",.38,.27)
material("green","104942",.14)
material("signal","50f9c6",.08,.23,2)
material("warning","ffb834",.11,.29,.75)
material("light","ace9ff",.12,.24,1)
material("guard","dec355",.3,.42)

X,Y,Z = Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))
def R(axis, angle):
    return Matrix.Rotation(radians(angle),3,axis)

@lru_cache(None)
def block(a,b,c,q):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.scale(bm,vec=(a,b,c),verts=bm.verts[:])
    if q>0:
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(q,min(a,b,c)*.35),segments=2,affect='EDGES',profile=.5)
    bm.verts.index_update()
    data = ([v.co.copy() for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    return data

def add(part, color, pivot, transform=None):
    vertices,faces = components.setdefault(color,([],[]))
    offset = len(vertices)
    pts,loops = part
    pos = Vector(pivot)
    if transform is not None:
        vertices.extend((transform @ v)+pos for v in pts)
    else:
        vertices.extend(v+pos for v in pts)
    faces.extend(tuple(i+offset for i in loop) for loop in loops)

def box(x,y,z,w,d,h,c='case',b=.008,rot=None):
    add(block(w,d,h,b), c,(x,y,z),rot)

@lru_cache(None)
def drum(r,h,n):
    vs = [Vector((r*cos(i*2*pi/n),r*sin(i*2*pi/n),j*h/2)) for j in (-1,1) for i in range(n)]
    fs = [[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)]
    fs += [list(reversed(range(n))),list(range(n,2*n))]
    return vs,fs

def cyl(x,y,z,r,h,c='alloy',axis='Z',n=24):
    rot = {'X':R('Y',90),'Y':R('X',90),'Z':None}.get(axis) if isinstance(axis,str) else axis
    add(drum(r,h,n),c,(x,y,z),rot)

def rod(a,b,r,c='steel',n=16):
    a,b=Vector(a),Vector(b)
    cyl(*((a+b)/2),r,(b-a).length,c,(b-a).to_track_quat('Z','Y').to_matrix(),n)

def wire(points,r,c='rubber',rounding=.045,n=12):
    pts=list(map(Vector,points))
    path=[pts[0]]
    for a,b,d in zip(pts,pts[1:],pts[2:]):
        l=min(rounding,(b-a).length*.42,(d-b).length*.42)
        u=b+(a-b).normalized()*l
        v=b+(d-b).normalized()*l
        for j in range(7):
            t=j/6
            path.append(u*(1-t)**2+b*(2*t*(1-t))+v*t*t)
    path.append(pts[-1])
    vs,fs=[],[]
    up=None
    for i,p in enumerate(path):
        tangent=(path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
        if up is None:up=tangent.orthogonal().normalized()
        side=tangent.cross(up).normalized()
        up=side.cross(tangent).normalized()
        for k in range(n):
            vs.append(p+(up*cos(k*2*pi/n)+side*sin(k*2*pi/n))*r)
            if i:
                j=(i-1)*n+k
                a=(i-1)*n+(k+1)%n
                fs.append((j,a,a+n,j+n))
    add((vs,fs),c,(0,0,0))

def ring(x,y,z,r,t,c='steel',axis='Y',major=36):
    pts=[];fs=[]
    for i in range(major):
        a=i*2*pi/major
        for j in range(6):
            b=j*pi/3
            pts.append(Vector(((r+t*cos(b))*cos(a),(r+t*cos(b))*sin(a),t*sin(b))))
            k=i*6+j;l=i*6+(j+1)%6
            fs.append((k,(k+6)%(6*major),(l+6)%(6*major),l))
    add((pts,fs),c,(x,y,z),{'X':R('Y',90),'Y':R('X',90),'Z':None}[axis])

def fan(x,y,z,r,axis='Y'):
    def local(dx,dy,dz):return Vector((x,y,z))+rot @ Vector((dx,dy,dz))
    rot=Matrix.Identity(3) if axis=='Y' else R('Z',-90)
    rod(local(0,-.005,0),local(0,.016,0),r,'recess',40)
    for j in range(9):
        a=2*pi*j/9
        box(*local(r*.55*sin(a),-.013,r*.55*cos(a)),r*.32,r*.11,r*.73,'alloy',.009,rot@R('Y',j*40+18)@R('Z',18))
    for k in (.33,.55,.76,.94):
        ring(*local(0,-.036,0),r*k,r*.018,'steel',axis,32)
    rod(local(0,-.03,0),local(0,.02,0),r*.25,'frame')
    for deg in (45,-45):
        box(*local(0,-.038,0),.009,.01,1.9*r,'case',0,rot@R('Y',deg))
    rod(local(0,-.05,0),local(0,-.038,0),r*.12,'tin')

def vent(x,y,z,w,h,count=12,side=False):
    rot=R('Z',90) if side else None
    for i in range(count):
        box(x,y,z+h*((i+.5)/count-.5),w,.009,.55*h/count,'recess',0,rot)

def controls(x,y,z,w=.25,h=.18):
    box(x,y,z,w,.042,h,'recess')
    box(x,y-.024,z,w*.88,.012,h*.79,'control')
    for i in range(5):
        box(x-w*.24,y-.032,z+(.24-.12*i)*h,w*(.23+.051*(i%3)),.004,h*.037,'light',0)
        box(x+w*(.04+.07*i),y-.032,z-.19*h+h*.035*i,.035*w,.003,h*(.18+.07*i),'accent',0)
    for i,c in enumerate(['signal','warning','supply']):
        cyl(x+w*(.12+i*.1),y-.035,z+.2*h,w*.019,.008,c,'Y',12)

def bolt(x,y,z,axis='Y',r=.009):
    cyl(x,y,z,r,.009,'steel',axis,8)
    cyl(x,y,z,r*.48,.012,'recess',axis,6)

def chassis(w=.8,d=1,h=2.02,panel=False):
    for x in (-w/2+.06,w/2-.06):
        for y in (-d/2+.068,d/2-.068):
            cyl(x,y,.036,.037,.072,'rubber')
            cyl(x,y,.076,.024,.032,'tin')
    box(0,0,.115,w,d,.085,'frame')
    box(0,0,h,w,d,.055,'case')
    for a in [-1,1]:
        for b in [-1,1]:
            box(a*(w/2-.027),b*(d/2-.03),h/2+.05,.054,.065,h-.11,'alloy',.004)
            for z in (.21,h-.075):
                bolt(a*(w/2-.027),b*(d/2+.005),z)
        if panel and a==-1:
            box(-w/2,0,h/2+.06,.015,d-.03,h-.18)
        for z in (.207,h-.075):
            box(a*(w/2-.021),0,z,.032,d-.075,.048,'frame')
    box(0,-d/2,h-.055,w-.105,.062,.064,'frame')
    box(-.05,-d/2-.034,h-.05,w*.59,.008,.009,'accent',0)
    for i in range(3):
        cyl(w*.27+i*.024,-d/2-.034,h-.052,.005,.009,'signal' if i!=1 else 'warning','Y',10)

def rack():
    chassis(.77,1.12,2.2,True)
    for i in range(11):
        z=.257+i*.165
        box(0,-.072,z,.63,.95,.153,'alloy')
        box(0,-.55,z,.63,.055,.146,'frame')
        for s in (-1,1):
            box(.292*s,-.59,z,.028,.055,.102,'tin',.005)
            box(.292*s,-.606,z,.018,.026,.063,'frame',.004)
        for col in range(8):
            x=col*.064-.224
            box(x,-.584,z,.057,.022,.112,'recess',.002)
            box(x,-.6,z,.042,.013,.085,'case',.002)
            box(x,-.61,z-.025,.036,.008,.01,'alloy',0)
            cyl(x,-.612,z+.029,.0029,.008,'signal' if (col+i)%3 else 'accent','Y',8)
        for y in [-.32,-.05,.22]:
            box(.319,y,z,.012,.19,.101,'case')
            vent(.327,y,z,.151,.081,4,True)
        for a in (-1,1):
            wire([(.19*a,.392,z),(.19*a,.499,z),(.294*a,.499,z+.046),(.294*a,.42,z+.046)],.011,'supply' if a<0 else 'return')
    for a in (-1,1):
        cyl(a*.292,.43,1.07,.026,1.77,'copper')
        for i in range(11):cyl(a*.292,.43,.3+i*.165,.033,.044,'steel')
    box(0,-.14,2.025,.63,.81,.125,'case')
    vent(0,-.55,2.025,.52,.09,5)
    for k in range(12):box(-.252+.046*k,0,2.232,.02,.66,.01,'frame',0)

def optics():
    # Pluggable transceiver: heat sink, dual ferrules, cage and exposed PCB.
    box(0,0,.12,2.65,.72,.15,'alloy')
    box(0,-.347,.243,2.61,.036,.194,'steel')
    box(0,.347,.243,2.61,.036,.194,'steel')
    box(.17,0,.208,2.71,.644,.034,'green')
    for y in [-.145,.145]:
        box(-1.158,y,.263,.51,.267,.345,'tin')
        box(-1.418,y,.266,.03,.226,.28,'recess')
        box(-1.442,y,.26,.029,.152,.196,'supply')
        cyl(-1.467,y,.26,.053,.052,'recess','X')
        cyl(-1.49,y,.26,.025,.02,'ceramic','X')
    for i in range(22):
        box(1.411,-.295+.028*i,.23,.217,.016,.008,'brass',0)
    for i,x in enumerate([-.674,-.175,.34,.86]):
        box(x,0,.259,.38,.388,.06,'frame')
        box(x,0,.295,.3,.285,.036,'tin')
        for j in range(9):
            box(x-.167+j*.042,-.245,.244,.017,.066,.033,'ceramic',0)
    for j in range(4):
        y=-.21+j*.14
        wire([(-.95,y,.31),(-.83,y,.37),(-.5,y,.37),(-.3,y,.29)],.009,'brass',.12)
    # The top cover is separated vertically to display the thermal path.
    box(-.078,0,.605,2.36,.71,.066,'steel')
    for i in range(14):
        box(-.072,-.292+i*.045,.74,2.062,.023,.228,'tin',.003)
    for x in (-1.22,1.03):
        for y in (-.295,.295):
            bolt(x,y,.644,'Z',.026)
    wire([(-.73,-.376,.245),(-1.79,-.376,.245),(-1.79,.376,.245),(-.73,.376,.245)],.04,'accent',.19)
    for k in range(12):box(-.76+.155*k,-.368,.269,.114,.02,.021,'recess',.002)

def cooling():
    chassis(1.08,1.07,2.13)
    for n in range(19):
        box(-.219,-.34+n*.035,1.205,.422,.019,1.148,'tin' if n%2 else 'alloy',.005)
    for z in [.735,1.664]:
        for x in [-.404,-.034]:
            cyl(x,-.031,z,.018,.847,'steel','Y')
            bolt(x,-.456,z,'Y',.029)
    for i,c in enumerate(['supply','return']):
        x=.138+.222*i
        cyl(x,.385,1.0,.059,1.62,'steel')
        cyl(x,.385,1.09,.065,.11,c)
        wire([(x,.385,1.76),(x,.385,2.245),(x,.62,2.245)],.063,'steel',.16)
        for z in (.64,1.48,1.86):
            cyl(x,.385,z,.096,.045,'alloy')
            cyl(x,.385,z+.026,.094,.015,c)
        for j,z in enumerate([.813,1.32]):
            wire([(x,.392,z),(x,-.443,z),(-.099-.224*i,-.443,z),(-.099-.224*i,-.311,z)],.052,'steel',.135)
            cyl(x,-.256,z,.064,.11,c,'Y')
        cyl(x,-.111,.445,.093,.534,'supply','Y')
        cyl(x,-.37,.445,.098,.122,'alloy','Y')
        for k in range(10):
            a=k*pi/5
            box(x+.089*sin(a),-.117,.445+.089*cos(a),.012,.392,.021,'frame',.001,R('Y',k*36))
        cyl(x,-.453,.445,.051,.054,'brass','Y')
        wire([(x,-.111,.45),(x,.38,.45),(x,.38,.31)],.056,'tin')
        cyl(x,-.421,1.524,.062,.036,'frame','Y')
        cyl(x,-.443,1.524,.05,.014,'ceramic','Y')
        box(x,-.453,1.53,.011,.008,.058,'return',0,R('Y',37))
    box(0,-.518,1.884,.98,.065,.234,'case')
    controls(-.25,-.56,1.882,.32,.188)
    vent(.207,-.565,1.884,.35,.145,10)
    for k in range(3):
        box(-.28+k*.268,.497,1.203,.241,.056,1.24,'frame')
        for j in range(8):cyl(-.28+.268*k,.534,.761+j*.128,.037,.03,'brass','Y')

def power():
    chassis(1.06,.94,2.085,True)
    for i in range(5):
        z=.32+i*.293
        box(0,-.084,z,.908,.752,.27,'alloy')
        box(0,-.46,z,.927,.065,.259,'frame')
        for x in [-.294,0,.294]:fan(x,-.5,z,.101)
        for x in [-.428,.428]:
            box(x,-.52,z,.027,.07,.164,'tin')
        for col in range(6):box(.458,-.349+.092*col,z,.016,.049,.165,'frame')
    for i,c in enumerate(['return','supply','guard']):
        x=(i-1)*.203
        box(x,.347,1.018,.076,.039,1.658,'copper')
        for j in range(5):
            z=.32+j*.293
            box(x,.319,z,.106,.081,.092,c)
            bolt(x,.371,z,'Y',.018)
    box(0,-.204,1.777,.927,.514,.284,'frame')
    controls(.124,-.46,1.815,.31,.184)
    vent(-.27,-.465,1.815,.25,.207,9)
    for x in [.352,.394]:
        cyl(x,-.475,1.826,.014,.035,'signal' if x>.36 else 'warning','Y')
    for j in range(19):box(-.408+.045*j,-.042,2.116,.022,.65,.015,'recess',0)

registry = {'compute_rack':rack, 'network_optics':optics, 'liquid_cooling':cooling, 'power_800v_ups':power}
exec(compile((Path(__file__).with_name('systems.py')).read_bytes(),'systems.py','exec'))
registry[slug]()
exec(compile((Path(__file__).with_name("render.py")).read_bytes(),"render.py","exec"))
