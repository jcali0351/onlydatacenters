// One loader per Three.js context. Instances share immutable meshes and albedo maps.
// Mixer actions and morph weights are always private to the person being animated.
import {factory} from "./loader.js";

export function company(THREE, url) {
  const {GLTFLoader,clone,RGBELoader}=factory(THREE);
  const loader=new GLTFLoader(),models=new Map();
  const publicRoles=new Set(["activist","neighbor","organizer","chair","planner","councilor"]);
  const smooth=THREE.MathUtils.smoothstep;
  // Project the lettering in rest coordinates so it stays on the cardboard
  // through posture changes, without a floating panel or extra draw calls.
  const posters=new Map();
  function placard(base,id,seed){
    const chants=id==="activist"?[["NO","AI"],["WATER FOR","HOMES"],["PEOPLE","OVER AI"]]:[["STOP THE","DATA CENTER"],["NO SERVER","FARMS"],["NO AI","CAMPUS"]];
    const lines=chants[Math.floor(seed/3)%chants.length],variant=Math.floor(seed/3)%4,key=id+lines[0]+variant;
    if(posters.has(key))return posters.get(key);
    const material=base.clone();
    const art=document.createElement("canvas");art.width=512;art.height=320;
    const pen=art.getContext("2d"),water=id==="activist";
    pen.textAlign="center";pen.textBaseline="middle";pen.font="900 138px Arial";
    pen.fillStyle=water?"#116075":"#222025";
    pen.fillText(lines[0],256,92,487);
    pen.fillStyle=water?"#153955":"#952924";
    pen.fillText(lines[1],256,237,492);
    const ink=new THREE.CanvasTexture(art);ink.colorSpace=THREE.SRGBColorSpace;
    material.customProgramCacheKey=()=>"picket-"+key;
    material.onBeforeCompile=shader=>{
      shader.uniforms.ink={value:ink};
      shader.uniforms.coat={value:new THREE.Color([0xffffff,0x3c536e,0x7c3439,0x496346][variant])};
      shader.vertexShader="varying vec3 signLocal;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nsignLocal=position;");
      shader.fragmentShader="varying vec3 signLocal;uniform sampler2D ink;uniform vec3 coat;\n"+shader.fragmentShader.replace("#include <map_fragment>",
        "#include <map_fragment>\n vec2 st=(signLocal.xy-vec2(0.0,"+(water?"1.046":"1.15")+"))/vec2(.43,.256)+.5;"+
        (variant?"if(signLocal.y>.73&&signLocal.y<1.36&&signLocal.z<.159){float cloth=dot(diffuseColor.rgb,vec3(.21,.72,.07));diffuseColor.rgb=mix(diffuseColor.rgb,cloth*(coat*4.7+.17),.79);}":"")+
        "if(signLocal.z>.16&&all(greaterThanEqual(st,vec2(0.)))&&all(lessThanEqual(st,vec2(1.)))){vec4 p=texture2D(ink,st);diffuseColor.rgb=mix(diffuseColor.rgb,p.rgb,p.a);}");
    };
    posters.set(key,material);return material;
  }
  function posture(mesh){
    const g=mesh.geometry,a=g.getAttribute("position");
    g.computeBoundingBox();
    const h=g.boundingBox.max.y;
    const shift=[],turn=[],lift=[];
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      const w=smooth(y/h,.29,.56);
      shift.push(.034*(y-.36*h)*w,.001*w,.006*w);
      const t=.14*smooth(y/h,.78,.89);
      turn.push(z*t,-z*t*.35,-x*t+(y-.81*h)*t*.35);
      const hand=smooth(z,.07,.184)*smooth(y,.68,.87)*(1-smooth(y,1.29,1.49));
      lift.push(.008*hand,.044*hand,.017*hand);
    }
    g.morphTargetsRelative=true;
    g.morphAttributes.position=[shift,turn,lift].map(list=>new THREE.Float32BufferAttribute(list,3));
    mesh.updateMorphTargets();
  }
  function source(id){
    if(!models.has(id)){
      const load=loader.loadAsync(url(id)).then(g=>{
        g.scene.traverse(o=>{
          if(!o.isMesh)return;
          o.castShadow=true;o.receiveShadow=true;o.userData.castAsset=true;
          if(o.material.map)o.material.map.anisotropy=4;
          if(publicRoles.has(id))posture(o);
          if(id==="stalker"){
            // Two diagonal pairs. Taper movement through the upper struts so
            // the shoulders and the inspection arms remain fixed to the hull.
            const g=o.geometry,a=g.getAttribute("position"),stride=[],left=[],right=[];
            for(let j=0;j<a.count;j++){
              const x=a.getX(j),y=a.getY(j),z=a.getZ(j);
              const pair=x*(z+.09)>0?1:-1;
              const w=(1-smooth(y,.08,.74))*smooth(Math.abs(x),.13,.29);
              stride.push(0,0,w*pair*.186);
              left.push(0,pair>0?w*.115:0,0);right.push(0,pair<0?w*.115:0,0);
            }
            g.morphTargetsRelative=true;
            g.morphAttributes.position=[stride,left,right].map(list=>new THREE.Float32BufferAttribute(list,3));
            o.updateMorphTargets();
          }
          if(o.isSkinnedMesh)o.frustumCulled=false;
        });
        return g;
      }).catch(err=>{models.delete(id);throw err;});
      models.set(id,load);
    }
    return models.get(id);
  }
  const vecX=new THREE.Vector3(1,0,0);
  async function spawn(id,seed=0) {
    const src=await source(id),body=clone(src.scene);
    body.name='Crew / '+id;
    const skins=[],morphs=[],bones={};
    body.traverse(o=>{
      if(o.isSkinnedMesh)skins.push(o);
      if(o.isMesh&&(id==="activist"||id==="neighbor"))o.material=placard(o.material,id,seed);
      if(o.morphTargetInfluences)morphs.push(o);
      if(o.isBone)bones[o.name.replace(/^mixamorig_?/,'')]=o;
    });
    let mixer,walk,run;
    if(src.animations.length){
      mixer=new THREE.AnimationMixer(body);
      walk=mixer.clipAction(src.animations[0]).play();
      run=mixer.clipAction(src.animations[1]).play();
    }
    const head=bones.Head,spine=bones.Spine1,arm=bones.RightArm;
    const adjustments=[head,spine,arm].filter(Boolean).map(bone=>[bone,bone.quaternion.clone()]);
    let clock=0;
    function pose(t,speed=0,reach=0,look=0){
      const wave=t+seed*2.41;
      if(walk){
        const sprint=smooth(speed,1.95,3.9);
        const wd=walk.getClip().duration,rd=run.getClip().duration;
        const dt=Math.min(.1,Math.max(0,t-clock));clock=t;
        if(speed>.02){
          walk.time=(walk.time+dt*Math.max(.28,speed/1.51))%wd;
          run.time=(run.time+dt*speed/3.91)%rd;
        }else{
          // Near the double support position. Both feet stay planted at rest.
          walk.time=.021*wd;
        }
        walk.setEffectiveWeight(1-sprint);run.setEffectiveWeight(sprint);
        for(const [bone,q] of adjustments)bone.quaternion.copy(q);
        mixer.update(0);
        for(const [bone,q] of adjustments)q.copy(bone.quaternion);
        if(spine)spine.rotateX(.014*Math.sin(2.42*wave)+reach*.23);
        if(head){head.rotateY(.089*Math.sin(wave*1.17)*(speed<.02?1:.18));head.rotateX(look*.37-.043*Math.sin(wave*1.85));}
        if(arm&&reach)arm.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(vecX,-1.13*reach));
      }
      for(const mesh of morphs){
        if(id==="stalker"){
          const phase=wave*3.8;
          mesh.morphTargetInfluences[0]=Math.sin(phase);
          mesh.morphTargetInfluences[1]=Math.max(0,Math.cos(phase));
          mesh.morphTargetInfluences[2]=Math.max(0,-Math.cos(phase));
          continue;
        }
        mesh.morphTargetInfluences[0]=.73*Math.sin(wave*1.35);
        mesh.morphTargetInfluences[1]=.76*Math.sin(wave*1.81)+.18*Math.cos(wave*3.64);
        mesh.morphTargetInfluences[2]=id==="activist"||id==="neighbor"?Math.sin(wave*2.4)*.89:0;
      }
    }
    function dispose(){
      if(mixer){mixer.stopAllAction();mixer.uncacheRoot(body);}
      skins.forEach(s=>s.skeleton.dispose());
      body.removeFromParent();
    }
    pose(0);
    return {body,pose,dispose,bones};
  }
  return {spawn,sky:url=>new RGBELoader().loadAsync(url)};
}
