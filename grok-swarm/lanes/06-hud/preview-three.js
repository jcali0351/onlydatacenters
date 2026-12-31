(function(){
'use strict';
// Optional texture preview. The 2D HUD itself does not depend on three.js.
const here=document.currentScript.src;
const paths=[new URL('../../live/three.module.min.js',here)];
let loading=false;
const button=document.getElementById('tdhud-three-load');
button.addEventListener('click',async()=>{
 if(loading)return;loading=true;button.disabled=true;
 const note=document.getElementById('tdhud-three-note');
 try{
   const THREE=await import(paths[0].href);
   const host=document.getElementById('tdhud-three');
   const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
   const width=Math.min(host.clientWidth||320,640);
   renderer.setSize(width,320);
   renderer.domElement.setAttribute('role','img');
   renderer.domElement.setAttribute('aria-label','Total Demolition emblem rendered on a three-dimensional plate');
   renderer.domElement.style.maxWidth='100%';renderer.domElement.style.height='auto';
   host.appendChild(renderer.domElement);
   const scene=new THREE.Scene();
   const camera=new THREE.PerspectiveCamera(35,width/320,.1,20);camera.position.set(0,0,4.5);
   const texture=await new THREE.TextureLoader().loadAsync(new URL('assets/png/emblem-demolition.png',here).href);
   texture.colorSpace=THREE.SRGBColorSpace;
   const front=new THREE.MeshStandardMaterial({map:texture,transparent:false,roughness:.45,metalness:.15});
   const side=new THREE.MeshStandardMaterial({color:'#ffd065',roughness:.4,metalness:.4});
   const plate=new THREE.Mesh(new THREE.BoxGeometry(2,2,.18),[side,side,side,side,front,front]);
   plate.rotation.set(-.12,-.35,0);scene.add(plate);
   scene.add(new THREE.HemisphereLight('#ffffff','#071729',2));
   const light=new THREE.DirectionalLight('#ffffff',2);light.position.set(2,3,4);scene.add(light);
   renderer.render(scene,camera);
   note.textContent='Emblem PNG applied to an original plate. Static render; no animation loop.';
   button.hidden=true;
 }catch(err){
   note.textContent='The optional 3D texture preview is unavailable at this location. The SVG and PNG assets and the 2D HUD still work.';
   loading=false;button.disabled=false;
 }
});
})();
