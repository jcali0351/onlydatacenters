// GAME-MATERIALS-001 · surfaces for Total Demolition: photographed colour, relief and roughness for walls, roofs and ground.
// Owner: Fable (visual direction). Looks only: nothing here is read by movement, aiming, damage, scoring or saves.
//
// The town's buildings are boxes drawn by one material that paints brick, boards and shingles by formula, flat to the light.
// This module gives that material real surfaces. Every layer below has a colour picture, a normal map, a roughness map and a
// height map, and repeats in metres, so a brick is the same size on every wall. A chunk keeps its own colour: the layer supplies
// the variation around its average, so the town's palette does not change.
//
// It is the player's choice ("Enhanced visuals" in the menu) and starts off: until it is asked for, nothing is fetched on any tier and
// every shader is the one the game built before. Once asked for: Low still draws the old formulas and downloads nothing, Medium
// loads the layers at 512 px, High and Ultra at 1024 px, and they switch on only while the game says nobody is in a game.
// If a file fails to load, or a shader anchor has moved, the old formulas stay.
// Sources and licences are recorded in cms/rampage/TEXTURES.md. tools/td_textures.py builds the layers from pinned originals.
export const SURF_VERSION="MAT-002";
/* LAYERS: written by tools/td_textures.py build, do not edit by hand */
export const LAYERS=[
  {"key":"asphalt","tile":[3.0,3.0],"mean":[0.0979,0.0963,0.0856],"rough":0.771,"tint":0.0,"metal":0.0,"v":"1fdeda95"},
  {"key":"concrete","tile":[3.0,3.0],"mean":[0.0916,0.0934,0.0877],"rough":0.542,"tint":0.55,"metal":0.0,"v":"2d892e86"},
  {"key":"brick","tile":[1.25,1.25],"mean":[0.1375,0.0872,0.0724],"rough":0.532,"tint":0.55,"metal":0.0,"v":"9b28cc01"},
  {"key":"slate","tile":[5.4,5.036],"mean":[0.1499,0.1441,0.1269],"rough":0.513,"tint":0.78,"metal":0.0,"v":"6b516bdc"},
  {"key":"metal","tile":[2.7,2.7],"mean":[0.0945,0.0929,0.0787],"rough":0.522,"tint":0.85,"metal":0.4,"v":"53f1f769"},
  {"key":"plaster","tile":[2.0,2.0],"mean":[0.2469,0.2237,0.1806],"rough":0.908,"tint":1.0,"metal":0.0,"v":"46b49515"},
  {"key":"lawn","tile":[2.0,2.0],"mean":[0.1164,0.1784,0.0539],"rough":0.686,"tint":0.0,"metal":0.0,"v":"f157649a"},
  {"key":"turf","tile":[2.51,2.51],"mean":[0.1033,0.1248,0.0409],"rough":0.937,"tint":0.0,"metal":0.0,"v":"d8231935"},
  {"key":"soil","tile":[1.95,1.95],"mean":[0.0868,0.068,0.0446],"rough":0.524,"tint":0.0,"metal":0.0,"v":"e330bd99"},
  {"key":"gravel","tile":[2.0,2.0],"mean":[0.3677,0.3495,0.3016],"rough":0.474,"tint":0.0,"metal":0.0,"v":"b62a7daa"},
  {"key":"siding","tile":[1.44,1.44],"mean":[0.7777,0.7777,0.7777],"rough":0.57,"tint":1.0,"metal":0.0,"v":"c2216b18"}];
/* /LAYERS */
export const SIZES={low:0,medium:512,high:1024,ultra:1024};
const at=k=>LAYERS.findIndex(l=>l.key===k);

