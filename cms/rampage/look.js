// GAME-023C Â· the look of Total Demolition: light, air, glow and the quality tiers that pay for them.
// Owner: Fable (visual direction). Looks only: nothing here is read by movement, aiming, damage, scoring or saves.
//
// What it does
//   1. Sun and sky agree. The sun in the sky picture is found once, and the directional light and its shadows come from there.
//   2. Air. Haze thickens smoothly with distance, thins with height, and takes the colour the sky has at the horizon,
//      so far ground meets the sky instead of ending in a pale band.
//   3. Steady shadows. The shadow map moves in whole texels, so edges do not crawl as you walk.
//   4. Glow. Light sources brighter than a sunlit white wall, and unlit sign and screen materials, bleed softly.
//      Then a restrained grade, a soft vignette and a dither that removes banding in the sky.
//   5. Particles. Smoke and dust are lit by the sun, billow and dissolve at the edges instead of fading as discs;
//      sparks stretch along their flight with a white-hot centre; fire has a core bright enough to glow.
//   6. Surface response for colour-only models. Every building and data-center model ships one colour picture and no
//      normal or roughness map, so they shade like painted card. Until they get real maps, large static models take
//      relief and roughness from their own colour picture, and their window glass reflects the sky.
//   7. Quality tiers with a governor that steps down, never up, when frames run long. Low draws straight to the
//      screen the way GAME-022 did, with no extra passes: the lightweight fallback. It keeps the air and the sun.
//
// How it stays out of the way
//   The game still calls renderer.render(scene,cam). This module wraps that one call. The picture is drawn to a
//   half-float target that behaves like the screen (tone mapped and sRGB-encoded in the materials, as today), so every
//   existing material, particle and effect looks the way its author left it. Brightness above the glow threshold rides
//   in the alpha channel of opaque surfaces, which nothing else uses.
//   That rests on two details of three r160 (vendor/three.module.min.js): a target flagged isXRRenderTarget keeps
//   material tone mapping and its own colour space, and fog colour is sent in working space for any target.
//   On any other three revision this module draws straight to the screen (Low) rather than guess.
export const LOOK_VERSION="023C-1";
export const TIERS={
  low:{post:false,samples:0,levels:0,ratio:1,shadow:1024,span:44},
  medium:{post:true,samples:2,levels:4,ratio:1.25,shadow:2048,span:48},
  high:{post:true,samples:4,levels:5,ratio:1.5,shadow:2048,span:48},
  ultra:{post:true,samples:4,levels:6,ratio:2,shadow:4096,span:64}};
export const ORDER=["low","medium","high","ultra"];
// Art constants. Exposed on look.art so a review can tune them live; the values here are the approved look.
const ART={
  glowAt:2,          // brightness of the strongest colour channel (after exposure) where glow starts. A sunlit white wall is about 1.1.
  glowMax:1.6,       // nothing glows more than this, so the sun's disc or a blast lighting a wall cannot white the picture out
  unlitGlow:1.1,     // signs, screens and markers drawn unlit (toneMapped:false) glow by their own brightness times this
  bloom:.3,          // how much of the glow is added back, for an area wide enough to fill every level
  spread:.62,        // how much each wider level keeps (wider = softer)
  hazeScale:60,      // metres of height over which the air thins to about a third
  relief:.006,       // metres of relief a colour-only model reads from a full dark-to-light step in its own paint (0 turns it off)
  contrast:.04,saturation:1.05,vignette:.09,
  shade:[-.006,.001,.012],  // navy in the shadows
  shine:[.008,.004,-.008]}; // a little warmth in the highlights

// ACES as three r160 draws it, for matching colours picked in script (fog) to what the materials put on screen.
function aces(c,exposure){const k=exposure/.6,r=c[0]*k,g=c[1]*k,b=c[2]*k,
  i=[.59719*r+.35458*g+.04823*b,.076*r+.90834*g+.01566*b,.0284*r+.13383*g+.83777*b].map(v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081));
  return[1.60475*i[0]-.53108*i[1]-.07367*i[2],-.10208*i[0]+1.10813*i[1]-.00605*i[2],-.00327*i[0]-.07276*i[1]+1.07602*i[2]].map(v=>Math.min(1,Math.max(0,v)))}

// Where the sun is in an equirectangular sky and what colour the sky has just above the horizon.
// data: RGBA rows from the top, half floats (Uint16Array) or floats. Returns null if it finds no sun above the horizon.
export function readSky(data,w,h,fromHalf){
  const half=data instanceof Uint16Array,v=i=>half?fromHalf(data[i]):data[i];
  let best=0,bi=-1;for(let p=0,n=w*h;p<n;p++){const g=data[p*4+1];if(half?(g<0x7c00&&g>best):(g>best)){best=g;bi=p}} // positive half floats sort like integers
  if(bi<0)return null;
  const bx=bi%w,by=bi/w|0,peak=v(bi*4+1);let sx=0,sy=0,sw=0;
  for(let y=Math.max(0,by-6);y<=Math.min(h-1,by+6);y++)for(let x=bx-6;x<=bx+6;x++){const xx=(x+w)%w,g=v((y*w+xx)*4+1);if(g>peak*.25){sx+=x*g;sy+=y*g;sw+=g}}
  const az=((sx/sw+.5)/w-.5)*2*Math.PI,el=(.5-(sy/sw+.5)/h)*Math.PI;
  const y0=Math.floor(h*.478),y1=Math.floor(h*.5);let r=0,g=0,b=0,n=0;
  for(let y=y0;y<y1;y++)for(let x=0;x<w;x+=2){const i=(y*w+x)*4;r+=Math.min(4,v(i));g+=Math.min(4,v(i+1));b+=Math.min(4,v(i+2));n++}
  return{dir:[Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)],elevation:el*180/Math.PI,horizon:[r/n,g/n,b/n]}}

