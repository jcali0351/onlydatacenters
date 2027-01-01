// node look.test.mjs : the look module's arithmetic and its promises to the rest of the game, without a browser or a graphics card
import assert from "node:assert/strict";import {readFileSync,writeFileSync,mkdtempSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";import {execFileSync} from "node:child_process";import {fileURLToPath} from "node:url";
import {readSky,pickTier,createGovernor,createLook,TIERS,ORDER,LOOK_VERSION} from "../look.js";let n=0;const ok=t=>{n++;console.log("ok",t)};
const here=p=>fileURLToPath(new URL(p,import.meta.url));

// ---- tiers
assert.deepEqual(pickTier({touch:true}),{tier:"low",auto:true});assert.deepEqual(pickTier({touch:false}),{tier:"high",auto:true});
assert.deepEqual(pickTier({query:"?calm&q=ultra",saved:"low"}),{tier:"ultra",auto:false});assert.deepEqual(pickTier({saved:"medium"}),{tier:"medium",auto:false});
assert.deepEqual(pickTier({saved:"nonsense",proven:"medium"}),{tier:"medium",auto:true});assert.deepEqual(pickTier({proven:"ultra"}),{tier:"high",auto:true});assert.deepEqual(pickTier({query:"?q=extreme"}),{tier:"high",auto:true});
ok("a tier in the address beats the saved one, a saved one beats the device, and a proven step-down is remembered but never raises the start");
assert.equal(TIERS.low.post,false);assert.equal(TIERS.low.levels,0);for(let i=1;i<ORDER.length;i++){const a=TIERS[ORDER[i-1]],b=TIERS[ORDER[i]];assert(b.ratio>=a.ratio&&b.shadow>=a.shadow&&b.samples>=a.samples&&b.levels>=a.levels)}
ok("low adds no passes and every tier above costs at least as much as the one below");

// ---- governor
{const g=createGovernor({limit:25,windows:3,size:120});let stepped=0;for(let i=0;i<120*10;i++)if(g.push(16.7))stepped++;assert.equal(stepped,0);assert(Math.abs(g.last.median-16.7)<1e-9);ok("a steady 60 Hz never steps down")}
{const g=createGovernor({limit:25,windows:3,size:120});let at=-1;for(let i=0;i<120*5&&at<0;i++)if(g.push(i%10===0?40:17))at=i;assert.equal(at,120*3-1);assert(g.last.p95>25);ok("one frame in ten running long steps down after three windows, not before")}
{const g=createGovernor({limit:25,windows:3,size:120});let stepped=0;for(let w=0;w<9;w++)for(let i=0;i<120;i++)if(g.push(w%3===2?16:33))stepped++;assert.equal(stepped,0);ok("slow windows must be consecutive")}
{const g=createGovernor({limit:25,windows:1,size:120});let stepped=0;for(let i=0;i<119;i++)g.push(40);if(g.push(4000))stepped++;assert.equal(stepped,0);for(let i=0;i<120;i++)if(g.push(16))stepped++;assert.equal(stepped,0);ok("a stall (tab away, a model arriving) spoils its window instead of counting against the picture")}

// ---- reading the sky
{const w=64,h=32,d=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,up=y<h/2;d[i]=up?.4:.1;d[i+1]=up?.5:.1;d[i+2]=up?.7:.1;d[i+3]=1}
  const put=(x,y,v)=>{const i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=v};put(48,4,5000);put(49,4,5000);put(48,5,5000);put(49,5,5000); // a sun a quarter turn round, high up
  const s=readSky(d,w,h,v=>v),len=Math.hypot(...s.dir);assert(Math.abs(len-1)<1e-6);assert(Math.abs(s.elevation-(.5-5/32)*180)<1);const az=Math.atan2(s.dir[2],s.dir[0]);assert(Math.abs(az-(49/64-.5)*2*Math.PI)<.02);
  assert(s.horizon[2]>s.horizon[0]&&Math.abs(s.horizon[1]-.5)<1e-6);ok("finds the sun's direction and the colour of the horizon in a sky picture")}
{const d=new Float32Array(8*4*4);assert.equal(readSky(d,8,4,v=>v),null);ok("an empty sky gives no sun rather than a wrong one")}