// ---- street lamps at night. The sixteen nearest standing lamps light walls and ground by hand, as a warm pool under each head.
// Rain and night are for review. Their code sits behind SURF_MOOD, which is set the first time either is asked for, so the shaders the
// game builds by default hold the day, dry look and nothing else.
const LAMPS=16;
const LAMP_F=`
#ifdef SURF_MOOD
uniform vec3 uLamp[${LAMPS}];
vec3 surfLamps(vec3 P,vec3 N){vec3 sum=vec3(0.);
  for(int i=0;i<${LAMPS};i++){if(uLamp[i].z<=0.)continue;vec3 L=vec3(uLamp[i].x,5.1,uLamp[i].y)-P;float d2=dot(L,L);sum+=uLamp[i].z*max(0.,dot(N,L))*inversesqrt(d2)/(1.+d2*.05);}
  return sum*vec3(1.,.72,.4)*uSurf.z*3.;}
#endif
`;
// ---- windows. Glass is left to mirror the sky map; behind it is a room, drawn from where the eye's ray ends up inside it,
// so it has depth and shifts as you walk past. Curtains or a blind hang at the glass. At night (uSurf.z) some rooms have a lamp on.
// uv runs 0 to 1 across the opening, size is the opening in metres, id picks the room's furnishing.
const COMMON="#include <common>"; // three declares the eye-space position before this line, so the window code goes after it
const WIN_V=`
#ifdef SURFACES
varying vec2 vWin;varying vec2 vWsz;varying float vWid;
#endif
`;
const winF=withSurf=>`
#ifdef SURFACES
${withSurf?"uniform vec4 uSurf;":""}varying vec2 vWin;varying vec2 vWsz;varying float vWid;
float wh(float n){return fract(sin(n*91.345+7.13)*47453.5453);}
vec3 surfWindow(vec2 uv,vec2 size,float id,vec3 nView,out vec3 f0){
  mat3 toWorld=transpose(mat3(viewMatrix));size=max(size,vec2(.3));id=floor(id*4096.+.5)/4096.; // one value for the whole pane, whatever the rasteriser does to it
  vec3 d=toWorld*normalize(-vViewPosition),n=normalize(toWorld*nView);
  vec3 t=cross(vec3(0.,1.,0.),n);t=dot(t,t)>1e-4?normalize(t):vec3(1.,0.,0.);
  vec3 r=vec3(dot(d,t),d.y,max(.04,-dot(d,n)));r.x=abs(r.x)<1e-4?1e-4:r.x;r.y=abs(r.y)<1e-4?1e-4:r.y; // the eye's ray in the room's own axes: across, up, inward
  float night=uSurf.z,h1=wh(id),h2=wh(id+.37),h3=wh(id+.71);
  // the room: 0.9 m of wall either side of the opening, the floor 0.95 m below the sill, the ceiling 0.45 m above the head, 3.4 m deep
  vec3 p=vec3(uv*size,0.),lo=vec3(-.9,-.95,0.),hi=vec3(size.x+.9,size.y+.45,3.4),tt=(mix(lo,hi,step(0.,r))-p)/r;
  float tm=min(tt.x,min(tt.y,tt.z));vec3 q=p+r*tm;
  vec3 wall=mix(vec3(.6,.53,.43),vec3(.42,.5,.52),step(.5,h2))*(.75+.5*h3),c;
  if(tt.z<=tm+1e-5){c=wall;float cx=mix(lo.x,hi.x,.25+.5*h3); // the back wall, with a door or a picture on it
    if(h1>.5){if(abs(q.x-cx)<.43&&q.y<lo.y+2.05)c=vec3(.2,.13,.08)*(abs(q.x-cx)<.38&&q.y<lo.y+2.?1.:.55);}
    else{vec2 fr=abs(q.xy-vec2(cx,lo.y+1.6))-vec2(.4,.28);float fm=max(fr.x,fr.y);if(fm<0.)c=fm>-.045?vec3(.14,.1,.07):mix(vec3(.2,.32,.42),vec3(.55,.5,.38),step(.5,h3));}}
  else if(tt.y<=tm+1e-5)c=r.y>0.?vec3(.82,.8,.74):vec3(.27,.18,.11)*(.82+.18*step(.5,fract(q.x*2.8))); // ceiling, or floorboards
  else c=wall*.8;
  vec3 dl=q-vec3(size.x*.5,hi.y-.3,1.7),lamp=mix(vec3(1.,.7,.4),vec3(.95,.85,.7),h2)*(2.6/(1.+.45*dot(dl,dl)));
  float lit=step(.45,h1)*night,dayIn=exp(-q.z*.5)*(.4+.6*smoothstep(lo.y,hi.y,q.y+q.z*.35));
  vec3 room=c*(vec3(.5,.56,.66)*dayIn*.42*(1.-night)+lamp*lit+vec3(.006,.009,.018)*night);
  float cw=.08+.2*h2,pair=step(.28,h3)*(1.-smoothstep(cw-.015,cw,min(uv.x,1.-uv.x))),blind=step(h3,.28)*step(.82-.45*h1,uv.y);
  vec3 cloth=mix(vec3(.74,.7,.62),mix(vec3(.5,.27,.24),vec3(.3,.38,.44),step(.5,h2)),step(.72,h1))*(.8+.2*sin(uv.x*size.x*42.));
  vec3 dress=mix(cloth,vec3(.7,.68,.62)*(.72+.28*step(.35,fract(uv.y*size.y*22.))),blind);
  room=mix(room,dress*(vec3(.75,.8,.9)*.5*(1.-night)+vec3(1.,.72,.42)*1.1*lit+vec3(.008,.011,.02)*night),max(pair,blind));
  // what the glass mirrors: the sky above a rough line of roofs across the street, much less below it
  vec3 rf=reflect(d,n);float line=.07+.17*wh(floor(atan(rf.x,rf.z)*4.+id*3.));
  f0=vec3(.16,.18,.2)*mix(.28,1.,smoothstep(line-.03,line+.03,rf.y));
  return room*(1.-(.06+.94*pow(1.-max(0.,-dot(d,n)),5.)));}
#endif
`;
// The town's fittings (casings, panes, shopfronts) share one shader in the game; surface 1 is glazing and surface 5 a pane with drawn rails.
export const FITTING_ANCHORS={vertex:"surface=part;",emissive:"#include <emissivemap_fragment>",pars:"varying float surface;"};
export function patchFitting(vertex,fragment){
  const A=FITTING_ANCHORS;if(!vertex.includes(A.vertex)||[A.emissive,A.pars,COMMON].some(a=>!fragment.includes(a)))return null;
  return{vertex:WIN_V+vertex.replace(A.vertex,A.vertex+`
#ifdef SURFACES
vWin=position.xy+.5;vWsz=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vWid=fract(dot(floor(instanceMatrix[3].xyz*4.),vec3(.1271,.3117,.2543)));
#endif
`),fragment:fragment.replace(COMMON,COMMON+winF(true)).replace(A.emissive,A.emissive+`
#ifdef SURFACES
{float glz=0.;if(surface>.5&&surface<1.5)glz=1.;else if(surface>4.5){vec2 pn=abs(vMapUv-.5);glz=smoothstep(.012,.036,min(min(pn.x,pn.y),.5-max(pn.x,pn.y)));}
 if(glz>.001){vec3 f0;vec3 room=surfWindow(vWin,vWsz,vWid,nonPerturbedNormal,f0);diffuseColor.rgb=mix(diffuseColor.rgb,f0,glz);roughnessFactor=mix(roughnessFactor,.05,glz);metalnessFactor=mix(metalnessFactor,1.,glz);normal=normalize(mix(normal,nonPerturbedNormal,glz));totalEmissiveRadiance+=room*glz;}}
#endif
`)}}

