light(.8,.95);atmosphere(.026,'#3875a0');
const off='#0a1421',rack='#263e52',line='!#296693',blue='!#24bcff',green='!#33efbc';
box(black,0,3.82,-10,6,.08,39);
const lights=[];
for(let i=0;i<35;i++){
 const z=4-i*.88;
 for(let s of [-1,1]){
  let x=s*1.58;
  box('#091523',x,1.26,z,1.1,2.52,.873);
  box('#334863',s*1.002,1.25,z-.414,.1,2.50,.036);
  box(iron,s*1.01,2.52,z,.16,.18,.845);
  box(line,s*.91,2.52,z,.055,.027,.76);
  box('#112336',s*.972,.085,z,.14,.17,.83);
  box('#24425b',s*.985,2.32,z,.108,.19,.78);
  box(blue,s*.925,2.32,z-.29,.05,.035,.082);
  for(let h=0;h<16;h++){
   let y=.23+h*.127;
   box(h%3===0?'#1f394c':dark,s*1.014,y,z,.085,.115,.78);
   box(off,s*.97,y,z-.03,.038,.087,.56);
   for(let k=-3;k<=3;k++){
    box(iron,s*.946,y,z-.03+k*.079,.023,.073,.008)
   }
   for(let edge of [-1,1]){
    box('#52697a',s*.95,y,z+edge*.367,.069,.072,.021)
   }
   if(rand()<.7){
    let l=rand();let c=l<.054?amber:l<.28?green:l<.62?cyan:line;
    box(c,s*.936,y+.013,z+.297,.022,.021,.034);
    if(i<13){
      box(iron,s*.939,y-.002,z+.216,.017,.065,.049);
      box(off,s*.926,y-.002,z+.216,.009,.041,.031);
      for(let v=-2;v<=2;v++)box('#2d4450',s*.945,y+v*.014,z-.08,.009,.004,.458);
    }
    if(rand()<.5)box(line,s*.935,y-.022,z+.297,.022,.013,.032);
   }
  }
  for(let k=-2;k<=2;k++){
    box('#354d62',s*1.23,2.79,z+k*.136,.78,.056,.048)
  }
  if(i%3===0)rod(iron,[s*.72,2.76,z],[s*.72,3.81,z],.022);
  box('#537187',s*.79,2.74,z,.085,.14,.88);
  box(iron,s*.52,3.12,z,.124,.11,.88);
  box(white,s*.52,3.055,z,.092,.028,.847);
  box(blue,s*.92,.065,z,.044,.028,.83);
 }
 if(i%4===0){
  box(steel,0,3.4,z,3.7,.055,.086);
  let lamp=new T.PointLight(0x3bbaff,1.35,3.8);lamp.position.set(0,1.95,z);scene.add(lamp)
 }
}
for(let s of [-1,1]){
 for(let k=0;k<4;k++){
  const x=s*(.075+k*.081);
  rod(k===2?'#597a8e':iron,[x,3.28,4.4],[x,3.28,-26.4],.036)
 }
 for(let k=0;k<11;k++){
  const x=s*(.82+k*.067);
  rod(k===2?amber:k%4===0?'#21a2d7':'#22638f',[x,2.84,4.4],[x,2.84,-26.4],.027)
 }
}
for(let n=0;n<8;n++){
 let z=3-n*3.51;
 for(let s of [-1,1])for(let k=0;k<3;k++){
  const pts=[V(s*1.02,2.84,z),V(s*.86,2.82,z+.22+k*.06),V(s*.81,2.66,z+.31+k*.063),V(s*.82,2.38,z+.4+k*.068),V(s*.951,2.34,z+.49+k*.068)];
  let cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),21,.014,8,false),mat(k===2?'#eb9a39':'#329fc7'));scene.add(cable);
 }
}
box(dark,0,1.65,-26.5,4,3.3,.2);box(steel,0,1.34,-26.32,1.65,2.68,.11);box(cyan,0,2.7,-26.3,1.65,.04,.11);
for(let s of [-1,1])box(cyan,s*.82,1.34,-26.23,.033,2.68,.11);
build();
for(let m of [...scene.children]){
 if(m.isInstancedMesh){
  let r=m.clone();r.scale.y=-1;scene.add(r)
 }
}
const plane=new T.Mesh(new T.PlaneGeometry(5,33),new T.MeshStandardMaterial({color:'#43556a',metalness:.26,roughness:.58,transparent:true,opacity:.78}));
plane.rotation.x=-Math.PI/2;plane.position.z=-11;scene.add(plane);
const mark=(x,z,w,d,color)=>{
 const m=new T.Mesh(unit,mat(color));m.position.set(x,.002,z);m.scale.set(w,.005,d);scene.add(m)
};
for(let k=0;k<=42;k++)mark(0,4-k*.75,2,.008,black);
for(let x of [-.89,-.35,.35,.89])mark(x,-11,.009,31,black);
for(let x of [-.82,.82])mark(x,-11,.022,31,line);
for(let i=0;i<12;i++){
 let m=new T.PointLight(i%3===1?0x27ffcc:0x178cff,.37,1.2);m.position.set((i%2===1?1:-1)*.7,.93+i%3*.45,-7+i*.8);
 lights.push(m);scene.add(m)
}
camera.fov=59;camera.updateProjectionMatrix();
const update=t=>{
 camera.position.set(.155*sin(t),1.29+.115*cos(t),1.35*cos(t));camera.lookAt(-.32*sin(t),1.45,-11);
 lights.forEach((m,i)=>m.intensity=.08+.19*(1+sin(t*2-i*.75))*.5);
};