// ---- the real sky file: the directional light used to come from 106 degrees away from the sun you can see
{const f=readFileSync(here("../../cast/kloofendal_48d_partly_cloudy_puresky_hdri.hdr")),head=f.indexOf("\n\n")+2,line=f.indexOf("\n",head),m=/-Y (\d+) \+X (\d+)/.exec(f.subarray(head,line).toString()),H=+m[1],W=+m[2],d=new Float32Array(W*H*4);let p=line+1;
  for(let y=0;y<H;y++){assert(f[p]===2&&f[p+1]===2);p+=4;const row=new Uint8Array(W*4);for(let c=0;c<4;c++)for(let x=0;x<W;){let k=f[p++];if(k>128){k-=128;row.fill(f[p++],c*W+x,c*W+x+k)}else{row.set(f.subarray(p,p+k),c*W+x);p+=k}x+=k}
    for(let x=0;x<W;x++){const e=Math.pow(2,row[3*W+x]-136),i=(y*W+x)*4;d[i]=row[x]*e;d[i+1]=row[W+x]*e;d[i+2]=row[2*W+x]*e;d[i+3]=1}}
  const s=readSky(d,W,H,v=>v),old=[-58,50,48],ol=Math.hypot(...old),deg=a=>a*180/Math.PI,azNew=deg(Math.atan2(s.dir[2],s.dir[0])),azOld=deg(Math.atan2(old[2],old[0]));
  assert(s.elevation>40&&s.elevation<55);assert(Math.abs(Math.abs(azNew-azOld)-106)<3);assert(Math.abs(deg(Math.asin(old[1]/ol))-33.6)<.2);ok("the game's sky has its sun "+s.elevation.toFixed(1)+" degrees up; the old light was "+Math.abs(azNew-azOld).toFixed(0)+" degrees round from it")}