// ---- the chunk material (walls, roofs, rubble). Kinds are the game's K table: plain 0, brick 1, siding 2, shingle 3, glass 4, ribs 5, concrete 6, rack 7.
const PARS_V=`
#ifdef SURFACES
varying vec3 vTl;varying vec3 vBl;varying vec3 vT3;varying vec3 vB3;varying vec3 vO;
#endif
`+WIN_V;
// Which way a layer runs on each face. Walls: across and up. Tops: along x and z. Roof slopes carry their fall line in the kind
// (3.0 up the chunk's +x, 3.1 -x, 3.2 +z, 3.3 -z), so courses run along the ridge and lap downhill on both sides of it.
const MAIN_V=`
#ifdef SURFACES
{vec3 a3=abs(normal);vec3 tl=a3.x>.5?vec3(0.,0.,1.):vec3(1.,0.,0.),bl=a3.y>.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
 if(aSize.w>2.5&&aSize.w<3.5&&a3.y>.5){float rc=floor(fract(aSize.w)*10.+.5);if(rc<.5){tl=vec3(0.,0.,1.);bl=vec3(1.,0.,0.);}else if(rc<1.5){tl=vec3(0.,0.,1.);bl=vec3(-1.,0.,0.);}else if(rc>2.5&&rc<3.5){bl=vec3(0.,0.,-1.);}}
 vTl=tl;vBl=bl;vO=aOrig;
 #ifdef USE_INSTANCING
 mat3 m3=mat3(modelViewMatrix)*mat3(instanceMatrix);
 #else
 mat3 m3=mat3(modelViewMatrix);
 #endif
 vT3=normalize(m3*tl);vB3=normalize(m3*bl);
 vec3 wt=cross(vec3(0.,1.,0.),normal);vWin=vec2(.5+dot(position,wt),position.y+.5);vWsz=vec2(abs(dot(aSize.xyz,wt)),aSize.y);vWid=fract(dot(floor(aOrig*4.),vec3(.1271,.3117,.2543)));}
#endif
`;
const parsF=n=>`
#ifdef SURFACES
uniform sampler2DArray uSC;uniform sampler2DArray uSN;uniform vec4 uSurf;uniform vec3 uSMean[${n}];uniform vec4 uSInfo[${n}];
varying vec3 vTl;varying vec3 vBl;varying vec3 vT3;varying vec3 vB3;varying vec3 vO;
vec2 surfN=vec2(0.);float surfR=-1.,surfM=0.,surfGlass=0.;
${LAMP_F}
#endif
`;
// Runs where the formulas ran. q and e are the game's own: the face's two axes in metres and the distance to the chunk's edge.
const colorF=L=>`
{float sk=floor(vK+.5);int sl=-1;
 if(sk<.5)sl=${L.plaster};else if(sk<1.5)sl=an.y<.5?${L.brick}:${L.concrete};else if(sk<2.5)sl=an.y<.5?${L.siding}:${L.plaster};else if(sk<3.5)sl=${L.slate};else if(sk>4.5&&sk<5.5)sl=${L.metal};else if(sk>5.5&&sk<6.5)sl=${L.concrete};
 if(sl>=0){vec4 si=uSInfo[sl];vec3 suv=vec3(vec2(dot(vP,vTl),dot(vP,vBl))/si.xy,float(sl));vec4 sc=texture(uSC,suv),sn=texture(uSN,suv);
  vec3 own=diffuseColor.rgb,rel=sc.rgb/uSMean[sl];if(sl==${L.brick})own=mix(own,vec3(.16,.097,.067),.2);else if(sl==${L.plaster})rel=mix(vec3(1.),rel,.5); // paint and trim: half the plaster's blotches
  float hi=max(sc.r,max(sc.g,sc.b)),lo=min(sc.r,min(sc.g,sc.b)),tint=si.z;if(sl==${L.brick})tint*=smoothstep(.1,.3,(hi-lo)/max(hi,.02)); // mortar stays grey
  diffuseColor.rgb=mix(sc.rgb,own*rel,tint)*(.91+.18*ns(q*.31+vec2(3.1,7.7)));
  if(sk<.5)diffuseColor.rgb*=mix(.78,1.,smoothstep(0.,.05,e));else if(sk>5.5)diffuseColor.rgb*=mix(.76,1.,smoothstep(0.,.03,e));
  surfN=sn.xy*2.-1.;surfR=sn.z;surfM=si.w;
#ifdef SURF_MOOD
  if(uSurf.y>.001){float up=sk>2.5&&sk<3.5?1.:smoothstep(.2,.8,an.y);diffuseColor.rgb*=mix(1.,mix(.86,.64,up),uSurf.y);surfR*=mix(1.,mix(.8,.36,up),uSurf.y);} // rain: darker and glossier, most of all on what faces the sky
#endif
 }
 else if(sk<4.5){diffuseColor.rgb=vec3(.03,.034,.038);surfGlass=e>.09?1.:0.;} // glass in a dark frame; the pane itself is drawn once the normal is known
 else{float row=floor(q.y/.16);float f=fract(q.y/.16);diffuseColor.rgb*=mix(.4,1.,step(.12,f));vec2 c=vec2(floor(q.x/.09),row);
  led=step(.72,h2(c))*step(.4,f)*step(f,.7)*step(fract(q.x/.09),.55)*step(.35,h2(c+floor(uT*(2.+3.*h2(c)))));}
}
`;
const ROUGH_F=`
#ifdef SURFACES
if(surfR>=0.)roughnessFactor=clamp(surfR,.09,1.);if(surfGlass>.5)roughnessFactor=.045;
#endif
`;
const METAL_F=`
#ifdef SURFACES
if(surfR>=0.)metalnessFactor=surfM;if(surfGlass>.5)metalnessFactor=1.;
#endif
`;
const GLASS_F=`
#ifdef SURFACES
if(surfGlass>.5){vec3 f0;vec3 room=surfWindow(vWin,vWsz,vWid,nonPerturbedNormal,f0);diffuseColor.rgb=f0;roughnessFactor=.05;metalnessFactor=1.;normal=nonPerturbedNormal;totalEmissiveRadiance+=room;}
#ifdef SURF_MOOD
else if(uSurf.z>.001)totalEmissiveRadiance+=diffuseColor.rgb*(1.-metalnessFactor)*surfLamps(vP,normalize(vN2));
#endif
#endif
`;
const NORMAL_F=`
#ifdef SURFACES
if(surfR>=0.){vec2 sxy=surfN*uSurf.x;normal=normalize(vT3*sxy.x+vB3*sxy.y+normal*sqrt(max(.05,1.-dot(sxy,sxy))));}
#endif
`;
// Exact pieces of the game's chunk shader that this module builds on. If one is missing the shader is left alone.
export const CHUNK_ANCHORS={
  vertex:"vP=position*aSize.xyz+aOrig;vE=(.5-abs(position))*aSize.xyz;vN2=normal;vK=aSize.w;",
  formulas:"diffuseColor.rgb*=.84+.24*ns(q*1.7)+.08*ns(q*9.);",
  after:"float raw=smoothstep(.985,.9,max(an.x,max(an.y,an.z)));",
  rough:"if(vK>3.5&&vK<4.5&&e>.09){roughnessFactor=.24;}if(vK>4.5&&vK<5.5){roughnessFactor=.5;}",
  metal:"if(vK>4.5&&vK<5.5)metalnessFactor=.35;",
  normal:"#include <normal_fragment_maps>",emissive:"#include <emissivemap_fragment>"};
