// node surfaces.test.mjs : the material layers' promises to the rest of the game, without a browser or a graphics card
import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {fileURLToPath} from "node:url";
import * as THREE from "../../../vendor/three.module.min.js";
import {createSurfaces,patchChunk,patchGround,patchFitting,roofKind,LAYERS,SIZES,SURF_VERSION,CHUNK_ANCHORS,GROUND_ANCHORS,FITTING_ANCHORS} from "../surfaces.js";
import {TIERS} from "../look.js";let n=0;const ok=t=>{n++;console.log("ok",t)};
const here=p=>fileURLToPath(new URL(p,import.meta.url)),game=readFileSync(here("../rampage.js"),"utf8"),count=(t,s)=>t.split(s).length-1;
const STD=THREE.ShaderLib.standard,include=s=>s.startsWith("#include <");

// ---- the layer table
{assert(/^MAT-\d+$/.test(SURF_VERSION));assert(LAYERS.length>=11&&LAYERS.length<=256);assert.equal(new Set(LAYERS.map(l=>l.key)).size,LAYERS.length);
  for(const l of LAYERS){assert(/^[a-z]+$/.test(l.key));assert(l.tile.length===2&&l.tile.every(v=>v>.2&&v<20),l.key+" repeat in metres");assert(l.mean.length===3&&l.mean.every(v=>v>0&&v<1),l.key+" mean colour");
    assert(l.rough>0&&l.rough<=1);assert(l.tint>=0&&l.tint<=1);assert(l.metal>=0&&l.metal<=1);assert(/^[0-9a-f]{8}$/.test(l.v),l.key+" version")}
  for(const k of["asphalt","concrete","brick","slate","metal","plaster","lawn","turf","soil","siding"])assert(LAYERS.some(l=>l.key===k),k+" is used by a shader and must exist");
  assert.deepEqual(Object.keys(SIZES).sort(),Object.keys(TIERS).sort(),"one size for every quality tier");assert.equal(SIZES.low,0,"Low loads no layers");
  for(const v of Object.values(SIZES))assert(v===0||(v>=256&&v<=1024&&(v&(v-1))===0));assert(SIZES.medium<=SIZES.high&&SIZES.high<=SIZES.ultra);
  ok(`${LAYERS.length} layers, a size for each of the ${Object.keys(SIZES).length} tiers, none on Low`)}

// ---- roofs
{for(const k of[0,1,2,4,5,6,7])for(const[rx,rz]of[[0,0],[.4,0],[0,-.4]])assert.equal(roofKind(k,rx,rz),k,"only shingle carries a fall line");
  assert.equal(roofKind(3,0,.5),3);assert.equal(roofKind(3,0,-.5),3.1);assert.equal(roofKind(3,-.5,0),3.2);assert.equal(roofKind(3,.5,0),3.3);assert.equal(roofKind(3,0,0),3.4);assert.equal(roofKind(3),3.4);
  for(const[rx,rz]of[[0,.5],[0,-.5],[-.5,0],[.5,0],[0,0]]){const v=roofKind(3,rx,rz);assert(v>2.5&&v<3.5,"still shingle to every test the shader makes")}
  assert(game.includes("roofKind(c.kind,c.rx,c.rz)"),"the game packs each roof piece's fall line");
  ok("a roof piece keeps its kind and carries which way it falls")}

// ---- the game still has every line the patches hold on to
{for(const[name,A]of[["chunk",CHUNK_ANCHORS],["ground",GROUND_ANCHORS],["fitting",FITTING_ANCHORS]])for(const[k,a]of Object.entries(A)){
    if(include(a))assert(count(STD.fragmentShader,a)===1||count(STD.vertexShader,a)===1,`${name}.${k}: three r${THREE.REVISION} no longer has ${a}`);
    else assert(count(game,a)>=1,`${name}.${k}: rampage.js no longer contains "${a}"; the patch would be skipped and the old look kept`)}
  for(const a of[CHUNK_ANCHORS.vertex,CHUNK_ANCHORS.formulas,CHUNK_ANCHORS.after,CHUNK_ANCHORS.rough,CHUNK_ANCHORS.metal,GROUND_ANCHORS.grit,FITTING_ANCHORS.vertex])assert.equal(count(game,a),1,`"${a.slice(0,40)}" must be in the game once`);
  for(const call of["surf.later(on)","surf.chunk(s)","surf.ground(s,200,gc.width/200)","surf.fitting(shader)","surf.attach(mat,matBits)","surf.attach(ground.material)","surf.load()",'surf.frame(cam.position,!run&&!paused&&!$("menu").hidden)',"surf.plan(lawn,7,512/7)","surf.plan(tile,M,k)","surf.onChange(","enabled:ENHANCED","surf.enable(box.checked)","enh.rewarm()","enh.open()"])assert(game.includes(call),"the game no longer calls "+call);
  assert(game.indexOf(CHUNK_ANCHORS.formulas)<game.indexOf(CHUNK_ANCHORS.after),"the chunk patch wraps everything from the first line to the second, so they must stay in this order");
  assert(game.indexOf("createLook(")<game.indexOf("createSurfaces(")&&game.indexOf("createSurfaces(")<game.indexOf("surf.chunk(s)"));
  assert(readFileSync(here("../../midnight/studio.py"),"utf8").includes('"surfaces.js"'),"the publisher ships surfaces.js");
  ok("every shader line the patches hold on to is still in the game and in three, and the game still calls each hook")}