// Pick a tier. A tier asked for in the address (?q=high) or chosen in the menu is kept as asked; otherwise the device decides.
export function pickTier({query="",saved=null,proven=null,touch=false}={}){
  const m=/[?&]q=(low|medium|high|ultra)\b/.exec(query);if(m)return{tier:m[1],auto:false};
  if(ORDER.includes(saved))return{tier:saved,auto:false};
  const start=touch?"low":"high";return{tier:ORDER.includes(proven)&&ORDER.indexOf(proven)<ORDER.indexOf(start)?proven:start,auto:true}}

// Frame pacing. Feed it frame times; it answers true when the picture should step down a tier.
// A window is 120 frames. Three long windows in a row (95th percentile over the limit) is a step. A stall (tab away,
// a model arriving) spoils its window instead of counting against the picture.
export function createGovernor({limit=25,windows=3,size=120,stall=250}={}){
  let buf=[],bad=0,spoiled=false;const last={median:0,p95:0,n:0};
  return{last,reset(){buf=[];bad=0;spoiled=false},
    push(ms){if(ms>stall)spoiled=true;else buf.push(ms);if(buf.length+(spoiled?1:0)<size)return false;
      const ok=!spoiled&&buf.length>=size*.9;if(ok){const s=buf.slice().sort((a,b)=>a-b);last.median=s[s.length>>1];last.p95=s[Math.floor(s.length*.95)];last.n=s.length;bad=last.p95>limit?bad+1:0}
      buf=[];spoiled=false;if(bad>=windows){bad=0;return true}return false}}}

const FOG_PARS_V="#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogWorld;\n#endif";
const FOG_V="#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogWorld = cameraPosition + mvPosition.xyz * mat3( viewMatrix );\n#endif";
const FOG_PARS_F="#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying vec3 vFogWorld;\n\t#ifdef FOG_EXP2\n\t\tuniform float fogDensity;\n\t#else\n\t\tuniform float fogNear;\n\t\tuniform float fogFar;\n\t#endif\n#endif";
// Linear fog becomes air: fogFar is where the far ground is nine-tenths gone, and the air thins with height.
const fogF=scale=>`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float lookDist = length( vFogWorld - cameraPosition );
		float lookRise = ( vFogWorld.y - cameraPosition.y ) * ${(1/scale).toFixed(5)};
		float lookThin = exp( - max( cameraPosition.y, 0.0 ) * ${(1/scale).toFixed(5)} ) * ( abs( lookRise ) > 0.001 ? ( 1.0 - exp( - lookRise ) ) / lookRise : 1.0 );
		float lookDepth = lookDist * 1.5 / fogFar * lookThin;
		float fogFactor = 1.0 - exp( - lookDepth * lookDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
	#if defined( OPAQUE ) && ! defined( PREMULTIPLIED_ALPHA )
		gl_FragColor.a = mix( gl_FragColor.a, 1.0, fogFactor );
	#endif
#endif`;
const TONE_F=g=>`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
	#if defined( OPAQUE ) && ! defined( PREMULTIPLIED_ALPHA )
		gl_FragColor.a = 1.0 + lookGlow;
	#endif
#elif defined( LOOK_GLOW ) && defined( OPAQUE ) && ! defined( PREMULTIPLIED_ALPHA )
	gl_FragColor.a = 1.0 + ${g.toFixed(3)} * dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
#endif`;
const TONE_CUSTOM=(at,max)=>`float lookGlow = 0.0;
vec3 CustomToneMapping( vec3 color ) {
	lookGlow = clamp( max( color.r, max( color.g, color.b ) ) * toneMappingExposure - ${at.toFixed(3)}, 0.0, ${max.toFixed(3)} );
	return ACESFilmicToneMapping( color );
}`;
// Colour-only models (flagged LOOK_RELIEF): roughness follows the paint, and blue glazing turns glossy and reflective.
const ROUGH_F=`
#ifdef LOOK_RELIEF
	float lookLum = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
	float lookTop = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) );
	float lookGlass = smoothstep( 0.03, 0.14, diffuseColor.b - max( diffuseColor.r, diffuseColor.g * 0.82 ) ) * smoothstep( 0.02, 0.1, lookTop );
	roughnessFactor = mix( clamp( roughnessFactor * ( 1.12 - 0.34 * lookLum ), 0.3, 1.0 ), 0.07, lookGlass );
#endif`;
const METAL_F=`
#ifdef LOOK_RELIEF
	metalnessFactor = mix( metalnessFactor, 0.72, lookGlass );
#endif`;
// ...and the painted detail becomes relief the sun can catch, close to the camera where it can be seen.
const relief=gain=>`
#ifdef LOOK_RELIEF
	{
		float lookNear = smoothstep( 70.0, 18.0, length( vViewPosition ) ) * ( 1.0 - lookGlass );
		vec2 lookSlope = vec2( dFdx( lookLum ), dFdy( lookLum ) ) * ${gain.toFixed(5)} * lookNear;
		vec3 lookSx = dFdx( - vViewPosition ), lookSy = dFdy( - vViewPosition );
		vec3 lookR1 = cross( lookSy, normal ), lookR2 = cross( normal, lookSx );
		float lookDet = dot( lookSx, lookR1 ) * faceDirection;
		normal = normalize( abs( lookDet ) * normal - sign( lookDet ) * ( lookSlope.x * lookR1 + lookSlope.y * lookR2 ) );
	}
#endif`;
const QUAD_V="varying vec2 uv2;void main(){uv2=uv;gl_Position=vec4(position.xy,0.,1.);}";
const SRGB="vec3 toLin(vec3 c){return mix(c/12.92,pow((max(c,0.)+.055)/1.055,vec3(2.4)),step(.04045,c));}vec3 toSrgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}";