export function patchChunk(vertex,fragment,layers=LAYERS){
  const A=CHUNK_ANCHORS,L=Object.fromEntries(["plaster","brick","concrete","siding","slate","metal"].map(k=>[k,layers.findIndex(l=>l.key===k)]));
  if(Object.values(L).some(i=>i<0)||!vertex.includes(A.vertex)||[A.formulas,A.after,A.rough,A.metal,A.normal,A.emissive,COMMON].some(a=>!fragment.includes(a)))return null;
  return{vertex:PARS_V+vertex.replace(A.vertex,A.vertex+MAIN_V),
    fragment:parsF(layers.length)+fragment.replace(A.formulas,"#ifdef SURFACES\n"+colorF(L)+"#else\n"+A.formulas).replace(A.after,"\n#endif\n"+A.after)
      .replace(A.rough,A.rough+ROUGH_F).replace(A.metal,A.metal+METAL_F).replace(A.normal,A.normal+NORMAL_F).replace(A.emissive,A.emissive+GLASS_F).replace(COMMON,COMMON+winF(false))}}
// ---- the ground. The game paints pictures of the ground: lawn, asphalt, sidewalks, curbs, markings, joints, stains.
// With surfaces on, a picture is painted in flat colours and read here as a plan: what it shows as lawn takes the grass layers,
// asphalt the asphalt layer, everything pale the concrete layer, and paint stays paint, worn by the road under it. The plan is also
// read blurred, so lawn meets paving along a ragged edge set by the grass itself, and a curb gets a lit and a shaded side.
// uPlan: x the metres one picture covers, y the blur (a mip level, about 0.3 m), z the picture's width in pixels.
const groundParsF=n=>`
#ifdef SURFACES
uniform sampler2DArray uSC;uniform sampler2DArray uSN;uniform vec4 uSurf;uniform vec3 uSMean[${n}];uniform vec4 uSInfo[${n}];uniform vec3 uPlan;
vec3 gNw=vec3(0.,1.,0.);float gRo=-1.;
float gh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
vec4 gC(int l,vec2 w,vec2 wx,vec2 wy){vec2 t=uSInfo[l].xy;return textureGrad(uSC,vec3(w/t,float(l)),wx/t,wy/t);}
vec4 gN(int l,vec2 w,vec2 wx,vec2 wy){vec2 t=uSInfo[l].xy;return textureGrad(uSN,vec3(w/t,float(l)),wx/t,wy/t);}
const vec3 GL=vec3(.2126,.7152,.0722);const mat2 GR=mat2(.788,.616,-.616,.788);
${LAMP_F}
#endif
`;
const groundF=L=>`
{vec3 base=diffuseColor.rgb;vec2 w=asphalt,wx=dFdx(w),wy=dFdy(w);float lum=dot(base,GL),du=.14/uPlan.x;
 vec2 px=dFdx(vMapUv)*uPlan.z,py=dFdy(vMapUv)*uPlan.z;float lod=max(uPlan.y,.5*log2(max(dot(px,px),dot(py,py))));
 vec3 soft=textureLod(map,vMapUv,lod).rgb;float sl=dot(soft,GL),lx=dot(textureLod(map,vMapUv+vec2(du,0.),lod-.6).rgb,GL),lz=dot(textureLod(map,vMapUv-vec2(0.,du),lod-.6).rgb,GL);
 vec4 lC=gC(${L.lawn},w,wx,wy);float far=smoothstep(.04,.2,max(length(wx),length(wy))); // seen from far off, a photograph gives way to its mean colour, so its repeats do not show
 float wG=smoothstep(.02,.05,soft.g-max(soft.r,soft.b*1.5)+(lC.a-.5)*.07);
 float wP=max(smoothstep(.2,.42,base.r-base.b*2.5-.1),smoothstep(.6,.78,lum))*(1.-wG);
 float wA=(1.-smoothstep(.1,.17,lum))*(1.-wG)*(1.-wP),wC=max(0.,1.-wG-wA-wP);
 vec3 col=vec3(0.);vec2 nn=vec2(0.);float ro=0.,hgt=.5;
 if(wG>.004){vec4 lN=gN(${L.lawn},w,wx,wy),tC=gC(${L.turf},w,wx,wy),tN=gN(${L.turf},w,wx,wy);
  float m1=gn(w*.11+7.),m2=gn(w*.031+19.),k=.6*smoothstep(.35,.75,m1*.6+m2*.4+(tC.a-.5)*.25); // where drier turf shows through the lawn
  vec3 g=mix(mix(lC.rgb,uSMean[${L.lawn}],far*.85),mix(tC.rgb,uSMean[${L.turf}],far*.85)*1.25,k);vec2 gx=mix(lN.xy,tN.xy,k)*2.-1.;float gr=mix(lN.z,tN.z,k);
  float bare=.7*(1.-far*.6)*smoothstep(.76,.86,gn(w*.21+31.)*.55+gn(w*.057+3.)*.45+(lC.a-.5)*.2); // worn patches of soil
  if(bare>.004){vec4 sC=gC(${L.soil},w,wx,wy),sN=gN(${L.soil},w,wx,wy);g=mix(g,sC.rgb*1.5,bare);gx=mix(gx,sN.xy*2.-1.,bare);gr=mix(gr,sN.z,bare);}
  g*=(.84+.32*m2)*clamp(lum/.17,.55,1.15);col+=g*wG;nn+=gx*wG;ro+=gr*wG;}
 if(wA+wP>.004){ // the road is looked up twice, the second time turned and larger, and the two are patched together so its cracks do not repeat
  vec2 w2=GR*w*.73+vec2(7.3,2.9),x2=GR*wx*.73,y2=GR*wy*.73;
  vec4 aC=gC(${L.asphalt},w,wx,wy),aN=gN(${L.asphalt},w,wx,wy),bC=gC(${L.asphalt},w2,x2,y2),bN=gN(${L.asphalt},w2,x2,y2);
  float pk=smoothstep(.42,.58,gn(w*.16+41.)*.75+gn(w*.53+17.)*.25+(bC.a-aC.a)*.3);
  aC=mix(aC,bC,pk);aC.rgb=mix(mix(aC.rgb,max(aC.rgb,uSMean[${L.asphalt}]*.82),.65),uSMean[${L.asphalt}],far*.8); // cracks kept as hairlines
  vec3 an=vec3(mix(aN.xy*2.-1.,(bN.xy*2.-1.)*GR,pk),mix(aN.z,bN.z,pk));
  vec3 a=mix(aC.rgb,vec3(dot(aC.rgb,GL)),.6)*vec3(.94,.99,1.07)*.85;
  float worn=.4*smoothstep(.55,.9,aC.a+(gn(w*3.1)-.5)*.5); // paint wears off the high stones
  vec3 pt=mix(base*mix(vec3(1.),aC.rgb/uSMean[${L.asphalt}],.55),a*1.7,worn);
  col+=a*mix(1.,clamp(lum/.054,.25,1.5),.85)*(.9+.2*gn(w*.045+11.))*wA+pt*wP;nn+=an.xy*(wA+wP*.6);ro+=an.z*wA+mix(an.z,.55,.5)*wP;hgt=mix(hgt,aC.a-(1.-clamp(lum/.054,0.,1.))*.9,wA+wP);}
 if(wC>.004){vec4 cC=gC(${L.concrete},w,wx,wy),cN=gN(${L.concrete},w,wx,wy);
  vec3 pave=mix(base,vec3(.2,.165,.12),smoothstep(0.,.05,base.g-max(base.r,base.b*1.5))); // bare earth where a lawn thins out at its edge
  float stain=smoothstep(.45,.85,gn(w*.083+3.)*.6+gn(w*.41+9.)*.4),streak=smoothstep(.55,.9,gn(vec2(w.x*.045,w.y*.9)+23.));
  col+=pave*mix(vec3(1.),cC.rgb/uSMean[${L.concrete}],.8)*(.93+.14*gn(w*.23+5.))*(1.-.13*stain-.07*streak)*wC;nn+=(cN.xy*2.-1.)*wC;ro+=mix(cN.z,.85,.45)*wC;hgt=mix(hgt,cC.a+.12,wC);}
 float pud=0.;
#ifdef SURF_MOOD
 if(uSurf.y>.001){float hard=1.-wG; // rain: everything darker and glossier, and water standing in the low places of road and paving
  pud=hard*uSurf.y*smoothstep(.5,.64,gn(w*.13+3.)*.6+gn(w*.41+11.)*.4+(.5-hgt)*.34);
  col*=mix(1.,mix(.86,.7,hard),uSurf.y);col=mix(col,col*.6,pud);ro=mix(mix(ro,ro*.45,uSurf.y),.03,pud);nn*=1.-pud;}
#endif
 diffuseColor.rgb=col;gRo=clamp(ro,.03,1.);
 vec2 step=vec2(lx-sl,lz-sl)/.14*(1.-smoothstep(.42,.6,max(sl,max(lx,lz))))*(1.-wG)*.3*(1.-pud); // the curb: pale stands higher than dark
 nn=nn*uSurf.x-step;gNw=normalize(vec3(nn.x,1.,nn.y));}
`;
export const GROUND_ANCHORS={grit:"diffuseColor.rgb*=.86+.35*grit*aa;",vertex:"asphalt=position.xz;",map:"#include <map_fragment>",begin:"#include <begin_vertex>",rough:"#include <roughnessmap_fragment>",normal:"#include <normal_fragment_maps>",emissive:"#include <emissivemap_fragment>"};
// The town's ground plane has its own grit formula, kept for when surfaces are off; the outer map's materials have none.
export function patchGround(vertex,fragment,layers=LAYERS){
  const A=GROUND_ANCHORS,L=Object.fromEntries(["lawn","turf","soil","asphalt","concrete"].map(k=>[k,layers.findIndex(l=>l.key===k)]));
  if(Object.values(L).some(i=>i<0)||[A.rough,A.normal,A.emissive].some(a=>!fragment.includes(a)))return null;
  const own=fragment.includes(A.grit)&&vertex.includes(A.vertex);
  if(!own){if(!fragment.includes(A.map)||!vertex.includes(A.begin)||fragment.includes("varying vec2 asphalt;"))return null;
    vertex="varying vec2 asphalt;\n"+vertex.replace(A.begin,A.begin+"\nasphalt=position.xz;");fragment="varying vec2 asphalt;\n"+fragment}
  const body="\n#ifdef SURFACES\n"+groundF(L)+(own?"#else\n"+A.grit+"\n":"")+"#endif\n";
  return{vertex,fragment:groundParsF(layers.length)+(own?fragment.replace(A.grit,body):fragment.replace(A.map,A.map+body))
    .replace(A.rough,A.rough+"\n#ifdef SURFACES\nif(gRo>=0.)roughnessFactor=gRo;\n#endif\n")
    .replace(A.normal,A.normal+"\n#ifdef SURFACES\nif(gRo>=0.)normal=normalize(mat3(viewMatrix)*gNw);\n#endif\n")
    .replace(A.emissive,A.emissive+"\n#ifdef SURFACES\n#ifdef SURF_MOOD\nif(gRo>=0.&&uSurf.z>.001)totalEmissiveRadiance+=diffuseColor.rgb*surfLamps(vec3(asphalt.x,0.,asphalt.y),gNw);\n#endif\n#endif\n")}}