// ---- a patched shader with the layers off is the shader it was
// Stand-ins: three's own standard shader with the game's lines put where the game puts them.
const put=(t,after,lines)=>{assert.equal(count(t,after),1);return t.replace(after,after+"\n"+lines.join("\n"))};
const off=t=>{const out=[],st=[];for(const line of t.split("\n")){const s=line.trim();
    if(/^#if/.test(s)){const ours=/^#ifdef\s+SURFACES\b/.test(s);st.push({ours,keep:!ours});if(ours)continue}
    else if(/^#else\b/.test(s)&&st.length&&st[st.length-1].ours){st[st.length-1].keep=true;continue}
    else if(/^#endif\b/.test(s)&&st.length){if(st.pop().ours)continue}
    if(st.every(b=>!b.ours||b.keep))out.push(s)}assert.equal(st.length,0,"unbalanced #if");return out.filter(Boolean)};
const within=(was,now,what)=>{let i=0;const lines=was.split("\n").map(s=>s.trim()).filter(Boolean);for(const l of now)if(l===lines[i])i++;assert.equal(i,lines.length,`${what}: with the layers off, "${lines[i]}" is gone or out of place`)};
{const cv=put(STD.vertexShader,"#include <begin_vertex>",[CHUNK_ANCHORS.vertex]);
  let cf=put(STD.fragmentShader,"#include <map_fragment>",[CHUNK_ANCHORS.formulas,"/* the game's own patterns */",CHUNK_ANCHORS.after]);cf=put(cf,"#include <roughnessmap_fragment>",[CHUNK_ANCHORS.rough]);cf=put(cf,"#include <metalnessmap_fragment>",[CHUNK_ANCHORS.metal]);
  const c=patchChunk(cv,cf);assert(c,"the chunk patch applies");within(cv,off(c.vertex),"chunk vertex");within(cf,off(c.fragment),"chunk fragment");
  assert(c.fragment.includes("sampler2DArray")&&count(c.fragment,"#ifdef SURFACES")>=5);assert.equal(patchChunk(cv,cf.replace(CHUNK_ANCHORS.formulas,"")),null,"a changed shader is left alone");
  assert.equal(patchChunk(cv,cf,LAYERS.filter(l=>l.key!=="brick")),null,"a missing layer leaves the shader alone");
  const gv=put(STD.vertexShader,"#include <begin_vertex>",[GROUND_ANCHORS.vertex]),gf=put(STD.fragmentShader,"#include <map_fragment>",[GROUND_ANCHORS.grit]);
  const g=patchGround(gv,gf);assert(g,"the town ground patch applies");within(gv,off(g.vertex),"ground vertex");within(gf,off(g.fragment),"ground fragment");
  const p=patchGround(STD.vertexShader,STD.fragmentShader);assert(p,"a plain ground material can be patched too");within(STD.vertexShader,off(p.vertex),"plain ground vertex");within(STD.fragmentShader,off(p.fragment),"plain ground fragment");
  assert.equal(patchGround(p.vertex,p.fragment),null,"never patched twice");assert.equal(patchGround(gv,gf.replace(GROUND_ANCHORS.emissive,"")),null);
  const fv=put(STD.vertexShader,"#include <begin_vertex>",[FITTING_ANCHORS.vertex]),ff=FITTING_ANCHORS.pars+"\n"+STD.fragmentShader;
  const f=patchFitting(fv,ff);assert(f,"the fittings patch applies");within(fv,off(f.vertex),"fitting vertex");within(ff,off(f.fragment),"fitting fragment");assert.equal(patchFitting(STD.vertexShader,ff),null);
  for(const s of[c,g,p,f])for(const t of[s.vertex,s.fragment]){assert.equal(count(t,"#ifdef SURFACES")+count(t,"#if ")+count(t,"#ifdef ")+count(t,"#ifndef ")-count(t,"#ifdef SURFACES"),count(t,"#endif"),"every #if is closed")}
  // Rain and night are built in only on request: the shader the game builds by default has no lamp loop and no rain in it.
  const pick=(t,defs)=>{const out=[],st=[];for(const line of t.split("\n")){const s=line.trim(),m=/^#ifdef\s+(SURFACES|SURF_MOOD)\b/.exec(s);
      if(m){st.push({ours:true,keep:defs.includes(m[1])});continue}
      if(/^#if/.test(s))st.push({ours:false,keep:true});
      else if(/^#else\b/.test(s)&&st.length&&st[st.length-1].ours){st[st.length-1].keep=!st[st.length-1].keep;continue}
      else if(/^#endif\b/.test(s)&&st.length){if(st.pop().ours)continue}
      if(st.every(b=>b.keep))out.push(s)}assert.equal(st.length,0);return out.join("\n")};
  for(const[name,s]of[["chunk",c],["town ground",g],["plain ground",p],["fitting",f]]){const day=pick(s.fragment,["SURFACES"]),mood=pick(s.fragment,["SURFACES","SURF_MOOD"]);
    assert(day.includes(name==="fitting"?"surfWindow(":"sampler2DArray"),name+" keeps its day look");assert(!/surfLamps|uLamp|uSurf\.y/.test(day),name+": the default shader holds no lamp loop and no rain");
    if(name!=="fitting"){assert.equal(count(mood,"vec3 surfLamps("),1,name+": the lamps are built in once asked for");assert(count(mood,"surfLamps(")>=2&&/uSurf\.y/.test(mood),name+": lamp light and rain are there on request")}
    assert.equal(pick(s.fragment,["SURF_MOOD"]),pick(s.fragment,[]),name+": the mood switch does nothing while the layers are off");assert.equal(pick(s.vertex,["SURFACES","SURF_MOOD"]),pick(s.vertex,["SURFACES"]))}
  ok("with the layers off (Low tier, or a failed load) each patched shader keeps every original line in order; a changed shader is left alone; rain and night code is built in only on request")}

// ---- loading, packing and switching, with a stand-in browser
const SIZE=4,asked=[],signals=[];let fail=null,hang=null,release=null,decoded=0,readBack=0;
const answer=u=>({ok:u!==fail,status:u===fail?404:200,blob:async()=>({size:1000,u})});
// hang: one file that does not arrive until release() is called, or fails when its fetch is told to stop
globalThis.fetch=(u,o)=>{asked.push(u);signals.push(o?.signal);if(u!==hang)return Promise.resolve(answer(u));
  return new Promise((res,rej)=>{release=()=>res(answer(u));o?.signal?.addEventListener("abort",()=>rej(new Error("stopped")))})};
globalThis.createImageBitmap=async b=>{decoded++;return{u:b.u,close(){}}};
const turns=async(k=40)=>{for(let i=0;i<k;i++)await new Promise(r=>setTimeout(r,0))}; // time for the stand-in network to answer
// Each stand-in picture holds its layer number in red, its kind (c 1, n 2, h 3) in green and its row in blue.
globalThis.document={createElement:()=>{let img=null;return{width:0,height:0,getContext:()=>({clearRect(){},drawImage(i){img=i},getImageData(x,y,w,h){readBack++;const m=/surf-([a-z]+)-([cnh])\.jpg/.exec(img.u),d=new Uint8ClampedArray(w*h*4);
    for(let r=0;r<h;r++)for(let q=0;q<w;q++){const o=(r*w+q)*4;d[o]=LAYERS.findIndex(l=>l.key===m[1])*10;d[o+1]="cnh".indexOf(m[2])+1;d[o+2]=r;d[o+3]=255}return{data:d}}})}}};
{const warned=[],tier={tier:"high",onChange(f){this.changed=f}},mat={defines:{KEEP:1},needsUpdate:false},seen=[];
  const surf=createSurfaces({THREE,renderer:{capabilities:{getMaxAnisotropy:()=>16}},gfx:tier,warn:m=>warned.push(m),enabled:true});surf.attach(mat);surf.onChange(on=>seen.push(on));
  assert.deepEqual(surf.info(),{version:SURF_VERSION,layers:LAYERS.length,size:0,enabled:true,wanted:true,loading:false,waiting:false,progress:0,ready:false,on:false,settled:false,later:false,failed:null,patched:0,downloadMB:0,loadMs:0,textureMB:0,wet:0,night:0,mood:false});assert(!surf.on);
  assert.equal(await surf.load(SIZE),true);
  assert.deepEqual(asked.slice().sort(),LAYERS.flatMap(l=>["c","h","n"].map(s=>`cast/surf-${l.key}-${s}.jpg?v=${l.v}`)).sort(),"three files for each layer, each with its version so a changed file is fetched again");
  const C=surf.uniforms.uSC.value,N=surf.uniforms.uSN.value;assert(C.isDataArrayTexture&&N.isDataArrayTexture);assert.deepEqual([C.image.width,C.image.height,C.image.depth],[SIZE,SIZE,LAYERS.length]);
  assert.equal(C.colorSpace,THREE.SRGBColorSpace);assert.equal(N.colorSpace,THREE.NoColorSpace);assert.equal(C.wrapS,THREE.RepeatWrapping);assert(C.generateMipmaps&&N.generateMipmaps);assert.equal(C.anisotropy,4);
  for(let i=0;i<LAYERS.length;i++)for(let y=0;y<SIZE;y++){const o=(i*SIZE*SIZE+y*SIZE)*4,row=SIZE-1-y;
    assert.deepEqual([...C.image.data.slice(o,o+4)],[i*10,1,row,i*10],"colour, with the height picture's red in alpha, rows turned");assert.deepEqual([...N.image.data.slice(o,o+4)],[i*10,2,row,255],"normal and roughness, rows turned")}
  assert("SURFACES"in mat.defines&&mat.defines.KEEP===1&&mat.needsUpdate,"attached materials are switched on, their own defines kept");assert.deepEqual(seen,[true]);assert(surf.on);
  const i=surf.info();assert.equal(i.ready,true);assert.equal(i.size,SIZE);assert(!i.loading&&!i.waiting&&i.progress===1);assert.equal(i.settled,false,"not settled until a frame has been drawn with them");
  surf.frame(null,true);surf.frame(null,true);assert.equal(surf.info().settled,true);assert.equal(i.downloadMB,+(LAYERS.length*3*1000/1048576).toFixed(2));assert.equal(i.textureMB,+(2*LAYERS.length*SIZE*SIZE*4*4/3/1048576).toFixed(1));
  const late={};surf.attach(late);assert("SURFACES"in late.defines,"a material attached later is switched on at once");
  // the player drops to Low: the layers go, the painted look comes back
  tier.tier="low";tier.changed();await 0;assert(!("SURFACES"in mat.defines)&&mat.defines.KEEP===1);assert.equal(surf.uniforms.uSC.value,null);assert.deepEqual(seen,[true,false]);assert.equal(surf.info().ready,false);
  // a file that will not load: warn once, keep the painted look
  fail=`cast/surf-${LAYERS[2].key}-n.jpg?v=${LAYERS[2].v}`;assert.equal(await surf.load(SIZE),false);assert.equal(warned.length,1);assert(/painted look/.test(warned[0]));assert(!("SURFACES"in mat.defines));assert(surf.info().failed.includes("404"));
  fail=null;assert.equal(await surf.load(SIZE),true);assert("SURFACES"in mat.defines);assert.equal(surf.info().failed,null);
  // rain asked for: its code is switched into the shaders once, stays through changes of weather, and goes with the layers
  assert(!("SURF_MOOD"in mat.defines)&&!surf.info().mood,"day and dry builds no rain or night code");mat.needsUpdate=false;surf.mood(1,0);assert("SURF_MOOD"in mat.defines&&mat.needsUpdate&&surf.info().mood);
  mat.needsUpdate=false;surf.mood(0,0);surf.mood(.5,0);assert("SURF_MOOD"in mat.defines&&!mat.needsUpdate,"built once, not again for each change of weather");
  const later={};surf.attach(later);assert("SURFACES"in later.defines&&"SURF_MOOD"in later.defines);
  tier.tier="low";tier.changed();await 0;assert(!("SURFACES"in mat.defines)&&!("SURF_MOOD"in mat.defines)&&mat.defines.KEEP===1);tier.tier="high";surf.mood(0,0);
  // what the real sizes cost on the graphics card: two stacks, four bytes a pixel, a third more for the smaller copies
  const mb=s=>2*LAYERS.length*s*s*4*4/3/1048576;assert(mb(SIZES.ultra)<130&&mb(SIZES.medium)<33,"texture memory stays inside the budget the report states");
  ok(`asked for, loads ${LAYERS.length*3} files into two stacks, turns rows, switches materials on, and falls back cleanly on Low and on a failed file`)}

// ---- the player has not asked: nothing is fetched on any tier, nothing is put on the card, and no material is touched
{asked.length=0;const tier={tier:"ultra",onChange(f){this.changed=f}},mat={defines:{KEEP:1},needsUpdate:false},seen=[],at=new THREE.Vector3();
  const lawn=new THREE.MeshStandardMaterial(),plain=new THREE.MeshStandardMaterial(),own=lawn.onBeforeCompile,v0=lawn.version;
  const surf=createSurfaces({THREE,renderer:{capabilities:{getMaxAnisotropy:()=>16}},gfx:tier,warn(){}});surf.attach(mat);surf.plan(lawn,7,512/7);surf.onChange(on=>seen.push(on));
  for(const t of["ultra","high","medium","low","high"]){tier.tier=t;tier.changed();assert.equal(await surf.load(),false);assert.equal(await surf.load(SIZE),false,"not even when a size is named");surf.frame(at,true);surf.frame(at,false);
    const i=surf.info();assert(!i.enabled&&!i.wanted&&!i.loading&&!i.waiting&&!i.ready&&!i.on&&!i.settled&&i.progress===0&&i.textureMB===0&&i.downloadMB===0,t+": nothing wanted, nothing loaded")}
  assert.deepEqual(asked,[],"no file is asked for on any tier");assert.equal(surf.uniforms.uSC.value,null);assert.equal(surf.uniforms.uSN.value,null);
  assert.deepEqual(mat.defines,{KEEP:1});assert.equal(mat.needsUpdate,false);assert.deepEqual(seen,[]);
  assert.equal(lawn.onBeforeCompile,own);assert.equal(lawn.customProgramCacheKey(),plain.customProgramCacheKey());assert.deepEqual(lawn.defines,plain.defines);assert.equal(lawn.version,v0,"outer ground is the plain material it was");
  surf.mood(1,0);assert.deepEqual(mat.defines,{KEEP:1},"rain asked for with the layers off changes no shader");surf.mood(0,0);
  assert.equal(createSurfaces({THREE,renderer:null}).info().enabled,false,"off unless the game passes the player's choice");
  // the game's own rule for that choice: off on every address and tier until the box is ticked (kept as 1) or the address asks
  const m=/\nconst ENHANCED=(\(q=>[^\n]+?\))\(location\.search\);/.exec(game);assert(m,"the game still works out the player's choice in one line");
  const chosen=(q,kept)=>Function("store","return "+m[1])({get:k=>(assert.equal(k,"enhanced"),kept)})(q);
  for(const q of["","?q=low","?q=medium","?q=high","?q=ultra","?calm","?calm&q=high#touch"]){assert.equal(chosen(q,0),false,q+": off for a new player");assert.equal(chosen(q,2),false,q+": off once unticked");assert.equal(chosen(q,1),true,q+": on once ticked")}
  assert.equal(chosen("?enhanced=1",0),true);assert.equal(chosen("?q=high&enhanced=1",2),true);assert.equal(chosen("?enhanced=0",1),false);assert.equal(chosen("?q=ultra&mood=night-wet",0),true,"a review address that asks for rain or night shows the layers");
  assert(game.includes('store.set("enhanced",box.checked?1:2)'),"the tick-box keeps the choice");
  ok("until the player ticks Enhanced visuals nothing is fetched or switched on any tier, and the game asks for them only then")}

// ---- layers never touch the graphics card or a shader while someone is in a game; outer ground is patched only while they show
{asked.length=0;const tier={tier:"medium",onChange(f){this.changed=f}},mat={defines:{}},seen=[],at=new THREE.Vector3(),IN_GAME=false,AT_MENU=true;
  const lawn=new THREE.MeshStandardMaterial(),plain=new THREE.MeshStandardMaterial(),own=lawn.onBeforeCompile,v0=lawn.version;
  const surf=createSurfaces({THREE,renderer:{capabilities:{getMaxAnisotropy:()=>16}},gfx:tier,warn(){},enabled:true});surf.attach(mat);surf.plan(lawn,7,512/7);surf.onChange(on=>seen.push(on));
  assert.equal(lawn.onBeforeCompile,own);assert.equal(lawn.customProgramCacheKey(),plain.customProgramCacheKey());assert.deepEqual(lawn.defines,plain.defines);assert.equal(lawn.version,v0,"until the layers show, outer ground is the plain material it was");
  surf.frame(at,IN_GAME);decoded=readBack=0;const first=surf.load(SIZE);await turns();let i=surf.info();assert(i.loading&&i.waiting&&i.progress===1&&!i.ready&&!i.on&&!surf.on,"here, and waiting");
  assert.equal(asked.length,LAYERS.length*3,"the files are fetched during a game");assert.equal(decoded+readBack,0,"and none is decoded or read back during it");
  assert.equal(surf.uniforms.uSC.value,null,"nothing is put on the card during a game");assert(!("SURFACES"in mat.defines));assert.deepEqual(seen,[]);
  surf.frame(at,IN_GAME);await turns();assert(!surf.on&&lawn.onBeforeCompile===own&&surf.uniforms.uSC.value===null&&decoded+readBack===0,"still in a game: still the painted look, and no shader is built");
  surf.frame(at,AT_MENU);assert.equal(await first,true);assert.equal(decoded,LAYERS.length*3);assert.equal(readBack,LAYERS.length*3);i=surf.info();assert(i.on&&i.ready&&!i.loading&&!i.waiting&&!i.settled&&surf.on);assert("SURFACES"in mat.defines&&"SURFACES"in lawn.defines);assert.deepEqual(seen,[true]);assert.equal(surf.uniforms.uSC.value.image.width,SIZE);
  surf.frame(at,AT_MENU);assert.equal(surf.info().settled,false,"the frame that builds the new shaders");surf.frame(at,AT_MENU);assert.equal(surf.info().settled,true,"one whole frame later the new shaders are built, and the game may start");
  assert.notEqual(lawn.onBeforeCompile,own);assert.equal(lawn.customProgramCacheKey(),"surf-plan");assert(lawn.version>v0);
  const s={vertexShader:STD.vertexShader,fragmentShader:STD.fragmentShader,uniforms:{}};lawn.onBeforeCompile(s);assert(s.fragmentShader.includes("sampler2DArray"));assert.equal(s.uniforms.uPlan.value.x,7);
  surf.frame(at,IN_GAME);assert(surf.on,"once on they stay on through play");
  const tile=new THREE.MeshStandardMaterial();surf.plan(tile,200,2);assert.equal(tile.customProgramCacheKey(),"surf-plan","ground planned later is patched at once");
  // a sharper set that arrives during a game waits too, and the set in use stays on the card until the menu
  const was=surf.uniforms.uSC.value;let gone=0;was.addEventListener("dispose",()=>gone++);const sharper=surf.load(SIZE*2);await turns();i=surf.info();assert(i.loading&&i.waiting&&i.on&&i.size===SIZE);assert.equal(surf.uniforms.uSC.value,was);assert.equal(gone,0);
  surf.frame(at,IN_GAME);await turns();assert.equal(surf.uniforms.uSC.value,was);surf.frame(at,AT_MENU);assert.equal(await sharper,true);i=surf.info();assert(i.size===SIZE*2&&!i.loading&&!i.settled&&i.on);assert.equal(surf.uniforms.uSC.value.image.width,SIZE*2);assert.equal(gone,1,"the old set is let go");assert.deepEqual(seen,[true],"no second switch");
  // asking for the size in use again forgets one that is on its way
  const p=surf.load(SIZE);assert(surf.info().loading);assert.equal(await surf.load(SIZE*2),true);assert(!surf.info().loading);assert.equal(await p,false);assert.equal(surf.info().size,SIZE*2);
  // unticked during a game: they stay until the menu, then go, and outer ground is plain again
  const v1=lawn.version;surf.frame(at,IN_GAME);assert.equal(await surf.enable(false),false);i=surf.info();assert(!i.enabled&&!i.wanted&&i.on&&surf.on,"still drawn until the game is over");
  surf.frame(at,IN_GAME);assert(surf.on);surf.frame(at,AT_MENU);assert(!surf.on&&!surf.info().ready);assert.equal(surf.uniforms.uSC.value,null);assert(!("SURFACES"in mat.defines));
  assert.equal(lawn.onBeforeCompile,own);assert.equal(lawn.customProgramCacheKey(),plain.customProgramCacheKey());assert.deepEqual(lawn.defines,plain.defines);assert(lawn.version>v1);assert.deepEqual(seen,[true,false]);
  // unticked and ticked again before the menu: nothing changes
  assert.equal(await surf.load(SIZE),false,"unticked: nothing is fetched");surf.frame(at,AT_MENU);const before=asked.length;
  // ticked at the menu: the game's tier decides the size, the files are fetched, and they come on at once
  assert.equal(await surf.enable(true),true);i=surf.info();assert(i.enabled&&i.on&&i.size===SIZES.medium&&!i.loading);assert.equal(asked.length-before,LAYERS.length*3);assert.deepEqual(seen,[true,false,true]);
  surf.frame(at,IN_GAME);assert.equal(await surf.enable(false),false);assert(surf.on);assert.equal(await surf.enable(true),true);surf.frame(at,AT_MENU);assert(surf.on,"unticked and ticked again during a game: they never left");assert.deepEqual(seen,[true,false,true]);
  // unticked while the files are still arriving: the fetch is dropped and nothing arrives
  tier.tier="low";tier.changed();await 0;assert(!surf.on);tier.tier="medium";hang=`cast/surf-${LAYERS[3].key}-c.jpg?v=${LAYERS[3].v}`;const from=asked.length,q=surf.load();await turns();
  i=surf.info();assert(i.loading&&!i.waiting&&i.progress>0&&i.progress<1);assert.equal(asked.length-from,12,"three layers are in and the fourth is on its way");const line=signals.at(-1);assert.equal(line.aborted,false);
  assert.equal(await surf.enable(false),false);assert.equal(line.aborted,true,"the fetch under way is told to stop");assert.equal(await q,false);await turns();hang=null;i=surf.info();assert(!i.loading&&!i.waiting&&!i.on&&!i.ready);assert.equal(asked.length-from,12,"and no further file is asked for");
  // Low while ticked: they go at once (that change of tier rebuilds every shader anyway)
  assert.equal(await surf.enable(true),true);assert(surf.on);surf.frame(at,IN_GAME);tier.tier="low";tier.changed();await 0;assert(!surf.on);assert.equal(surf.info().wanted,false);
  ok("layers wait for a moment nobody is in a game before they reach the card or a shader, and go the same way; outer ground is plain until they show, and again after")}

// ---- GAME-MATERIALS-002: play now with the standard look, layers later
{asked.length=0;decoded=readBack=0;const tier={tier:"medium",onChange(f){this.changed=f}},mat={defines:{}},seen=[],at=new THREE.Vector3(),IN_GAME=false,AT_MENU=true;
  const surf=createSurfaces({THREE,renderer:{capabilities:{getMaxAnisotropy:()=>16}},gfx:tier,warn(){},enabled:true});surf.attach(mat);surf.onChange(on=>seen.push(on));assert.equal(surf.info().later,false);
  // at the menu, part way through the download, the player chooses to play now
  hang=`cast/surf-${LAYERS[5].key}-c.jpg?v=${LAYERS[5].v}`;surf.frame(at,AT_MENU);const p=surf.load(SIZE);await turns();let i=surf.info();
  assert(i.loading&&!i.waiting&&i.progress>.4&&i.progress<.6);assert.equal(decoded,15,"at the menu each layer is packed as it arrives");
  assert.equal(surf.later(true),true);i=surf.info();assert(i.later&&i.enabled&&i.wanted&&i.loading,"the choice to have them stays");
  hang=null;release();await turns();i=surf.info();assert.equal(asked.length,LAYERS.length*3,"the rest keeps arriving");assert(i.loading&&i.waiting&&i.progress===1&&!i.on&&!i.ready);assert.equal(decoded,15,"and is left alone");
  // still at the menu, picking a mode: nothing switches under the player's hand
  surf.frame(at,AT_MENU);surf.frame(at,AT_MENU);await turns();assert(!surf.on);assert.equal(decoded,15);assert.equal(surf.uniforms.uSC.value,null);assert(!("SURFACES"in mat.defines));
  // through the game
  surf.frame(at,IN_GAME);await turns();assert(!surf.on);assert.equal(decoded,15);assert.equal(readBack,15);
  // the main menu is up again after the game: the game lifts it, and they come on there
  assert.equal(surf.later(false),false);assert(!surf.on,"not before a frame at the menu");surf.frame(at,AT_MENU);assert.equal(await p,true);i=surf.info();assert(i.on&&i.ready&&!i.later&&!i.loading);assert.equal(decoded,LAYERS.length*3);assert.deepEqual(seen,[true]);
  // chosen when the set is already on and its shaders are being built (a fast line): the standard look is back at once, and the set is kept
  const onCard=surf.uniforms.uSC.value,data=onCard.image.data;let freed=0;onCard.addEventListener("dispose",()=>freed++);const fetched=asked.length,work=decoded;
  assert.equal(surf.later(true),true);i=surf.info();assert(!surf.on&&!i.on&&!i.ready&&i.size===0&&i.later&&i.enabled&&i.wanted&&i.loading&&i.waiting&&i.progress===1,"off the town, and waiting");
  assert.equal(surf.uniforms.uSC.value,null);assert.equal(freed,1,"off the card");assert(!("SURFACES"in mat.defines));assert.deepEqual(seen,[true,false]);
  surf.frame(at,AT_MENU);surf.frame(at,IN_GAME);surf.frame(at,AT_MENU);await turns();assert(!surf.on,"through that menu and the game");assert.equal(await surf.load(SIZE),false,"asked again meanwhile: the set that waits is the answer");
  surf.later(false);surf.frame(at,AT_MENU);i=surf.info();assert(surf.on&&i.on&&i.ready&&i.size===SIZE&&!i.loading&&!i.waiting&&!i.later);assert.equal(surf.uniforms.uSC.value.image.data,data,"the same packed set");
  assert.equal(asked.length,fetched,"nothing is fetched again");assert.equal(decoded,work,"or decoded again");assert.deepEqual(seen,[true,false,true]);
  // chosen while a sharper set is on its way: the sharper one is what comes on later
  surf.later(true);assert(!surf.on);const sharper=surf.load(SIZE*2);await turns();surf.frame(at,AT_MENU);await turns();assert(!surf.on);assert.equal(decoded,work,"held: nothing is decoded");
  surf.later(false);surf.frame(at,AT_MENU);assert.equal(await sharper,true);i=surf.info();assert(i.on&&i.size===SIZE*2);assert.deepEqual(seen,[true,false,true,false,true]);
  // unticked while held: the wish is gone, so is the set, and lifting it brings nothing back
  surf.later(true);assert(!surf.on);assert.equal(await surf.enable(false),false);i=surf.info();assert(!i.loading&&!i.waiting&&!i.enabled);surf.later(false);surf.frame(at,AT_MENU);await turns();assert(!surf.on&&!surf.info().ready);assert.equal(surf.uniforms.uSC.value,null);
  ok("play now: the files keep arriving, nothing is decoded, put on the card or switched on at that menu or in the game, and they come on when the game lifts it at the next main menu; chosen with a set already showing, the standard look is back at once and the set is kept")}

// ---- the layers wait for the game's menu: its own opening download comes first
{asked.length=0;const watch=[];globalThis.MutationObserver=class{constructor(f){this.f=f;watch.push(this)}observe(node,o){this.node=node;this.o=o}disconnect(){this.gone=true}};document.body={dataset:{}};
  const surf=createSurfaces({THREE,renderer:{capabilities:{getMaxAnisotropy:()=>16}},gfx:{tier:"medium",onChange(){}},warn(){},enabled:true}),p=surf.load(SIZE);await turns();
  let i=surf.info();assert.equal(asked.length,0,"nothing is fetched while the game is still opening");assert(i.loading&&!i.waiting&&i.progress===0,"but the game can already say they are on their way");
  assert.equal(watch.length,1);assert.equal(watch[0].node,document.body);assert.deepEqual(watch[0].o,{attributes:true,attributeFilter:["data-ready"]});
  watch[0].f();await turns();assert.equal(asked.length,0,"only the menu's own mark starts them");
  document.body.dataset.ready="1";watch[0].f();assert.equal(await p,true);assert.equal(asked.length,LAYERS.length*3);assert(watch[0].gone);assert(surf.on);
  // with the menu up, a later request starts at once, and unticking before the menu drops the wait
  assert.equal(await surf.enable(false),false);assert.equal(await surf.enable(true),true);assert.equal(watch.length,1);
  delete document.body.dataset.ready;const q=surf.load(SIZE*2);await turns();assert.equal(watch.length,2);assert.equal(await surf.enable(false),false);document.body.dataset.ready="1";watch[1].f();assert.equal(await q,false);assert.equal(asked.length,LAYERS.length*6,"nothing was fetched for a request the player took back");
  delete document.body;delete globalThis.MutationObserver;
  ok("a remembered choice does not slow the menu: no layer is asked for until the game's menu is up")}

// ---- the chunk, ground and fitting hooks
{const warned=[],surf=createSurfaces({THREE,renderer:null,warn:m=>warned.push(m)}),sh=(v,f)=>({vertexShader:v,fragmentShader:f,uniforms:{}});
  const plain=sh(STD.vertexShader,STD.fragmentShader);assert.equal(surf.ground(plain,7,512/7),true);assert.equal(plain.uniforms.uSC,surf.uniforms.uSC);assert.equal(plain.uniforms.uPlan.value.x,7);assert.equal(plain.uniforms.uPlan.value.z,512);
  const odd=sh("void main(){}","void main(){}");assert.equal(surf.chunk(odd),false);assert.equal(surf.chunk(odd),false);assert.equal(odd.fragmentShader,"void main(){}");assert.equal(warned.length,1,"says once that the chunk shader changed");
  assert.equal(surf.fitting(odd),false);assert.equal(surf.ground(odd),false);assert.equal(surf.info().patched,1);
  ok("a shader the hooks do not recognise is left untouched, with one warning")}

// ---- wet and night, and back
{const scene=new THREE.Scene(),sun=new THREE.DirectionalLight(0xfff1d6,2.4),hemi=new THREE.HemisphereLight(0xbcd3ee,0x6b6a55,.63);scene.fog=new THREE.Fog(0xa9c2dc,80,600);scene.backgroundIntensity=.71;
  const wall=new THREE.MeshStandardMaterial({envMapIntensity:.7}),board=new THREE.MeshBasicMaterial({color:0x8fa0b0}),flash=new THREE.MeshBasicMaterial({color:0xffffff,blending:THREE.AdditiveBlending});
  scene.add(sun,hemi,new THREE.Mesh(new THREE.BoxGeometry(),wall),new THREE.Mesh(new THREE.BoxGeometry(),board),new THREE.Mesh(new THREE.BoxGeometry(),flash));
  const posts=Array.from({length:40},(_,i)=>[i*10,0]),surf=createSurfaces({THREE,renderer:null,scene,sun,hemi,lamps:()=>posts});
  const state=()=>JSON.stringify([sun.color.getHex(),sun.intensity,hemi.color.getHex(),hemi.groundColor.getHex(),hemi.intensity,scene.backgroundIntensity,scene.fog.color.getHex(),wall.envMapIntensity,board.color.getHex(),flash.color.getHex()]),day=state();
  const haze=function(s){s.fragmentShader=s.fragmentShader.replace("void main","/*haze*/void main")},early={userData:{},onBeforeCompile:haze},head=new THREE.MeshStandardMaterial({vertexColors:true}),headWas=head.onBeforeCompile,headV=head.version;
  surf.dim(early,.3);surf.glow(head);assert(early.userData.surfDim);
  surf.mood(1,0);assert.equal(state(),day,"rain alone changes no light");
  assert(early.onBeforeCompile===haze&&!("customProgramCacheKey"in early)&&head.onBeforeCompile===headWas&&head.version===headV,"until the first night, self-lit materials and lamp heads are left exactly as they were");assert.equal(surf.info().wet,1);assert([...surf.uniforms.uLamp.value].every(v=>v===0),"no lamps lit by day");
  surf.frame(new THREE.Vector3(200,2,0));surf.mood(1,1);
  assert(early.onBeforeCompile!==haze&&early.customProgramCacheKey().startsWith("surf-dim")&&head.onBeforeCompile!==headWas&&head.version>headV,"the first night patches them");
  assert(Math.abs(sun.intensity-2.4*.11)<1e-9);assert(hemi.intensity<.63*.4);assert(scene.backgroundIntensity<.71*.1);assert(Math.abs(wall.envMapIntensity-.07)<1e-9);assert(board.color.r<new THREE.Color(0x8fa0b0).r*.2);
  assert.equal(flash.color.getHex(),0xffffff,"muzzle flashes and other added light keep their colour");assert(sun.color.b>sun.color.r,"the sun turns into a moon");
  const L=surf.uniforms.uLamp.value,lit=[];for(let i=0;i<L.length;i+=3)if(L[i+2])lit.push(L[i]);assert.equal(lit.length,16);assert.deepEqual(lit.slice().sort((a,b)=>a-b),posts.map(p=>p[0]).sort((a,b)=>Math.abs(a-200)-Math.abs(b-200)).slice(0,16).sort((a,b)=>a-b),"the sixteen nearest lamps");
  surf.frame(new THREE.Vector3(20,2,0));const moved=[];for(let i=0;i<L.length;i+=3)moved.push(L[i]);assert(moved.includes(0)&&!moved.includes(390),"the lamps follow the camera");
  wall.envMapIntensity=.5;surf.mood(1,1);assert(Math.abs(wall.envMapIntensity-.05)<1e-9,"a value the game sets during the night becomes the new day value");
  surf.mood(0,0);wall.envMapIntensity=.7;assert.equal(state(),day,"day comes back exactly");assert([...L].every(v=>v===0));
  // a self-lit material is turned down at night by one added line, and its own shader edit still runs
  const ridge={userData:{},onBeforeCompile(s){s.fragmentShader=s.fragmentShader.replace("void main","/*haze*/void main")}},s={uniforms:{},fragmentShader:THREE.ShaderLib.basic.fragmentShader};
  surf.dim(ridge,.1);ridge.onBeforeCompile(s);assert(s.fragmentShader.includes("/*haze*/"));assert.equal(count(s.fragmentShader,"gl_FragColor.rgb*=mix(vec3(1.),vec3(.85,.95,1.25)*0.100,uSurf.z);"),1);assert.equal(s.uniforms.uSurf,surf.uniforms.uSurf);assert(ridge.userData.surfDim&&ridge.customProgramCacheKey().startsWith("surf-dim"));
  ok("rain changes no light; night dims sun, sky, fog and reflections, lights the sixteen nearest lamps, and day comes back exactly")}
console.log(n+" passed");
