light(2.9,1.4);atmosphere(.00285,'#4d7595');
box('#112333',0,-.7,0,1600,1,1600);
function hall(X,Z){
  box(black,X,.1,Z,112,.45,51);
  box('#687e94',X,6,Z,104,12,40);
  box('#263e57',X,11.1,Z,104.4,1.6,40.4);
  box('#6e8396',X,12.18,Z,104,.34,40);
  for(let sz of [-1,1]){
   box(steel,X,12.55,Z+sz*19.8,104,.68,.5);
   box(steel,X+sz*51.8,12.55,Z,.5,.68,40);
   for(let k=0;k<10;k++){
     const z=Z-18+k*4;
     box('#485872',X+52.06*sz,5.8,z,.2,11.5,.2)
     if(k%2===0)box(white,X+52.24*sz,9.4,z,.25,.36,.86)
   }
  }
  for(let j=-25;j<=25;j++)box('#576e83',X+j*2,12.4,Z,.095,.09,39);
  for(let j=-8;j<=8;j++){
   const x=X+j*6;
   box(iron,x,5.1,Z+20.04,.26,10.8,.19);
   box(black,x,7.7,Z+20.15,5,.96,.2);
   box(j%5===1?amber:cyan,x,7.7,Z+20.3,4.8,.19,.13);
   if(j%3===0){
    box(black,x,2.75,Z+20.1,3.7,5.5,.32);
    box(white,x,5.85,Z+20.45,2.4,.34,.28)
   }
  }
  for(let z of [-13,-5,5,13]){
   box(iron,X,12.73,Z+z+2.8,96,.56,.58);
   for(let j=-5;j<=5;j++){
    let x=X+j*8.5;
    box('#30465c',x+.6,12.47,Z+z+.7,7.9,.2,4.7);
    box(iron,x,13.5,Z+z,7.45,2.1,3.8);
    box('#a2b1bd',x,14.53,Z+z,7.45,.29,3.8);
    for(let i of [-1,1]){
     cyl('#445668',x+i*1.81,14.82,Z+z,1.56,.4);
     cyl(black,x+i*1.81,15.06,Z+z,1.32,.11);
     cyl(steel,x+i*1.81,15.15,Z+z,.38,.18)
    }
    for(let i=-3;i<=3;i++)box('#7d95ad',x+i,13.57,Z+z+1.95,.15,1.7,.12)
   }
  }
  for(let k=-6;k<=6;k++){
   let x=X+k*7.7;
   box(black,x+.6,0,Z+33,7.6,1,10);
   box('#5d7586',x,2.3,Z+32,5.5,4.6,9);box(iron,x,4.67,Z+33,4.6,.25,4);for(let l=-2;l<=2;l++)box(steel,x,4.92,Z+33+l*.74,4.4,.18,.18);box(amber,x+1.7,3.8,Z+36.63,.62,.26,.2);
   box(iron,x,2.3,Z+36.51,4.8,3.5,.1);
   for(let i of [-1,1])cyl(steel,x+i*1.3,5,Z+30,.67,2)
  }
}
for(let j=-1;j<=1;j++)for(let k=-2;k<=1;k++)hall(139*j,89*k);
for(let j=-2;j<=1;j++){
 const z=89*j+52;
 box('#293644',0,-.09,z,640,.1,12);
 for(let i=-30;i<=30;i++)box('#c8bfa5',i*9,0,z,4,.1,.17);
 for(let i=-8;i<=8;i++){
   let x=i*31;
   cyl(steel,x,3.35,z-7,.12,6.7);box(amber,x,6.8,z-6.8,.7,.36,1.5);
   for(let n=0;n<8;n++)place(ball,'#163a38',x+rand()*19,2,z+10+rand()*4,2,2+rand()*3,2)
 }
}
for(let j of [-1,1]){
 box('#273744',j*69.5,-.08,0,11,.13,540);
 for(let i=-28;i<28;i++)box('#beb9a8',j*69.5,.04,i*8,.17,.07,3.5)
}
for(let i=0;i<1900;i++){
 const x=rand()*1200-600,z=rand()*800-550;
 if(abs(x)<202&&z>-202&&z<146)continue;
 box(iron,x,0,z,5+rand()*15,4+rand()*19,5+rand()*10);
 box(rand()<.5?amber:cyan,x,3+rand()*5,z+5,rand()*4,.46,.6);
}
build();
let update=t=>{
 camera.position.set(87+16*sin(t),60+4*cos(t),95-11*cos(t));camera.lookAt(4,6,4)
};

renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const sun=scene.children.find(e=>e.isDirectionalLight);
sun.castShadow=true;sun.position.set(100,160,-120);
Object.assign(sun.shadow.camera,{left:-130,right:130,bottom:-100,top:100,near:10,far:480});
sun.shadow.mapSize.set(3072,3072);sun.shadow.normalBias=.11;
scene.children.forEach(e=>{if(e.isInstancedMesh)e.castShadow=e.receiveShadow=true});
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