// A roof chunk's fall line, packed into its kind for the shader. rx and rz are the chunk's tilt, as the game stores them.
export const roofKind=(kind,rx=0,rz=0)=>kind!==3?kind:rz?(rz>0?3:3.1):rx?(rx<0?3.2:3.3):3.4;

export function createSurfaces({THREE,renderer,gfx=null,base="cast/",warn=m=>console.warn(m),scene=null,sun=null,hemi=null,lamps=null,enabled=false}){
  const n=LAYERS.length,mats=new Set(),state={size:0,ready:false,loading:0,failed:null,bytes:0,got:0,ms:0,patched:0,skipped:0};
  const uniforms={uSC:{value:null},uSN:{value:null},uSurf:{value:new THREE.Vector4(1,0,0,0)},uLamp:{value:new Float32Array(LAMPS*3)}, // uSurf: x relief strength, y wet, z night
    uSMean:{value:new Float32Array(LAYERS.flatMap(l=>l.mean))},uSInfo:{value:new Float32Array(LAYERS.flatMap(l=>[l.tile[0],l.tile[1],l.tint,l.metal]))}};
  let asked=!!enabled;const want=()=>asked?SIZES[gfx?.tier||"high"]||0:0; // not asked for: no size on any tier, so nothing is fetched
  const watchers=new Set(),planned=[],nightly=[],quiet=[];let shown=false,moody=false,nightOn=false,leaving=false,fresh=0,idle=true,turn=0,arrived=null,held=false,stop=null;
  // calm: nobody is in a game, and the player has not chosen to play now and have the layers later (GAME-MATERIALS-002).
  const calm=()=>idle&&!held,whenCalm=()=>calm()?null:new Promise(r=>quiet.push(r));
  // A newer request, or none: whatever is being fetched for the last one is told to stop, and a loader waiting for a calm moment is let go.
  const cancel=()=>{stop?.abort();stop=null;turn++;for(const r of quiet.splice(0))r();return turn};
  // A material's two switches: SURFACES while the layers show, SURF_MOOD once rain or night has been asked for.
  const stamp=m=>{const d=m.defines||{},a=shown,b=shown&&moody;if(("SURFACES"in d)===a&&("SURF_MOOD"in d)===b)return;const n={...d};if(a)n.SURFACES="";else delete n.SURFACES;if(b)n.SURF_MOOD="";else delete n.SURF_MOOD;m.defines=n;m.needsUpdate=true};
  function flag(on){const turned=on!==shown;shown=on;
    // Ground with no shader edit of its own (the outer map) is given one only while the layers show. With them off it is the plain
    // material it was and shares its program with every other plain material, so Low and a phone build exactly what they built before.
    for(const p of planned){if(on===p.on)continue;p.on=on;if(on){p.own=p.m.onBeforeCompile;p.key=p.m.customProgramCacheKey;p.m.onBeforeCompile=p.hook;p.m.customProgramCacheKey=()=>"surf-plan"}else{p.m.onBeforeCompile=p.own;p.m.customProgramCacheKey=p.key}p.m.needsUpdate=true}
    for(const m of mats)stamp(m);
    if(turned)for(const f of watchers)try{f(on)}catch(e){warn(String(e))}}
  // Building the layers' shaders stops the picture for a second or two, and putting a new set on the graphics card stops it for a moment.
  // So a set that has arrived waits. It is put on the card and switched on only while the game says nobody is in a game (its main menu):
  // never during play, and not behind a pause or a briefing. Layers the player has unticked go at the same kind of moment.
  const make=(data,size,srgb)=>{const t=new THREE.DataArrayTexture(data,size,size,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(size>512?8:4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t};
  const settle=()=>{if(!calm())return;if(leaving){leaving=false;if(!want())drop()}
    if(arrived){const a=arrived,old=[uniforms.uSC.value,uniforms.uSN.value];arrived=null;uniforms.uSC.value=make(a.C,a.size,true);uniforms.uSN.value=make(a.N,a.size,false);for(const t of old)t?.dispose();
      state.size=a.size;state.loading=0;state.ready=true;state.ms=a.ms;fresh=2;flag(true)}};
  function drop(){cancel();arrived=null;leaving=false;fresh=0;state.loading=0;flag(false);for(const k of["uSC","uSN"]){uniforms[k].value?.dispose();uniforms[k].value=null}state.ready=false;state.size=0}
  const picture=async(u,signal)=>{const r=await fetch(u,{signal});if(!r.ok)throw new Error(u+" "+r.status);const b=await r.blob();state.bytes+=b.size;state.got++;return b};
  // The game's own opening download comes first. Until its menu is up a layer would only make the menu later: at 2 Mbps a third of
  // them (4.4 MB, some 18 s of the line) used to arrive before it. A page without that mark, or a test without a page, does not wait.
  const menuUp=()=>new Promise(r=>{const b=typeof document!=="undefined"&&document.body;if(!b||!b.dataset||b.dataset.ready||typeof MutationObserver==="undefined")return r();
    const o=new MutationObserver(()=>{if(b.dataset.ready){o.disconnect();r()}});o.observe(b,{attributes:true,attributeFilter:["data-ready"]})});
  // Fetch, decode and pack: colour with height in alpha, and normal x, y with roughness. Rows are turned so up in a picture is up on a wall.
  // Fetching is the network's work and goes on whatever the game is doing. Decoding, reading back and packing hold the page for a
  // moment each, so they wait for a calm moment, like the card and the shaders: a game in progress is never made to stutter by them.
  // Resolves true once the set is packed and handed to the card, which is the first calm moment after its last file.
  async function load(size=want()){
    if(!n)return false;if(!asked)size=0; // not asked for: nothing is fetched, whatever size is named
    // No size: Low, or not asked for. On Low they go at once (that change of tier rebuilds every shader anyway); unticked, they go at the menu.
    if(!size){cancel();arrived=null;state.loading=0;if(asked||!shown)drop();else{leaving=true;settle()}return false}
    leaving=false;
    if(size===state.loading)return state.ready; // on its way, or here and waiting for the menu
    if(size===state.size){cancel();arrived=null;state.loading=0;return true} // showing already: forget any other size on its way
    const me=cancel(),t0=performance.now(),go=stop=new AbortController();state.loading=size;arrived=null;state.failed=null;state.bytes=0;state.got=0;
    try{await menuUp();if(me!==turn)return false;
      // one layer's three files at a time, each layer as soon as the one before is in
      const files=[];let last=Promise.resolve();
      for(const l of LAYERS){const f=last=last.then(()=>Promise.all(["c","n","h"].map(s=>picture(`${base}surf-${l.key}-${s}.jpg?v=${l.v}`,go.signal))));f.catch(()=>{});files.push(f)}
      const px=size*size*4;let C=null,N=null,g=null;
      const read=img=>{g.clearRect(0,0,size,size);g.drawImage(img,0,0,size,size);img.close?.();return g.getImageData(0,0,size,size).data};
      for(let i=0;i<n;i++){const blobs=await files[i];if(me!==turn)return false; // a newer request took over
        for(let w;w=whenCalm();){await w;if(me!==turn)return false}
        const pics=await Promise.all(blobs.map(b=>createImageBitmap(b,{colorSpaceConversion:"none",premultiplyAlpha:"none"})));
        for(let w;me===turn&&(w=whenCalm());)await w; // a game started while they were decoded: they are kept for the next calm moment
        if(me!==turn){for(const q of pics)q.close?.();return false}
        if(!g){C=new Uint8Array(px*n);N=new Uint8Array(px*n);const cv=document.createElement("canvas");cv.width=cv.height=size;g=cv.getContext("2d",{willReadFrequently:true})}
        const[c,m,h]=pics.map(read);
        for(let y=0;y<size;y++){let s=(size-1-y)*size*4,d=i*px+y*size*4;for(let x=0;x<size;x++,s+=4,d+=4){C[d]=c[s];C[d+1]=c[s+1];C[d+2]=c[s+2];C[d+3]=h[s];N[d]=m[s];N[d+1]=m[s+1];N[d+2]=m[s+2];N[d+3]=255}}}
      arrived={C,N,size,ms:Math.round(performance.now()-t0)};settle();return true}
    catch(e){if(me!==turn)return false;state.failed=String(e.message||e);warn("Surfaces did not load, the town keeps its painted look: "+state.failed);drop();return false}}
  // The player chose to play now with the standard look and have the layers later. Until this is lifted nothing is decoded, packed,
  // put on the card or switched on, at the menu or anywhere else; the files keep arriving. The game lifts it the next time its main
  // menu comes up after a game, so a switch never lands on someone who is about to press a mode.
  // Chosen when a set is already on the card and showing (a fast line, its shaders still being built): the town goes back to the
  // standard look there and then, at the menu, and the packed set is kept for the next time. Nothing is fetched or decoded again.
  function later(on=true){held=!!on;
    if(held&&shown&&want()){const c=uniforms.uSC.value,m=uniforms.uSN.value;arrived||={C:c.image.data,N:m.image.data,size:state.size,ms:state.ms};state.loading||=arrived.size;
      flag(false);c.dispose();m.dispose();uniforms.uSC.value=uniforms.uSN.value=null;state.ready=false;state.size=0;fresh=0}
    return held}
  // Called from the chunk material's onBeforeCompile, after the game's own edits.
  function chunk(shader){const p=patchChunk(shader.vertexShader,shader.fragmentShader);if(!p){state.skipped++;if(state.skipped===1)warn("Surfaces: the chunk shader has changed, keeping the painted look");return false}
    shader.vertexShader=p.vertex;shader.fragmentShader=p.fragment;Object.assign(shader.uniforms,uniforms);state.patched++;return true}
  // The same, for the ground material.
  // The same, for a ground material: span is the metres its picture covers, px the picture's pixels per metre.
  function ground(shader,span=200,px=20.48){const p=patchGround(shader.vertexShader,shader.fragmentShader);if(!p){warn("Surfaces: a ground shader has changed, keeping the painted ground");return false}
    shader.vertexShader=p.vertex;shader.fragmentShader=p.fragment;Object.assign(shader.uniforms,uniforms,{uPlan:{value:new THREE.Vector3(span,Math.max(0,Math.log2(.3*px)),span*px)}});state.patched++;return true}
  // The same, for the town's fittings: their glazing and panes become windows.
  function fitting(shader){const p=patchFitting(shader.vertexShader,shader.fragmentShader);if(!p){warn("Surfaces: the fittings shader has changed, keeping the painted panes");return false}
    shader.vertexShader=p.vertex;shader.fragmentShader=p.fragment;shader.uniforms.uSurf=uniforms.uSurf;state.patched++;return true}
  function attach(...list){for(const m of list){mats.add(m);stamp(m)}}
  // The player's choice. On: fetch and pack, then switch at the menu. Off: stop any fetch; layers that are showing go at the menu.
  function enable(on){on=!!on;if(on===asked)return Promise.resolve(shown);asked=on;return load()}
  // A ground material that has no shader edit of its own: span is the metres its picture covers, px the picture's pixels per metre.
  function plan(material,span,px){planned.push({m:material,on:false,hook:s=>{ground(s,span,px)}});mats.add(material);if(shown)flag(true)}
  // ---- moods. Wet is all in the shaders. Night also turns the sun into a moon and dims the sky, the fog and what every material mirrors.
  // Whatever the game or the look module set is kept as the day value: a value that is no longer the one written here is theirs, and becomes the new day value.
  const kept={},MOON=new THREE.Color(.56,.68,1),DUSK=new THREE.Color(.35,.45,.75),DARK=new THREE.Color(.05,.06,.09),tmp=new THREE.Color();
  const day=(key,now,same=(a,b)=>a===b,copy=v=>v)=>{const k=kept[key];if(!k||!same(k.wrote,now))kept[key]={base:copy(now)};return kept[key].base},wrote=(key,v)=>{kept[key].wrote=v;return v};
  const eq=(a,b)=>a&&a.equals(b),cl=c=>c.clone();
  function lights(night){
    if(sun){const c=day("sunC",sun.color,eq,cl),i=day("sunI",sun.intensity);sun.color.copy(c).lerp(MOON,night);wrote("sunC",sun.color.clone());sun.intensity=wrote("sunI",i*(1-.89*night))}
    if(hemi){const c=day("skyC",hemi.color,eq,cl),g=day("gndC",hemi.groundColor,eq,cl),i=day("skyI",hemi.intensity);hemi.color.copy(c).lerp(DUSK,night);wrote("skyC",hemi.color.clone());hemi.groundColor.copy(g).lerp(DARK,night);wrote("gndC",hemi.groundColor.clone());hemi.intensity=wrote("skyI",i*(1-.68*night))}
    if(scene){const b=day("back",scene.backgroundIntensity??1);scene.backgroundIntensity=wrote("back",b*(1-.94*night));
      if(scene.fog?.color){const f=day("fog",scene.fog.color,eq,cl);scene.fog.color.copy(f).multiply(tmp.setRGB(1-.95*night,1-.935*night,1-.9*night));wrote("fog",scene.fog.color.clone())}
      scene.traverse(o=>{const m=o.material;if(!m)return;for(const q of Array.isArray(m)?m:[m])if(typeof q.envMapIntensity==="number"){const u=q.userData;if(u.surfEnvWrote!==q.envMapIntensity)u.surfEnv=q.envMapIntensity;q.envMapIntensity=u.surfEnvWrote=u.surfEnv*(1-.9*night)}
        else if(q.isMeshBasicMaterial&&q.color&&q.blending!==THREE.AdditiveBlending&&q.toneMapped!==false&&!q.userData.surfDim){const u=q.userData; // unlit things (far ridges, leaf cards, the skyline boards) have no light to lose, so their colour is dimmed
          if(u.surfColWrote!==q.color.getHex())u.surfCol=q.color.getHex();q.color.setHex(u.surfCol).multiply(tmp.setRGB(1-.9*night,1-.88*night,1-.82*night));u.surfColWrote=q.color.getHex()}})}}
  const spot=new THREE.Vector3(),last=new THREE.Vector3();let tick=0,lit=false;
  function near(){const a=uniforms.uLamp.value,night=uniforms.uSurf.value.z;a.fill(0);last.copy(spot);if(night<=0||!lamps)return;
    const list=lamps().map(([x,z])=>[x,z,(x-spot.x)**2+(z-spot.z)**2]).sort((p,q)=>p[2]-q[2]).slice(0,LAMPS);list.forEach(([x,z],i)=>{a[i*3]=x;a[i*3+1]=z;a[i*3+2]=1})}
  function mood(wet=0,night=0){wet=Math.min(1,Math.max(0,wet));night=Math.min(1,Math.max(0,night));
    if((wet>0||night>0)&&!moody){moody=true;for(const m of mats)stamp(m)} // the first rain or night builds their code into the shaders
    if(night>0&&!nightOn){nightOn=true;for(const f of nightly.splice(0))f()}
    uniforms.uSurf.value.y=wet;uniforms.uSurf.value.z=night;if(night>0||lit)lights(night);lit=night>0;near()}
  // Once a frame from the game, which also says whether anyone is playing: at night, keep the nearest lamps and anything the game has changed or added since.
  function frame(at,still=true){idle=still;if(quiet.length&&calm())for(const r of quiet.splice(0))r();settle();if(fresh&&shown)fresh--;if(at)spot.copy(at);if(!lit)return;const moved=(spot.x-last.x)**2+(spot.z-last.z)**2>36;if(tick++%30&&!moved)return;near();if(tick%120===1)lights(uniforms.uSurf.value.z)}
  // For a material that makes some of its own light (the haze on the far ridges, the glow through tree leaves): at night, what it finally draws is turned down to k.
  // Both of these wait for the first night: until then the material is untouched, and builds the program it always built.
  const atNight=go=>{if(nightOn)go();else nightly.push(go)};
  function dim(material,k=.1){material.userData.surfDim=true;atNight(()=>{const own=material.onBeforeCompile;
    material.onBeforeCompile=(sh,r)=>{own?.call(material,sh,r);sh.uniforms.uSurf=uniforms.uSurf;sh.fragmentShader="uniform vec4 uSurf;\n"+sh.fragmentShader.replace("#include <tonemapping_fragment>",`gl_FragColor.rgb*=mix(vec3(1.),vec3(.85,.95,1.25)*${k.toFixed(3)},uSurf.z);\n#include <tonemapping_fragment>`)};
    material.customProgramCacheKey=()=>"surf-dim"+k+(own?own.toString():"");material.needsUpdate=true})}
  // A lamp head: the pale part of a vertex-coloured model shines at night.
  function glow(material){atNight(()=>{material.onBeforeCompile=sh=>{sh.uniforms.uSurf=uniforms.uSurf;sh.fragmentShader="uniform vec4 uSurf;\n"+sh.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance+=step(.85,vColor.r)*vColor.rgb*uSurf.z*9.;\n#endif")};material.needsUpdate=true})}
  // enabled: the player asked for them. wanted: and this tier has them. loading: a set is being fetched, or is here and waiting for the
  // menu (waiting). ready: a set is on the card. on: the town is drawn with it. settled: and a whole frame has been drawn since it came on or changed.
  // later: the player chose to play now; what is here waits until the game lifts that.
  const info=()=>({version:SURF_VERSION,layers:n,size:state.size,enabled:asked,wanted:want()>0,loading:state.loading>0,waiting:!!arrived||state.loading>0&&state.got>=n*3,progress:state.loading?(arrived?1:+Math.min(1,state.got/(n*3)).toFixed(2)):state.ready?1:0,ready:state.ready,on:shown,settled:shown&&!fresh,later:held,failed:state.failed,patched:state.patched,downloadMB:+(state.bytes/1048576).toFixed(2),loadMs:state.ms,
    textureMB:state.ready?+(2*n*state.size*state.size*4*4/3/1048576).toFixed(1):0,wet:uniforms.uSurf.value.y,night:uniforms.uSurf.value.z,mood:moody});
  gfx?.onChange?.(()=>{load()});
  return{uniforms,load,enable,later,chunk,ground,fitting,attach,plan,mood,frame,glow,dim,info,layer:at,get on(){return shown},onChange:f=>{watchers.add(f);if(shown)f(true);return()=>watchers.delete(f)}};
}