// ---- promises to the rest of the game, checked on a stand-in renderer
{const V=class{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this}normalize(){const l=Math.hypot(this.x,this.y,this.z)||1;this.x/=l;this.y/=l;this.z/=l;return this}multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;return this}dot(v){return this.x*v.x+this.y*v.y+this.z*v.z}crossVectors(a,b){const x=a.y*b.z-a.z*b.y,y=a.z*b.x-a.x*b.z,z=a.x*b.y-a.y*b.x;return this.set(x,y,z)}addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this}toArray(){return[this.x,this.y,this.z]}};
  const chunk=()=>({fog_pars_vertex:"a",fog_vertex:"b",fog_pars_fragment:"c",fog_fragment:"d",tonemapping_fragment:"e",tonemapping_pars_fragment:"x\nvec3 CustomToneMapping( vec3 color ) { return color; }",roughnessmap_fragment:"r",metalnessmap_fragment:"m",normal_fragment_maps:"n"});
  const make=(rev,q="")=>{const drawn=[],THREE={REVISION:rev,ShaderChunk:chunk(),Vector3:V,Vector2:class{},Color:class{},CustomToneMapping:5,NormalBlending:1};
    const renderer={capabilities:{isWebGL2:true},extensions:{has:()=>true},shadowMap:{enabled:true},toneMapping:4,toneMappingExposure:1,ratio:1.5,getPixelRatio(){return this.ratio},setPixelRatio(v){this.ratio=v},getRenderTarget:()=>null,render(s,c){drawn.push([s,c])}};
    const sun={position:new V(-58,50,48),target:{position:new V(),updateMatrixWorld(){}},updateMatrixWorld(){},shadow:{mapSize:{x:2048,set(a){this.x=a}},map:null,camera:{left:-48,right:48,top:48,bottom:-48,updateProjectionMatrix(){}}}};
    const scene={fog:{far:255},background:null,traverse(){}},cam={},store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
    let t=0;const look=createLook({THREE,renderer,scene,cam,sun,hemi:{},query:q,storage,now:()=>t});return{look,THREE,renderer,sun,scene,cam,drawn,store,tick:ms=>{t+=ms;renderer.render(scene,cam)}}};
  {const g=make("160","?q=high");assert.equal(g.look.info().supported,true);assert.equal(g.renderer.toneMapping,5);assert(g.THREE.ShaderChunk.tonemapping_pars_fragment.includes("lookGlow"));
    g.tick(16);assert.equal(g.drawn.length,1);assert.equal(g.look.info().post,false);ok("until the sky has arrived the game's picture goes straight to the screen")
    const other={};g.renderer.render(other,g.cam);assert.equal(g.drawn.at(-1)[0],other);ok("any other scene is drawn untouched")
    const before=g.sun.position.toArray();g.sun.target.position.set(3,0,6);g.sun.position.set(3-58,50,6+48);g.tick(16);const d=new V().copy(g.sun.position).sub(g.sun.target.position).normalize(),o=new V(-58,50,48).normalize();assert(d.dot(o)>.999999);assert.notDeepEqual(g.sun.position.toArray(),before);
    const texel=96/2048,r=new V().crossVectors(new V(0,1,0),d).normalize();assert(Math.abs(g.sun.target.position.dot(r)/texel-Math.round(g.sun.target.position.dot(r)/texel))<1e-6);ok("the light keeps its direction and its target sits on a whole shadow texel")
    g.look.set("low");assert.equal(g.renderer.toneMapping,4);assert.equal(g.renderer.ratio,1);assert.equal(g.sun.shadow.mapSize.x,1024);assert.equal(g.store.get("td-quality"),"low");g.look.set("auto");assert.equal(g.store.has("td-quality"),false);assert.equal(g.look.tier,"high");ok("low restores the game's own tone mapping; choosing a tier is remembered and Auto forgets it")
    g.look.dispose();assert.deepEqual(g.THREE.ShaderChunk,chunk());g.renderer.render(g.scene,g.cam);assert.equal(g.drawn.at(-1)[0],g.scene);ok("dispose puts every shared shader chunk and the render call back")}
  {const g=make("161");assert.equal(g.look.info().supported,false);assert.equal(g.renderer.toneMapping,4);assert.equal(g.THREE.ShaderChunk.tonemapping_fragment,"e");assert.notEqual(g.THREE.ShaderChunk.fog_fragment,"d");ok("on any three but r160 there are no extra passes and no tone-mapping changes, only the air")}
  {const g=make("160");assert.equal(g.look.auto,true);g.tick(11000);let i=0;for(;i<120*3+2&&g.look.tier==="high";i++)g.tick(40);assert.equal(g.look.tier,"medium");assert.equal(g.store.get("td-quality-auto"),"medium");assert.equal(g.look.info().steps,1);
    for(i=0;i<400;i++)g.tick(40);assert.equal(g.look.tier,"medium");ok("on Auto, long frames step the tier down once, remember it, and wait ten seconds before judging again")}
  {const g=make("160","?q=ultra");g.tick(11000);for(let i=0;i<2000;i++)g.tick(60);assert.equal(g.look.tier,"ultra");ok("a tier you chose is never changed for you")}}

// ---- the hooks in the game and the publisher
{const game=readFileSync(here("../rampage.js"),"utf8"),pub=readFileSync(here("../../midnight/studio.py"),"utf8");
  assert.equal(game.split('from "./look.js"').length,2);assert.equal(game.split("createLook(").length,2);assert.equal(game.split("gfx.particles()").length,2);assert.equal(game.split("px[i*4+3]=p.t/p.d").length,2);assert.equal(game.split("gfx.follow(stageSun)").length,2);
  {const tmp=join(mkdtempSync(join(tmpdir(),"td-")),"rampage.mjs");writeFileSync(tmp,game);execFileSync(process.execPath,["--check",tmp])} // the whole game still parsesassert(game.indexOf("createLook(")<game.indexOf("new THREE.MeshStandardMaterial"));
  assert(pub.includes('"look.js"'));assert(/^023C-\d+$/.test(LOOK_VERSION));ok("the game creates the look once, before any material exists, and the publisher ships look.js")}
console.log(n+" passed");
