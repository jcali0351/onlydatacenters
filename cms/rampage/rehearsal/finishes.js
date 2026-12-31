// How the Progression Lab's three cosmetic finishes look on the rifle. The lab names them; the patterns are drawn here.
// They change colour only. The lab gives them a rating of 0 and so does the rehearsal.
export const FINISHES={cyan:1,alloy:2,void:3};
export function finishMaterial(THREE,from,toGun){
  const m=from.clone(),was=from.onBeforeCompile,u={finish:{value:0},toGun:{value:toGun}};m.userData={...from.userData,finish:u.finish};
  m.onBeforeCompile=(s,r)=>{was?.call(from,s,r);Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nuniform mat4 toGun;varying vec3 vGun;").replace("#include <begin_vertex>","#include <begin_vertex>\nvGun=(toGun*vec4(position,1.)).xyz;");
    s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
      uniform float finish;varying vec3 vGun;
      float fh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float hexLine(vec2 p){p*=vec2(1.,.57735);p.x*=1.;vec2 r=vec2(1.,1.),a=mod(p,r)-.5*r,b=mod(p+.5*r,r)-.5*r;a.y*=1.732;b.y*=1.732;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);float d=.5-max(g.x,dot(g,vec2(.5,.866)));float w=fwidth(d)+.012;return 1.-smoothstep(.03,.03+w*1.5,d);}`)
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      if(finish>.5){vec2 g=vGun.zy;float along=vGun.z;
        if(finish<1.5){float l=hexLine(g*62.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.10,.13),.72);diffuseColor.rgb+=vec3(.02,.30,.38)*l;totalEmissiveRadiance+=vec3(.0,.42,.55)*l*(.45+.55*smoothstep(-.3,.3,sin(along*9.)));}
        else if(finish<2.5){float b=sin(g.x*900.+sin(g.y*40.)*3.)*.5+.5,f=pow(1.-abs(dot(normalize(vNormal),vec3(0.,0.,1.))),1.4);vec3 metal=mix(vec3(.62,.36,.18),vec3(.24,.42,.62),clamp(f*1.25+sin(along*11.)*.18,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,metal*(.86+.14*b),.8);}
        else{vec2 c=g*46.,i=floor(c),q=fract(c)-.5;float t=fh(i)<.5?abs(q.x+q.y):abs(q.x-q.y);float l=1.-smoothstep(.035,.035+fwidth(c.x)*1.6,abs(t-.0)),n=1.-smoothstep(.10,.10+fwidth(c.x)*1.6,length(q));n*=step(.72,fh(i+7.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.010,.040),.86);totalEmissiveRadiance+=vec3(.38,.10,.95)*max(l*.75,n*1.5);}
      }`)};
  m.customProgramCacheKey=()=>"lab-finish"+(from.customProgramCacheKey?.()??"");return m}
export function setFinish(m,id){m.userData.finish.value=FINISHES[id]||0}