export function createLook({THREE,renderer,scene,cam,sun,hemi,stageSun=null,touch=false,query=typeof location!=="undefined"?location.search:"",storage=null,now=()=>performance.now()}){
  const art={...ART},supported=THREE.REVISION==="160"&&!!renderer.capabilities?.isWebGL2&&(renderer.extensions.has("EXT_color_buffer_float")||renderer.extensions.has("EXT_color_buffer_half_float"));
  const get=k=>{try{return storage?.getItem(k)??null}catch{return null}},put=(k,v)=>{try{v==null?storage?.removeItem(k):storage?.setItem(k,v)}catch{}};
  const first=pickTier({query,saved:get("td-quality"),proven:get("td-quality-auto"),touch});
  let tier=first.tier,auto=first.auto,T=TIERS[tier];
  const base={ratio:renderer.getPixelRatio(),shadows:renderer.shadowMap.enabled,tone:renderer.toneMapping,far:scene.fog?.far||255,map:sun.shadow.mapSize.x};
  const state={sky:null,fromSky:false,found:null,sunDir:new THREE.Vector3(-58,50,48).normalize(),steps:0,tagged:0,relief:0,frames:0};
  const gov=createGovernor(),listeners=new Set();let lastT=0,settle=0;

  // ---- air and glow live in three's shared shader chunks, so every built-in material gets them without being touched
  const C=THREE.ShaderChunk,keep={fpv:C.fog_pars_vertex,fv:C.fog_vertex,fpf:C.fog_pars_fragment,ff:C.fog_fragment,tf:C.tonemapping_fragment,tpf:C.tonemapping_pars_fragment,rf:C.roughnessmap_fragment,mf:C.metalnessmap_fragment,nf:C.normal_fragment_maps};
  const STOCK="vec3 CustomToneMapping( vec3 color ) { return color; }";
  if(supported&&keep.tpf.includes(STOCK)){C.tonemapping_pars_fragment=keep.tpf.replace(STOCK,TONE_CUSTOM(art.glowAt,art.glowMax));C.tonemapping_fragment=TONE_F(art.unlitGlow)}
  C.fog_pars_vertex=FOG_PARS_V;C.fog_vertex=FOG_V;C.fog_pars_fragment=FOG_PARS_F;C.fog_fragment=fogF(art.hazeScale);
  C.roughnessmap_fragment=keep.rf+ROUGH_F;C.metalnessmap_fragment=keep.mf+METAL_F;C.normal_fragment_maps=keep.nf+relief(art.relief);
  const canPost=supported&&C.tonemapping_pars_fragment!==keep.tpf;

  // ---- targets and passes, made the first time a tier needs them
  let hdr=null,chain=[],quad=null,stageScene=null,stageCam=null,mats=null;const size=new THREE.Vector2();
  function build(){
    stageScene=new THREE.Scene();stageCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const tri=new THREE.BufferGeometry();tri.setAttribute("position",new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));tri.setAttribute("uv",new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
    const M=(frag,uniforms,extra={})=>new THREE.ShaderMaterial({uniforms,vertexShader:QUAD_V,fragmentShader:frag,depthTest:false,depthWrite:false,toneMapped:false,fog:false,...extra});
    mats={
      // keep only what glows, in linear light, coloured like the pixel it came from
      pick:M(`varying vec2 uv2;uniform sampler2D map;uniform vec2 px;${SRGB}
        vec3 g(vec2 o){vec4 c=texture2D(map,uv2+o*px);float top=max(max(c.r,c.g),max(c.b,1.));vec3 l=toLin(clamp(c.rgb/top,0.,1.));
          float e=min(clamp(c.a-1.,0.,${art.glowMax.toFixed(1)})+(top-1.)*1.4,${art.glowMax.toFixed(1)}),m=max(max(l.r,l.g),max(l.b,.04));return l/m*e;} // glow carried in alpha, plus anything an effect wrote brighter than white
        void main(){gl_FragColor=vec4((g(vec2(-.5,-.5))+g(vec2(.5,-.5))+g(vec2(-.5,.5))+g(vec2(.5,.5)))*.25,1.);}`,{map:{value:null},px:{value:new THREE.Vector2()}}),
      down:M(`varying vec2 uv2;uniform sampler2D map;uniform vec2 px;
        void main(){vec3 c=texture2D(map,uv2).rgb*4.+texture2D(map,uv2+px).rgb+texture2D(map,uv2-px).rgb+texture2D(map,uv2+vec2(px.x,-px.y)).rgb+texture2D(map,uv2+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c*.125,1.);}`,{map:{value:null},px:{value:new THREE.Vector2()}}),
      up:M(`varying vec2 uv2;uniform sampler2D map;uniform vec2 px;uniform float keep;
        void main(){vec3 c=texture2D(map,uv2+vec2(-px.x*2.,0.)).rgb+texture2D(map,uv2+vec2(px.x*2.,0.)).rgb+texture2D(map,uv2+vec2(0.,px.y*2.)).rgb+texture2D(map,uv2+vec2(0.,-px.y*2.)).rgb+(texture2D(map,uv2+px).rgb+texture2D(map,uv2-px).rgb+texture2D(map,uv2+vec2(px.x,-px.y)).rgb+texture2D(map,uv2+vec2(-px.x,px.y)).rgb)*2.;gl_FragColor=vec4(c/12.*keep,1.);}`,
        {map:{value:null},px:{value:new THREE.Vector2()},keep:{value:art.spread}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation}),
      // the picture plus its glow, graded, vignetted and dithered
      final:M(`varying vec2 uv2;uniform sampler2D map,glow;uniform float bloom,contrast,saturation,vignette,aspect;uniform vec3 shade,shine;${SRGB}
        void main(){vec3 c=clamp(texture2D(map,uv2).rgb,0.,1.);
          c=toSrgb(min(toLin(c)+texture2D(glow,uv2).rgb*bloom,1.));
          float l=dot(c,vec3(.299,.587,.114));
          c=mix(c,c*c*(3.-2.*c),contrast);c=mix(vec3(l),c,saturation);
          c+=shade*(1.-l)*(1.-l)+shine*l*l;
          vec2 q=(uv2-.5)*vec2(min(aspect,1.8),1.);c*=1.-vignette*smoothstep(.45,1.05,length(q)*1.35);
          c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
          gl_FragColor=vec4(c,1.);}`,{map:{value:null},glow:{value:null},bloom:{value:art.bloom},contrast:{value:art.contrast},saturation:{value:art.saturation},vignette:{value:art.vignette},aspect:{value:1},shade:{value:new THREE.Vector3(...art.shade)},shine:{value:new THREE.Vector3(...art.shine)}})};
    quad=new THREE.Mesh(tri,mats.pick);quad.frustumCulled=false;stageScene.add(quad)}
  function targets(){
    renderer.getDrawingBufferSize(size);const w=size.x,h=size.y;
    if(hdr&&hdr.width===w&&hdr.height===h&&hdr.samples===T.samples&&chain.length===T.levels)return;
    hdr?.dispose();for(const c of chain)c.dispose();
    hdr=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:T.samples,depthBuffer:true,stencilBuffer:false});
    hdr.isXRRenderTarget=true;hdr.texture.colorSpace=THREE.SRGBColorSpace; // behave like the screen: materials tone map and encode (three r160)
    hdr.texture.generateMipmaps=false;
    chain=[];for(let i=0,cw=w,ch=h;i<T.levels;i++){cw=Math.max(2,cw>>1);ch=Math.max(2,ch>>1);const t=new THREE.WebGLRenderTarget(cw,ch,{type:THREE.HalfFloatType,depthBuffer:false,stencilBuffer:false});t.texture.generateMipmaps=false;chain.push(t)}}

  // ---- sun: from the sky's own sun, and moved in whole shadow texels
  const right=new THREE.Vector3(),upv=new THREE.Vector3(),focus=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),fogKeep=new THREE.Color(),fogShown=new THREE.Color();
  function shadowRig(){const s=sun.shadow,c=s.camera,want=touch&&!base.shadows?base.map:T.shadow;
    if(s.mapSize.x!==want){s.mapSize.set(want,want);s.map?.dispose();s.map=null}
    if(c.right!==T.span){c.left=c.bottom=-T.span;c.right=c.top=T.span;c.near=10;c.far=230;c.updateProjectionMatrix()}}
  function placeSun(){
    const d=state.sunDir;if(!state.fromSky){focus.copy(sun.position).sub(sun.target.position);if(focus.x*focus.x+focus.z*focus.z>1e-6)d.copy(focus).normalize()} // until the sky is read, the game's own direction
    const texel=2*T.span/sun.shadow.mapSize.x;right.crossVectors(UP,d);if(right.dot(right)<1e-8)right.set(1,0,0);right.normalize();upv.crossVectors(d,right);
    focus.copy(sun.target.position);const x=focus.dot(right),y=focus.dot(upv);
    focus.addScaledVector(right,Math.round(x/texel)*texel-x).addScaledVector(upv,Math.round(y/texel)*texel-y);
    sun.target.position.copy(focus);sun.target.updateMatrixWorld();sun.position.copy(focus).addScaledVector(d,120);sun.updateMatrixWorld()}
  function follow(light){stageSun=light;if(light)light.position.copy(state.sunDir).multiplyScalar(90)}
  function skyCheck(){
    const b=scene.background;if(!b||!b.isTexture||state.sky===b)return;state.sky=b;
    const img=b.image,data=img&&img.data;if(!data||!img.width)return;
    let found=null;try{found=readSky(data,img.width,img.height,THREE.DataUtils.fromHalfFloat)}catch{}
    if(!found)return;state.found=found;
    if(found.elevation>8){state.fromSky=true;state.sunDir.set(...found.dir).normalize();if(stageSun)stageSun.position.copy(state.sunDir).multiplyScalar(90)}
    if(scene.fog?.color){const k=scene.backgroundIntensity??1,c=aces(found.horizon.map(v=>v*k),renderer.toneMappingExposure);scene.fog.color.setRGB(c[0],c[1],c[2])}}

  // ---- flags on other people's materials, set once each: unlit signs, screens and markers glow; large static colour-only models get relief
  const seen=new WeakSet();
  function big(o){const g=o.geometry;if(!g||o.isSkinnedMesh)return false;if(!g.boundingSphere)g.computeBoundingSphere();return g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()>2.2}
  function tag(){scene.traverse(o=>{const m=o.material;if(!m||!o.visible||!o.isMesh)return;for(const q of Array.isArray(m)?m:[m]){if(seen.has(q))continue;seen.add(q);
    if(q.toneMapped===false&&!q.transparent&&!q.isShaderMaterial&&q.blending===THREE.NormalBlending&&!q.premultipliedAlpha){q.defines={...(q.defines||{}),LOOK_GLOW:""};q.needsUpdate=true;state.tagged++}
    else if(art.relief>0&&q.isMeshStandardMaterial&&q.map&&!q.normalMap&&!q.transparent&&big(o)){q.defines={...(q.defines||{}),LOOK_RELIEF:""};q.needsUpdate=true;state.relief++}}})}

  function apply(){
    T=TIERS[tier];const post=T.post&&canPost;
    renderer.toneMapping=post?THREE.CustomToneMapping:base.tone;
    const ratio=Math.min(typeof devicePixelRatio==="number"?devicePixelRatio:1,post?T.ratio:(touch?Math.min(base.ratio,1.25):T===TIERS.low?1:T.ratio));
    if(Math.abs(renderer.getPixelRatio()-ratio)>.001)renderer.setPixelRatio(ratio); // three resizes the drawing buffer itself
    shadowRig();gov.reset();settle=now()+10000;for(const f of listeners)try{f(info())}catch{}}
  const info=()=>({version:LOOK_VERSION,tier,auto,post:T.post&&canPost&&!!state.sky,supported:canPost,pixelRatio:renderer.getPixelRatio(),shadowMap:sun.shadow.mapSize.x,samples:T.samples,steps:state.steps,tagged:state.tagged,relief:state.relief,
    sun:{dir:state.sunDir.toArray().map(v=>+v.toFixed(3)),fromSky:!!state.fromSky,elevation:state.found?+state.found.elevation.toFixed(1):null},frame:{median:+gov.last.median.toFixed(2),p95:+gov.last.p95.toFixed(2),n:gov.last.n}});
  function set(name,{remember=true}={}){if(name==="auto"){auto=true;if(remember){put("td-quality",null);put("td-quality-auto",null)}tier=pickTier({touch}).tier}else if(ORDER.includes(name)){tier=name;auto=false;if(remember)put("td-quality",name)}apply();return info()}

  // ---- the one call the game makes
  const raw=renderer.render.bind(renderer);
  renderer.render=(s,c)=>{
    if(s!==scene||c!==cam||renderer.getRenderTarget()){raw(s,c);return}
    const t=now();state.frames++;
    if(lastT&&auto&&t>settle&&!(typeof document!=="undefined"&&document.hidden)&&gov.push(t-lastT)){const i=ORDER.indexOf(tier);if(i>0){tier=ORDER[i-1];state.steps++;put("td-quality-auto",tier);apply()}}
    else if(lastT&&!auto&&t>settle)gov.push(t-lastT);
    lastT=t;skyCheck();placeSun();if(state.frames%90===1)tag();
    if(!(T.post&&canPost&&state.sky)){raw(s,c);return}
    if(!quad)build();targets();
    const fog=scene.fog,clear=renderer.autoClear;
    if(fog){fogKeep.copy(fog.color);fog.color.copy(fogShown.copy(fogKeep).convertLinearToSRGB())} // this target is display-encoded; fog colour arrives in working space
    renderer.setRenderTarget(hdr);try{raw(s,c)}finally{if(fog)fog.color.copy(fogKeep)}
    const pass=(m,to)=>{quad.material=m;renderer.setRenderTarget(to);raw(stageScene,stageCam)};
    mats.pick.uniforms.map.value=hdr.texture;mats.pick.uniforms.px.value.set(1/hdr.width,1/hdr.height);pass(mats.pick,chain[0]);
    for(let i=1;i<chain.length;i++){mats.down.uniforms.map.value=chain[i-1].texture;mats.down.uniforms.px.value.set(1/chain[i-1].width,1/chain[i-1].height);pass(mats.down,chain[i])}
    renderer.autoClear=false;mats.up.uniforms.keep.value=art.spread;
    for(let i=chain.length-1;i>0;i--){mats.up.uniforms.map.value=chain[i].texture;mats.up.uniforms.px.value.set(.5/chain[i].width,.5/chain[i].height);pass(mats.up,chain[i-1])}
    renderer.autoClear=clear;
    const u=mats.final.uniforms;u.map.value=hdr.texture;u.glow.value=chain[0].texture;u.bloom.value=art.bloom*(1-art.spread)/(1-Math.pow(art.spread,chain.length));u.contrast.value=art.contrast;u.saturation.value=art.saturation;u.vignette.value=art.vignette;u.aspect.value=hdr.width/hdr.height;u.shade.value.set(...art.shade);u.shine.value.set(...art.shine);
    pass(mats.final,null)};

  // ---- particles: one material for the game's puff() kinds. 0 smoke and dust, 1 glow and sparks, -1 drops, 2 fire.
  // The game keeps its own buffers (position, aC colour, aS size and kind); particleData adds aX (velocity, age 0..1) and aR (a number per slot).
  function particleData(geo,n){const x=new Float32Array(n*4),r=new Float32Array(n);for(let i=0;i<n;i++)r[i]=(i*.61803398875)%1;geo.setAttribute("aX",new THREE.BufferAttribute(x,4));geo.setAttribute("aR",new THREE.BufferAttribute(r,1));return x}
  // Original looping curl field. Sixteen 48px frames, one 36 KiB red-channel texture.
  // Make one tile per idle turn, with no simulation clock, extra draw pass or network.
  function billows(mat){
    if(touch||typeof window==="undefined"||!THREE.DataTexture)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const u=mat.uniforms;
    let pixels,frame=0,stopped=false,pending=false;
    const idle=window.requestIdleCallback?.bind(window)??(fn=>setTimeout(fn,32));
    function tile(){
      pending=false;
      if(stopped||tier==="low"||reduced.matches)return;
      pixels??=new Uint8Array(192*192);
      const a=frame*Math.PI/8,s=Math.sin(a),c=Math.cos(a);
      for(let j=0;j<48;j++)for(let i=0;i<48;i++){
        const x=(i-23.5)/24,y=(j-23.5)/24;
        const p=4*x+.8*Math.sin(4*y+a)+.5*c,q=4*y+.65*Math.sin(5*x-a)-.65*s;
        const v=Math.sin(p+q*.6+s)+Math.sin(1.7*q-p*c*.3)+.7*Math.sin(2.5*p-q+a)+
          .55*Math.cos(3.3*q+1.8*p-s)+.33*Math.sin(6*p+5*q+a)+.19*Math.cos(8*p-9*q-a);
        pixels[((frame>>2)*48+j)*192+(frame%4)*48+i]=Math.max(0,Math.min(255,128+v*38));
      }
      if(++frame===16){
        const tex=new THREE.DataTexture(pixels,192,192,THREE.RedFormat);
        tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;u.uCloud.value=tex;
      }
    }
    // Thomas Iche, Unity Labs Paris, Explosion01_5x5.tga, CC0 1.0.
    // https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks
    // cloud25.png preserves the original RGBA and top-left frame order.
    let requested=false;
    function loadPlume(){
      if(stopped||reduced.matches||tier==="low"){requested=false;return}
      new THREE.TextureLoader().load("./cast/cloud25.png",tex=>{
        if(stopped){tex.dispose();return}
        tex.generateMipmaps=false;
        tex.magFilter=tex.minFilter=THREE.LinearFilter;
        tex.premultiplyAlpha=true;
        u.uPlume.value=tex;
      },undefined,()=>{}); // Keep the procedural fallback on failure.
    }
    // Explosion02HD_5x5.tga by the same creator (CC0), trimmed and
    // downsampled per cell to 160px. One shared decode, no new particle pool.
    let loading=false,scan=0;
    function loadBillow(){
      if(stopped||tier==="low"||reduced.matches){loading=false;return}
      new THREE.TextureLoader().load("./cast/billow25.webp",tex=>{
        if(stopped){tex.dispose();return}
        tex.generateMipmaps=false;
        tex.magFilter=tex.minFilter=THREE.LinearFilter;
        tex.premultiplyAlpha=true;
        u.uBillow.value=tex;
      },undefined,()=>{});
    }
    mat.onBeforeRender=(_renderer,_scene,_camera,geometry)=>{
      const enabled=tier!=="low"&&!reduced.matches;
      if(enabled&&!pending&&frame<16&&document.body.dataset.ready==="1"){
        pending=true;idle(tile);
      }
      if(enabled&&!loading&&document.getElementById("menu")?.hidden){
        loading=true;idle(loadBillow);
      }
      u.uFx.value=enabled&&u.uBillow.value?Math.min(1,u.uFx.value+.06):0;
      if(enabled&&!requested&&geometry?.attributes.aS&&(scan++%5===0)){
        const a=geometry.attributes.aS,n=Math.min(geometry.drawRange.count,a.count);
        for(let i=0;i<n;i++)if(a.getY(i)>1.5&&a.getX(i)>.35){
          requested=true;idle(loadPlume);break;
        }
      }
      u.uFilm.value=enabled&&u.uPlume.value?Math.min(1,u.uFilm.value+.08):0;
      u.uDetail.value=enabled&&frame===16?Math.min(1,u.uDetail.value+.025):0;
    };
    mat.addEventListener("dispose",()=>{stopped=true;u.uCloud.value?.dispose();u.uPlume.value?.dispose();u.uBillow.value?.dispose()});
  }
  function particles(){const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uDetail:{value:0},uCloud:{value:null},uPlume:{value:null},uFilm:{value:0},uBillow:{value:null},uFx:{value:0},h:{value:600},uSun:{value:state.sunDir}},
    vertexShader:`attribute vec4 aC;attribute vec2 aS;attribute vec4 aX;attribute float aR;uniform float h,uFx;uniform vec3 uSun;
      varying vec4 c;varying float g,age,seed,stretch,hot;varying vec2 sdir;varying vec3 sunV;
      void main(){c=aC;g=aS.y;age=aX.w;seed=aR;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;
        vec3 v=mat3(modelViewMatrix)*aX.xyz;float sp=length(v.xy);sdir=sp>.001?v.xy/sp:vec2(1.,0.);
        bool glow=g>.5&&g<1.5;stretch=glow?clamp(sp*.03/max(aS.x,.01),0.,2.5):0.;hot=glow?smoothstep(.6,.15,aS.x):0.;
        // Only neutral dust, broad glows, and existing mechanical sparks.
        // Preserve all negative kinds and the ambient flame path.
        float scale=1.;
        if(uFx>0. && g>=0. && g<1.5 && aS.x>0.){
          if(glow){
            if(aS.x>.52 && seed<.29){g=4.;stretch=0.;scale=1.72+.64*seed;}
            else if(aS.x<.14 && sp>.5){g=5.;scale=1.5+.48*seed;}
          }else if(c.r>c.g*2. && c.g>.08 && aS.x>.38 && seed<.43){
            g=4.;scale=1.65+seed;
          }else if(c.r<=c.g*2. && aS.x>.48 && seed<.65){
            g=3.;scale=1.12+.32*seed;
          }
        }
        sunV=normalize(mat3(viewMatrix)*uSun);gl_PointSize=min(aS.x*scale*(1.+stretch)*h/max(.3,-m.z),420.);}`,
    fragmentShader:`varying vec4 c;varying float g,age,seed,stretch,hot;varying vec2 sdir;varying vec3 sunV;
      uniform sampler2D uCloud,uPlume;
      uniform float uFilm,uFx;
      uniform sampler2D uBillow;
      vec4 sheet(float j,vec2 uv){
        vec2 cell=vec2(mod(j,5.),4.-floor(j/5.));
        return texture2D(uBillow,(cell+.008+.984*uv)*.2);
      }
      vec4 plumeFrame(float j,vec2 uv){
        vec2 cell=vec2(mod(j,5.),4.-floor(j/5.));
        // Fractional cells (1024/5) require a guard on both edges.
        return texture2D(uPlume,(cell+mix(vec2(.012),vec2(.988),uv))*.2);
      }
      uniform float uDetail;
      float tileAt(float f,vec2 uv){
        vec2 cell=vec2(mod(f,4.),floor(f*.25));
        return texture2D(uCloud,(cell*48.+.5+clamp(uv+.5,0.,1.)*47.)/192.).r;
      }
      float curlField(vec2 uv){
        float f=16.*fract(seed+age*.72);
        return mix(tileAt(floor(f),uv),tileAt(mod(floor(f)+1.,16.),uv),fract(f));
      }
      float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 q=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y);float d=length(q)*2.;
        if(g>4.5){
          vec2 t=vec2(dot(q,sdir),dot(q,vec2(-sdir.y,sdir.x)));
          float core=1.-smoothstep(.02,.105,abs(t.y)*(1.+stretch));
          float tail=smoothstep(-.48,.16,t.x)*(1.-smoothstep(.2,.37,t.x));
          float halo=1.-smoothstep(.01,.48,d);
          vec3 metal=mix(c.rgb,vec3(1.),.64*core);
          gl_FragColor=vec4((metal*1.85*core*tail+c.rgb*halo*.32)*c.a,0.);return;
        }
        if(g>2.5){
          bool warm=g>3.5;
          float t=warm?mix(3.2+seed*3.,21.,age):mix(13.+seed*4.,23.98,age);
          vec2 uv=vec2(seed>.32?-q.x:q.x,q.y)+.5;
          vec4 ink=mix(sheet(floor(t),uv),sheet(floor(t)+1.,uv),fract(t));
          float edge=1.-smoothstep(.80,1.,d);
          float a=clamp(pow(max(0.,c.a),.75)*edge,0.,1.);
          vec3 col=warm?ink.rgb*1.14:c.rgb*(ink.a*.62+ink.g*1.7);
          float weight=warm?.94:1.52;
          gl_FragColor=vec4(col*a*weight,min(1.,ink.a*a*weight));return;
        }
        if(g>1.5){ // fire: the game's flame, with tongues that narrow upward and a core bright enough to glow
          float k=c.r*37.+c.g*91.;vec2 s=q*vec2(5.,-3.6)+vec2(k,c.a*5.);float n=n2(s)*.62+n2(s*2.3)*.38,e=clamp((1.-d)*1.5-(1.-n)*.95-max(0.,q.y)*.35,0.,1.);if(uDetail>0.){
            float m=curlField(q);
            float plume=length(vec2(q.x*(2.35+1.65*q.y)+(m-.5)*.37,(q.y+.06)*1.78));
            e=mix(e,(1.-plume)*1.22+(m-.55)*.72-.23,uDetail*.82);
            e*=1.-smoothstep(.4,.5,max(abs(q.x),abs(q.y)));
          }
          if(uFilm>0.){
            float t=clamp(age*23.8,0.,23.99);
            vec2 uv=q+.5;
            vec4 ink=mix(plumeFrame(floor(t),uv),plumeFrame(floor(t)+1.,uv),fract(t));
            float a=smoothstep(0.,.16,e)*c.a;
            vec4 under=vec4(c.rgb*a,a*.72);
            vec4 film=ink*(c.a*(1.-smoothstep(.83,1.,age)));
            gl_FragColor=mix(under,film,uFilm*.94);
            return;
          }
          if(e<=0.)discard;
          float core=smoothstep(.05,.62,e);vec3 f=mix(c.rgb*vec3(.85,.42,.3),c.rgb,smoothstep(0.,.3,e));f=mix(f,vec3(1.,.86,.5),core*core);f*=1.+(1.5-.6*uDetail)*core*core*core;
          f=mix(f,f*vec3(1.,.62,.38),uDetail*age*.7);
          float a=smoothstep(0.,.16,e)*c.a;gl_FragColor=vec4(f*a,a*.72);return;}
        if(g>.5){ // glow and sparks: stretched along their flight, white-hot in the middle when small
          vec2 t=vec2(dot(q,sdir),dot(q,vec2(-sdir.y,sdir.x))*(1.+stretch));float dd=length(t)*2.,a=smoothstep(1.,.1,dd)*c.a,w=smoothstep(.55,0.,dd);
          if(stretch>.01&&hot>.0){
            float tip=smoothstep(-.48,.15,t.x);
            a*=mix(1.,(.26+.74*tip)*(1.-.45*age),hot);
            w*=mix(1.,tip,hot);
          }
          gl_FragColor=vec4((c.rgb*(1.+hot*1.2*w)+vec3(1.,.94,.82)*hot*w*w*1.4)*a,0.);return;}
        if(g<-.5){ // drops and chips: a clean edge and a small wet highlight
          float a=smoothstep(.86,.7,d)*c.a;if(a<=0.)discard;float hi=smoothstep(.34,0.,length(q-vec2(-.1,.12)))*.3;gl_FragColor=vec4((c.rgb*(1.+hi)+hi*.25)*a,a);return;}
        // smoke and dust: a bumpy ball of vapour, lit from the sun's side, that thins from its edges as it ages
        float ca=cos(seed*6.283+age*(seed-.5)*2.4),sa=sin(seed*6.283+age*(seed-.5)*2.4);vec2 r=mat2(ca,-sa,sa,ca)*q;
        float n=n2(r*3.3+seed*17.)*.55+n2(r*6.9+seed*31.+age*1.4)*.3+n2(r*14.+seed*7.)*.15;
        if(uDetail>0.&&d<1.&&c.r<=c.g*2.){
          float m=curlField(r*.77);
          n=mix(n,m,.72*uDetail);
          d=clamp(d+(m-.5)*.29*uDetail*d,0.,1.);
        }
        float dens=smoothstep(0.,.5,(1.-d)*1.3-(1.-n)*(.5+.55*age));if(dens<=.004)discard;
        vec2 bump=(vec2(n2(r*5.3+9.),n2(r*5.3+27.))-.5)*.8;vec3 nrm=normalize(vec3(q*2.2+bump,sqrt(max(0.,1.-d*d))+.3));
        float lit=dot(nrm,sunV)*.5+.5,up=nrm.y*.5+.5;
        vec3 shade=mix(vec3(.50,.48,.47),vec3(.66,.72,.84),up)*.62+vec3(1.,.93,.82)*lit*lit*.62;shade*=.82+.36*n;
        float a=dens*(.8+.2*n)*c.a*1.15;gl_FragColor=vec4(c.rgb*shade*a,a);}`});billows(mat);return mat}

  // ---- a Graphics choice beside the game's other options
  function menu(doc=typeof document!=="undefined"?document:null){
    const box=doc?.querySelector("#menu .opts");if(!box||doc.getElementById("oGfx"))return;
    const lab=doc.createElement("label"),sel=doc.createElement("select");lab.textContent="Graphics ";sel.id="oGfx";sel.setAttribute("aria-label","Graphics quality");
    for(const[v,n]of[["auto","Auto"],["low","Low"],["medium","Medium"],["high","High"],["ultra","Ultra"]]){const o=doc.createElement("option");o.value=v;o.textContent=n;sel.append(o)}
    const show=()=>{sel.value=auto?"auto":tier;sel.options[0].textContent=auto?"Auto ("+tier[0].toUpperCase()+tier.slice(1)+")":"Auto"};
    sel.onchange=()=>set(sel.value);listeners.add(show);show();lab.append(sel);box.insertBefore(lab,doc.getElementById("oPad")||null)}
  function dispose(){renderer.render=raw;renderer.toneMapping=base.tone;C.fog_pars_vertex=keep.fpv;C.fog_vertex=keep.fv;C.fog_pars_fragment=keep.fpf;C.fog_fragment=keep.ff;C.tonemapping_fragment=keep.tf;C.tonemapping_pars_fragment=keep.tpf;C.roughnessmap_fragment=keep.rf;C.metalnessmap_fragment=keep.mf;C.normal_fragment_maps=keep.nf;hdr?.dispose();for(const c of chain)c.dispose()}
  apply();
  return{art,set,info,menu,follow,particles,particleData,dispose,onChange:f=>{listeners.add(f);return()=>listeners.delete(f)},get tier(){return tier},get auto(){return auto}};
}
