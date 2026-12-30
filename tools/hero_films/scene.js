const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1280/560,.1,3000);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1280,560);
const {PI,sin,cos,sqrt,abs}=Math, V=(...a)=>new T.Vector3(...a);
let seed=454;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const unit=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),ball=new T.SphereGeometry(1,8,5),obj=new T.Object3D();
const bins=new Map(),mats=new Map();
function place(g,c,x,y,z,w,h,d,rot=0){
  let key=g.uuid+c;
  if(!bins.has(key)) bins.set(key,{g,c,list:[]});
  obj.position.set(x,y,z);obj.scale.set(w,h,d);
  if(typeof rot==='number')obj.rotation.set(0,rot,0);else obj.quaternion.copy(rot);
  obj.updateMatrix();bins.get(key).list.push(obj.matrix.clone())
}
const box=(...a)=>place(unit,...a),cyl=(c,x,y,z,r,h)=>place(tube,c,x,y,z,r,h,r);
const blob=(c,x,y,z,r)=>place(ball,c,x,y,z,r,r,r);
function rod(c,a,b,r=.1){
 const from=V(...a),to=V(...b),mid=from.clone().lerp(to,.5),dir=to.clone().sub(from);
 place(tube,c,...mid.toArray(),r,dir.length(),r,new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()))
}
function mat(c){
 if(!mats.has(c))mats.set(c,c[0]==='!'?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.69,metalness:.18}));
 return mats.get(c)
}
function build(){
 for(let {g,c,list} of bins.values()){
   const m=new T.InstancedMesh(g,mat(c),list.length);
   list.forEach((v,i)=>m.setMatrixAt(i,v));scene.add(m)
 }
}
function light(sun=2.75,sky=1.55){
 const key=new T.DirectionalLight(0xffe2b1,sun);key.position.set(-90,120,-70);
 const rim=new T.DirectionalLight(0x77baff,.96);rim.position.set(80,40,40);
 scene.add(key,rim,new T.HemisphereLight(0xa4c8ff,0x213147,sky))
}
function atmosphere(density,sky='#5782a2'){
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,density);
}
const cyan='!#68e6fc',white='!#d4f5ff',amber='!#ffbf68',black='#0c1c2c',steel='#8495a9',iron='#34475c',dark='#172c3e';
