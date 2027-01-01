/* ===================== ODC Matrix: THE 3D CAMPUS & WHITE-SPACE BUILDER (styles: cms/campus3d.css) =====================
   .dc-campus3d: parametric PBR 3D data center campus + interactive zoom-in white-space builder powered solely by
   vendor/three.module.min.js (Three.js r160). Features:
   - Mipmapped anisotropic procedural PBR textures (troweled concrete, striped asphalt, precast walls, 2ft raised floor, LED server bezels)
   - Sky dome + PMREM environment lighting + ACESFilmicToneMapping + Golden Hour / Daylight / Night Ops modes
   - Clean per-hall roofGroup cutaway (roof + cooling towers disappear cleanly on entry — never floating above racks)
   - Interactive Hall White-Space Builder: snap seismic floor rails, 42U Air & 48U Direct-Liquid racks, animated slide-in
     1U/2U/4U/8U servers & GPU trays on telescopic rails, 400V power busways, cable ladder trays, CDUs, and aisle containment
   - Thermal / Airflow & Power Flow overlays, camera fly-to presets, fullscreen mode, Undo / Auto-Fill / JSON export
   - Preserves ?id=<campus> AI campus pre-loading and dc:record "Build it in 3D" link injection. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const STILL = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const PRESETS = {
    enterprise: { mw: 20, halls: 1, cooling: "air", kv: 138 },
    hyper: { mw: 250, halls: 4, cooling: "evap", kv: 345 },
    ai: { mw: 1000, halls: 8, cooling: "liquid", kv: 500 },
  };

  const UNIT_U = 0.04445;
  const GRID_COLS = 22;
  const COL_STEP = 1.05;
  const ROW_Z = [-6.8, -4.1, -1.9, 0.8, 3.0, 5.7];
  const AISLE_MID_Z = [-5.45, -0.55, 4.35];
  const FLOOR_Y = 0.62;

  const SERVER_SPECS = {
    srv1u: { label: "1U ToR Switch", uHeight: 1, kw: 0.6, color: 0x166534, led: 0x22c55e, liquid: false },
    srv2u: { label: "2U Compute Node", uHeight: 2, kw: 1.4, color: 0x1e293b, led: 0x38bdf8, liquid: false },
    srv4u: { label: "4U NVMe Storage", uHeight: 4, kw: 2.2, color: 0x334155, led: 0xf59e0b, liquid: false },
    srv8u: { label: "8U AI GPU Tray", uHeight: 8, kw: 12.5, color: 0x0f172a, led: 0x0ea5e9, liquid: true },
  };

  function seededRand(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return [c, c.getContext("2d")];
  }

  function buildMaterialLibrary(THREE, renderer) {
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 8);
    const rand = seededRand(42069);

    function fin(canvas, rx, ry, srgb) {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = maxAniso;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    }

    // Troweled expansion-joint concrete pad (zero moire)
    const [padC, padCtx] = makeCanvas(512, 512);
    padCtx.fillStyle = "#978f82"; padCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 380; i++) {
      const x = rand() * 512, y = rand() * 512, r = 12 + rand() * 36, v = 164 + Math.floor(rand() * 20);
      const g = padCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${v},${v + 2},${v + 4},0.06)`); g.addColorStop(1, "rgba(170,175,180,0)");
      padCtx.fillStyle = g; padCtx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    padCtx.strokeStyle = "rgba(88, 97, 108, 0.34)"; padCtx.lineWidth = 2;
    for (let g = 0; g < 512; g += 128) {
      padCtx.beginPath(); padCtx.moveTo(g, 0); padCtx.lineTo(g, 512); padCtx.stroke();
      padCtx.beginPath(); padCtx.moveTo(0, g); padCtx.lineTo(512, g); padCtx.stroke();
    }
    for(let i=0;i<92000;i++){
      padCtx.fillStyle=i%2?"#fff9e51a":"#2728101f";padCtx.fillRect(rand()*512,rand()*512,rand()*2.6,rand()*2);
    }
    const padTex = fin(padC, 9, 9, true);

    // Meadow terrain
    const [grC, grCtx] = makeCanvas(512, 512);
    grCtx.fillStyle = "#bdc480"; grCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) {
      const x = rand() * 512, y = rand() * 512, r = 16 + rand() * 52, p = rand();
      const col = p < 0.35 ? "rgba(72,92,54,0.14)" : p < 0.7 ? "rgba(98,114,68,0.12)" : "rgba(116,110,76,0.08)";
      const g = grCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, "rgba(83,104,66,0)");
      grCtx.fillStyle = g; grCtx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for(let i=0;i<76000;i++){
      grCtx.fillStyle=i%2?"#dde4a552":"#142c1950";grCtx.fillRect(rand()*512,rand()*512,rand()*5,rand()*4);
    }
    const grassTex = fin(grC, 74, 74, true);

    // Asphalt perimeter highway with lane lines
    const [rdC, rdCtx] = makeCanvas(512, 512);
    rdCtx.fillStyle = "#272c33"; rdCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 280; i++) {
      const x = rand() * 512, y = rand() * 512, r = 10 + rand() * 24, v = 32 + Math.floor(rand() * 18);
      rdCtx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.15)`;
      rdCtx.beginPath(); rdCtx.arc(x, y, r, 0, Math.PI * 2); rdCtx.fill();
    }
    rdCtx.fillStyle = "#d6dde5"; rdCtx.fillRect(22, 0, 10, 512); rdCtx.fillRect(480, 0, 10, 512);
    rdCtx.fillStyle = "#e5a93c";
    for (let y = 16; y < 512; y += 96) rdCtx.fillRect(252, y, 8, 52);
    const roadTex = fin(rdC, 1, 42, true);

    // Precast architectural concrete wall panels
    const [wlC, wlCtx] = makeCanvas(512, 256);
    wlCtx.fillStyle = "#dce2e8"; wlCtx.fillRect(0, 0, 512, 256);
    wlCtx.fillStyle = "#5c6875"; wlCtx.fillRect(0, 206, 512, 50);
    wlCtx.fillStyle = "#9aa6b4"; wlCtx.fillRect(0, 26, 512, 12);
    for (let x = 0; x < 512; x += 64) {
      wlCtx.fillStyle = "rgba(255,255,255,0.2)"; wlCtx.fillRect(x + 2, 38, 28, 168);
      wlCtx.fillStyle = "rgba(65,76,90,0.42)"; wlCtx.fillRect(x, 0, 3, 256);
    }
    const wallTex = fin(wlC, 4, 1, true);

    // 2ft Raised floor tile grid
    const [flC, flCtx] = makeCanvas(512, 512);
    flCtx.fillStyle = "#d3dbe4"; flCtx.fillRect(0, 0, 512, 512);
    const step = 64;
    for (let gx = 0; gx < 8; gx++) {
      for (let gy = 0; gy < 8; gy++) {
        const s = 208 + Math.floor(((gx + gy) % 2 === 0 ? 4 : -4) + rand() * 5);
        flCtx.fillStyle = `rgb(${s},${s + 5},${s + 11})`;
        flCtx.fillRect(gx * step + 1, gy * step + 1, step - 2, step - 2);
        flCtx.fillStyle = "#909fae";
        flCtx.fillRect(gx * step + 4, gy * step + 4, 3, 3);
      }
    }
    flCtx.strokeStyle = "#94a3b8"; flCtx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      const p = i * step;
      flCtx.beginPath(); flCtx.moveTo(p, 0); flCtx.lineTo(p, 512); flCtx.stroke();
      flCtx.beginPath(); flCtx.moveTo(0, p); flCtx.lineTo(512, p); flCtx.stroke();
    }
    const floorRng=seededRand(172);
    for(let i=0;i<21000;i++){
      flCtx.fillStyle=floorRng()>.55?"rgba(0,10,22,.088)":"rgba(255,255,255,.43)";
      flCtx.fillRect(floorRng()*512,floorRng()*512,1,1);
    }
    const floorTex = fin(flC, 6, 4, true);

    // Server bezel & emissive LEDs
    const [svC, svCtx] = makeCanvas(512, 256);
    const [svEC, svECtx] = makeCanvas(512, 256);
    svCtx.fillStyle="#151d26";svCtx.fillRect(0,0,512,256);
    svECtx.fillStyle="#000";svECtx.fillRect(0,0,512,256);
    for(let row=0;row<4;row++)for(let col=0;col<8;col++){
      const x=26+col*57,y=9+row*60;
      svCtx.fillStyle="#050b13";svCtx.fillRect(x,y,55,58);
      svCtx.fillStyle="#384453";svCtx.fillRect(x+2,y+2,51,53);
      svCtx.fillStyle="#121c29";svCtx.fillRect(x+4,y+4,47,48);
      svCtx.fillStyle="#030a0f";
      for(let i=0;i<8;i++)for(let j=0;j<5;j++)svCtx.fillRect(x+6+i*5,y+6+j*5,3,3);
      svCtx.fillStyle="#344553";svCtx.fillRect(x+4,y+33,46,6);
      svCtx.fillStyle="#8995a0";svCtx.fillRect(x+5,y+33,42,1);
      svCtx.fillStyle="#647384";svCtx.fillRect(x+6,y+43,15,6);
      const led=(row+col)%5===0?"#03bdff":"#28ff9a";
      svCtx.fillStyle=led;svCtx.fillRect(x+37,y+43,8,4);
      svECtx.fillStyle=led;svECtx.fillRect(x+37,y+43,8,4);
      svECtx.fillStyle=(row*8+col)%7===0?"#ff9b3c":"#1271b4";svECtx.fillRect(x+27,y+43,4,4);
    }
    for(const x of [3,493]){
      svCtx.fillStyle="#344250";svCtx.fillRect(x,2,16,250);
      for(const y of [18,125,235]){
        svCtx.fillStyle="#8398ab";svCtx.fillRect(x+2,y-5,11,11);
        svCtx.fillStyle="#071426";svCtx.fillRect(x+5,y-2,6,6);
      }
    }
    const serverFaceTex = fin(svC, 1, 1, true);
    const serverEmissiveTex = fin(svEC, 1, 1, true);

    // Separate the matte perforated steel, satin cabinet sides and the
    // numbered mounting flanges. All racks share the same small texture set.
    const [meshC,mg]=makeCanvas(512,1024);
    const metalGradient=mg.createLinearGradient(0,0,470,0);
    metalGradient.addColorStop(0,"#142130");metalGradient.addColorStop(.45,"#374652");metalGradient.addColorStop(1,"#19212c");
    mg.fillStyle=metalGradient;mg.fillRect(0,0,512,1024);
    for(let y=22;y<1000;y+=8){
      for(let x=25+(y%16<8?4:0);x<485;x+=8){
        mg.fillStyle="#52606b";mg.fillRect(x,y+1,5,6);
        mg.fillStyle="#050b14";mg.fillRect(x,y,5,6);
      }
    }
    for(const y of [25,250,500,750,990]){
      mg.fillStyle="#172535";mg.fillRect(0,y,512,7);mg.fillStyle="#4e5e66";mg.fillRect(0,y,512,1);
    }
    const meshTex=fin(meshC,1,1,true);
    const [railC,rg]=makeCanvas(64,2048);
    rg.fillStyle="#465565";rg.fillRect(0,0,64,2048);
    rg.font="bold 19px Arial";rg.textAlign="right";
    for(let u=0;u<48;u++){
      const y=2048-(u+1)*2048/48;
      rg.fillStyle="#8e99a6";rg.fillRect(0,y,64,2);
      rg.fillStyle="#fff";rg.fillText(String(u+1),59,y+27);
      rg.fillStyle="#081523";
      for(const k of [4,17,30])rg.fillRect(6,y+k,14,9);
    }
    const railTex=fin(railC,1,1,true);
    const [panelC,pgx]=makeCanvas(512,1024);
    pgx.fillStyle=metalGradient;pgx.fillRect(0,0,512,1024);
    for(const x of [17,493]){
      pgx.fillStyle="#0c121b";pgx.fillRect(x,0,3,1024);
      pgx.fillStyle="#748594";pgx.fillRect(x+3,0,1,1024);
    }
    for(const y of [34,935]){
      for(let j=0;j<9;j++){
        pgx.fillStyle="#0b1017";pgx.fillRect(53+j*46,y,32,4);
        pgx.fillStyle="#68747f";pgx.fillRect(53+j*46,y+4,32,1);
      }
    }
    pgx.fillStyle="#080e13";pgx.fillRect(224,62,64,40);
    pgx.fillStyle="#62707a";pgx.fillRect(227,65,58,11);
    pgx.fillStyle="#afbabc";pgx.fillRect(42,860,84,42);
    pgx.fillStyle="#273340";pgx.fillRect(45,864,77,12);
    for(let x=0;x<20;x++)pgx.fillRect(46+x*3.6,882,1+x%3,15);
    const panelTex=fin(panelC,1,1,true);
    const [grainC,grain]=makeCanvas(256,256);
    const randomGrain=seededRand(852);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const v=Math.floor(125+randomGrain()*68);
      grain.fillStyle="rgb("+v+","+v+","+v+")";grain.fillRect(x,y,1,1);
    }
    const micro=fin(grainC,2,3,false);
    // Substation gravel
    const [gvC, gvCtx] = makeCanvas(512, 512);
    gvCtx.fillStyle = "#8b9196"; gvCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const x = rand() * 512, y = rand() * 512, r = 3 + rand() * 7, v = 110 + Math.floor(rand() * 55);
      gvCtx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      gvCtx.beginPath(); gvCtx.arc(x, y, r, 0, Math.PI * 2); gvCtx.fill();
    }
    const gravelTex = fin(gvC, 8, 8, true);

    // Soft puff sprite for evaporative steam plumes
    const [pfC, pfCtx] = makeCanvas(128, 128);
    const pg = pfCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
    pg.addColorStop(0, "rgba(245,250,255,0.55)");
    pg.addColorStop(0.5, "rgba(235,245,255,0.2)");
    pg.addColorStop(1, "rgba(235,245,255,0)");
    pfCtx.fillStyle = pg; pfCtx.fillRect(0, 0, 128, 128);
    const puffTex = new THREE.CanvasTexture(pfC);
    puffTex.colorSpace = THREE.SRGBColorSpace;

    const [sc,sg]=makeCanvas(128,128),shade=sg.createRadialGradient(64,64,0,64,64,64);
    shade.addColorStop(0,"#ffffff");shade.addColorStop(.22,"#ffffff73");shade.addColorStop(.62,"#ffffff14");shade.addColorStop(1,"#ffffff00");sg.fillStyle=shade;sg.fillRect(0,0,128,128);
    const [ac,ag]=makeCanvas(256,256);
    ag.filter="blur(12px)";ag.fillStyle="white";ag.fillRect(19,19,218,218);
    const signs=Array.from({length:12},(_,i)=>{
      const [c,g]=makeCanvas(384,192);
      g.fillStyle="#082742";g.fillRect(0,0,384,192);g.fillStyle="#0068e8";g.fillRect(0,0,16,192);
      g.fillStyle="white";g.font="bold 36px Arial";g.fillText("DATA HALL",40,51);
      g.font="bold 119px Arial";g.fillText(String(i+1).padStart(2,"0"),34,164);
      const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0x666666});
    });
    return {
      signs,contact:new THREE.CanvasTexture(ac),shadeTex:new THREE.CanvasTexture(sc),foliage:[0,1,2,3].map(i=>canopy(THREE,i)),
      tail:new THREE.MeshBasicMaterial({color:0xc12813}),
      lamp:new THREE.MeshStandardMaterial({color:0xfff8cc,emissive:0xffc983}),
      paint:new THREE.MeshStandardMaterial({color:0xd8d9ca}),yellow:new THREE.MeshStandardMaterial({color:0xffac15}),
      charcoal:new THREE.MeshStandardMaterial({color:0x415058,roughness:.62,metalness:.36}),
      graphite:new THREE.MeshStandardMaterial({color:0x16232b,roughness:.48}),
      concretePad: new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.88, metalness: 0.04 }),
      meadow: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0 }),
      asphalt: new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85, metalness: 0.05 }),
      roadPlain: new THREE.MeshStandardMaterial({ color: 0x474846, roughness: 0.86, metalness: 0.05 }),
      curb: new THREE.MeshStandardMaterial({ color: 0xc2c9d1, roughness: 0.82, metalness: 0.05 }),
      precastWall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.08 }),
      roofMembrane: new THREE.MeshStandardMaterial({ color: 0xd5dce3, roughness: 0.78, metalness: 0.08 }),
      darkTrim: new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.48, metalness: 0.55 }),
      galvanizedSteel: new THREE.MeshStandardMaterial({ color: 0x9fb0c2, roughness: 0.34, metalness: 0.78 }),
      transformerGreen: new THREE.MeshStandardMaterial({ color: 0x3b5849, roughness: 0.45, metalness: 0.45 }),
      copperBus: new THREE.MeshStandardMaterial({ color: 0xd97736, roughness: 0.28, metalness: 0.88 }),
      porcelain: new THREE.MeshStandardMaterial({ color: 0xc8d8e6, roughness: 0.22, metalness: 0.12 }),
      glassLobby: new THREE.MeshStandardMaterial({ color: 0x76a8cc, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.72 }),
      glassContainment: new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
      waterPond: new THREE.MeshStandardMaterial({ color: 0x274c63, roughness: 0.14, metalness: 0.35 }),
      gravel: new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.94, metalness: 0.02 }),
      raisedFloor: new THREE.MeshStandardMaterial({ map: floorTex, bumpMap:floorTex,bumpScale:.0035,roughness: 0.48, metalness: 0.12 }),
      cabinetSide:new THREE.MeshStandardMaterial({map:panelTex,roughness:.6,metalness:.24,bumpMap:micro,bumpScale:.00062}),
      ventDoor:new THREE.MeshStandardMaterial({map:meshTex,roughness:.58,metalness:.25,bumpMap:meshTex,bumpScale:.0007}),
      mountingRail:new THREE.MeshStandardMaterial({map:railTex,metalness:.32,roughness:.5}),
      rackFrame: new THREE.MeshStandardMaterial({ color: 0x1a222d, roughness: 0.42, metalness: 0.65 }),
      rackRail: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.82 }),
      serverFace: new THREE.MeshStandardMaterial({ map: serverFaceTex, emissiveMap: serverEmissiveTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.8, roughness: 0.35, metalness: 0.65 }),
      chilledPipe: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.62 }),
      warmPipe: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.62 }),
      buswayHousing: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.55 }),
      puffTex,
    };
  }

  // Periodic value noise keeps the sky seamless across the equirectangular join.
  function landscapeNoise(seed) {
    const random=seededRand(seed), values=Float32Array.from({length:65536},random);
    const at=(x,y)=>values[((y&255)<<8)+(x&255)];
    return function(x,y) {
      const a=Math.floor(x), b=Math.floor(y);
      let u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v);
      return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v;
    };
  }

  function makeSkyTexture(THREE,tod) {
    const w=matchMedia("(max-width: 760px)").matches?1024:2048,h=w/2,[c,ctx]=makeCanvas(w,h),img=ctx.createImageData(w,h);
    const noise=landscapeNoise(241), random=seededRand(17), night=tod==="night", gold=tod==="golden";
    const horizon=night?[54,76,103]:gold?[255,216,166]:[218,232,245];
    const zenith=night?[4,12,30]:gold?[51,110,166]:[30,100,172];
    const mix=(a,b,f)=>a+(b-a)*f, clamp=x=>Math.min(1,Math.max(0,x));
    const sunAngle=gold?2.29:3.65, elevation=gold?.171:.98;
    for(let j=0;j<h;j++) {
      const alt=(.5-j/h)*Math.PI, y=Math.max(0,Math.sin(alt)), dist=1/(y+.075);
      const height=1-Math.exp(-3.85*y);
      for(let i=0;i<w;i++) {
        const a=i/w*Math.PI*2, dx=Math.cos(a), dz=Math.sin(a);
        const dot=y*Math.sin(elevation)+Math.cos(alt)*Math.cos(elevation)*Math.cos(a-sunAngle);
        const angle=Math.sqrt(Math.max(0,2-2*dot));
        let density=0, shade=0;
        if(alt>0) {
          const x=dx*dist*1.5,z=dz*dist*2.45;
          let n=0;
          for(let k=1;k<=64;k*=2)n+=(noise(x*k,z*k)-.5)*Math.pow(k,-.85);
          density=clamp((n+.035)*3.4)*clamp(y*10);
          shade=clamp(.52+n*.72+.23*(noise(x*10,z*10)-.5));
        }
        const glow=Math.exp(-angle*4.8), stars=night&&alt>.08&&random()>.999?random()*173:0;
        for(let k=0;k<3;k++) {
          const sky=mix(horizon[k],zenith[k],height);
          const cloud=night?[29,42,64][k]:gold?mix([255,227,202][k],[126,142,165][k],shade):mix(255,[163,182,202][k],shade);
          let col=mix(sky,cloud,density*.83)+stars;
          if(!night)col+=glow*[175,106,43][k]+Math.exp(-angle*32)*150+(angle<.012?220:0);
          img.data[(j*w+i)*4+k]=col;
        }
        img.data[(j*w+i)*4+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
    const tex=new THREE.CanvasTexture(c);
    tex.colorSpace=THREE.SRGBColorSpace;
    return tex;
  }

  // A different branching silhouette for each species. Crossed alpha-tested
  // cards give the canopies depth while keeping the forest to a few draw calls.
  function canopy(THREE,kind) {
    const [c,g]=makeCanvas(512,512),rnd=seededRand(800+kind*121);
    const pine=kind===0;
    function stroke(x,y,X,Y,width,color) {
      g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
    }
    function leaves(x,y,r) {
      const tint=rnd()*11, hue=[111,83,96,74][kind]+rnd()*15;
      for(let i=0;i<165;i++) {
        const a=rnd()*6.283, d=r*Math.sqrt(rnd()), u=Math.cos(a)*d,v=Math.sin(a)*d*.75;
        const light=Math.max(12,19+tint+12*rnd()-v/r*18+(1-y/512)*8);
        g.fillStyle='hsl('+hue+','+(27+rnd()*24)+'%,'+light+'%)';
        const size=(pine?2.8:5)*(1+rnd()*.8);
        g.fillRect(x+u,y+v,size,size*.75);
      }
    }
    stroke(256,512,256,pine?46:217,10,"#4e4032");
    if(pine) {
      for(let i=0;i<62;i++){
        const y=444-i*6.8, spread=(.48+rnd()*.69)*y*.39;
        for(const sign of [-1,1]){
          stroke(256,y,256+spread*sign,y+22,3,"#413d28");
          for(let f=0;f<=1;f+=.18)leaves(256+sign*f*spread,y+f*22-rnd()*12,6+y*.062);
        }
      }
    } else {
      function branch(x,y,a,len,level) {
        const X=x+len*Math.sin(a),Y=y-len*Math.cos(a);
        stroke(x,y,X,Y,level*1.65,"#443d30");
        if(level>1)for(let i=-1;i<=1;i++)branch(X,Y,a*.68+i*.68+(rnd()-.5)*.76,len*(.54+rnd()*.31),level-1);
        else leaves(X,Y,17+rnd()*34);
      }
      for(let i=-2;i<=2;i++)branch(256,393+rnd()*30,i*.46,85+rnd()*23,4);
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=4;return t;
  }


  // These are illustrative curves from the original builder, not ratings or site measurements.
  function computeSpecs(p) {
    const {halls,cooling,temp,load} = p;
    const t = (temp-50)/60;
    const pue = +(cooling==="air" ? 1.21+t*.14 : cooling==="evap" ? 1.14+t*.09 : 1.09+t*.04).toFixed(2);
    const itCapacity = p.basis==="grid" ? p.mw/pue : p.mw;
    const facilityCapacity = p.basis==="grid" ? p.mw : p.mw*pue;
    const itLoadMw = itCapacity*load/100, gridMw = facilityCapacity*load/100;
    const perHallMw = itCapacity/halls;
    const gens = Math.max(2,Math.ceil(facilityCapacity*1.15/2.75));
    const xf = Math.max(2,Math.ceil(facilityCapacity/(p.kv>=345?110:65)));
    const coolingPerHall = Math.max(cooling==="evap"?6:8,Math.ceil(perHallMw/(cooling==="liquid"?2.8:cooling==="evap"?3:2.2)));
    const factor = cooling==="evap"?1800+Math.max(0,temp-30)*160:cooling==="liquid"?280+Math.max(0,temp-45)*28:25;
    const waterGpd = Math.round(itLoadMw*factor);
    const mwh = gridMw*8760;
    return {halls,perHallMw,itCapacity,facilityCapacity,itLoadMw,pue,gridMw,gens,xf,coolingPerHall,totalCooling:coolingPerHall*halls,waterGpd,mwh,cost:mwh*10*p.rate};
  }

  function checkProject(data) {
    const check = ok => { if (!ok) throw new Error("Unsupported or damaged campus project."); };
    const between = (v,a,b) => Number.isFinite(v) && v>=a && v<=b;
    const index = (v,max) => Number.isInteger(v) && between(v,0,max-1);
    function config(p) {
      check(p && between(p.mw,.01,100000) && ["it","grid"].includes(p.basis) &&
        index(p.halls-1,12) && Number.isInteger(p.halls) && ["evap","air","liquid"].includes(p.cooling) &&
        [138,230,345,500].includes(p.kv) && index(p.temp+10,121) && between(p.load,10,100) && p.load%5===0 && between(p.rate,0,1000));
    }
    if (!data.version && data.whiteSpace && data.campus) {
      data = {version:2,design:{basis:"it",load:80,temp:52,rate:10,...data.campus},layouts:[[data.hall-1,data.whiteSpace]],hall:data.hall-1,light:"golden",overlay:"pbr"};
    }
    check(data.version===2 && Array.isArray(data.layouts) && data.layouts.length<=12);
    config(data.design);
    if (data.baseline!=null) config(data.baseline);
    check(index(data.hall,data.design.halls) && ["golden","noon","night"].includes(data.light) && ["pbr","power","thermal"].includes(data.overlay));
    const seen=new Set();
    for(const [id,s] of data.layouts) {
      check(index(id,12) && !seen.has(id)); seen.add(id);
      const cell=(k,n=6)=>typeof k==="string" && /^(?:[0-9]|1[0-9]|2[01]),[0-5]$/.test(k) && +k.split(",")[1]<n;
      for(const k of ["rails","busways","cdus","trays","containments"]) {
        const list=s[k];
        check(Array.isArray(list) && list.length<=132 && new Set(list).size===list.length && list.every(v=>cell(v,k==="containments"?3:6)));
      }
      check(Array.isArray(s.racks) && s.racks.length<=132 && (s.selectedRackKey==null || cell(s.selectedRackKey)));
      const taken=new Set(s.cdus);
      for(const r of s.racks) {
        check(index(r.col,22) && index(r.row,6) && r.key===r.col+","+r.row && !taken.has(r.key) && ["rack48liq","rack42"].includes(r.type) && Array.isArray(r.servers));
        taken.add(r.key);
        const used=new Set();
        for(const item of r.servers) {
          check(typeof item.type==="string" && Object.hasOwn(SERVER_SPECS,item.type) && Number.isInteger(item.startU) && item.startU>=1);
          const end = item.startU+SERVER_SPECS[item.type].uHeight;
          check(end <= (r.type==="rack42"?43:49));
          for(let i=item.startU;i<end;i++){check(!used.has(i));used.add(i);}
        }
      }
    }
    return data;
  }


  // Engineer mode uses fictional credits and mission targets. Power and space
  // come from the same equipment catalog as the regular hall editor.
  const KIT=[
    ["rack42","Air rack",70,"42U cabinet for air-cooled equipment. Rails are included."],
    ["rack48liq","Liquid rack",125,"48U cabinet with supply and return pipes for GPU trays."],
    ["busway","Power feed",35,"A busway distributes electricity overhead to the rack."],
    ["srv1u","Switch",25,"A top-of-rack switch connects servers to the network."],
    ["srv2u","Compute",55,"This node runs applications and handles requests."],
    ["srv4u","Storage",65,"NVMe drives provide fast, persistent storage."],
    ["srv8u","GPU tray",135,"Accelerators need a liquid rack and a coolant distribution unit."],
    ["cdu","Coolant unit",90,"A CDU moves coolant between the facility loop and the liquid racks."]
  ];
  const PARTS=Object.fromEntries(KIT.map(([id,label,cost,tip])=>[id,{label,cost,tip}]));
  const JOBS=[
    ["First connection","Bring a compute rack online for a new customer.",0,["rack42","busway","srv1u","srv2u"]],
    ["Storage expansion","Add two NVMe arrays and a compute node for the storage service.",1,["rack42","busway","srv1u","srv4u","srv4u","srv2u"]],
    ["AI deployment","Deliver two GPU trays and connect a separate coolant unit in A04.",2,["rack48liq","busway","srv1u","srv8u","srv8u","cdu"]]
  ];
  const bayName=i=>"A0"+(i+1);
  const creditLimit=1200, powerLimit=40, bayCount=6;
  function shiftStats(items){
    const bays=Array.from({length:bayCount},()=>({parts:[],rack:null,used:0,kw:0,max:0}));
    let spent=0,watts=0;
    for(const [position,id] of items){
      const bay=bays[position],spec=SERVER_SPECS[id];
      bay.parts.push(id);spent+=PARTS[id].cost;
      if(spec){bay.used+=spec.uHeight;bay.kw+=spec.kw;watts+=Math.round(spec.kw*1000);}
      if(id==="rack42"||id==="rack48liq"){bay.rack=id;bay.max=id==="rack42"?42:48;}
    }
    return {bays,spent,kw:watts/1000};
  }
  function placementIssue(stats,i,id,budget=creditLimit){
    const b=stats.bays[i],spec=SERVER_SPECS[id];
    if(id==="cdu"||id==="rack42"||id==="rack48liq"){
      if(b.parts.length)return "Bay occupied. Choose an empty bay or return its parts.";
    }else{
      if(!b.rack)return "Install a cabinet in "+bayName(i)+" first.";
      if(id==="busway" && b.parts.includes(id))return "A power feed is already connected.";
      if(spec?.liquid && b.rack!=="rack48liq")return "GPU trays require a 48U liquid rack.";
      if(spec && b.used+spec.uHeight>b.max)return "Only "+(b.max-b.used)+"U free. This part needs "+spec.uHeight+"U.";
    }
    if(stats.spent+PARTS[id].cost>budget)return "Out of credits. Return unused parts to recover their cost.";
    if(stats.kw+(spec?.kw||0)>powerLimit+.0001)return "This exceeds the 40 kW IT limit. Return an extra device first.";
    return "";
  }
  function jobChecks(stats,level){
    const list=[];
    for(let j=0;j<=level;j++){
      const [,,bay,parts]=JOBS[j],counts={};
      for(const id of new Set(parts)){
        counts[id]=parts.filter(x=>x===id).length;
        const i=id==="cdu"?3:bay;
        const installed=stats.bays[i].parts.filter(x=>x===id).length;
        list.push({j,i,id,need:counts[id],installed,done:installed>=counts[id]});
      }
    }
    return list;
  }
  function readShift(text,budget=creditLimit){
    const data=JSON.parse(text);
    if(!Array.isArray(data.items)||data.items.length>60||!Number.isInteger(data.passed)||data.passed<0||data.passed>3)throw Error("Invalid work order");
    const valid=[];
    for(const item of data.items){
      if(!Array.isArray(item)||item.length!==2||!Number.isInteger(item[0])||item[0]<0||item[0]>=bayCount||
        typeof item[1]!=="string"||!Object.hasOwn(PARTS,item[1])||placementIssue(shiftStats(valid),...item,budget))throw Error("Invalid installation");
      valid.push(item);
    }
    if(jobChecks(shiftStats(valid),data.passed-1).some(x=>!x.done))throw Error("Incomplete job");
    return {items:valid,passed:data.passed};
  }

  // Career XP is shared by both game modes. An installation is a high-water
  // mark per bay and part, so undo, restart and replay never pay twice.
  const LEVELS=[
    [0,"Trainee"],[80,"Apprentice"],[200,"Technician"],[350,"Senior Technician"],
    [530,"Field Engineer"],[750,"Systems Engineer"],[1000,"Senior Engineer"],
    [1290,"Lead Engineer"],[1620,"Principal Engineer"],[2000,"Chief Engineer"]
  ];
  const XP_RATE={rack42:25,rack48liq:40,busway:20,srv1u:20,srv2u:25,srv4u:30,srv8u:45,cdu:50};
  const TALENTS=[
    ["Procurement","wallet","Add 50 credits to each build budget per point."],
    ["Field mobility","move","Move 10% faster in the hall per point."],
    ["Diagnostics","scan","Reveal power, then network, then cooling status for the selected bay."],
    ["Technical study","book","Earn 10% more XP from future work per point."]
  ];
  const HONORS=[
    ["First light","bolt","Bring the compute rack in A01 online.",100],
    ["Storage specialist","drive","Commission the two storage arrays in A02.",140],
    ["Liquid loop","snow","Finish the AI deployment in A03 and A04.",200],
    ["Independent builder","tools","Pass a free-build layout check.",100],
    ["Versatile","chip","Install all eight types of equipment across your career.",90],
    ["Systems integrator","link","Pass a workshop test with three active racks.",160]
  ];
  function newCareer(){
    return {name:"Alex Reyes",marks:{},medals:[],links:[],bonus:0,carry:0,skills:[0,0,0,0],peak:0};
  }
  function careerStats(p){
    let base=0,installs=0;
    for(const [key,n] of Object.entries(p.marks)){
      base+=XP_RATE[key.slice(1)]*n;installs+=n;
    }
    for(const m of p.medals)base+=HONORS[m][3];
    base+=p.links.length*75;
    const xp=base+p.bonus;
    let level=1;
    while(level<LEVELS.length && xp>=LEVELS[level][0])level++;
    const [start,title]=LEVELS[level-1],end=LEVELS[level]?.[0];
    return {xp,level,title,installs,next:end||null,progress:end?(xp-start)/(end-start):1,
      points:level-p.skills.reduce((sum,n)=>sum+n,0)};
  }
  function readCareer(text){
    const p=newCareer();
    if(!text)return p;
    let data;
    try{data=JSON.parse(text);}catch{return p;}
    if(!data||typeof data!=="object")return p;
    if(typeof data.name==="string"&&data.name.trim())p.name=data.name.trim().slice(0,22);
    for(let i=0;i<bayCount;i++)for(const [id] of KIT){
      const key=i+id,n=data.marks?.[key];
      const max=SERVER_SPECS[id]?Math.floor(48/SERVER_SPECS[id].uHeight):1;
      if(Number.isInteger(n)&&n>0&&n<=max)p.marks[key]=n;
    }
    if(Array.isArray(data.medals))p.medals=HONORS.map((_,i)=>i).filter(i=>data.medals.includes(i));
    if(Array.isArray(data.links))p.links=[0,1,2].filter(k=>p.medals.includes(k)&&data.links.includes(k));
    if(Number.isInteger(data.bonus)&&data.bonus>0)p.bonus=Math.min(data.bonus,Math.round(careerStats(p).xp*.30));
    if(Number.isInteger(data.carry)&&data.carry>=0&&data.carry<10)p.carry=data.carry;
    if(Number.isFinite(data.peak)&&data.peak>=0&&data.peak<=powerLimit)p.peak=data.peak;
    if(Array.isArray(data.skills)&&data.skills.length===4&&data.skills.every(n=>Number.isInteger(n)&&n>=0&&n<=3)
      &&data.skills.reduce((a,b)=>a+b,0)<=careerStats(p).level)p.skills=data.skills;
    return p;
  }
  function train(p,i){
    if(!Number.isInteger(i)||!TALENTS[i]||p.skills[i]>=3||careerStats(p).points<1)return false;
    p.skills[i]++;return true;
  }
  function careerBudget(p){return creditLimit+50*(p?.skills[0]||0);}
  function recordWork(p,items,passed,workshopTest=false){
    const before=careerStats(p),awards=[],stats=shiftStats(items);
    let earned=0;
    stats.bays.forEach(({parts},i)=>{
      for(const id of new Set(parts)){
        const key=i+id,count=parts.filter(k=>k===id).length;
        const old=p.marks[key]||0;
        if(count>old){earned+=(count-old)*XP_RATE[id];p.marks[key]=count;}
      }
    });
    function award(i){
      if(p.medals.includes(i))return;
      p.medals.push(i);awards.push(i);earned+=HONORS[i][3];
    }
    for(let j=0;j<passed;j++)award(j);
    if(workshopTest){
      award(3);
      if(stats.bays.filter(b=>b.used).length>=3)award(5);
    }
    if(KIT.every(([id])=>Object.keys(p.marks).some(k=>k.slice(1)===id)))award(4);
    p.peak=Math.max(p.peak,stats.kw);
    // Keep tenths of an XP across builds so small bonuses are not lost.
    const tenths=earned*p.skills[3]+p.carry;
    p.bonus+=Math.floor(tenths/10);p.carry=tenths%10;
    const after=careerStats(p);
    return {gain:after.xp-before.xp,promoted:after.level>before.level,levels:after.level-before.level,awards,...after};
  }

  // The lab uses preconfigured ports. Each link needs the specified network
  // and line rate, so the pairing is unambiguous without assuming negotiation.
  const PATCHES=[
    [["Management",1,"Controller"],["Compute",25,"Server"],["Storage",10,"Backup"]],
    [["Storage",25,"Array 1"],["Management",1,"Controller"],["Compute",25,"Server"],["Storage",100,"Array 2"]],
    [["Fabric A",100,"GPU 1"],["Fabric B",100,"GPU 2"],["Management",1,"Controller"],["Fabric A",25,"Gateway"],["Storage",100,"Checkpoint"]]
  ];
  function checkLink(level,device,port){
    const row=PATCHES[level];
    if(!row?.[device]||!row[port])return "Select a port on each side.";
    const [network,speed]=row[device],[to,rate]=row[port];
    if(network!==to)return "Wrong network. "+row[device][2]+" needs the "+network+" network.";
    if(speed!==rate)return "Line rate mismatch. Use the "+speed+" Gb/s port on "+network+".";
    return "";
  }
  function signOff(p,level,links){
    const row=PATCHES[level];
    if(!row||!p.medals.includes(level)||p.links.includes(level)||!Array.isArray(links)||links.length!==row.length)return 0;
    if(!row.every((_,i)=>Number.isInteger(links[i])&&!checkLink(level,i,links[i])))return 0;
    p.links.push(level);
    return 75;
  }
  // Fictional game scenarios, all prices in millions of USD. The region
  // modifies the simulation, not real-world grid or funding assumptions.
  const CAMPAIGN_SAVE="odc.campus.campaign.v1";
  const REGIONS={
    us:{name:"United States",city:"Maple Falls",code:"US",seed:7119,scale:1,stake:26,loan:24,rate:1.1,
      title:"The land grab.",intro:"Buy two homes, clear the lots and power a campus. Cheap wind makes this a good place to start.",
      streets:["Sycamore Drive","Meadow Lane","Brook Street"],clients:["Bluebird Cloud","Atlas Compute"],
      bid:3,source:"wind",stadium:"MAPLE FIELD",station:"TOWN HALL",news:"MFN"},
    cn:{name:"China",city:"Longhe",code:"CN",seed:5102,scale:1.15,stake:22,loan:29,rate:1.25,
      title:"The big contract.",intro:"Clear a riverfront district for four halls. A larger loan and high-output wind farms put the contract within reach.",
      streets:["Willow Road","River Avenue","North Lake Road"],clients:["Orchid Cloud","Crane Compute"],
      bid:4,source:"wind",stadium:"RIVER STADIUM",station:"CIVIC HALL",news:"LHN"},
    in:{name:"India",city:"Surya Nagar",code:"IN",seed:2017,scale:.76,stake:24,loan:26,rate:1.15,
      title:"The solar race.",intro:"Secure two lots and power a campus with solar and battery storage. Lower land prices leave room for expansion.",
      streets:["Lake Road","Ashoka Lane","Garden Road"],clients:["Mango Cloud","Banyan Compute"],
      bid:3,source:"solar",stadium:"SURYA OVAL",station:"TOWN HALL",news:"SNN"}
  };
  function scenario(id){
    const region=REGIONS[id];
    const bids=[
      {name:"Cloud hosting",mw:12,cost:7,income:2.1},
      {name:"AI training",mw:24,cost:11,income:3.9}
    ].map((b,i)=>({...b,client:region.clients[i],target:b.mw*region.bid}));
    const sources={
      ...(id==="in"?{solar:{name:"Solar + storage",mw:24,cost:6.5,op:.18,heat:2}}:
        {wind:{name:"Wind farm",mw:id==="cn"?24:16,cost:id==="cn"?6:5,op:.15,heat:2}}),
      gas:{name:"Gas plant",mw:48,cost:9,op:.75,heat:12},
      atom:{name:"Nuclear plant",mw:96,cost:19,op:1.25,heat:8}
    };
    const finance=[
      {name:"Venture capital",cash:32,equity:region.stake,interest:0,term:0},
      {name:"Construction loan",cash:region.loan,equity:0,interest:region.rate,term:24},
      {name:"Naming rights",cash:9,equity:0,interest:0,term:0}
    ];
    return {region,bids,sources,finance};
  }
  const DISTRICTS=Object.fromEntries(Object.keys(REGIONS).map(id=>[id,scenario(id)]));
  const saveSlot=id=>CAMPAIGN_SAVE+"."+id;
  const lotName=(id,i)=>(12+i%4*2+Math.floor(i/4)*100)+" "+REGIONS[id].streets[Math.floor(i/4)];
  const roundM=x=>Math.round(x*1e4)/1e4;
  const funds=x=>(x<0?"−":"")+"$"+Number(Math.abs(x).toFixed(2))+"M";
  const permitCost=(s,i)=>Math.round((1.05+((i*7+3)%10)*.1)*REGIONS[s.region].scale*(1+s.heat*.01)*100)/100;
  // EP measures engineering milestones. XP measures company reputation.
  const STUDIES=[
    {
      title:"Power envelope",cost:1,gain:10,
      story:"A 12 MW hall has to keep 3 MW in reserve. Each training pod draws 2 MW. How many can run at once?",
      choices:["Six pods","Four pods","Five pods"],answer:1,
      clue:"Set aside 3 MW first. Round down to a whole number of pods.",
      done:"Four pods use 8 MW. A fifth would eat into the reserve."
    },{
      title:"The benchmark",cost:2,gain:10,
      story:"A new model scores 98% on tasks it trained on. What would give you the strongest evidence that it learned something useful?",
      choices:["Run the training tasks again","Let the candidate grade itself","Test both versions on unseen tasks"],answer:2,
      clue:"The candidate may have memorized every example it saw during training.",
      done:"The new version beat its predecessor on a separate evaluation set."
    },{
      title:"Recursive improvement",cost:3,gain:20,
      story:"Each model proposes a successor. Allocate the three steps of one research cycle in order. An independent test decides which version advances.",
      choices:["Evaluate the candidate","Promote the winner","Propose a new version"],order:[2,0,1],
      clue:"First create a candidate. Compare its performance against the current version before deciding which one moves on.",
      done:"The winning model can now propose its own successor."
    }
  ];
  function engineering(s){
    return 10*(Number(s.gridBuilt)+Number(s.hallBuilt)+Number(s.won)+s.crew)+
      STUDIES.slice(0,s.research).reduce((n,r)=>n+r.gain,0);
  }
  function researchGate(s){
    const b=cityBook(s);
    if(s.research>=3)return "All research complete.";
    if(!b.online)return "Connect your first data hall to a power plant.";
    if(s.crew<=s.research)return ["Pass First connection in the engineer shift.","Complete Storage expansion in the engineer shift.","Commission the liquid-cooled AI deployment in the engineer shift."][s.research];
    if(s.research===2&&s.campus?.flagship&&s.campus.online<4)return "Commission all four wings of the west campus.";
    if(s.research===2&&b.live<b.bid.target)return "Deliver "+b.bid.target+" MW to your tenant.";
    if(s.cash<STUDIES[s.research].cost)return "Collect quarterly income or raise capital for this study.";
    return "";
  }
  function researchMove(s,sequence){
    const blocked=researchGate(s);if(blocked)return blocked;
    const study=STUDIES[s.research],answer=study.order||[study.answer];
    if(!Array.isArray(sequence)||answer.length!==sequence.length||answer.some((a,i)=>a!==sequence[i]))return study.clue;
    s.research++;s.cash=roundM(s.cash-study.cost);s.xp+=100;
    s.news=study.done+" +"+study.gain+" EP.";
    if(s.research===3){s.age="abundance";s.hold=0;s.suspended=false;s.heat=0;finishRace(s,s.region);}
    return "";
  }
  function milestones(s){
    const b=cityBook(s);
    if(b.supply)s.gridBuilt=true;
    if(b.online)s.hallBuilt=true;
    if(!s.won&&b.live>=b.bid.target&&(!s.campus?.flagship||s.campus.online===4)){
      s.won=true;s.xp+=500;return true;
    }
    return false;
  }
  function creditEngineer(s,awards){
    if(awards<=s.crew||!cityBook(s).online)return false;
    const delta=awards-s.crew;
    s.crew=awards;s.cash=roundM(s.cash+2*delta);s.xp+=100*delta;
    s.news="Commissioning bonus. +"+funds(delta*2)+", +"+delta*100+" XP and +"+delta*10+" EP. Open R&D.";
    return true;
  }
  // One independent race per playable save. Competitor scores are fictional.
  function newRace(id){
    return {rivals:Object.fromEntries(Object.keys(REGIONS).filter(n=>n!==id).map(n=>[n,0])),winner:"",finish:-1,finalEP:0};
  }
  function finishRace(s,id){
    if(s.race.winner)return;
    s.race.winner=id;s.race.finish=s.quarter;s.race.finalEP=engineering(s);
  }
  function raceStep(s){
    if(s.race.winner)return;
    const rivals=s.race.rivals;
    let best=0,first="";
    for(const id of Object.keys(rivals)){
      // Stagger each research cycle. The bid changes the opposition's opening.
      const n=REGIONS[id].seed+s.quarter*31+s.plan*5+REGIONS[s.region].seed;
      const gain=(n%7===0?3:7+n%5);
      const before=rivals[id];
      rivals[id]=Math.min(100,before+gain);
      if(rivals[id]===100&&gain/(100-before)>best){best=gain/(100-before);first=id;}
    }
    if(first){
      for(const id of Object.keys(rivals))if(id!==first)rivals[id]=Math.min(99,rivals[id]);
      finishRace(s,first);
    }
  }
  function raceRows(s){
    return Object.entries({...s.race.rivals,[s.region]:s.race.winner?s.race.finalEP:engineering(s)})
      .sort(([a,x],[b,y])=>y-x||Number(b===s.region)-Number(a===s.region));
  }
  function newDistrict(region="us"){
    return {region,race:newRace(region),night:false,age:"growth",gridBuilt:false,hallBuilt:false,research:0,seenEnd:false,phase:"plan",plan:0,sites:[5,6],lots:Array(12).fill("home"),cash:0,heat:0,offers:[],quarter:0,crew:0,won:false,xp:0,guards:0,hold:0,hearings:0,parks:0,suspended:false,wagesPaid:0,incidents:0,injuries:0,broken:[],events:[],news:"No bulldozers yet. Property values remain suspiciously high."};
  }
  // Quotes are for the first powered hall. Keep construction money separate
  // from operating income and don't assume a particular council decision.
  function campusQuote(s){
    const {bids,sources,finance,region}=DISTRICTS[s.region],hall=bids[s.plan];
    const defaultSource=sources[region.source].mw>=hall.mw?region.source:"gas";
    const source=Object.hasOwn(sources,s.generation)?s.generation:defaultSource;
    const plant=sources[source],reserve=plant.mw-hall.mw;
    // The first two purchases predate all heat from demolition and hearings.
    const land=roundM(s.sites.reduce((a,i)=>a+permitCost({region:s.region,heat:0},i),0));
    const capital=roundM(land+plant.cost+hall.cost);
    const offers=finance.slice(0,2).map(deal=>{
      const balance=roundM(deal.cash-capital);
      const net=roundM(hall.income*(100-deal.equity)/100-plant.op-deal.interest);
      return {balance,net};
    });
    return {source,plant,hall,reserve,land,capital,offers};
  }
  function firstBuild(s){
    const [a,b]=s.sites;
    if(s.phase!=="town"||s.hallBuilt||s.gridBuilt||s.lots[a]!=="land"||s.lots[b]!=="land")return null;
    const plan=campusQuote(s),amount=roundM(plan.plant.cost+plan.hall.cost);
    const draft={...s,lots:[...s.lots]};
    const reason=s.events.length?"Resolve the council hearing first.":boardMove(draft,plan.source,a)||boardMove(draft,"hall",b);
    return {amount,reason,plan,draft:reason?null:draft};
  }
  // Simulate a single generator outage against the same pooled dispatch
  // rule as the campaign. Never sell a parcel or change the player's save.
  function gridTrial(s,source,trip){
    const isolated=trip&&Object.hasOwn(DISTRICTS[s.region].sources,s.lots[source]);
    const b=cityBook(isolated?{...s,lots:s.lots.map((k,i)=>i===source?"land":k)}:s);
    const lost=cityBook(s).online-b.online;
    return {supply:b.supply,live:b.live,dark:b.halls-b.online,lost,short:Math.max(0,b.used-b.supply)};
  }
  // West campus has its own power contracts and project financing. A closed
  // tranche pays construction invoices directly and cannot be withdrawn or
  // used as spare generation in the neighborhood. All figures are fictional.
  function campusLedger(p){
    const liquid=p.cool==="liquid",grid=p.power==="grid";
    const pue=liquid?1.12:1.24,feed=grid?320:300;
    const grossMW=Math.min(250,Math.floor(feed/pue));
    const perWing=1850+(liquid?300:160)+(grid?220:320);
    const live=grossMW*p.online,draw=roundM(live*pue);
    const cost=roundM((grid?.126:.103)*draw+p.online*(liquid?7:4));
    const receipt=roundM(live*.208);
    return {pue,feed,perWing,grossMW,live,draw,cost,receipt,margin:roundM(receipt-cost),
      financed:p.online*perWing+(p.step===1?perWing-1850:p.step===2?perWing:0)};
  }
  function campusWork(s,power,cool,first=0){
    if(s.events.length||s.hold)return "Resolve the district hold before continuing.";
    if(!s.campus){
      if(![0,1,2,3].includes(first))return "Select a hall first.";
      if(!["grid","local"].includes(power)||!["liquid","dry"].includes(cool))return "Choose a power source and cooling loop.";
      const flagship=s.phase!=="town";
      if(flagship){
        const draft={...s,phase:"capital",lots:s.lots.slice(),offers:s.offers.slice()};
        const error=boardMove(draft,"raise",0);if(error)return error;
        Object.assign(s,draft);
      }
      s.campus={power,cool,online:0,step:0,flagship,order:[first,...[0,1,2,3].filter(k=>k!==first)]};
    }
    const p=s.campus;
    if(p.online>=4)return "All four wings are online.";
    const name="Wing "+"ABCD"[p.order[p.online]];
    if(p.step===0){
      p.step=1;s.news=name+" · Power and cooling contracts funded. Build the data hall next.";
    }else if(p.step===1){
      p.step=2;s.news=name+" · Hall enclosed. Commission the electrical systems to take it live.";
    }else{
      const error=boardMove(s,"quarter");if(error)return error;
      p.online++;p.step=0;s.xp+=325;s.heat=Math.min(100,s.heat+(p.power==="grid"?4:9));
      milestones(s);s.news=name+" online · "+campusLedger(p).live+" MW of IT capacity running. +325 XP.";
    }
    return "";
  }
  function cityBook(s){
    const {bids:BIDS,sources:SOURCES,finance:FINANCE}=DISTRICTS[s.region];
    const bid=BIDS[s.plan],count=type=>s.lots.filter(t=>t===type).length;
    const supply=Object.keys(SOURCES).reduce((a,k)=>a+count(k)*SOURCES[k].mw,0);
    const cost=Object.keys(SOURCES).reduce((a,k)=>a+count(k)*SOURCES[k].op,0);
    const stake=100-FINANCE[0].equity*s.offers.filter(o=>o.id===0).length;
    const due=s.offers.filter(o=>o.id===1&&o.end>s.quarter).length*FINANCE[1].interest;
    const halls=count("hall"),online=s.age==="abundance"?halls:Math.min(halls,Math.floor(supply/bid.mw));
    const income=roundM(online*bid.income*stake/100);
    const wages=roundM(s.guards*.24);
    const campus=s.campus?campusLedger(s.campus):null,extra=campus?.live||0,blocks=s.campus?.online||0;
    const net=roundM(income-cost-due-wages+(campus?.margin||0));
    return {wages,bid,supply:supply+extra,used:halls*bid.mw+extra,live:online*bid.mw+extra,net,stake,due,cost:roundM(cost+(campus?.cost||0)),income:roundM(income+(campus?.receipt||0)),
      cleared:12-count("home")-count("owned"),acquired:12-count("home"),halls:halls+blocks,online:online+blocks};
  }
  // These stable slots are part of the save format, independent of graphics quality.
  function streetscape(){
    const sites=[];
    for(const z of [-27,-9,9,27]){
      for(const x of [-25.91,2.09])sites.push({x,z:z===-27?z+1.84:z-2.27,kind:"lamp"});
      for(const x of [-23.74,-15.04,-3.22,3.94,15.14,23.68]){
        const side=z===-27?1:z===27?-1:x>0?1:-1;
        sites.push({x,z:z+side*1.79,kind:Math.abs(x)>22?"tree":Math.abs(x)>10?"rail":"hydrant"});
      }
    }
    return sites;
  }
  const streetAssets=streetscape();
  function damageStreet(s,index){
    if(s.phase!=="town"||!streetAssets[index]||s.broken.includes(index)||s.events.length)return false;
    s.broken.push(index);s.heat=Math.min(100,s.heat+2);
    s.news=({lamp:"Streetlight down",tree:"Street tree uprooted",hydrant:"Hydrant broken",rail:"Roadside fence down"})[streetAssets[index].kind]+" · +2 heat. Repair in the town menu.";
    return true;
  }
  function streetIncident(s){
    if(s.phase!=="town"||s.events.length||s.hold||s.heat<5||s.age==="abundance")return false;
    const cost=Math.min(s.cash,3);
    s.cash=roundM(s.cash-cost);s.heat=Math.min(100,s.heat+31);s.xp-=350;
    s.injuries++;s.hold=1;s.events.push("injury");
    s.news="Work stopped after a bulldozer collision. −350 XP. "+funds(cost)+" paid in compensation.";
    return true;
  }
  function cityResume(text,id="us"){
    const blank=newDistrict(id);
    try{
      const s=JSON.parse(text);
      if(!s||s.region!==id||!["plan","capital","town"].includes(s.phase)||![0,1].includes(s.plan)||
        !Array.isArray(s.lots)||s.lots.length!==12||!s.lots.every(k=>["home","owned","land","hall",...Object.keys(DISTRICTS[id].sources)].includes(k))||
        !Array.isArray(s.sites)||s.sites.length!==2||s.sites[0]===s.sites[1]||!s.sites.every(i=>Number.isInteger(i)&&i>=0&&i<12)||
        !Number.isFinite(s.cash)||s.cash<0||!Number.isInteger(s.quarter)||s.quarter<0||!Number.isInteger(s.heat)||s.heat<0||s.heat>100||
        !Array.isArray(s.offers)||s.offers.length>6||!s.offers.every(o=>[0,1,2].includes(o.id)&&Number.isInteger(o.end))||
        !Number.isInteger(s.crew)||s.crew<0||s.crew>3||typeof s.won!=="boolean")return blank;
      if(typeof s.night!=="boolean"||!["growth","abundance"].includes(s.age)||typeof s.gridBuilt!=="boolean"||typeof s.hallBuilt!=="boolean"||
        !Number.isInteger(s.research)||s.research<0||s.research>s.crew||typeof s.seenEnd!=="boolean"||
        (s.age==="abundance")!==(engineering(s)===100)||s.seenEnd&&s.age!=="abundance")return blank;
      if(typeof s.suspended!=="boolean"||!Number.isInteger(s.xp)||![0,2,4].includes(s.guards)||![0,1].includes(s.hold)||!Number.isInteger(s.hearings)||s.hearings<0||s.hearings>4||
        !Number.isInteger(s.parks)||s.parks<0||s.parks>s.hearings||!Number.isFinite(s.wagesPaid)||s.wagesPaid<0||
        !Number.isInteger(s.incidents)||s.incidents<0||typeof s.news!=="string"||!Array.isArray(s.events)||
        s.events.length>1||s.events.includes("council")&&s.hearings===0||!s.events.every(k=>["council","loss","deescalate","assault","fatal","injury"].includes(k)))return blank;
      s.broken??=[];s.injuries??=0;
      if(s.campus!==undefined){
        const c=s.campus;
        if(!c||s.phase!=="town"||!["grid","local"].includes(c.power)||!["liquid","dry"].includes(c.cool)||
          ![0,1,2,3,4].includes(c.online)||![0,1,2].includes(c.step)||c.online===4&&c.step||
          typeof c.flagship!=="boolean"||c.online&&(!s.hallBuilt||!s.gridBuilt))return blank;
        c.order??=[0,1,2,3];
        if(!Array.isArray(c.order)||c.order.length!==4||new Set(c.order).size!==4||!c.order.every(k=>[0,1,2,3].includes(k)))return blank;
      }
      if(!s.race){
        s.race=newRace(id);
        if(s.age==="abundance")finishRace(s,id);
      }
      const race=s.race;
      if(!race.rivals||Object.keys(race.rivals).length!==2||
        Object.keys(REGIONS).filter(k=>k!==id).some(k=>!Number.isInteger(race.rivals[k])||race.rivals[k]<0||race.rivals[k]>100)||
        !["",...Object.keys(REGIONS)].includes(race.winner)||!Number.isInteger(race.finish)||race.finish>s.quarter||
        !Number.isInteger(race.finalEP)||race.finalEP<0||race.finalEP>engineering(s)||
        (race.winner?race.finish<0||raceRows(s)[0][0]!==race.winner||raceRows(s)[0][1]!==100:race.finish!==-1||raceRows(s)[0][1]>=100))return blank;
      if(!Array.isArray(s.broken)||s.broken.length>streetAssets.length||new Set(s.broken).size!==s.broken.length||
         !s.broken.every(i=>Number.isInteger(i)&&i>=0&&i<streetAssets.length)||!Number.isSafeInteger(s.injuries)||s.injuries<0||
         s.events.includes("injury")&&(!s.injuries||!s.hold))return blank;
      if(!Object.hasOwn(DISTRICTS[id].sources,s.generation))delete s.generation;
      for(const [i,n] of [3,2,1].entries())if(s.offers.filter(o=>o.id===i).length>n)return blank;
      if(s.phase==="town"?!s.offers.length:s.offers.length||s.lots.some(l=>l!=="home"))return blank;
      return s;
    }catch{return blank;}
  }
  function boardMove(s,action,i){
    const {sources:SOURCES,finance:FINANCE}=DISTRICTS[s.region];
    const book=cityBook(s),lot=s.lots[i],opening=s.phase==="capital";
    const free=s.age==="abundance";
    const charge=(n,heat=0)=>{if(free)return;s.cash=roundM(s.cash-n);s.heat=Math.min(100,s.heat+heat);};
    const valid=Number.isInteger(i)&&i>=0&&i<12;
    if(action==="raise"){
      if(s.phase==="plan"||![0,1,2].includes(i)||opening&&i===2)return "Approve a plan before raising capital.";
      if(s.offers.filter(a=>a.id===i).length>=[3,2,1][i])return "That deal is fully subscribed.";
      const deal=FINANCE[i];
      s.offers.push({id:i,end:s.quarter+deal.term});
      charge(-deal.cash);
      if(opening){
        const total=s.sites.reduce((a,k)=>a+permitCost(s,k),0);
        charge(total);s.xp+=100;s.news="Two homes are vacant. Tap a gold dozer to dispatch or drive with WASD. The neighbors have started a group chat.";s.sites.forEach(k=>s.lots[k]="owned");s.phase="town";
      }
      return "";
    }
    if(s.phase!=="town")return "Close the funding round first.";
    if(action==="repair"){
      if(!s.broken.length)return "No repairs needed.";
      const cost=roundM(s.broken.length*.08);
      if(!free&&s.cash<cost)return "Raise capital before repairing the streets.";
      charge(cost);s.heat=Math.max(0,s.heat-s.broken.length);s.broken=[];
      s.news="Street repairs completed.";return "";
    }
    if(action==="hire"){
      if(s.suspended&&i)return "The investigation ends next quarter.";
      if(![0,2,4].includes(i))return "Choose a patrol size.";
      if(i===s.guards)return "That is your current roster.";
      const deposit=Math.max(0,i-s.guards)*.2;
      if(!free&&s.cash<deposit)return "The signing cost exceeds your cash.";
      charge(deposit);s.guards=i;
      s.news=i?"Security signed. Payroll is "+funds(i*.24)+" per quarter.":"Patrol stood down. No further wages are due.";
      return "";
    }
    if(action==="quarter"){
      if(free){s.quarter++;s.wagesPaid=roundM(s.wagesPaid+book.wages);return "";}
      if(book.net<0&&s.cash+book.net<0)return "Raise capital or sell a building to cover this quarter.";
      s.cash=roundM(s.cash+book.net);s.quarter++;s.wagesPaid=roundM(s.wagesPaid+book.wages);
      s.hold=0;s.suspended=false;s.xp+=book.online*5;raceStep(s);return "";
    }
    if(!valid)return "Select a parcel in the district.";
    if(action==="buy"){
      if(lot!=="home")return "You already own this lot.";
      const price=permitCost(s,i);
      if(!free&&s.cash<price)return "Raise capital to cover the buyout.";
      charge(price);s.lots[i]="owned";s.xp+=15;return "";
    }
    if(action==="doze"){
      if(s.hold)return "Demolition suspended until next quarter.";
      if(lot!=="owned")return lot==="home"?"Buy this parcel before demolition.":"There is no house to demolish here.";
      s.lots[i]="land";charge(0,9);s.xp+=35;
      if(!free&&book.cleared+1>=[2,5,8,11][s.hearings]){s.hearings++;s.events.push("council");}
      return "";
    }
    if(action==="dismantle"){
      if(!SOURCES[lot]&&lot!=="hall")return "Select a building you operate.";
      if(s.hold)return "Wait until permits resume.";
      s.lots[i]="land";charge(0,6);return "";
    }
    if(action==="sell"){
      const cost=lot==="hall"?book.bid.cost:SOURCES[lot]?.cost;
      if(!cost)return "Select a plant or hall to sell.";
      if(!free&&lot!=="hall"&&book.supply-SOURCES[lot].mw<book.used)return "Your halls still need this plant.";
      charge(-cost*.75);s.lots[i]="land";return "";
    }
    if(action!=="hall"&&!Object.hasOwn(SOURCES,action))return "Select a building.";
    if(s.hold)return "The council paused permits. Advance a quarter to lift the hold.";
    if(lot!=="land")return "Clear the land first.";
    const unit=action==="hall"?book.bid:SOURCES[action];
    if(!free&&action==="hall"&&book.used+unit.mw>book.supply)return "Add generation first. You need "+(book.used+unit.mw-book.supply)+" MW more.";
    if(!free&&s.cash<unit.cost)return "Raise another round or collect operating income.";
    charge(unit.cost,unit.heat||3);s.lots[i]=action;s.xp+=action==="hall"?200:125;
    return "";
  }
  // Board decisions and security events are fictional. Campaign reputation
  // is a separate score from the engineer's persistent training XP.
  const HEARINGS=[
    ["The lawn sign revolt","The neighbors formed a coalition before the dust settled. They want a public park and an answer about the trees."],
    ["The goose has the floor","A resident brought a live goose to testify about wetland loss. The chair granted it three minutes."],
    ["The fan club","Residents can hear the cooling fans over their karaoke league. A noise ordinance is on the agenda."],
    ["A very small opposition","The last homeowners have declared their lawns a sovereign nation. The zoning board is taking it seriously."]
  ];
  function councilVote(s,choice){
    if(s.events[0]!=="council"||![0,1,2].includes(choice))return "No active hearing.";
    if(choice===0&&s.cash<1.5)return "You need $1.5M for that commitment.";
    s.events.shift();
    if(choice===0){s.parks++;s.xp+=40;s.cash=roundM(s.cash-1.5);s.heat=Math.max(0,s.heat-24);s.news=s.parks===1?"Motion passed 5–0. The town opened a park across from City Hall. +40 XP.":"The parks department sends its thanks. And another invoice. +40 XP.";}
    if(choice===1){s.xp-=25;s.hold=1;s.heat=Math.max(0,s.heat-10);s.news="Permit review ordered. Lose 25 XP and wait one quarter to build.";}
    if(choice===2){s.xp-=85;s.heat=Math.min(100,s.heat+17);s.hold=s.heat>=60?1:0;s.news="The mayor walked out. −85 XP and +17 heat."+(s.hold?" Construction on hold.":"");}
    return "";
  }
  function incident(s,roll){
    const book=cityBook(s);
    if(s.events.length||s.heat<8)return;
    if(s.guards && s.heat>=25 && roll<.11){
      const type=roll<.008?"fatal":roll<.041?"assault":"deescalate";
      const [xp,cost,heat]=type==="fatal"?[600,6,36]:type==="assault"?[180,1.5,20]:[0,0,-4];
      s.events.push(type);s.xp-=xp;s.heat=Math.min(100,Math.max(0,s.heat+heat));
      s.cash=roundM(Math.max(0,s.cash-cost));
      if(type!=="deescalate"){s.incidents++;s.guards=0;s.hold=1;s.suspended=true;}
      s.news=type==="fatal"?"Fatal security incident. −600 XP. Operations under investigation.":type==="assault"?"Guard assault reported. −180 XP. Patrol suspended.":"A tense confrontation ended peacefully. Heat fell by 4.";
    }else if(book.supply>0&&roll>.75+s.guards*.06){
      s.cash=roundM(Math.max(0,s.cash-1.1));s.xp-=35;s.events.push("loss");s.news="Copper went missing overnight. Repairs cost up to $1.1M. −35 XP.";
    }
  }
  async function builder(host) {
    const brand = '<svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M16 2 30 9 16 16 2 9Z M2 15l14 7 14-7 M2 21l14 7 14-7"/></svg>';
    host.innerHTML = `
      <div class="studio">
        <div class="studio-head"><div class="studio-name">${brand}<div><b>Campus Studio</b><small class="save-state" role="status">Preparing project</small></div></div>
          <div class="files"><button data-do="campaign" title="Plan, finance and build your first campus">Play campaign</button><button data-do="engineer" title="Play as a data center engineer">Play engineer</button>
<button data-do="show" title="Guided tour and free roam"><span aria-hidden="true">▶</span> Explore</button>
<button data-do="open">Open</button><input type="file" accept=".json,application/json" hidden>
          <button data-do="save">Export project</button><button data-do="print">Report</button></div>
        </div>
        <div class="workspace">
          <div class="viewer">
            <div class="dc-c3-stage" tabindex="0" aria-label="3D campus. Arrow keys orbit, plus and minus zoom. Use the Hall tab for keyboard editing.">
              <canvas aria-label="Interactive perspective view of your campus"></canvas>
              <div class="views">
                <select aria-label="Time of day" title="Switch campus lighting preset (golden hour, daylight, or night)" class="light"><option value="golden">Golden hour</option><option value="noon">Daylight</option><option value="night">Night</option></select>
                <div class="seg"><button data-ov="pbr" class="is-active" title="Physically based architectural materials and textures">Realistic</button><button data-ov="thermal" title="Hot/cold aisle airflow and cooling thermal overlay">Airflow</button><button data-ov="power" title="Animated substation-to-rack electrical flow overlay">Power</button></div>
              </div>
              <div class="pins"></div>
              <div class="zoom"><button data-do="quality" aria-label="Cinematic lighting" aria-pressed="false">High</button>
<button data-do="orbit" aria-label="Start flyover" title="Start flyover" aria-pressed="false">↻</button><button data-do="markers" aria-pressed="true" aria-label="Show scene labels" title="Toggle labels">◉</button><button data-do="full" title="Expand workspace" aria-label="Expand workspace">⛶</button><button data-do="in" aria-label="Zoom in">+</button><button data-do="out" aria-label="Zoom out">−</button><button data-do="fit" aria-label="Recenter view" title="Recenter view">◎</button></div>
              <div class="dc-c3-camdock"><button data-cam="overview">Campus</button><button data-cam="substation">Substation</button><button data-cam="generators">Backup</button><button data-cam="hall">Enter hall</button><button data-cam="rack" class="dc-c3-rackcam" hidden>Rack</button></div>
              <div class="dc-c3-load" role="status">Building the campus…</div>
            </div>
            <div class="dc-c3-tip" role="status"></div>
            <div class="meters"></div>
          </div>
          <div class="panel">
            <div class="tabs"><button data-tab="design">Design</button><button data-tab="hall">Hall</button><button data-tab="learn">Learn</button><button data-tab="compare">Compare</button></div>
            <div class="body-panel">
            <form class="dc-c3-form" data-pane="design">
              <label>Campus preset<select name="preset"><option value="hyper">Hyperscale · 250 MW</option><option value="enterprise">Enterprise · 20 MW</option><option value="ai">AI campus · 1 GW</option><option value="custom">Custom design</option></select></label>
              <div class="origin" hidden></div>
              <div class="pair"><label>Capacity (MW)<input type="number" name="mw" min="0.01" max="100000" step="any" value="250" required></label>
              <label>Power basis<select name="basis"><option value="it">IT equipment</option><option value="grid">Entire facility</option></select></label></div>
              <label><span>Data halls <b class="v-halls"></b></span><input type="range" name="halls" min="1" max="12" step="1" value="4"></label>
              <label>Cooling system<select name="cooling"><option value="evap">Evaporative towers</option><option value="air">Dry air coolers</option><option value="liquid">Direct-to-chip + dry coolers</option></select></label>
              <label><span>Outdoor temperature <b class="v-temp"></b></span><input type="range" name="temp" min="-10" max="110" step="1" value="52"></label>
              <label><span>IT utilization <b class="v-load"></b></span><input type="range" name="load" min="10" max="100" step="5" value="80"></label>
              <div class="pair"><label>Grid voltage<select name="kv">${[138,230,345,500].map(v=>'<option value="'+v+'" '+(v===345?'selected':'')+'>'+v+' kV</option>').join('')}</select></label>
              <label>US cents / kWh<input type="number" name="rate" min="0" max="1000" step="any" value="10" required></label></div>
              <div class="annual"></div>
              <button class="primary" data-do="enter" type="button">Build inside a hall →</button>
            </form>
            <div data-pane="hall" hidden>
              <div class="hall-head"><select aria-label="Select hall" class="hall-number"></select><button data-do="leave">Exit hall</button></div>
              <aside class="dc-c3-dock">
              <div class="aisle-controls"><button data-do="walk">Walk aisle</button><button data-do="back" aria-label="Step back along aisle">←</button><button data-do="forward" aria-label="Step forward along aisle">→</button><button data-do="turn">Turn</button></div>
              <div class="hall-summary"></div>
              <div class="dc-c3-actions"><button data-act="undo">Undo</button><button data-act="redo">Redo</button><button data-act="fill">Fill</button><button data-act="clear">Clear</button></div>
              <div class="dc-c3-inspector" hidden><strong class="dc-c3-insp-name"></strong> · <b class="dc-c3-insp-kw"></b><div class="dc-c3-insp-sub"></div><div class="rackstrip"></div><details><summary>Installed equipment</summary><div class="equipment"></div></details></div>
              <label class="tool-picker">Active tool<select aria-label="Active hall tool"></select></label>
              <button class="dc-c3-tool is-active" data-tool="inspect" hidden>Inspect a rack</button>
              <div class="place"><label>Column<input type="number" min="1" max="22" value="7" aria-label="Column"></label><label>Row<input type="number" min="1" max="6" value="1" aria-label="Row"></label><button data-do="place">Apply tool</button></div>
              <div class="dc-c3-sec-label">1. Floor &amp; Rack Infrastructure</div><div class="dc-c3-tools"><button type="button" class="dc-c3-tool is-active" data-tool="rail"><span class="dc-c3-sw sw-rail"></span><span><strong>Floor Rails</strong><small>Seismic base</small></span></button><button type="button" class="dc-c3-tool" data-tool="rack42"><span class="dc-c3-sw sw-rack"></span><span><strong>42U Air Rack</strong><small>Standard cab</small></span></button><button type="button" class="dc-c3-tool" data-tool="rack48liq"><span class="dc-c3-sw sw-liq"></span><span><strong>48U Liquid Rack</strong><small>AI manifolds</small></span></button><button type="button" class="dc-c3-tool" data-tool="cdu"><span class="dc-c3-sw sw-cdu"></span><span><strong>CDU + Pipes</strong><small>Row cooling</small></span></button></div><div class="dc-c3-sec-label">2. Slide-In Servers (Click Rack)</div><div class="dc-c3-tools"><button type="button" class="dc-c3-tool" data-tool="srv1u"><span class="dc-c3-sw sw-net"></span><span><strong>1U Switch</strong><small>400GbE · 0.6 kW</small></span></button><button type="button" class="dc-c3-tool" data-tool="srv2u"><span class="dc-c3-sw sw-cpu"></span><span><strong>2U Compute</strong><small>Dual-CPU · 1.4 kW</small></span></button><button type="button" class="dc-c3-tool" data-tool="srv4u"><span class="dc-c3-sw sw-stor"></span><span><strong>4U Storage</strong><small>NVMe · 2.2 kW</small></span></button><button type="button" class="dc-c3-tool" data-tool="srv8u"><span class="dc-c3-sw sw-gpu"></span><span><strong>8U AI GPU</strong><small>Liquid · 12.5 kW</small></span></button></div><div class="dc-c3-sec-label">3. Overhead Rails &amp; Containment</div><div class="dc-c3-tools"><button type="button" class="dc-c3-tool" data-tool="busway"><span class="dc-c3-sw sw-bus"></span><span><strong>Power Busway</strong><small>400V rail</small></span></button><button type="button" class="dc-c3-tool" data-tool="tray"><span class="dc-c3-sw sw-tray"></span><span><strong>Cable Tray</strong><small>Fiber ladder</small></span></button><button type="button" class="dc-c3-tool" data-tool="contain"><span class="dc-c3-sw sw-cont"></span><span><strong>Containment</strong><small>Glass aisle</small></span></button><button type="button" class="dc-c3-tool is-danger" data-tool="erase"><span class="dc-c3-sw sw-erase"></span><span><strong>Remove</strong><small>Click to delete</small></span></button></div>
              </aside>
            </div>
            <div data-pane="learn" hidden><div class="lesson"></div></div>
            <div data-pane="compare" hidden><div class="comparison"></div><button class="primary" data-do="baseline">Pin current design</button><button data-do="restore">Restore pinned settings</button></div>
            </div>
          </div>
        </div>
        <details class="assumptions"><summary>How the estimates work</summary><div class="method"></div></details>
        <div class="printout"></div>
      </div>`;
    const f = $("form", host), stage = $(".dc-c3-stage", host), canvas = $("canvas", host);
    const dock = $(".dc-c3-dock", host), tip = $(".dc-c3-tip", host), insp = $(".dc-c3-inspector", host);
    const el = s => $(s, host), all = s => $$(s,host);
    const studio = el(".studio"), light = el(".light"), hallSelect = el(".hall-number");
    const camp = new URLSearchParams(location.search).get("id");
    const saveKey = "odc.studio.v2:" + (camp || "scratch");
    let presetSource = null;
    const unavailable = () => {
      el(".dc-c3-load").textContent = "3D unavailable. Enable WebGL and reload to edit the campus.";
      all("button,select,input").forEach(x=>x.disabled=true);
    };
    let THREE, renderer;
    try {
      THREE = await import(root() + "vendor/three.module.min.js");
      renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:"high-performance"});
    } catch { unavailable(); return; }
    // All model requests are deferred until a scene actually needs an actor.
    // The original local geometry stays visible while a model is loading.
    let castReady;
    function getCast(){
      return castReady??=import(root()+"cast/actors.js").then(lib=>lib.company(THREE,id=>root()+"cast/"+id+".glb"));
    }
    async function castMember(id,seed=0){
      return (await getCast()).spawn(id,seed);
    }
    if(!document.querySelector("#odc-campus-records")) {
      const browse=document.createElement("select");
      browse.setAttribute("aria-label","Load a catalogued AI campus");
      browse.add(new Option("Sample designs",""));
      browse.className="campuses";
      el(".files").prepend(browse);
      browse.onchange=()=>{
        const target=new URL(location.href);
        if(browse.value)target.searchParams.set("id",browse.value);
        else target.searchParams.delete("id");
        location.href=target.href;
      };
      fetch(root()+"dc/ai.json").then(r=>r.json()).then(list=>{
        list.sort((a,b)=>a.name.localeCompare(b.name)).forEach(item=>browse.add(new Option(item.name,item.slug)));
        browse.value=camp||"";
      }).catch(()=>browse.remove());
    }
    if (camp) {
      try {
        const ai = await fetch(root() + "dc/ai.json").then(r => r.json());
        const e = ai.find(x => x.slug === camp);
        const mw = e && (e.power_mw_planned || e.power_mw);
        if (!(mw >= 0.01 && mw <= 100000)) throw Error();
        presetSource = {mw, basis:"grid", halls: Math.max(1, Math.min(12, Math.round(mw/150))), cooling:mw>=300?"liquid":"evap", kv:345};
        f.preset.add(new Option(e.name,"campus"),0);
        f.preset.value = "campus";
        Object.entries(presetSource).forEach(([k,v])=>f.elements[k].value=v);
        el(".origin").textContent = e.name+" · Epoch AI · "+mw+" MW "+(e.power_mw_planned?"planned":"current")+" facility estimate. Layout and cooling are illustrative.";
      } catch { el(".origin").textContent = "Campus estimate unavailable. Showing an example instead."; }
      el(".origin").hidden = false;
    }
    let baseline = null, lesson = 0, currentTab = "design", selectedHall = 0, savedConfig, restoring = false;
    const history = new Map();
    const fields = ["mw","basis","halls","cooling","kv","temp","load","rate"];
    function settings() {
      return Object.fromEntries(fields.map(k=>[k,["basis","cooling"].includes(k)?f.elements[k].value:+f.elements[k].value]));
    }
    function setFields(p) {
      for (const k of fields) if (k in p) f.elements[k].value=p[k];
    }


    const compactGPU=matchMedia("(max-width: 760px)").matches || renderer.capabilities.maxTextureSize<4096;
    renderer.setPixelRatio(Math.min(compactGPU?1.2:1.6, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xc4ccd6, 0.00062);
    const camera = new THREE.PerspectiveCamera(45, 2, 0.15, 3200);

    // Keep the editable scene in linear space until the final camera pass.
    // A depth texture gives the small relief shadows at contacts and corners.
    const canGrade=renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float");
    const film=canGrade?new THREE.WebGLRenderTarget(1,1,{
      samples:compactGPU?0:Math.min(4,renderer.capabilities.maxSamples),type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType),
      minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter
    }):null;
    const gradeScene=new THREE.Scene(),frameCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const lens=new THREE.ShaderMaterial({
      depthTest:false,depthWrite:false,
      uniforms:{
        invView:{value:new THREE.Matrix4()},fieldMin:{value:new THREE.Vector3()},fieldSpan:{value:new THREE.Vector3()},probes:{value:null},
        colorMap:{value:film?.texture}, depthMap:{value:film?.depthTexture},
        texel:{value:new THREE.Vector2()}, gain:{value:1},night:{value:0},inside:{value:0},
        fieldWork:{value:0},dusk:{value:0},sunUV:{value:new THREE.Vector2()},sunWeight:{value:0}
      },
      vertexShader:`
        varying vec2 st;
        void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
      `,
      fragmentShader:`
        varying vec2 st;
        uniform highp sampler3D probes;
        uniform vec3 fieldMin,fieldSpan;
        uniform mat4 invView;
        uniform sampler2D colorMap,depthMap;
        uniform vec2 texel,sunUV;
        uniform float gain,night,dusk,inside,sunWeight,fieldWork;
        float zAt(vec2 p){
          float v=texture2D(depthMap,p).x;
          return .15/(1.-v*(1.-.15/3200.));
        }
        vec3 sampleScene(vec2 p){return texture2D(colorMap,p).rgb;}
        float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
        vec3 curve(vec3 x){
          return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
        }
        void main(){
          vec3 c=sampleScene(st);
          float z=zAt(st);
          vec4 wp=invView*vec4(st*2.-1.,texture2D(depthMap,st).r*2.-1.,1.);
          vec3 coord=(wp.xyz/wp.w-fieldMin)/fieldSpan;
          if(all(greaterThanEqual(coord,vec3(0.,-.035,0.))) && all(lessThanEqual(coord,vec3(1.)))){
            vec3 ir=texture(probes,coord).rgb;
            vec3 tint=mix(vec3(.75,.85,1.),vec3(1.,.71,.42),dusk);
            c*=1.-min(.59,ir.g*1.52);
            c+=sqrt(max(c,vec3(0.)))*(ir.r*tint*.44+ir.b*vec3(.13,.19,.29));
          }
          vec2 offsets=texel*.75;
          vec3 a=sampleScene(st+vec2(offsets.x,0.)), b=sampleScene(st-vec2(offsets.x,0.));
          vec3 d=sampleScene(st+vec2(0.,offsets.y)), e=sampleScene(st-vec2(0.,offsets.y));
          float edge=abs(lum(a-b))+abs(lum(d-e));
          c=mix(c,(a+b+d+e)*.25,.29*smoothstep(.025,.25,edge));
          float occ=0.;
          vec3 bloom=vec3(0.);
          vec2 dir=vec2(.923,.385);
          for(int i=0;i<8;i++){
            float r=float(i+1);
            vec2 diff=dir*texel*r*1.68;
            float dz1=(z-zAt(st+diff))/max(z,.01);
            float dz2=(z-zAt(st-diff))/max(z,.01);
            float valley=max(dz1+dz2-.0005*r,0.);
            occ+=smoothstep(0.,.006*r,valley)*(1.-smoothstep(.03,.17,max(abs(dz1),abs(dz2))));
            vec3 s=sampleScene(st+diff*(fieldWork>.5?.55:r*.48));
            bloom+=clamp(s-vec3(.82),0.,3.);
            dir=mat2(-.737,.676,-.676,-.737)*dir;
          }
          c*=1.-min(.49,occ*.092)*(1.-smoothstep(165.,410.,z));
          c+=bloom*(.015+.025*night);
          vec2 delta=(sunUV-st)*vec2(texel.y/texel.x,1.);
          float dist=length(delta);
          c+=sunWeight*vec3(1.,.58,.26)*(.14*exp(-dist*4.)+.95*exp(-dist*23.)+4.2*exp(-dist*96.));
          float horizon=smoothstep(200.,1200.,z);
          vec2 uv=st-.5;
          c*=gain*(1.-.57*dot(uv,uv));
          if(fieldWork>.5){
            // Soft pools of fluorescent light fall off towards the service corridors.
            float spill=smoothstep(3.,15.,z);
            c*=1.-.51*spill;
            c+=bloom*vec3(.018,.024,.026);
            c=mix(c,vec3(.019,.043,.064),.57*spill);
            c*=vec3(1.,1.02,1.035);
          }
          vec3 rgb=curve(c);
          float y=lum(rgb);
          rgb=mix(vec3(y),rgb,1.06-.15*horizon);
          rgb+=vec3(-.004,.002,.009)*(1.-y)*(.75+.25*inside);
          rgb+=vec3(.03,.006,-.027)*dusk*y;
          rgb=clamp((rgb-.18)*1.055+.18,0.,1.);
          gl_FragColor=vec4(rgb,1.);
          #include <colorspace_fragment>
        }
      `
    });
    gradeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),lens));
    let highQuality=canGrade&&!compactGPU;
    const quality=el('[data-do="quality"]');
    quality.hidden=!canGrade;
    function qualityState(){
      quality.setAttribute("aria-pressed",String(highQuality));
      quality.textContent=highQuality?"High":"Eco";
      quality.setAttribute("aria-label",quality.textContent+" graphics · Cinematic lighting");
      quality.title=highQuality?"Switch to reduced graphics":"Enable cinematic lighting";
    }
    qualityState();
    function expose(){
      if(!highQuality){renderer.render(scene,camera);return;}
      updateBounce();
      const u=lens.uniforms;
      const w=canvas.width,h=canvas.height;
      if(film.width!==w || film.height!==h)film.setSize(w,h);
      u.invView.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
      u.fieldMin.value.copy(lightMin);u.fieldSpan.value.copy(lightSpan);
      u.texel.value.set(1/w,1/h);
      u.night.value=state.tod==="night"?1:0;
      u.dusk.value=state.tod==="golden"?1:0;
      u.inside.value=state.activeHall>=0?1:0;
      u.fieldWork.value=shift?1:0;
      u.gain.value=shift?.77:state.activeHall>=0?.94:state.tod==="night"?1.2:.87;
      const src=new THREE.Vector3(-Math.cos(2.29),Math.tan(.171),Math.sin(2.29)).multiplyScalar(1600).add(camera.position).project(camera);
      u.sunUV.value.set(src.x*.5+.5,src.y*.5+.5);
      u.sunWeight.value=src.z<1 && state.tod==="golden" && state.activeHall<0?1:0;
      renderer.setRenderTarget(film);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      renderer.render(gradeScene,frameCamera);
    }

    // One diffuse bounce on a coarse voxel model. Trace a fixed distribution
    // of rays from each empty probe, then trilinearly sample the field in HDR.
    // This keeps the cost independent of the display resolution and frame rate.
    const lightMin=new THREE.Vector3(),lightSpan=new THREE.Vector3();
    let field,fieldKey="";
    function updateBounce(){
      const inside=state.activeHall>=0;
      const key=inside?"hall"+state.activeHall:"site";
      if(fieldKey===key)return;
      fieldKey=key;
      const step=inside?.38:2.5,nx=inside?84:Math.ceil(state.siteWidth/step)+4,
        nz=inside?54:Math.ceil(state.siteDepth/step)+4,ny=inside?12:7,plane=nx*ny;
      const origin=inside?interiorRoot.position:new THREE.Vector3();
      lightSpan.set(nx*step,ny*step,nz*step);
      lightMin.set(origin.x-lightSpan.x/2,inside?FLOOR_Y:0,origin.z-lightSpan.z/2);
      const voxels=new Uint8Array(plane*nz),data=new Uint8Array(plane*nz*4);
      function solid(x,z,w,h,d,type){
        const x0=Math.max(0,Math.round((x-w/2-lightMin.x)/step)),x1=Math.min(nx,Math.round((x+w/2-lightMin.x)/step));
        const z0=Math.max(0,Math.round((z-d/2-lightMin.z)/step)),z1=Math.min(nz,Math.round((z+d/2-lightMin.z)/step));
        for(let k=z0;k<z1;k++)for(let j=0;j<Math.min(ny,Math.round(h/step));j++){
          const i=k*plane+j*nx;
          voxels.fill(type,i+x0,i+x1);
        }
      }
      if(inside){
        for(const rack of ws.racks.values())solid(origin.x+colToX(rack.col),origin.z+rowToZ(rack.row),.89,2.27,1.15,2);
      } else {
        state.hallEntries.forEach(h=>solid(h.position.x,h.position.z,44,10.5,28,1));
        solid(state.generatorPos.x,state.generatorPos.z,Math.min(state.siteWidth-35,state.specs.gens*1.85),3,16,1);
        solid(state.substationPos.x,state.substationPos.z,23,4,24,2);
      }
      const rays=[],samples=32;
      for(let i=0;i<samples;i++){
        const y=(i+.5)*2/samples-1,r=Math.sqrt(1-y*y);
        const dx=r*Math.cos(i*2.39996),dz=r*Math.sin(i*2.39996);
        const path=[];
        for(let t=.6;t<10;t+=.55){
          const x=Math.round(dx*t),j=Math.round(y*t),z=Math.round(dz*t);
          const offset=x+j*nx+z*plane;
          if(offset && path.at(-1)?.offset!==offset)path.push({x,j,z,offset,energy:1-t*.079});
        }
        rays.push(path);
      }
      for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
        const idx=x+y*nx+z*plane;
        let bounce=0,shade=0,sky=0;
        if(!voxels[idx])for(const path of rays){
          for(const p of path){
            if(y+p.j<0){bounce+=.43*p.energy;break;}
            if(y+p.j>=ny){sky+=p.energy;break;}
            if(x+p.x<0||z+p.z<0||x+p.x>=nx||z+p.z>=nz)break;
            const hit=voxels[idx+p.offset];
            if(hit){
              shade+=p.energy;
              bounce+=(hit===1?.77:.09)*p.energy;
              break;
            }
          }
        }
        data[4*idx]=255*bounce/samples;
        data[4*idx+1]=255*shade/samples;
        data[4*idx+2]=255*sky/samples;
        data[4*idx+3]=255;
      }
      field?.dispose();
      field=new THREE.Data3DTexture(data,nx,ny,nz);
      field.format=THREE.RGBAFormat;field.minFilter=field.magFilter=THREE.LinearFilter;
      field.needsUpdate=true;
      lens.uniforms.probes.value=field;
    }

    // Planar reflection for the retention basin. Only the ripples need to
    // animate while the observer is still, so reuse the last reflected view.
    const mirror=new THREE.PerspectiveCamera(), reflected=new THREE.WebGLRenderTarget(768,432);
    const pondUniforms={
      reflection:{value:reflected.texture},worldToMirror:{value:new THREE.Matrix4()},
      lakeTime:{value:0},lightLevel:{value:1},useReflection:{value:false}
    };
    let lake,ground,mirrorKey="";
    function basin(width,depth){
      const shape=new THREE.Shape(),random=seededRand(82);
      const center=-depth*.5-32;
      const points=[],colors=[];
      for(let i=0;i<240;i++){
        const a=i*Math.PI/120,r=1+.065*Math.sin(5*a)+.037*Math.cos(9*a)+random()*.013;
        const x=width*.38*r*Math.cos(a)-width*.065,z=center+24*r*Math.sin(a);
        if(!i)shape.moveTo(x,-z);else shape.lineTo(x,-z);
        const grass=.24+.58*random()+.19*Math.sin(a*35);
        for(let j=0;j<29;j++){
          const bx=x+random()*2-1,bz=z+random()*2-1,l=grass*(.42+random()),v=.037+random()*.08;
          points.push(bx-v,-.13,bz,bx+v,-.13,bz+.05,bx+random()*.46-.19,l,bz+.19);
          colors.push(.046,.053,.015,.072,.082,.012,.27+random()*.18,.32+random()*.14,.07);
        }
      }
      shape.closePath();
      const reeds=new THREE.BufferGeometry();
      reeds.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
      reeds.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
      reeds.computeVertexNormals();
      state.siteGroup.add(new THREE.Mesh(reeds,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));
      const surface=new THREE.ShaderMaterial({
        uniforms:pondUniforms,
        vertexShader:`
          varying vec3 world;
          void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}
        `,
        fragmentShader:`
          varying vec3 world;
          uniform sampler2D reflection;
          uniform mat4 worldToMirror;
          uniform float lakeTime,lightLevel;
          uniform bool useReflection;
          void main(){
            vec3 v=normalize(cameraPosition-world);
            vec2 p=world.xz;
            float t=lakeTime;
            float w=sin(p.y*7.+sin(p.x*2.8+t)+t*1.45)*.4+sin(p.y*12.+p.x*1.85-t)*.34+sin(p.x*.82+p.y*2.3+t)*.38;
            vec4 q=worldToMirror*vec4(world,1.);
            vec2 uv=q.xy/max(q.w,.0001)*.5+.5;
            vec3 refl=useReflection?texture2D(reflection,uv+vec2(.002,.008)*w).rgb:vec3(.27,.41,.49)*lightLevel;
            float f=pow(1.-clamp(v.y,0.,1.),3.);
            vec3 deep=vec3(.012,.074,.088)*lightLevel*(1.+w*.18);
            gl_FragColor=vec4(mix(deep,refl*vec3(.79,.9,.95),.31+.65*f),1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `
      });
      lake=new THREE.Mesh(new THREE.ShapeGeometry(shape),surface);
      lake.rotation.x=-Math.PI/2;lake.position.y=-.038;
      lake.geometry.computeBoundingBox();
      state.siteGroup.add(lake);
      mirrorKey="";
      state.basinZ=center;
    }
    const waterFrustum=new THREE.Frustum(),lakeBounds=new THREE.Box3(),viewProj=new THREE.Matrix4();
    function reflectLake(){
      const u=pondUniforms;
      u.lightLevel.value=state.tod==="night"?.08:1;
      u.lakeTime.value=elapsed;u.useReflection.value=false;
      sheen.visible=lid.visible && highQuality;
      if(sheen.visible){reflectAisle();return;}
      if(!highQuality || state.activeHall>=0 || !lake)return;
      lake.updateMatrixWorld();
      lakeBounds.copy(lake.geometry.boundingBox).applyMatrix4(lake.matrixWorld);
      waterFrustum.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(!waterFrustum.intersectsBox(lakeBounds))return;
      u.useReflection.value=true;
      const key=camera.matrixWorld.elements.join()+camera.aspect+":"+camera.fov+state.tod+state.ov;
      if(key===mirrorKey)return;
      mirrorKey=key;
      const dir=camera.getWorldDirection(new THREE.Vector3());
      mirror.copy(camera);
      mirror.position.y=2*lake.position.y-camera.position.y;
      mirror.up.set(0,-1,0);dir.y*=-1;
      mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld();
      u.worldToMirror.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      lake.visible=ground.visible=false;
      renderer.setRenderTarget(reflected);
      renderer.render(scene,mirror);
      renderer.setRenderTarget(null);
      lake.visible=ground.visible=true;
    }


    const skyTex = {
      golden: makeSkyTexture(THREE, "golden"),
      noon: makeSkyTexture(THREE, "noon"),
      night: makeSkyTexture(THREE, "night"),
    };
    const skyMat = new THREE.MeshBasicMaterial({ toneMapped:false, map: skyTex.golden, side: THREE.BackSide, fog: false, depthWrite: false });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 16), skyMat);
    scene.add(skyDome);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), new THREE.MeshBasicMaterial({ map: skyTex.noon, side: THREE.BackSide })));
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.45;

    const hemi = new THREE.HemisphereLight(0xa8ccf4, 0x4b5342, 0.55);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffdaaa, 1.85);
    sun.castShadow = true;
    const mapResolution=compactGPU?1536:3072;
    sun.shadow.mapSize.set(mapResolution,mapResolution);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 820;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.06;
    scene.add(sun);
    scene.add(sun.target);

    const hallFill = new THREE.PointLight(0xeef6ff, 0, 58, 1.1);
    scene.add(hallFill);

    const mats = buildMaterialLibrary(THREE, renderer);

    function setShadowFrustum(ext, center) {
      const c = sun.shadow.camera;
      c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext;
      c.updateProjectionMatrix();
      sun.target.position.copy(center || new THREE.Vector3());
    }
    setShadowFrustum(155);

    let dirty=true, orbiting=false;
    const orbitButton=el('[data-do="orbit"]');
    function setOrbit(on){
      orbiting=on;dirty=true;
      orbitButton.setAttribute("aria-pressed",String(on));
      orbitButton.textContent=on?"Ⅱ":"↻";
      orbitButton.title=on?"Pause flyover":"Start flyover";
      orbitButton.setAttribute("aria-label",orbitButton.title);
    }
    const state = {
      tod: "golden",
      ov: "pbr",
      fogTarget: 0.00062,
      activeHall: -1,
      tool: "inspect",
      hallLayouts: new Map(), // hallIdx -> snapshot
      siteGroup: new THREE.Group(),
      hallEntries: [],
      animatedFans: [],
      vaporSprites: [],
      nightLights: [],
      powerPulses: [],
      substationPos: new THREE.Vector3(),
      generatorPos: new THREE.Vector3(),
      specs: null,
    };
    scene.add(state.siteGroup);

    // ---- Helper for meshes
    function box(w, h, d, mat, cast = true, receive = true) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.castShadow = cast; m.receiveShadow = receive;
      return m;
    }

    // ---- White-Space Interior Builder System
    const interiorRoot = new THREE.Group();
    interiorRoot.visible = false;
    scene.add(interiorRoot);
    const intShell = new THREE.Group();
    const intDyn = new THREE.Group();
    const intOv = new THREE.Group();
    const ghostGroup = new THREE.Group();
    ghostGroup.visible = false;
    interiorRoot.add(intShell, intDyn, intOv, ghostGroup);

    const lid=new THREE.Group();
    interiorRoot.add(lid);
    mats.strip=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,3.4,4.1)});
    const ceiling=detailBatch(lid);
    ceiling.add(mats.charcoal,0,5.97,0,43,.13,27);
    for(let x=-20;x<=20;x+=2){
      ceiling.add(mats.galvanizedSteel,x,5.76,0,.12,.31,27);
      for(const z of AISLE_MID_Z){
        ceiling.add(mats.darkTrim,x,4.56,z,2,.11,.3);
        ceiling.add(mats.strip,x,4.49,z,1.78,.05,.22);
        for(const side of [-1,1])ceiling.add(mats.rackRail,x,5.18,z+side*.1,.017,1.22,.017);
      }
    }
    for(const z of AISLE_MID_Z){
      ceiling.add(mats.chilledPipe,0,4.9,z-1.6,42,.17,.17);
      ceiling.add(mats.warmPipe,0,4.9,z+1.6,42,.17,.17);
    }
    ceiling.finish();lid.children.forEach(o=>o.castShadow=false);

    // A subtle reflection in the polished raised floor. The mirror sees
    // just the overhead services and installed equipment, never the ground.
    const sheen=new THREE.Mesh(new THREE.PlaneGeometry(36,22),new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:pondUniforms,
      vertexShader:`
        uniform mat4 worldToMirror;
        varying vec4 proj;
        varying vec3 ray;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          ray=cameraPosition-p.xyz;
          proj=worldToMirror*p;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        uniform sampler2D reflection;
        varying vec4 proj;
        varying vec3 ray;
        void main(){
          vec2 uv=proj.xy/proj.w*.5+.5;
          vec2 blur=vec2(.001,.003);
          vec3 col=(texture2D(reflection,uv+blur).rgb+texture2D(reflection,uv-blur).rgb+
            texture2D(reflection,uv+vec2(-blur.x,blur.y)).rgb+texture2D(reflection,uv+vec2(blur.x,-blur.y)).rgb)*.25;
          float f=pow(1.-clamp(normalize(ray).y,0.,1.),2.);
          gl_FragColor=vec4(col,.12+.32*f);
        }`
    }));
    sheen.rotation.x=-Math.PI/2;sheen.position.y=FLOOR_Y+.007;interiorRoot.add(sheen);
    function reflectAisle(){
      mirrorKey="";
      const dir=camera.getWorldDirection(new THREE.Vector3());
      mirror.copy(camera);mirror.position.y=2*sheen.position.y-camera.position.y;
      mirror.up.set(0,-1,0);dir.y*=-1;
      mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld();
      pondUniforms.worldToMirror.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const hidden=[sheen,state.siteGroup,intShell,skyDome,ghostGroup].filter(o=>o.visible);
      hidden.forEach(o=>o.visible=false);
      const shadowPending=renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(reflected);
      renderer.render(scene,mirror);
      renderer.setRenderTarget(null);
      renderer.shadowMap.needsUpdate=shadowPending;
      hidden.forEach(o=>o.visible=true);
    }

    const ghostMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, depthWrite: false });
    const hitPlane = new THREE.Mesh(new THREE.PlaneGeometry(34, 22), new THREE.MeshBasicMaterial({ visible: false }));
    hitPlane.rotation.x = -Math.PI / 2;
    hitPlane.position.y = FLOOR_Y;
    intShell.add(hitPlane);

    const gridVisual = new THREE.Group();
    (function buildGrid() {
      const gm = new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.34 });
      ROW_Z.forEach((rz) => {
        for (let c = 0; c < GRID_COLS; c++) {
          const x = (c - (GRID_COLS - 1) / 2) * COL_STEP;
          const pts = [
            new THREE.Vector3(x - 0.48, FLOOR_Y + 0.015, rz - 0.62),
            new THREE.Vector3(x + 0.48, FLOOR_Y + 0.015, rz - 0.62),
            new THREE.Vector3(x + 0.48, FLOOR_Y + 0.015, rz + 0.62),
            new THREE.Vector3(x - 0.48, FLOOR_Y + 0.015, rz + 0.62),
            new THREE.Vector3(x - 0.48, FLOOR_Y + 0.015, rz - 0.62),
          ];
          gridVisual.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gm));
        }
      });
    })();
    intShell.add(gridVisual);

    // Interior columns, CRAH units & PDU switchgear
    (function buildShellArch() {
      for (let x = -18; x <= 18; x += 9) {
        [-11.5, 11.5].forEach((z) => {
          const col = box(0.45, 8.6, 0.45, mats.galvanizedSteel, true, false);
          col.position.set(x, FLOOR_Y + 4.3, z);
          intShell.add(col);
        });
      }
      for (let i = 0; i < 4; i++) {
        const z = -7.5 + i * 5.0;
        const crah = box(1.6, 2.7, 3.2, mats.roofMembrane);
        crah.position.set(-18.8, FLOOR_Y + 1.35, z);
        const gr = box(0.08, 1.8, 2.6, mats.darkTrim, false, false);
        gr.position.set(-17.98, FLOOR_Y + 1.5, z);
        intShell.add(crah, gr);
      }
      for (let i = 0; i < 5; i++) {
        const z = -8 + i * 4.0;
        const pdu = box(1.4, 2.4, 2.8, mats.darkTrim);
        pdu.position.set(18.8, FLOOR_Y + 1.2, z);
        const tr = box(0.06, 0.14, 2.4, mats.buswayHousing, false, false);
        tr.position.set(18.08, FLOOR_Y + 2.1, z);
        intShell.add(pdu, tr);
      }
    })();

    const ws = {
      rails: new Map(),
      racks: new Map(),
      busways: new Map(),
      trays: new Map(),
      cdus: new Map(),
      containments: new Map(),
      selectedRackKey: null,
      anims: [],
      airflowPts: [],
      powerPts: [],
    };

    const cellKey = (c, r) => `${c},${r}`;
    const colToX = (col) => (col - (GRID_COLS - 1) / 2) * COL_STEP;
    const rowToZ = (row) => ROW_Z[row];
    const facingDir = (row) => (row % 2 === 0 ? 1 : -1);

    function serializeWS() {
      return {
        rails: [...ws.rails.keys()],
        racks: [...ws.racks.entries()].map(([k, r]) => ({ key: k, col: r.col, row: r.row, type: r.type, servers: r.servers.map((s) => ({ type: s.type, startU: s.startU })) })),
        busways: [...ws.busways.keys()],
        trays: [...ws.trays.keys()],
        cdus: [...ws.cdus.keys()],
        containments: [...ws.containments.keys()],
        selectedRackKey: ws.selectedRackKey,
      };
    }

    function loadSnapshot(snap) {
      ws.rails.clear(); ws.racks.clear(); ws.busways.clear(); ws.trays.clear(); ws.cdus.clear(); ws.containments.clear();
      snap.rails.forEach((k) => ws.rails.set(k, true));
      snap.busways.forEach((k) => ws.busways.set(k, true));
      snap.trays.forEach((k) => ws.trays.set(k, true));
      snap.cdus.forEach((k) => ws.cdus.set(k, true));
      snap.containments.forEach((k) => ws.containments.set(k, true));
      snap.racks.forEach((r) => {
        ws.racks.set(r.key, {
          col: r.col, row: r.row, type: r.type, maxU: r.type === "rack48liq" ? 48 : 42,
          servers: r.servers.map((s, idx) => Object.assign({ id: idx + 1, type: s.type, startU: s.startU }, SERVER_SPECS[s.type])),
        });
      });
      ws.selectedRackKey = snap.selectedRackKey || null;
      rebuildWhiteSpaceMeshes();
    }

    function seedSampleLayout(coolingMode) {
      ws.rails.clear(); ws.racks.clear(); ws.busways.clear(); ws.trays.clear(); ws.cdus.clear(); ws.containments.clear();
      for (let c = 4; c <= 13; c++) {
        ws.rails.set(cellKey(c, 0), true); ws.rails.set(cellKey(c, 1), true);
        ws.busways.set(cellKey(c, 0), true); ws.busways.set(cellKey(c, 1), true);
        ws.trays.set(cellKey(c, 0), true); ws.trays.set(cellKey(c, 1), true);
        ws.containments.set(`${c},0`, true);
        if (c === 4) { ws.cdus.set(cellKey(c, 0), true); ws.cdus.set(cellKey(c, 1), true); continue; }
        [0, 1].forEach((r) => {
          const isLiq = coolingMode === "liquid" || c <= 9;
          const type = isLiq ? "rack48liq" : "rack42";
          const servers = isLiq
            ? [{ id: 1, type: "srv8u", startU: 2, ...SERVER_SPECS.srv8u }, { id: 2, type: "srv8u", startU: 11, ...SERVER_SPECS.srv8u }, { id: 3, type: "srv8u", startU: 20, ...SERVER_SPECS.srv8u }, { id: 4, type: "srv2u", startU: 30, ...SERVER_SPECS.srv2u }, { id: 5, type: "srv1u", startU: 42, ...SERVER_SPECS.srv1u }]
            : [{ id: 1, type: "srv4u", startU: 2, ...SERVER_SPECS.srv4u }, { id: 2, type: "srv4u", startU: 8, ...SERVER_SPECS.srv4u }, { id: 3, type: "srv2u", startU: 15, ...SERVER_SPECS.srv2u }, { id: 4, type: "srv2u", startU: 19, ...SERVER_SPECS.srv2u }, { id: 5, type: "srv1u", startU: 39, ...SERVER_SPECS.srv1u }];
          ws.racks.set(cellKey(c, r), { col: c, row: r, type, maxU: isLiq ? 48 : 42, servers });
        });
      }
      for (let c = 6; c <= 13; c++) {
        ws.rails.set(cellKey(c, 2), true); ws.rails.set(cellKey(c, 3), true);
        if (c <= 9) {
          ws.busways.set(cellKey(c, 2), true); ws.trays.set(cellKey(c, 2), true);
          ws.racks.set(cellKey(c, 2), { col: c, row: 2, type: "rack42", maxU: 42, servers: [{ id: 1, type: "srv2u", startU: 3, ...SERVER_SPECS.srv2u }, { id: 2, type: "srv2u", startU: 7, ...SERVER_SPECS.srv2u }, { id: 3, type: "srv1u", startU: 38, ...SERVER_SPECS.srv1u }] });
        }
      }
      ws.selectedRackKey = cellKey(6, 0);
      rebuildWhiteSpaceMeshes();
    }

    function buildRackObj(rd, selected) {
      const g = new THREE.Group();
      const isLiq = rd.type === "rack48liq";
      const totalH = rd.maxU * UNIT_U + 0.22;
      const w = 0.84, d = 1.14;
      const base = box(w, 0.08, d, mats.rackFrame, false, true); base.position.y = 0.04;
      const top = box(w, 0.1, d, mats.rackFrame, true, true); top.position.y = totalH - 0.05;
      g.add(base, top);

      const rear=box(.75,totalH-.18,.03,mats.ventDoor,false,true);
      rear.position.set(0,totalH*.5,-.525);g.add(rear);
      for(const side of [-1,1]){
        const panel=box(.02,totalH-.18,.99,mats.cabinetSide,false,true);
        panel.position.set(side*.401,totalH*.5,0);g.add(panel);
      }
      const postGeo = new THREE.BoxGeometry(0.055, totalH, 0.055);
      const upGeo = new THREE.BoxGeometry(0.03, totalH - 0.18, 0.045);
      [[-w / 2 + 0.03, -d / 2 + 0.03], [w / 2 - 0.03, -d / 2 + 0.03], [-w / 2 + 0.03, d / 2 - 0.03], [w / 2 - 0.03, d / 2 - 0.03]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(postGeo, mats.rackFrame); p.position.set(px, totalH / 2, pz); p.castShadow = true; g.add(p);
      });
      [-0.36, 0.36].forEach((ux) => {
        const rf = new THREE.Mesh(upGeo, mats.mountingRail); rf.position.set(ux, totalH / 2, d / 2 - 0.09);
        const rb = new THREE.Mesh(upGeo, mats.mountingRail); rb.position.set(ux, totalH / 2, -d / 2 + 0.09);
        g.add(rf, rb);
        for (let u = 6; u < rd.maxU; u += 6) {
          const sg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.015, d - 0.24), mats.rackRail);
          sg.position.set(ux, 0.09 + u * UNIT_U, 0); g.add(sg);
        }
      });

      const pdu = box(0.06, totalH - 0.25, 0.07, mats.buswayHousing, false, false);
      pdu.position.set(-0.34, totalH / 2, -d / 2 + 0.14); g.add(pdu);
      if (isLiq) {
        const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, totalH - 0.22, 8), mats.chilledPipe);
        mb.position.set(0.35, totalH / 2, d / 2 - 0.15);
        const mr = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, totalH - 0.22, 8), mats.warmPipe);
        mr.position.set(-0.35, totalH / 2, d / 2 - 0.15);
        g.add(mb, mr);
      }
      if (selected) {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.04, d + 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 }));
        ring.position.y = 0.02; g.add(ring);
      }
      let lastSrv = null;
      rd.servers.forEach((srv) => {
        const sh = srv.uHeight * UNIT_U - 0.008;
        const cy = 0.09 + (srv.startU - 1 + srv.uHeight * 0.5) * UNIT_U;
        const sg = new THREE.Group(); sg.position.set(0, cy, 0);
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, sh, 0.96), new THREE.MeshStandardMaterial({ color: srv.color, roughness: 0.36, metalness: 0.72 }));
        chassis.castShadow = true; sg.add(chassis);
        const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.72, sh * 0.96, 0.04), mats.serverFace);
        bezel.position.z = 0.485; sg.add(bezel);
        const hGeo = new THREE.BoxGeometry(0.022, sh * 0.65, 0.035);
        const hL = new THREE.Mesh(hGeo, mats.rackRail); hL.position.set(-0.34, 0, 0.51);
        const hR = new THREE.Mesh(hGeo, mats.rackRail); hR.position.set(0.34, 0, 0.51);
        const slGeo = new THREE.BoxGeometry(0.025, Math.min(0.04, sh * 0.5), 1.02);
        const sL = new THREE.Mesh(slGeo, mats.rackRail); sL.position.set(-0.355, 0, 0);
        const sR = new THREE.Mesh(slGeo, mats.rackRail); sR.position.set(0.355, 0, 0);
        sg.add(hL, hR, sL, sR);
        if (srv.liquid) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: srv.led }));
          strip.position.set(0, sh * 0.35, 0.51);
          const qB = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 6), mats.chilledPipe); qB.rotation.x = Math.PI / 2; qB.position.set(0.31, -sh * 0.25, 0.515);
          const qR = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 6), mats.warmPipe); qR.rotation.x = Math.PI / 2; qR.position.set(-0.31, -sh * 0.25, 0.515);
          sg.add(strip, qB, qR);
        }
        g.add(sg);
        lastSrv = sg;
      });
      g.userData.lastServerMesh = lastSrv;
      return g;
    }

    function release(group) {
      const materials=new Set(), shapes=new Set();
      group.traverse(o=>{
        if(o.isInstancedMesh)o.dispose();
        if(o.geometry)shapes.add(o.geometry);
        if(o.material && o.material!==ghostMat && !mats.signs.includes(o.material) && !Object.values(mats).includes(o.material))materials.add(o.material);
      });
      shapes.forEach(g=>g.dispose());
      materials.forEach(m=>m.dispose());
      group.clear();
    }
    function rebuildWhiteSpaceMeshes() {
      if(fieldKey.startsWith('hall') && !shift)fieldKey='';
      renderer.shadowMap.needsUpdate=true;
      release(intDyn);release(intOv);release(ghostGroup);ws.anims.length=0;
      while (intDyn.children.length) intDyn.remove(intDyn.children[0]);
      while (intOv.children.length) intOv.remove(intOv.children[0]);
      ws.airflowPts.length = 0; ws.powerPts.length = 0;

      ws.rails.forEach((_, k) => {
        if(shift?.fixed?.has(k))return;
        const [c, r] = k.split(",").map(Number);
        const g = new THREE.Group();
        const fR = box(1.02, 0.08, 0.09, mats.rackRail, false, true); fR.position.set(0, 0.04, 0.46);
        const rR = box(1.02, 0.08, 0.09, mats.rackRail, false, true); rR.position.set(0, 0.04, -0.46);
        const c1 = box(0.08, 0.05, 0.96, mats.rackRail, false, true); c1.position.set(-0.38, 0.03, 0);
        const c2 = c1.clone(); c2.position.x = 0.38;
        g.add(fR, rR, c1, c2);
        g.position.set(colToX(c), FLOOR_Y, rowToZ(r));
        intDyn.add(g);
      });

      ws.cdus.forEach((_, k) => {
        if(shift?.fixed?.has(k))return;
        const [c, r] = k.split(",").map(Number);
        const g = new THREE.Group();
        const body = box(0.95, 2.15, 1.18, mats.roofMembrane); body.position.y = 1.1;
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.04), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); scr.position.set(0, 1.55, 0.6);
        const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), mats.chilledPipe); bp.position.set(-0.22, 2.4, -0.2);
        const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), mats.warmPipe); rp.position.set(0.22, 2.4, -0.2);
        g.add(body, scr, bp, rp);
        if(shift&&r===2)coolingHardware(g,shift.workshop?shift.verified:shift.passed===3);
        g.position.set(colToX(c), FLOOR_Y, rowToZ(r));
        g.rotation.y = facingDir(r) === 1 ? 0 : Math.PI;
        intDyn.add(g);
      });

      ws.racks.forEach((rd, k) => {
        if(shift?.fixed?.has(k))return;
        const ro = buildRackObj(rd, k === ws.selectedRackKey);
        ro.position.set(colToX(rd.col), FLOOR_Y + 0.08, rowToZ(rd.row));
        ro.rotation.y = facingDir(rd.row) === 1 ? 0 : Math.PI;
        ro.traverse((ch) => { if (ch.isMesh) ch.userData.rackKey = k; });
        intDyn.add(ro);
        rd.group = ro;

        const dir = facingDir(rd.row), x = colToX(rd.col), z = rowToZ(rd.row);
        const cold = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }));
        cold.rotation.x = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
        cold.position.set(x, FLOOR_Y + 0.8, z + dir * 0.9);
        cold.userData = { baseZ: z + dir * 0.9, dir, phase: rd.col * 0.7, kind: "cold" };
        cold.visible = state.ov === "thermal";
        intOv.add(cold); ws.airflowPts.push(cold);

        const hot = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 }));
        hot.position.set(x, FLOOR_Y + 1.4, z - dir * 0.85);
        hot.userData = { baseY: FLOOR_Y + 1.1, phase: rd.col * 0.5 + 1.2, kind: "hot" };
        hot.visible = state.ov === "thermal";
        intOv.add(hot); ws.airflowPts.push(hot);
      });

      ws.busways.forEach((_, k) => {
        if(shift?.fixed?.has(k))return;
        const [c, r] = k.split(",").map(Number);
        const g = new THREE.Group();
        const hs = box(COL_STEP, 0.16, 0.22, mats.buswayHousing, false, false);
        const cp = box(COL_STEP, 0.04, 0.16, mats.copperBus, false, false); cp.position.y = -0.09;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 6), mats.rackRail); rod.position.y = 1.1;
        g.add(hs, cp, rod);
        if (ws.racks.has(k)) {
          const tb = box(0.32, 0.18, 0.28, mats.darkTrim, false, false); tb.position.y = -0.18;
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.55, 6), mats.darkTrim); wh.position.set(-0.18, -0.45, 0);
          g.add(tb, wh);
        }
        g.position.set(colToX(c), FLOOR_Y + 2.88, rowToZ(r));
        intDyn.add(g);

        const ps = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
        ps.position.set(colToX(c), FLOOR_Y + 2.88, rowToZ(r));
        ps.userData = { baseX: colToX(c), phase: c * 0.4 + r };
        ps.visible = state.ov === "power";
        intOv.add(ps); ws.powerPts.push(ps);
      });

      ws.trays.forEach((_, k) => {
        if(shift?.fixed?.has(k))return;
        const [c, r] = k.split(",").map(Number);
        const g = new THREE.Group();
        const s1 = box(COL_STEP, 0.09, 0.03, mats.galvanizedSteel, false, false); s1.position.z = -0.24;
        const s2 = s1.clone(); s2.position.z = 0.24; g.add(s1, s2);
        for (let x = -0.35; x <= 0.35; x += 0.35) { const rg = box(0.03, 0.02, 0.48, mats.galvanizedSteel, false, false); rg.position.set(x, -0.03, 0); g.add(rg); }
        const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, COL_STEP, 8), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.4 }));
        fb.rotation.z = Math.PI / 2; fb.position.y = 0.01; g.add(fb);
        if (ws.racks.has(k)) {
          const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 6), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.4 }));
          dr.position.set(0.15, -0.22, 0.15); g.add(dr);
        }
        g.position.set(colToX(c), FLOOR_Y + 2.58, rowToZ(r) - facingDir(r) * 0.25);
        intDyn.add(g);
      });

      ws.containments.forEach((_, k) => {
        if(shift?.fixed)return;
        const [c, podIdx] = k.split(",").map(Number);
        const g = new THREE.Group();
        const span = 1.65, rh = 2.48;
        const roof = box(COL_STEP, 0.04, span, mats.glassContainment, false, false); roof.position.y = rh;
        const mul = box(0.04, 0.06, span, mats.galvanizedSteel, false, false); mul.position.set(-COL_STEP / 2, rh, 0);
        g.add(roof, mul);
        if (!ws.containments.has(`${c - 1},${podIdx}`)) {
          const d = box(0.05, rh, span, mats.glassContainment, false, false); d.position.set(-COL_STEP / 2, rh / 2, 0); g.add(d);
        }
        if (!ws.containments.has(`${c + 1},${podIdx}`)) {
          const d = box(0.05, rh, span, mats.glassContainment, false, false); d.position.set(COL_STEP / 2, rh / 2, 0); g.add(d);
        }
        for(const side of [-1,1]){
          const strip=box(COL_STEP-.05,.032,.061,mats.strip,false,false);
          strip.position.set(0,rh-.05,side*.49);g.add(strip);
        }
        g.position.set(colToX(c), FLOOR_Y, AISLE_MID_Z[podIdx]);
        intDyn.add(g);
      });
    }



    function findNextOpenU(rack, uHeight) {
      const occ = new Array(rack.maxU + 2).fill(false);
      rack.servers.forEach((s) => { for (let u = s.startU; u < s.startU + s.uHeight; u++) occ[u] = true; });
      for (let u = 1; u <= rack.maxU - uHeight + 1; u++) {
        let ok = true;
        for (let k = 0; k < uHeight; k++) if (occ[u + k]) { ok = false; break; }
        if (ok) return u;
      }
      return -1;
    }

    function worldPtToCell(localPt) {
      const col = Math.round(localPt.x / COL_STEP + (GRID_COLS - 1) / 2);
      if (col < 0 || col >= GRID_COLS) return null;
      let bestRow = 0, bd = Infinity;
      ROW_Z.forEach((rz, idx) => { const d = Math.abs(localPt.z - rz); if (d < bd) { bd = d; bestRow = idx; } });
      if (bd > 1.35) return null;
      let bestPod = 0, pd = Infinity;
      AISLE_MID_Z.forEach((az, idx) => { const d = Math.abs(localPt.z - az); if (d < pd) { pd = d; bestPod = idx; } });
      return { col, row: bestRow, podIdx: bestPod };
    }

    function getWSStats() {
      let racks = 0, servers = 0, totalKw = 0, liquidKw = 0, airKw = 0;
      ws.racks.forEach((r) => { r.servers.forEach((s) => { servers++; totalKw += s.kw; if (s.liquid) liquidKw += s.kw; else airKw += s.kw; }); racks++; });
      let fit = "Illustrative rack layout", cls = "is-ok";
      if (liquidKw > 0 && ws.cdus.size === 0) { fit = "Add Row CDU!"; cls = "is-danger"; }
      else if (airKw > 160 && ws.containments.size < 4) { fit = "Add Containment"; cls = "is-warn"; }
      if(liquidKw>0 && f.cooling.value==="air")fit="Liquid equipment needs a separate coolant loop.";
      const sel = ws.selectedRackKey ? ws.racks.get(ws.selectedRackKey) : null;
      let selInfo = null;
      if (sel) {
        const usedU = sel.servers.reduce((a, s) => a + s.uHeight, 0);
        const kw = sel.servers.reduce((a, s) => a + s.kw, 0);
        selInfo = {
          name: `Rack C${sel.col + 1}-R${sel.row + 1}`,
          usedU, maxU: sel.maxU, kw, type: sel.type === "rack48liq" ? "48U Direct-Liquid" : "42U Air-Cooled",
          worldPos: new THREE.Vector3(interiorRoot.position.x + colToX(sel.col), FLOOR_Y + 1.2, interiorRoot.position.z + rowToZ(sel.row)),
          facingDir: facingDir(sel.row),
        };
      }
      return { racks, servers, totalKw, fit, cls, selInfo };
    }

    // Batch recurring architectural components by finish and parent so hall cutaways
    // and ray picking retain the same hierarchy as the structural meshes.
    function detailBatch(parent) {
      const byFinish=new Map(), model=new THREE.Object3D();
      function add(mat,x,y,z,w,h,d,angle=0) {
        model.position.set(x,y,z);model.scale.set(w,h,d);model.rotation.set(0,0,angle);model.updateMatrix();
        if(!byFinish.has(mat))byFinish.set(mat,[]);
        byFinish.get(mat).push(model.matrix.clone());
      }
      function finish(){
        for(const [mat,transforms] of byFinish){
          const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),mat,transforms.length);
          transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));
          mesh.castShadow=mat!==mats.paint;mesh.receiveShadow=true;parent.add(mesh);
        }
      }
      return {add,finish};
    }
    function glow(parent,x,y,z,width,depth,wall=false,color=0xffd18d,opacity=.6) {
      const material=new THREE.MeshBasicMaterial({map:mats.shadeTex,transparent:true,opacity,color,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
      const circle=new THREE.Mesh(new THREE.PlaneGeometry(width,depth),material);
      circle.position.set(x,y,z);if(!wall)circle.rotation.x=-Math.PI/2;
      circle.userData.yardGlow=true;parent.add(circle);
    }
    function architecture(hall,roof,i) {
      const facade=detailBatch(hall), f=facade.add, r=detailBatch(roof), top=r.add;
      for(const side of [-1,1]) {
        const x=side*22.09;
        f(mats.charcoal,x,2.1,0,.26,3.55,28);
        f(mats.darkTrim,x,7,0,.3,2.1,28);
        for(let j=-12;j<=12;j+=4){
          // Ribbed mechanical louvers and galvanized jambs.
          f(mats.graphite,x+side*.17,7,j,.18,1.83,3.72);
          for(let v=0;v<8;v++)f(mats.galvanizedSteel,x+side*.31,6.25+v*.205,j,.17,.064,3.6);
          f(mats.curb,x+side*.25,4.64,j-1.9,.42,8.7,.19);
          if(j%8===0){
            f(mats.darkTrim,x+side*.34,1.7,j,.25,2.7,1.45);
            f(mats.roofMembrane,x+side*.88,3.3,j,1.8,.14,2.25);
            f(mats.lamp,x+side*.48,3.04,j,.2,.15,1);
            for(const z of [-1,1])f(mats.yellow,x+side*1.55,.69,j+z,.13,1.35,.13);
          }
        }
        const z=side*14.1;
        for(const xx of [-13,-4,8,14]){
          glow(hall,xx,.078,side*16,9,12,false,0xffce88,.53);
          glow(hall,xx,3.9,side*14.64,7,8,true,0xffce88,.36);
          f(mats.lamp,xx,5.54,side*14.5,1.3,.18,.36);
        }
        for(let xx=-20;xx<=20;xx+=8){
          top(mats.lamp,xx,10.78,side*14.32,.35,.1,.1);
          glow(roof,xx,10.84,side*14.31,2,2,true,0x92cfff,.47);
        }
        glow(roof,0,10.29,side*8.6,42,9,false,0x84beff,.25);
        for(let j=-21;j<=21;j+=3)f(mats.galvanizedSteel,j,4.9,z,.095,9,.13);
        f(mats.charcoal,0,8.02,z,44,.22,.3);
        for(let j=0;j<2;j++) {
          const xx=8+j*6;
          f(mats.charcoal,xx,2.6,z,4.4,5.1,.38);
          for(let line=0;line<15;line++)f(mats.galvanizedSteel,xx,.9+line*.267,z+side*.22,3.55,.235,.24);
          f(mats.darkTrim,xx,3.1,z+side*.4,3.5,.44,.15);
          f(mats.lamp,xx,5.42,z+side*.18,2.2,.21,.3);
          for(const dx of [-2,2])f(mats.yellow,xx+dx,.7,z+side*.85,.15,1.34,.15);
        }
      }
      // Numbered hall signs mounted on the outer elevations.
      for(const side of [-1,1]) {
        const sign=new THREE.Mesh(new THREE.PlaneGeometry(5,2.5),mats.signs[i]);
        sign.rotation.y=side>0?0:Math.PI;
        sign.position.set(-15.8,7.06,side*14.31);hall.add(sign);
      }
      for(const z of [-11.4,11.4]) {
        top(mats.charcoal,0,10.8,z,40,.55,1.12);
        top(mats.galvanizedSteel,0,11.18,z,39.9,.24,.88);
        for(let x=-19;x<=19;x+=2.5)top(mats.darkTrim,x,10.65,z,.1,1.44,1.18);
      }
      for(let x=-21;x<=21;x+=3){
        top(mats.galvanizedSteel,x,10.26,0,.064,.048,27);
        top(mats.darkTrim,x,10.55,0,.14,.65,2);
      }
      top(mats.charcoal,0,10.97,0,42,.55,1.52);
      top(mats.roofMembrane,0,11.28,0,42,.1,1.47);
      for(const z of [-1.4,1.4])top(mats.galvanizedSteel,0,11.02,z,41,.36,.32);
      for(const z of [-13.85,13.85]){
        for(let x=-21;x<=21;x+=3)top(mats.galvanizedSteel,x,11.2,z,.055,1.24,.055);
        top(mats.galvanizedSteel,0,11.8,z,42,.06,.06);
      }
      // Valve cabinets and fire doors.
      for(const x of [-10,-3,3]){
        f(mats.graphite,x,1.65,-14.25,1.65,2.85,.25);
        f(mats.lamp,x,3.32,-14.42,1.4,.16,.21);
        f(mats.galvanizedSteel,x,1.8,-14.49,1.4,.095,.07);
      }
      // Reflective curtain wall with overhanging canopy and structural mullions.
      const lobbyGlass=new THREE.MeshStandardMaterial({color:0x345768,roughness:.18,metalness:.65,emissive:0x173947});
      state.nightLights.push(lobbyGlass);
      f(lobbyGlass,-17.45,2.71,-17.08,7.32,4.97,.15);
      for(const dx of [-3.6,3.6]){
        f(lobbyGlass,-17.45+dx,2.72,-15.54,.17,4.9,3.15);
        f(mats.darkTrim,-17.45+dx,2.57,-17.81,.19,5.15,.19);
      }
      for(let u=0;u<=6;u++)f(mats.darkTrim,-21.05+1.2*u,2.72,-17.2,.094,5,.11);
      for(const y of [.25,2.6,4.9])f(mats.galvanizedSteel,-17.45,y,-17.24,7.4,.122,.132);
      f(mats.darkTrim,-17.45,5.45,-16.3,8.55,.32,4.8);
      f(mats.lamp,-17.45,5.28,-18.64,7.92,.074,.11);
      f(mats.curb,-17.45,.13,-18.3,8.68,.24,2.65);
      for(let j=0;j<4;j++)f(mats.charcoal,-20.6+j*2.1,.76,-19.45,.16,1.31,.16);
      glow(hall,-17.45,.27,-19.9,13,10);
      facade.finish();r.finish();
    }
    function siteFurniture(padW,padD,entryZ,rLX,rRX,rTZ,rBZ) {
      const fixtures=detailBatch(state.siteGroup), put=fixtures.add;
      const halfX=padW/2-1.4,halfZ=padD/2-1.4;
      for(const sign of [-1,1]){
        for(let z=-halfZ;z<halfZ;z+=3.5){
          if(sign<0 && Math.abs(z-entryZ)<7)continue;
          put(mats.darkTrim,sign*halfX,1.32,z,.105,2.64,.105);
          for(const y of [.36,2.34])put(mats.darkTrim,sign*halfX,y,z+1.75,.065,.067,3.5);
          for(let i=1;i<11;i++)put(mats.charcoal,sign*halfX,1.32,z+i*3.5/11,.031,2.35,.031);
        }
        for(let x=-halfX;x<halfX;x+=3.5){
          put(mats.darkTrim,x,1.32,sign*halfZ,.11,2.64,.11);
          for(const y of [.36,2.34])put(mats.darkTrim,x+1.75,y,sign*halfZ,3.5,.067,.065);
          for(let i=1;i<11;i++)put(mats.charcoal,x+i*3.5/11,1.32,sign*halfZ,.031,2.35,.031);
        }
        for(const z of [rTZ,rBZ])put(mats.paint,0,.063,z+sign*3.24,rRX-rLX-7,.012,.12);
        for(const x of [rLX,rRX])put(mats.paint,x+sign*3.24,.063,0,.12,.012,rBZ-rTZ-7);
      }
      for(let i=0;i<8;i++){
        put(mats.paint,rLX-8,.07,entryZ-2.8+i*.81,2.4,.02,.3);
        put(mats.paint,rRX-9,.07,rBZ-2.8+i*.81,2.4,.02,.3);
      }
      for(let j=0;j<=7;j++)for(const z of [-19,-8])put(mats.paint,rLX-27+j*3.8,.07,entryZ+z,.10,.02,5);
      for(let j=0;j<8;j++) {
        const x=rLX-25+(j%4)*3.8,z=entryZ-19+Math.floor(j/4)*11;
        for(const dx of [-.92,.92])for(const dz of [-1.3,1.3])put(mats.graphite,x+dx,.33,z+dz,.22,.55,.61);
        put(mats.curb,x,1.34,z,1.56,.1,1.95);
        put(mats.lamp,x,.61,z-2.08,1.5,.16,.06);
      }
      for(let j=0;j<5;j++)put(mats.yellow,rLX-34+j*1.2,.65,entryZ-4.3,.17,1.3,.17);
      fixtures.finish();
    }


    function serviceTraffic(roadX) {
      const vehicles=[];
      const finishes=[mats.charcoal,mats.roofMembrane,mats.transformerGreen,mats.galvanizedSteel];
      for(let i=0;i<(compactGPU?4:8);i++) {
        const dir=i%2?1:-1, truck=i%3===1, body=finishes[i%4];
        const car=new THREE.Group(),parts=detailBatch(car),add=parts.add;
        add(body,0,.61,0,1.93,.82,4.5);
        add(mats.graphite,0,1.19,.52,1.79,.69,2.3);
        add(body,0,1.56,.54,1.8,.11,2.11);
        if(truck)add(mats.roofMembrane,0,1.57,-2,2.34,2.31,3.7);
        for(const side of [-1,1]){
          add(mats.lamp,.71*side,.72,2.27,.41,.2,.062);
          add(mats.tail,.74*side,.78,truck?-3.89:-2.27,.36,.2,.08);
          for(const z of [-1.43,1.45])add(mats.graphite,side*.94,.39,z,.27,.66,.75);
        }
        parts.finish();
        glow(car,0,.085,6,5,12,false,0xffe9ba,.56);
        car.rotation.y=dir>0?0:Math.PI;
        car.position.x=roadX+dir*2.5;
        car.userData={dir,offset:(i*137+41)%720};
        car.position.z=(car.userData.offset-360)*dir;
        state.siteGroup.add(car);vehicles.push(car);
      }
      return vehicles;
    }

    // ---- Build Parametric PBR Campus
    function buildCampus() {
      fieldKey='';
      scene.remove(state.siteGroup);
      release(state.siteGroup);
      state.siteGroup = new THREE.Group();
      scene.add(state.siteGroup);
      state.hallEntries = []; state.animatedFans = []; state.vaporSprites = []; state.nightLights = []; state.powerPulses = [];

      const p=savedConfig;
      state.specs = computeSpecs(savedConfig);
      const sp={...state.specs,gens:Math.min(112,state.specs.gens),xf:Math.min(6,state.specs.xf)};

      const hallW = 44, hallD = 28, hallH = 9.4;
      const cols = sp.halls <= 2 ? sp.halls : Math.min(4, Math.ceil(sp.halls / 2));
      const rows = Math.ceil(sp.halls / cols);
      const gapX = 14, gapZ = 18;
      const clusterW = cols * hallW + (cols - 1) * gapX;
      const clusterD = rows * hallD + (rows - 1) * gapZ;
      const padW = Math.max(150, clusterW + 108);
      const padD = Math.max(116, clusterD + 98);
      state.distance=Math.max(150,clusterW*.67+clusterD*.72+85);


      const pad = box(padW, 0.3, padD, mats.concretePad, false, true);
      pad.position.set(0, -0.15, 0); state.siteGroup.add(pad);

      // Perimeter curbs
      const cN = box(padW + 1.2, 0.22, 0.6, mats.curb, false, true); cN.position.set(0, 0.11, -padD / 2 - 0.3);
      const cS = cN.clone(); cS.position.z = padD / 2 + 0.3;
      const cW = box(0.6, 0.22, padD + 1.2, mats.curb, false, true); cW.position.set(-padW / 2 - 0.3, 0.11, 0);
      const cE = cW.clone(); cE.position.x = padW / 2 + 0.3;
      state.siteGroup.add(cN, cS, cW, cE);

      // Highway, ring road, security gatehouse & parking
      const roadW = -padW / 2 - 14;
      const hwy = box(11, 0.08, 2000, mats.asphalt, false, true); hwy.position.set(roadW, 0.01, 0); state.siteGroup.add(hwy);
      state.obstacles=[];
      const entryZ = -clusterD/2-12;
      const entry = box(28, 0.08, 8.5, mats.roadPlain, false, true); entry.position.set(roadW + 14, 0.015, entryZ); state.siteGroup.add(entry);

      const rLX = -clusterW / 2 - 16, rRX = clusterW / 2 + 16, rTZ = -clusterD / 2 - 12, rBZ = clusterD / 2 + 12;
      const rW = box(7.2, 0.06, rBZ - rTZ + 7.2, mats.roadPlain, false, true); rW.position.set(rLX, 0.015, (rTZ + rBZ) / 2);
      const rE = rW.clone(); rE.position.x = rRX;
      const rN = box(rRX - rLX + 7.2, 0.06, 7.2, mats.roadPlain, false, true); rN.position.set(0, 0.015, rTZ);
      const rS = rN.clone(); rS.position.z = rBZ;
      const conn = box(Math.abs(rLX - (roadW + 24)) + 8, 0.06, 7.2, mats.roadPlain, false, true);
      conn.position.set((rLX + roadW + 24) / 2, 0.015, entryZ);
      state.siteGroup.add(rW, rE, rN, rS, conn);

      state.vehicles=serviceTraffic(roadW);
      // Gatehouse
      const gGrp = new THREE.Group(); gGrp.position.set(roadW + 16, 0, entryZ);
      const gb = box(4.2, 3.2, 3.4, mats.precastWall); gb.position.set(0, 1.6, -5.8);
      const grf = box(5.2, 0.35, 4.4, mats.darkTrim); grf.position.set(0, 3.35, -5.8);
      const gg = box(3.4, 1.3, 3.55, mats.glassLobby, false, false); gg.position.set(0, 2.0, -5.8);
      const arm = box(0.12, 0.14, 5.2, new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }), false, false); arm.position.set(0, 0.95, -0.8);
      gGrp.add(gb, grf, gg, arm); state.siteGroup.add(gGrp);

      // Employee parking lot
      const pLot = box(28, 0.06, 18, mats.roadPlain, false, true); pLot.position.set(rLX - 18, 0.015, entryZ - 13.5); state.siteGroup.add(pLot);
      const carColors = [0xdbe3eb, 0x3b4958, 0x1e293b, 0x64748b, 0x991b1b, 0x0284c7];
      for (let c = 0; c < 8; c++) {
        const car = new THREE.Group();
        const b = box(1.85, 0.65, 4.1, new THREE.MeshStandardMaterial({ color: carColors[c % 6], roughness: 0.25, metalness: 0.65 })); b.position.y = 0.45;
        const cb = box(1.6, 0.52, 2.1, mats.glassLobby); cb.position.set(0, 0.95, -0.15);
        car.add(b, cb);
        state.obstacles.push([rLX-25+(c%4)*3.8,entryZ-19+Math.floor(c/4)*11,1.17,2.32]);
        car.position.set(rLX - 25 + (c % 4) * 3.8, 0.04, entryZ - 19 + Math.floor(c / 4) * 11);
        state.siteGroup.add(car);
      }

      // Retention Pond (positioned cleanly west of perimeter highway)
      state.siteWidth=padW;state.siteDepth=padD;
      basin(padW,padD);

      // Yard Light Poles
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.4, roughness: 0.2 });
      state.nightLights.push(bulbMat);
      for (let x = -padW / 2 + 10; x <= padW / 2 - 10; x += 32) {
        [-padD / 2 + 2, padD / 2 - 2].forEach((lz) => {
          const pole = box(0.24, 9.5, 0.24, mats.darkTrim, false, false); pole.position.set(x, 4.75, lz);
          const head = box(0.9, 0.22, 0.55, bulbMat, false, false); head.position.set(x, 9.5, lz);
          state.siteGroup.add(pole, head);
          const pool=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new THREE.MeshBasicMaterial({map:mats.shadeTex,color:0xffd08a,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
          pool.rotation.x=-Math.PI/2;pool.position.set(x,.1,lz-Math.sign(lz)*5);pool.userData.yardGlow=true;
          const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:mats.shadeTex,color:0xffddaa,opacity:.58,blending:THREE.AdditiveBlending,depthWrite:false}));
          halo.position.copy(head.position);halo.scale.set(4.8,4.8,1);halo.userData.yardGlow=true;
          state.siteGroup.add(pool,halo);
        });
      }

      // Data Halls
      const startX = -clusterW / 2 + hallW / 2, startZ = -clusterD / 2 + hallD / 2;
      const shroudGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.45, 28);
      const bladeGeo = new THREE.BoxGeometry(1.65, 0.06, 0.15);

      for (let i = 0; i < sp.halls; i++) {
        const c = i % cols, r = Math.floor(i / cols);
        const hx = startX + c * (hallW + gapX), hz = startZ + r * (hallD + gapZ);
        const hg = new THREE.Group(); hg.position.set(hx, 0, hz); hg.userData = { hallIndex: i, isHall: true };

        const pl = box(hallW + 0.8, 0.45, hallD + 0.8, mats.darkTrim); pl.position.y = 0.225;
        const fl = box(hallW - 0.6, 0.2, hallD - 0.6, mats.raisedFloor, false, true); fl.position.y = 0.48;
        hg.add(pl, fl);

        const wt = 0.45;
        const wN = box(hallW, hallH, wt, mats.precastWall); wN.position.set(0, hallH / 2 + 0.4, -hallD / 2 + wt / 2); wN.userData.hallIndex = i;
        const wS = box(hallW, hallH, wt, mats.precastWall); wS.position.set(0, hallH / 2 + 0.4, hallD / 2 - wt / 2); wS.userData.hallIndex = i;
        const wW = box(wt, hallH, hallD - wt * 2, mats.precastWall); wW.position.set(-hallW / 2 + wt / 2, hallH / 2 + 0.4, 0); wW.userData.hallIndex = i;
        const wE = box(wt, hallH, hallD - wt * 2, mats.precastWall); wE.position.set(hallW / 2 - wt / 2, hallH / 2 + 0.4, 0); wE.userData.hallIndex = i;
        hg.add(wN, wS, wW, wE);
        const trim = new THREE.MeshStandardMaterial({color:0x0055ac,metalness:.28,roughness:.42,emissive:0x002870,emissiveIntensity:.65});
        for(const side of [-1,1]){
          const band=box(hallW+.12,.82,.2,trim);
          band.position.set(0,8.7,side*hallD/2);hg.add(band);
          const office=new THREE.MeshStandardMaterial({color:0x0c334b,metalness:.45,roughness:.2,emissive:0xffcf79,emissiveIntensity:.25});
          state.nightLights.push(office);
          const glass=box(12,1.5,.16,office);
          glass.position.set(-4,5.9,side*hallD/2);hg.add(glass);
          for(let j=0;j<=6;j++){
            const fin=box(.14,1.65,.22,mats.darkTrim);
            fin.position.set(-10+j*2,5.9,side*hallD/2);hg.add(fin);
          }
        }
        for(const side of [-1,1]){
          const stripe=box(.18,.82,hallD,trim);
          stripe.position.set(side*hallW/2,8.7,0);hg.add(stripe);
        }

        // Glazed lobby vestibule
        const lob = box(7.5, 5.2, 3.2, mats.glassLobby, true, false); lob.position.set(-hallW / 2 + 4.5, 3.0, -hallD / 2 - 1.3);
        const lCan = box(8.4, 0.35, 3.8, mats.darkTrim); lCan.position.set(-hallW / 2 + 4.5, 5.7, -hallD / 2 - 1.4);
        const lCoreMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.9 });
        state.nightLights.push(lCoreMat);
        const lCore = box(6.6, 4.4, 2.4, lCoreMat, false, false); lCore.position.set(-hallW / 2 + 4.5, 2.6, -hallD / 2 - 1.1);
        hg.add(lob, lCan, lCore);

        // Loading docks & semi on hall 1
        for (let d = 0; d < 2; d++) {
          const dd = box(3.4, 4.2, 0.25, mats.galvanizedSteel); dd.position.set(8 + d * 6, 2.7, -hallD / 2 - 0.12);
          hg.add(dd);
        }
        if (i === 0) {
          const tr = box(2.55, 3.6, 12.2, mats.roofMembrane); tr.position.set(8, 2.4, -hallD / 2 - 6.6);
          const cab = box(2.45, 2.9, 3.2, mats.charcoal); cab.position.set(8, 1.9, -hallD / 2 - 14.3);
          hg.add(tr, cab);
        }
        for (let m = 0; m < 3; m++) {
          const mep = box(2.6, 3.4, 5.2, mats.galvanizedSteel); mep.position.set(hallW / 2 + 1.4, 2.1, -8 + m * 8); hg.add(mep);
        }

        // Per-hall Roof Group (roof + cooling towers + fans + steam — hidden cleanly together on entry!)
        const roofGroup = new THREE.Group();
        const rSlab = box(hallW + 0.4, 0.55, hallD + 0.4, mats.roofMembrane); rSlab.position.y = hallH + 0.55; rSlab.userData.hallIndex = i;
        roofGroup.add(rSlab);
        const pN = box(hallW + 0.6, 0.7, 0.45, mats.darkTrim); pN.position.set(0, hallH + 0.9, -hallD / 2 - 0.05);
        const pS = pN.clone(); pS.position.z = hallD / 2 + 0.05;
        const pW = box(0.45, 0.7, hallD + 0.6, mats.darkTrim); pW.position.set(-hallW / 2 - 0.05, hallH + 0.9, 0);
        const pE = pW.clone(); pE.position.x = hallW / 2 + 0.05;
        roofGroup.add(pN, pS, pW, pE);

        const units = Math.min(22, sp.coolingPerHall), uCols = Math.ceil(units / 2), uSpan = (hallW - 8) / Math.max(1, uCols - 1);
        const plant=detailBatch(roofGroup);
        for (let u = 0; u < units; u++) {
          const row = u < uCols ? 0 : 1, col = u % uCols;
          const ux = uCols === 1 ? 0 : -(hallW - 8) / 2 + col * uSpan, uz = row === 0 ? -6.2 : 6.2;
          const depth=p.cooling==="evap"?2.8:p.cooling==="air"?3.4:4.4;
          const height=p.cooling==="evap"?1.9:p.cooling==="air"?1.2:1.55;
          const width=p.cooling==="evap"?2.6:p.cooling==="air"?2.5:2.8;
          for(const side of [-1,1]){
            const front=uz+side*(depth*.5+.025);
            plant.add(mats.graphite,ux,10.25+height*.5,front,width-.24,height-.3,.065);
            for(let j=.26;j<height-.1;j+=.135)
              plant.add(mats.galvanizedSteel,ux,10.25+j,front+side*.064,width-.25,.048,.085);
            plant.add(mats.darkTrim,ux+side*(width*.5+.02),10.25+height*.5,uz,.075,height-.27,depth-.42);
            for(let j=-depth*.5+.25;j<depth*.5-.15;j+=.18)
              plant.add(mats.galvanizedSteel,ux+side*(width*.5+.068),10.25+height*.5,uz+j,.082,height-.23,.046);
            plant.add(mats.rackRail,ux,10.26+height,uz+side*depth*.5,width+.11,.11,.13);
          }
          plant.add(mats.graphite,ux,10.39,uz,width+.19,.26,depth+.19);
          plant.add(mats.darkTrim,ux,10.61,uz*.52,.25,.21,3.65);
          plant.add(mats.galvanizedSteel,ux+.43,10.66,uz*.52,.18,.18,3.6);
          if(p.cooling==="evap"){
            plant.add(mats.darkTrim,ux,12.63,uz,.29,.18,.29);
            for(let j=-.8;j<.85;j+=.16)plant.add(mats.graphite,ux+j,12.68,uz,.024,.034,2*Math.sqrt(.91-j*j));
          }
          if (p.cooling === "evap") {
            const bx = box(2.6, 1.9, 2.8, mats.galvanizedSteel); bx.position.set(ux, hallH + 1.8, uz);
            const sh = new THREE.Mesh(shroudGeo, mats.darkTrim); sh.position.set(ux, hallH + 2.9, uz);
            const fg = new THREE.Group(); fg.position.set(ux, hallH + 3.16, uz);
            const b1 = new THREE.Mesh(bladeGeo, mats.rackRail); const b2 = b1.clone(); b2.rotation.y = Math.PI / 2;
            const b3=b1.clone(),b4=b1.clone();b3.rotation.y=Math.PI/4;b4.rotation.y=-Math.PI/4;fg.add(b1,b2,b3,b4); state.animatedFans.push(fg);
            roofGroup.add(bx, sh, fg);
            if (u % 2 === 0) {
              const spm = new THREE.SpriteMaterial({ map: mats.puffTex, transparent: true, depthWrite: false, opacity: 0.4 });
              const spr = new THREE.Sprite(spm); spr.position.set(ux, hallH + 4.2, uz); spr.scale.set(3.8, 3.8, 1);
              spr.userData = { baseY: hallH + 3.4, baseX: ux, phase: u * 0.9 + i * 1.7, speed: 1.4 + (p.load / 100) * 1.2, maxRise: 4.5 + Math.max(0, 75 - p.temp) * 0.07 };
              state.vaporSprites.push(spr); roofGroup.add(spr);
            }
          } else if (p.cooling === "air") {
            const fn = box(2.5, 1.2, 3.4, mats.galvanizedSteel); fn.position.set(ux, hallH + 1.45, uz);
            const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.25, 12), mats.darkTrim); ft.position.set(ux, hallH + 2.15, uz);
            roofGroup.add(fn, ft);
          } else {
            const bk = box(2.8, 1.55, 4.4, mats.roofMembrane); bk.position.set(ux, hallH + 1.62, uz);
            const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.8, 8), mats.chilledPipe); hb.rotation.z = Math.PI / 2; hb.position.set(ux, hallH + 2.45, uz - 1.5);
            const hr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.8, 8), mats.warmPipe); hr.rotation.z = Math.PI / 2; hr.position.set(ux, hallH + 2.45, uz + 1.5);
            roofGroup.add(bk, hb, hr);
          }
        }
        plant.finish();
        architecture(hg,roofGroup,i);hg.add(roofGroup); hg.userData.roofGroup = roofGroup;

        // Lightweight preview rows for non-active halls
        const prev = new THREE.Group();
        for (let rRow = 0; rRow < 4; rRow++) {
          const rz = -7.5 + rRow * 5.0;
          const rb = box(26, 2.3, 1.15, mats.rackFrame); rb.position.set(0, 1.7, rz);
          const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 27, 8), mats.chilledPipe); bl.rotation.z = Math.PI / 2; bl.position.set(0, 3.1, rz - 0.35);
          const rd = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 27, 8), mats.warmPipe); rd.rotation.z = Math.PI / 2; rd.position.set(0, 3.1, rz + 0.35);
          prev.add(rb, bl, rd);
        }
        hg.add(prev); hg.userData.previewGroup = prev;

        state.siteGroup.add(hg);
        state.hallEntries.push(hg);
      }

      // Chilled-water pipe bridge between halls
      if (cols > 1 || rows > 1) {
        const br = box(clusterW - 14, 0.85, 1.8, mats.galvanizedSteel); br.position.set(0, 6.2, 0);
        const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, clusterW - 10, 12), mats.chilledPipe); bp.rotation.z = Math.PI / 2; bp.position.set(0, 6.75, -0.45);
        const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, clusterW - 10, 12), mats.warmPipe); rp.rotation.z = Math.PI / 2; rp.position.set(0, 6.75, 0.45);
        state.siteGroup.add(br, bp, rp);
      }

      // Liquid thermal buffer tanks
      if (p.cooling === "liquid" || p.mw >= 500) {
        const tc = Math.min(8, Math.max(4, Math.ceil(sp.halls * 1.2)));
        const tf = new THREE.Group(); tf.position.set(rRX + 21, 0, rTZ - 6); tf.rotation.y=0;
        const fs = box(tc * 5.2 + 4, 0.24, 9, mats.concretePad, false, true); fs.position.set(-((tc - 1) * 5.2) / 2, 0.12, 0); tf.add(fs);
        for (let t = 0; t < tc; t++) {
          state.obstacles.push([rRX+21-t*5.2,rTZ-6,2.08,2.08]);
          const tx = -t * 5.2;
          const tk = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 7.2, 18), mats.roofMembrane); tk.position.set(tx, 3.84, 0); tk.castShadow = tk.receiveShadow = true;
          const col = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.92, 0.3, 18), mats.chilledPipe); col.position.set(tx, 6.5, 0);
          tf.add(tk, col);
        }
        state.siteGroup.add(tf);
      }

      // Instanced Generator Yard behind acoustic blast wall
      const genCenter = new THREE.Vector3(0, 0, rBZ + 15);
      state.generatorPos.copy(genCenter);
      const genYard = new THREE.Group(); genYard.position.copy(genCenter);
      const gRows = Math.max(2, Math.min(4, Math.ceil(sp.gens / 28))), perRow = Math.ceil(sp.gens / gRows);
      const wallSpan = Math.min(padW - 32, Math.max(46, perRow * 4.5));
      const acWall = box(wallSpan + 8, 4.8, 0.65, mats.precastWall); acWall.position.set(0, 2.4, -10.5); genYard.add(acWall);

      const gSpX = Math.max(3.6, Math.min(5.2, wallSpan / Math.max(1, perRow)));
      const genDetails=detailBatch(genYard);
      const bInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 2.5, 5.4), mats.roofMembrane, sp.gens);
      const blInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.55, 0.55, 5.6), mats.darkTrim, sp.gens);
      const stInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.18, 2.4, 8), mats.galvanizedSteel, sp.gens * 2);
      bInst.castShadow = bInst.receiveShadow = true;
      const dmy = new THREE.Object3D();
      for (let i = 0; i < sp.gens; i++) {
        const rr = Math.floor(i / perRow), cc = i % perRow;
        const gx = -((perRow - 1) * gSpX) / 2 + cc * gSpX, gz = -6.6 + rr * 6.85;
        for(const side of [-1,1]){
          genDetails.add(mats.graphite,gx,1.88,gz+side*2.73,2.05,1.8,.11);
          for(let vent=0;vent<5;vent++)genDetails.add(mats.galvanizedSteel,gx,1.25+vent*.31,gz+side*2.82,2.07,.075,.12);
          genDetails.add(mats.darkTrim,gx+side*.45,5.3,gz-1.5,.47,.17,.48);
          genDetails.add(mats.charcoal,gx+side*1.21,1.75,gz,.09,1.9,1.1);
        }
        genDetails.add(mats.darkTrim,gx,3.12,gz+1.46,1.8,.18,1.77);
        dmy.position.set(gx, 1.8, gz); dmy.updateMatrix(); bInst.setMatrixAt(i, dmy.matrix);
        dmy.position.set(gx, 0.3, gz); dmy.updateMatrix(); blInst.setMatrixAt(i, dmy.matrix);
        dmy.position.set(gx - 0.45, 4.1, gz - 1.5); dmy.updateMatrix(); stInst.setMatrixAt(i * 2, dmy.matrix);
        dmy.position.set(gx + 0.45, 4.1, gz - 1.5); dmy.updateMatrix(); stInst.setMatrixAt(i * 2 + 1, dmy.matrix);
      }
      genDetails.finish();
      genYard.add(bInst, blInst, stInst); state.siteGroup.add(genYard);

      // HV Substation + Fenced Gravel Yard + Transformers + Bushings + Transmission Towers
      const subCenter = new THREE.Vector3(padW / 2 - 22, 0, -8);
      state.substationPos.copy(subCenter);
      const sub = new THREE.Group(); sub.position.copy(subCenter);
      const sRows = Math.max(2, Math.min(3, Math.ceil(sp.xf / 3))), sCols = Math.ceil(sp.xf / sRows);
      const yW = Math.max(30, sCols * 11 + 10), yD = Math.max(34, sRows * 12 + 14);
      const gPad = box(yW, 0.14, yD, mats.gravel, false, true); gPad.position.y = 0.07; sub.add(gPad);

      const fN = box(yW, 0.1, 0.1, mats.galvanizedSteel, false, false); fN.position.set(0, 2.5, -yD / 2);
      const fS = fN.clone(); fS.position.z = yD / 2;
      const fW = box(0.1, 0.1, yD, mats.galvanizedSteel, false, false); fW.position.set(-yW / 2, 2.5, 0);
      const fE = fW.clone(); fE.position.x = yW / 2;
      sub.add(fN, fS, fW, fE);

      const yard=detailBatch(sub);
      const steel=mats.galvanizedSteel;
      for(const side of [-1,1]){
        for(let x=-yW/2;x<=yW/2;x+=.23)
          yard.add(mats.darkTrim,x,1.35,side*yD/2,.033,2.39,.033);
        for(let z=-yD/2;z<=yD/2;z+=.23)
          yard.add(mats.darkTrim,side*yW/2,1.35,z,.033,2.39,.033);
        for(let z=-yD/2;z<=yD/2;z+=3)
          yard.add(steel,side*yW/2,1.35,z,.12,2.7,.12);
        for(let x=-yW/2;x<=yW/2;x+=3)
          yard.add(steel,x,1.35,side*yD/2,.12,2.7,.12);
        yard.add(steel,0,.39,side*yD/2,yW,.06,.06);
        yard.add(steel,side*yW/2,.39,0,.06,.06,yD);
      }
      const bushH = p.kv >= 500 ? 2.4 : p.kv >= 345 ? 1.9 : 1.4;
      for (let i = 0; i < sp.xf; i++) {
        const rr = Math.floor(i / sCols), cc = i % sCols;
        const tx = -((sCols - 1) * 9.5) / 2 + cc * 9.5 - 3, tz = -((sRows - 1) * 11) / 2 + rr * 11;
        const xf = new THREE.Group(); xf.position.set(tx, 0.14, tz);
        const bas = box(6, 0.35, 5, mats.curb, false, true); bas.position.y = 0.18;
        const tnk = box(3.4, 3.3, 2.4, mats.transformerGreen); tnk.position.y = 2.0;
        const rl = box(0.7, 2.6, 2.2, mats.galvanizedSteel); rl.position.set(-2.1, 1.9, 0);
        const rrRad = rl.clone(); rrRad.position.x = 2.1;
        const cons = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.4, 12), mats.transformerGreen); cons.rotation.z = Math.PI / 2; cons.position.set(0, 4.15, -0.5);
        yard.add(mats.transformerGreen,tx,3.83,tz,3.73,.14,2.72);
        for(const side of [-1,1]){
          for(let j=-1.1;j<=1.11;j+=.15)
            yard.add(mats.darkTrim,tx+side*2.48,2.08,tz+j,.3,2.6,.052);
          for(let j=-1.41;j<1.5;j+=.37)
            yard.add(mats.transformerGreen,tx+j,2.06,tz+side*1.26,.095,3.26,.2);
          yard.add(steel,tx+side*1.7,3.5,tz+.94,.185,.21,1.23);
          yard.add(mats.graphite,tx+side*2.08,.64,tz,1,.17,2.31);
        }
        yard.add(mats.roofMembrane,tx+.51,1.78,tz+1.49,.74,1.23,.37);
        yard.add(mats.buswayHousing,tx+.51,2.1,tz+1.687,.47,.24,.032);
        xf.add(bas, tnk, rl, rrRad, cons);
        for (let b = -1; b <= 1; b++) {
          const bh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, bushH, 10), mats.porcelain);
          for(let j=.18;j<bushH;j+=.144)
            yard.add(mats.graphite,tx+b*.85,3.79+j,tz+.35+(j-bushH/2)*.18,.55-.11*j,.055,.54-.11*j);
          const high=3.79+bushH;
          const start=new THREE.Vector3(tx+b*.85,high,tz+.35+bushH*.09);
          const end=new THREE.Vector3(yW/2-4,p.kv>=345?11:8,tz+b*1.37);
          const sag=start.clone().lerp(end,.5);sag.y-=1.69;
          const feeder=new THREE.QuadraticBezierCurve3(start,sag,end);
          sub.add(new THREE.Mesh(new THREE.TubeGeometry(feeder,12,.043,5,false),mats.graphite));
          yard.add(steel,end.x,end.y+.72,end.z,.16,1.46,.16);
          for(let j=0;j<9;j++)yard.add(mats.darkTrim,end.x,end.y+j*.14,end.z,.47,.065,.47);
          bh.position.set(b * 0.85, 3.65 + bushH / 2, 0.35); bh.rotation.x = 0.18; xf.add(bh);
        }
        xf.userData.transformer=true;sub.add(xf);
      }

      const gX = yW / 2 - 4, gH = p.kv >= 345 ? 12.5 : 9.5;
      const cArm = box(0.65, 0.65, yD - 4, mats.galvanizedSteel); cArm.position.set(gX, gH, 0); sub.add(cArm);
      [-1, 0, 1].forEach((pp) => { const cp = box(0.65, gH, 0.65, mats.galvanizedSteel); cp.position.set(gX, gH / 2, pp * (yD / 2 - 3)); sub.add(cp); });

      for(const side of [-1,1]){
        yard.add(steel,gX+side*.51,gH+.56,0,.1,.1,yD-4);
        for(let z=-yD*.5+2;z<yD*.5-2;z+=1.2)yard.add(steel,gX+side*.51,gH,z,.1,1.12,.1);
        for(const j of [-1,0,1]){
          const z=j*(yD/2-3);
          yard.add(mats.concretePad,gX,.6,z,2,1,2);
          yard.add(steel,gX+side*.65,gH*.5,z,.11,gH,.11);
          for(let k=1;k<gH;k+=1.5)yard.add(steel,gX,k,z,.105,1.98,.1,side*.73);
        }
      }
      yard.finish();
      const tXs = [gX + 42, gX + 108];
      tXs.forEach((tx) => {
        const tw = new THREE.Group(); tw.position.set(tx, 0, 0);
        const bd = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.6, 24, 4), mats.galvanizedSteel); bd.rotation.y = Math.PI / 4; bd.position.y = 12; bd.castShadow = true;
        const a1 = box(1.1, 0.6, 13, mats.galvanizedSteel); a1.position.y = 21;
        const a2 = box(0.9, 0.5, 9.5, mats.galvanizedSteel); a2.position.y = 16.5;
        bd.geometry.dispose();
        const lattice=detailBatch(tw);
        for(const side of [-1,1])for(let j=0;j<8;j++){
          const w=2.85-j*.27;
          for(const d of [-1,1]){
            lattice.add(mats.galvanizedSteel,0,j*3+1.5,w*side,.155,Math.hypot(w*2,3),.15,d*Math.atan(w*2/3));
            lattice.add(mats.galvanizedSteel,d*w,j*3+1.5,w*side,.21,3.13,.21,d*.09);
          }
          lattice.add(mats.galvanizedSteel,0,j*3,w*side,2*w,.17,.2);
          lattice.add(mats.galvanizedSteel,w*side,j*3,0,.2,.17,2*w);
        }
        lattice.finish();tw.add(a1, a2); sub.add(tw);
      });

      const wMat = new THREE.LineBasicMaterial({ color: 0x334155 }), fwMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
      [-5, 0, 5].forEach((zOff) => {
        for (let seg = 0; seg < 2; seg++) {
          const p0 = new THREE.Vector3(seg === 0 ? gX : tXs[0], seg === 0 ? gH : 21, zOff);
          const p1 = new THREE.Vector3(tXs[seg], 21, zOff);
          const mid = p0.clone().lerp(p1, 0.5); mid.y -= 2.2;
          const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
          const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(16));
          sub.add(new THREE.Line(geo, wMat));
          const gl = new THREE.Line(geo, fwMat); gl.visible = state.ov === "power"; gl.userData = { isStaticConduit: true };
          sub.add(gl); state.powerPulses.push(gl);
          const pl = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          pl.visible = state.ov === "power"; pl.userData = { curve, offset: seg * 0.45 + (zOff + 5) * 0.05 };
          sub.add(pl); state.powerPulses.push(pl);
        }
      });

      [-14, 0, 14].forEach((fz, idx) => {
        const fc = new THREE.LineCurve3(new THREE.Vector3(-yW / 2, 0.55, fz * 0.6), new THREE.Vector3(rRX - subCenter.x - 18, 0.55, fz));
        const fl = new THREE.Line(new THREE.BufferGeometry().setFromPoints([fc.v1, fc.v2]), new THREE.LineBasicMaterial({ color: 0xf59e0b }));
        fl.visible = state.ov === "power"; fl.userData = { isStaticConduit: true };
        sub.add(fl); state.powerPulses.push(fl);
        const fp = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
        fp.visible = state.ov === "power"; fp.userData = { curve: fc, offset: idx * 0.3 };
        sub.add(fp); state.powerPulses.push(fp);
      });
      state.siteGroup.add(sub);

      // Conceptual overhead traces follow the site and branch to individual halls.
      const lineMaterial=new THREE.MeshBasicMaterial({color:0xffb62e,toneMapped:false});
      const chargeMaterial=new THREE.MeshBasicMaterial({color:0xfff6ca,toneMapped:false});
      const trace=(a,b)=>{
        const path=new THREE.LineCurve3(a,b);
        const beam=new THREE.Mesh(new THREE.TubeGeometry(path,1,.22,5,false),lineMaterial);
        beam.userData.isStaticConduit=true;
        const pulse=new THREE.Mesh(new THREE.SphereGeometry(.62,8,8),chargeMaterial);
        pulse.userData={curve:path,offset:0};
        pulse.position.copy(a);
        state.siteGroup.add(beam,pulse);state.powerPulses.push(beam,pulse);
      };
      const trunk=new THREE.Vector3(rRX,3,subCenter.z);
      trace(new THREE.Vector3(subCenter.x,3,subCenter.z),trunk);
      for(let r=0;r<rows;r++){
        const z=startZ+r*(hallD+gapZ)-hallD/2-3;
        const branch=new THREE.Vector3(rRX,3,z);
        trace(trunk,branch);
        const rowHalls=state.hallEntries.slice(r*cols,r*cols+cols);
        trace(branch,new THREE.Vector3(startX,3,z));
        rowHalls.forEach(h=>trace(new THREE.Vector3(h.position.x,3,z), new THREE.Vector3(h.position.x,3,z+3)));
      }
      // Feathered contact shadows under buildings and service equipment.
      const occlusion=new THREE.MeshBasicMaterial({map:mats.contact,color:0x17140e,transparent:true,depthWrite:false,opacity:.64});
      const shade=(group,x,y,z,w,d)=>{
        const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,d),occlusion);
        plane.position.set(x,y,z);plane.rotation.x=-Math.PI/2;group.add(plane);
      };
      for(const hall of state.hallEntries){
        shade(hall,0,.036,0,56,37);
        const roof=hall.userData.roofGroup;
        for(const side of [-1,1])shade(roof,0,10.244,side*6.2,47,6.4);
        shade(roof,0,10.24,0,46,3.8);
      }
      shade(state.siteGroup,0,.036,rBZ+17,wallSpan+8,32);
      for(const xf of sub.children)if(xf.userData.transformer)shade(sub,xf.position.x,.154,xf.position.z,8,7);
      for(let j=0;j<8;j++)shade(state.siteGroup,rLX-25+j%4*3.8,.062,entryZ-19+Math.floor(j/4)*11,3.5,6.1);
      // A refrigerated-style box trailer with bogies, chassis rails and cab glass.
      const trailer=detailBatch(state.hallEntries[0]), add=trailer.add;
      const zDock=-hallD/2;
      add(mats.graphite,8,.66,zDock-7.2,2.28,.47,13.8);
      for(let j=0;j<16;j++)for(const side of [-1,1])
        add(mats.galvanizedSteel,8+side*1.29,2.6,zDock-.9-j*.77,.045,2.87,.064);
      add(mats.glassLobby,8,2.45,zDock-15.94,2.17,.89,.08);
      add(mats.galvanizedSteel,8,1.05,zDock-15.99,2.4,.42,.16);
      for(const side of [-1,1]){
        add(mats.lamp,8+side*.82,1.4,zDock-15.98,.43,.23,.15);
        add(mats.graphite,8+side*1.24,2.5,zDock-14.75,.08,.8,1.44);
        for(const offset of [1.91,3.14,11.8,14.85]){
          const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.52,.52,.36,14),mats.graphite);
          wheel.rotation.z=Math.PI/2;wheel.position.set(8+side*1.06,.59,zDock-offset);
          state.hallEntries[0].add(wheel);
        }
      }
      trailer.finish();

      // Landscaped frontage, access lanes and planted buffers.
      siteFurniture(padW,padD,entryZ,rLX,rRX,rTZ,rBZ);
      const tPos = [], seed=seededRand(167), lawn=new THREE.MeshStandardMaterial({color:0x667947,roughness:1});
      const paint=new THREE.MeshStandardMaterial({color:0xe1e8db,roughness:.7});
      function island(x,z,w,d) {
        const edge=box(w+.5,.19,d+.5,mats.curb,false);
        edge.position.set(x,.09,z);
        const turf=box(w,.23,d,lawn,false);
        turf.position.set(x,.13,z);
        state.siteGroup.add(edge,turf);
      }
      const lineZ=rTZ-14;
      island(0,lineZ,clusterW+14,16);
      for(let i=-clusterW/2;i<=clusterW/2;i+=6){
        if(Math.abs(i-(clusterW/2-14))>6)tPos.push([i,lineZ-2+seed()*4,.59+seed()*.37]);
      }
      island(rLX-17,2,16,clusterD+6);
      for(let z=-clusterD/2;z<clusterD/2;z+=6)tPos.push([rLX-17+seed()*4,z,.55+seed()*.48]);
      for(const z of [rTZ,rBZ])for(let x=rLX+4;x<rRX;x+=6) {
        const stripe=box(2.7,.025,.2,paint,false,false);
        stripe.position.set(x,.056,z);state.siteGroup.add(stripe);
      }
      for(const x of [rLX,rRX])for(let z=rTZ+3;z<rBZ;z+=6) {
        const stripe=box(.2,.025,2.7,paint,false,false);
        stripe.position.set(x,.056,z);state.siteGroup.add(stripe);
      }
      // A flat construction site transitions into pasture, woodland and layered ridges.
      const terrainNoise=landscapeNoise(103), rand=seededRand(65);
      const elevation=(x,z)=>{
        const distance=Math.hypot(x,z), scale=Math.max(0,Math.min(1,(distance-250)/250));
        const n=terrainNoise(x*.0047,z*.0047)+.42*terrainNoise(x*.013,z*.013)+.14*terrainNoise(x*.052,z*.052);
        return -.12+scale*(n-.36)*Math.min(88,(distance-200)*.12)*Math.min(1,Math.abs(x-roadW)/38);
      };
      const resolution=compactGPU?160:256;
      const landscape=new THREE.PlaneGeometry(3200,3200,resolution,resolution);
      landscape.rotateX(-Math.PI/2);
      const positions=landscape.attributes.position,colors=[];
      for(let i=0;i<positions.count;i++){
        const x=positions.getX(i),z=positions.getZ(i),e=elevation(x,z);
        positions.setY(i,e);
        const color=new THREE.Color(0x889a62).lerp(new THREE.Color(0x4b6746),terrainNoise(x/59,z/59));
        color.lerp(new THREE.Color(0x344f4f),Math.min(1,Math.max(0,e/55)));
        colors.push(color.r,color.g,color.b);
      }
      landscape.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
      landscape.computeVertexNormals();
      const hills=new THREE.Mesh(landscape,new THREE.MeshStandardMaterial({vertexColors:true,map:mats.meadow.map,roughness:1}));
      ground=hills;
      hills.receiveShadow=true;state.siteGroup.add(hills);
      // Extend sight lines beyond the near hills even at the highest zoom.
      for(let n=0;n<3;n++){
        const points=[],indices=[];
        for(let i=0;i<=1024;i++){
          const a=i/1024*Math.PI*2, x=Math.cos(a),z=Math.sin(a),r=850+370*n;
          const top=(.025+n*.032+terrainNoise(x*4+n,z*4)*.062+terrainNoise(24*x,24*z)*.023+terrainNoise(80*x,80*z)*.008+terrainNoise(300*x,300*z)*.003)*r;
          points.push(x*r,-20,z*r,x*r,top,z*r);
          if(i)indices.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1);
        }
        const ridge=new THREE.BufferGeometry();
        ridge.setAttribute("position",new THREE.Float32BufferAttribute(points,3));ridge.setIndex(indices);ridge.computeVertexNormals();
        state.siteGroup.add(new THREE.Mesh(ridge,new THREE.MeshLambertMaterial({color:0x485f6d,side:THREE.DoubleSide})));
      }
      const treeCount=compactGPU?2600:4750;
      for(let i=0;i<treeCount;i++){
        const angle=rand()*6.283, radius=145+rand()**1.55*530;
        const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
        if((Math.abs(x)<padW/2+6 && Math.abs(z)<padD/2+6)||Math.abs(x-roadW)<10||Math.abs(z)<12&&x>0)continue;
        if(terrainNoise(x/60,z/60)<.27 || (z> -state.distance*1.06 && z< -padD/2-5 && x> -padW*.66 && x<padW*.51))continue;
        tPos.push([x,z,(.86+rand()*1.32)*(radius>270?1.25:1)]);
      }
      // Planting beds and hedges along the road, leaving the gate clear.
      for(let i=0;i<145;i++) {
        const z=rand()*(padD+30)-padD/2-15;
        if(Math.abs(z-entryZ)>12)tPos.push([roadW+7+rand()*3,z,.17+rand()*.24]);
      }
      const species=[[],[],[],[]];
      for(const [x,z,scale] of tPos){
        if(Math.abs(x-roadW)<6 || (x>padW/2-20&&Math.abs(z)<16))continue;
        const id=scale<.6?1+Math.floor(rand()*3):Math.hypot(x,z)>250 && rand()<.57?0:Math.floor(rand()*4);
        species[id].push([x,z,scale]);
      }
      const shadows=[],obj=new THREE.Object3D();
      // Near trees use actual branches and irregular, overlapping volumes of foliage.
      const twig=new THREE.CylinderGeometry(.62,1,1,6);
      const wood=new THREE.MeshLambertMaterial({color:0x65513c});
      const trunks=[], crowns=[], needles=[];
      const crownGeo=new THREE.IcosahedronGeometry(1,1);
      const vertex=crownGeo.attributes.position;
      for(let i=0;i<vertex.count;i++){
        const x=vertex.getX(i),y=vertex.getY(i),z=vertex.getZ(i);
        const radius=.78+.48*terrainNoise(11*x+4*y,10*z-8*y);
        vertex.setXYZ(i,x*radius,y*radius,z*radius);
      }
      crownGeo.computeVertexNormals();
      function limb(a,b,diameter){
        obj.position.copy(a).lerp(b,.5);
        obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
        obj.scale.set(diameter,a.distanceTo(b),diameter);obj.updateMatrix();
        trunks.push([obj.matrix.clone()]);
      }
      function nearTree(x,z,size,kind) {
        const pine=kind===0, h=size*(pine?9.8:8.4),ground=elevation(x,z);
        const pos=new THREE.Vector3(x,ground,z);
        const hue=[.29,.22,.26,.184][kind]+rand()*.025;
        const base=pos.clone().add(new THREE.Vector3(0,h*.34,0));
        if(size>.4)limb(pos,pos.clone().add(new THREE.Vector3(.14,h*.84,.08)),h*.021);
        for(let i=0;i<(pine?10:13);i++){
          const u=i/(pine?10:13),a=i*2.4+rand()*.45,rad=pine?0:(.17+rand()*.083)*h*Math.sqrt(1-u);
          const core=pos.clone().add(new THREE.Vector3(rad*Math.cos(a),h*(.39+u*.54+rand()*.06),rad*Math.sin(a)));
          if(!pine && size>.4 && i%2===0)limb(base,core,h*.009);
          const radius=pine?h*(.255-.196*u)*(.73+rand()*.39):h*(.142+rand()*.078);
          obj.position.copy(core);obj.rotation.set(rand()*.35,a,rand()*.21);
          obj.scale.set(radius,pine?h*.30:radius*(.86+rand()*.4),radius);obj.updateMatrix();
          const tint=new THREE.Color().setHSL(hue,.31+rand()*.31,(pine?.033:.05)+rand()*.044+.078*u);
          (pine?needles:crowns).push([obj.matrix.clone(),tint]);
        }
        shadows.push([x,z,h*1.15]);
      }
      function scatter(items,geo,mat) {
        if(!items.length)return;
        const mesh=new THREE.InstancedMesh(geo,mat,items.length);
        items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);if(color)mesh.setColorAt(i,color);});
        mesh.castShadow=true;mesh.receiveShadow=true;
        state.siteGroup.add(mesh);
      }
      const leafMat=new THREE.MeshLambertMaterial({emissive:0x1d240d}); leafMat.userData.canopy=true;
      for(let i=0;i<320;i++) {
        const bed=i<180;
        const x=bed?(rand()-.5)*(clusterW+12):rLX-17+(rand()-.5)*14;
        const z=bed?lineZ+(rand()-.5)*14:(rand()-.5)*clusterD;
        if(bed && Math.abs(x-startX-8)<3.5)continue;
        obj.position.set(x,.26,z);obj.rotation.set(rand()*.4,rand()*6,0);
        const r=.35+rand()*1.04;
        obj.scale.set(r,r*.68,r*.81);obj.updateMatrix();
        crowns.push([obj.matrix.clone(),new THREE.Color().setHSL(.16+rand()*.13,.31+rand()*.3,.07+rand()*.12)]);
      }


      species.forEach((trees,id)=>{
        const geo=new THREE.PlaneGeometry(1,1);geo.translate(0,.5,0);
        const mat=new THREE.MeshLambertMaterial({map:mats.foliage[id],emissiveMap:mats.foliage[id],emissive:0x828879,side:THREE.DoubleSide,alphaTest:.38,alphaToCoverage:true});
        const forest=new THREE.InstancedMesh(geo,mat,trees.length*3);
        let i=0;
        for(const [x,z,scale] of trees) {
          if(Math.hypot(x,z)<180)nearTree(x,z,scale*.82,id);
          const angle=rand()*Math.PI, height=scale*(id===0?9.2:7.6),y=elevation(x,z);
          const tint=new THREE.Color().setScalar(.79+rand()*.47);
          for(let j=0;j<3;j++) {
            obj.position.set(x,y-.16,z);obj.rotation.set(0,angle+j*Math.PI/3,0);
            obj.scale.set(height*(id===0?.95:1.1),height,1);obj.updateMatrix();
            forest.setMatrixAt(i,obj.matrix);forest.setColorAt(i++,tint);
          }
          if(Math.hypot(x,z)<200)shadows.push([x,z,height*.94]);
        }
        forest.count=i;forest.castShadow=false;forest.receiveShadow=false;state.siteGroup.add(forest);
      });
      scatter(trunks,twig,wood);
      scatter(crowns,crownGeo,leafMat);
      scatter(needles,new THREE.ConeGeometry(1,1,11),leafMat);
      const shadowMat=new THREE.MeshBasicMaterial({color:0x14210d,map:mats.shadeTex,transparent:true,opacity:.65,depthWrite:false});
      const groundShade=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),shadowMat,shadows.length);
      shadows.forEach(([x,z,h],i)=>{
        obj.position.set(x,Math.abs(x)<padW/2&&Math.abs(z)<padD/2?.26:-.08,z);
        obj.rotation.set(-Math.PI/2,0,0);obj.scale.set(h,h,1);obj.updateMatrix();groundShade.setMatrixAt(i,obj.matrix);
      });
      state.siteGroup.add(groundShade);


      syncHallMode();
      applyTOD(state.tod);
      applyOverlay(state.ov);
      updateReadouts();
    }

    // ---- Lighting & Environment Presets
    function applyTOD(tod) {
      renderer.shadowMap.needsUpdate=true;
      state.tod = tod;
      skyMat.map = skyTex[tod]; skyMat.needsUpdate = true;
      if (tod === "golden") {
        sun.color.setHex(0xffc585); sun.intensity = 4.05; sun.position.set(218, 87, 164);
        hemi.color.setHex(0xa8ccf4); hemi.groundColor.setHex(0x4b5342); hemi.intensity = .86;
        scene.fog.color.setHex(0xf6c89d); state.fogTarget = .00089;
        scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 0.98; mats.serverFace.emissiveIntensity = 2.4;
      } else if (tod === "noon") {
        sun.color.setHex(0xfffaf0); sun.intensity = 3.4; sun.position.set(-155, 245, -120);
        hemi.color.setHex(0xd4e8ff); hemi.groundColor.setHex(0x556648); hemi.intensity = 1.0;
        scene.fog.color.setHex(0xcce3fc); state.fogTarget = .00118;
        scene.environmentIntensity = 0.52; renderer.toneMappingExposure = 0.94; mats.serverFace.emissiveIntensity = 1.9;
      } else {
        sun.color.setHex(0x92bdff); sun.intensity = 1.05; sun.position.set(-216, 155, 180);
        hemi.color.setHex(0x86b1ef); hemi.groundColor.setHex(0x364362); hemi.intensity = .88;
        scene.fog.color.setHex(0x2b405d); state.fogTarget = .00138;
        scene.environmentIntensity = 0.24; renderer.toneMappingExposure = 1.05; mats.serverFace.emissiveIntensity = 3.2;
      }
      scene.fog.density=state.fogTarget;
      mats.lamp.emissiveIntensity=tod==="night"?6:1;
      scene.environment=tod==="night" && state.activeHall<0?null:envRT.texture;
      state.siteGroup.traverse(o=>{
        if(o.material?.userData.canopy)o.material.emissiveIntensity=tod==="night"?.12:1;
        if(o.material?.emissiveMap && mats.foliage.includes(o.material.emissiveMap))
          o.material.emissiveIntensity=tod==="night"?.12:1;
      });
      state.siteGroup.traverse(node=>{if(node.userData.yardGlow)node.visible=tod==="night";});
      state.nightLights.forEach((m) => { m.emissiveIntensity = tod === "night" ? 3.2 : tod === "golden" ? 0.55 : 0.15; });
      $$("[data-tod]", stage).forEach((b) => b.classList.toggle("is-active", b.dataset.tod === tod));
    }

    function applyOverlay(ov) {
      state.ov = ov;
      ws.airflowPts.forEach((p) => { p.visible = ov === "thermal"; });
      ws.powerPts.forEach((p) => { p.visible = ov === "power"; });
      state.powerPulses.forEach((p) => { p.visible = ov === "power"; });
      $$("[data-ov]", stage).forEach((b) => b.classList.toggle("is-active", b.dataset.ov === ov));
    }

    function syncHallMode() {
      renderer.shadowMap.needsUpdate=true;
      const inside = state.activeHall >= 0;
      scene.environment=state.tod==="night" && !inside?null:envRT.texture;
      state.hallEntries.forEach((hg, idx) => {
        const isThis = idx === state.activeHall;
        hg.userData.roofGroup.visible = !isThis;
        hg.userData.previewGroup.visible = !isThis;
      });
      if (inside) {
        const hg = state.hallEntries[state.activeHall];
        interiorRoot.visible = true;
        interiorRoot.position.copy(hg.position);
        hallFill.position.set(hg.position.x, 7.6, hg.position.z);
        hallFill.intensity = 2.8;
        scene.fog.density = state.fogTarget;
        setShadowFrustum(28, hg.position);
        ghostGroup.visible=false;
        $(".dc-c3-rackcam", stage).hidden = false;

        tip.textContent = "Choose a tool, then select a rack or floor position.";
      } else {
        interiorRoot.visible = false;
        hallFill.intensity = 0;
        scene.fog.density = state.fogTarget;
        setShadowFrustum(155, new THREE.Vector3());
        ghostGroup.visible=false;
        $(".dc-c3-rackcam", stage).hidden = true;
        tip.textContent = "Drag to orbit · Shift-drag to pan · Select a hall to build inside";
      }
      $$("[data-cam]", stage).forEach((b) => b.classList.toggle("is-active", inside ? b.dataset.cam === "hall" : b.dataset.cam === "overview"));
    }

    function remember() {
      if (state.activeHall>=0) state.hallLayouts.set(state.activeHall,serializeWS());
    }
    function project() {
      remember();
      return {version:2,design:savedConfig,baseline,hall:selectedHall,layouts:[...state.hallLayouts],light:state.tod,overlay:state.ov};
    }
    function storeProject() {
      if (tour || restoring || !savedConfig) return;
      try {
        localStorage.setItem(saveKey,JSON.stringify(project()));
        el(".save-state").textContent="Saved on this device";
      } catch { el(".save-state").textContent="Export to keep your work"; }
    }
    let bridgeRevision=0, bridgeTxHooks=null;
    const bridgeListeners=new Set();
    function notifyBridgeChange(reason, detail={}) {
      bridgeRevision++;
      const ev={revision:bridgeRevision, reason, activeHall:state.activeHall, selectedHall, ...detail};
      bridgeListeners.forEach(fn=>{try{fn(ev)}catch{}});
    }
    function restore(data) {
      restoring=true;
      setFields(data.design);
      f.preset.value="custom";
      baseline=data.baseline||null;
      history.clear();
      state.activeHall=-1;
      state.hallLayouts=new Map(data.layouts);
      selectedHall=data.hall;
      state.tod=light.value=data.light;
      state.ov=data.overlay;
      restoring=false;
      notifyBridgeChange("restore");
    }
    function stack() {
      if (!history.has(state.activeHall)) history.set(state.activeHall,{undo:[],redo:[]});
      return history.get(state.activeHall);
    }
    function pushUndo({silent=false}={}) {
      const h=stack();
      h.undo.push({ws:serializeWS(), hallMeta:bridgeTxHooks?.capture?bridgeTxHooks.capture():null});
      if(h.undo.length>30) h.undo.shift();
      h.redo.length=0;
      if(!silent) notifyBridgeChange("scene");
    }
    function explain(message) { tip.textContent=message; }
    function panes(tab) {
      currentTab=tab;
      all("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab===tab)));
      all("[data-pane]").forEach(p=>p.hidden=p.dataset.pane!==tab);
      el(".body-panel").scrollTop=0;
    }
    function overview() {
      const d=state.distance/Math.min(1,Math.max(.51,camera.aspect/1.49));
      flyTo(new THREE.Vector3(-d*.435,d*.208,-d*.77),new THREE.Vector3(0,8.5,0));
    }
    // Eye-level stops in the clear center of each pair of rack rows.
    let aisle=0, step=0, direction=1, walking=false;
    function walk(command) {
      if(state.activeHall<0)return;
      const selected=ws.racks.get(ws.selectedRackKey);
      if(!walking || command==="walk") {
        aisle=selected?Math.floor(selected.row/2):0;
        step=selected?Math.min(21,selected.col):0;direction=1;
        walking=true;
      }
      if(command==="turn")direction*=-1;
      if(command==="forward"||command==="back")step=Math.max(0,Math.min(22,step+direction*(command==="forward"?1:-1)));
      const center=state.hallEntries[state.activeHall].position;
      const eye=new THREE.Vector3(center.x+(step-11)*COL_STEP,center.y+FLOOR_Y+1.58,center.z+AISLE_MID_Z[aisle]);
      const target=eye.clone().add(new THREE.Vector3(2.1*direction,-.17,0));
      flyTo(eye,target,.48);
      toolChoice(el('[data-tool="inspect"]'));
      explain("Aisle "+(aisle+1)+" · Stop "+(step+1)+" of 23 · Use the arrows to move or Turn to look back.");
      all("[data-cam]").forEach(b=>b.classList.remove("is-active"));
    }
    function visit(where) {
      setOrbit(false);
      walking=false;
      if(where==="hall"){enterHall(selectedHall);return;}
      if(where==="rack"){
        const item=getWSStats().selInfo;
        if(!item) return explain("Select an installed rack first.");
        const p=item.worldPos;explain(item.name+" · "+item.usedU+"U installed · "+fmt(item.kw,1)+" kW nameplate load");
        flyTo(p.clone().add(new THREE.Vector3(.5,.25,item.facingDir*1.88)),p);
      } else {
        remember();
        if(state.ov==="thermal")applyOverlay("pbr");
        state.activeHall=-1;
        syncHallMode();
        if(currentTab==="hall") panes("design");
        if(where==="overview") overview();
        else {
          const sub=where==="substation", p=sub?state.substationPos:state.generatorPos;
          flyTo(p.clone().add(sub?new THREE.Vector3(33,26,32):new THREE.Vector3(-38,24,36)),p.clone().add(new THREE.Vector3(0,3,0)));
        }
        updateReadouts();
      }
      all("[data-cam]").forEach(b=>b.classList.toggle("is-active",b.dataset.cam===where));
    }
    const usd=n=>"$"+fmt(n);
    const mw=n=>fmt(n,4)+" MW";
    function compare(p) {
      const a=computeSpecs(baseline||p), b=computeSpecs(p);
      const line=(name,x,y,format)=>'<tr><th>'+name+'</th><td>'+format(x)+'</td><td>'+format(y)+'</td></tr>';
      const delta=b.cost-a.cost;
      el(".comparison").innerHTML=`<b>Scenario comparison</b><p>${baseline?"Change settings in Design, then return here to compare.":"Pin a design to compare two scenarios."}</p>
        <table><thead><tr><th>Estimate</th><th>${baseline?"Pinned":"Initial"}</th><th>Current</th></tr></thead><tbody>
        ${line("IT MW",a.itLoadMw,b.itLoadMw,n=>fmt(n,4))}
        ${line("Grid MW",a.gridMw,b.gridMw,n=>fmt(n,4))}
        ${line("PUE",a.pue,b.pue,n=>n.toFixed(2))}
        ${line("Gal/day",a.waterGpd,b.waterGpd,n=>fmt(n))}
        ${line("MWh/yr",a.mwh,b.mwh,n=>fmt(n))}
        </tbody></table><p>Electricity per year<br>${usd(a.cost)} → ${usd(b.cost)}</p>
        <strong>${Math.abs(delta)<.5?"No change in rounded cost":usd(Math.abs(delta))+(delta>0?" more":" less")+" per year"}</strong>
        <p>${Math.abs(a.itLoadMw-b.itLoadMw)>.00001?"IT load differs. For a cooling comparison, use equal IT capacity and utilization.":"Both designs deliver the same modeled IT load."}</p>`;
      el('[data-do="restore"]').disabled=!baseline;
    }
    const lessons=[
      ["From the grid to the hall","Follow the incoming lines to the substation. Transformers change voltage. The amber paths represent distribution toward the buildings.","Trace power","power","substation"],
      ["When utility power fails","A UPS bridges the short gap while generators start. Compare the estimated generator count when you change capacity. The model assumes 15% spare capacity.","See backup power","pbr","generators"],
      ["The cost of cooling","PUE divides facility draw by IT load. Pin your design, keep the IT load fixed and change cooling. How much energy goes to equipment outside the racks?","Pin and edit","pbr","overview"],
      ["Air through a rack","Cool air enters the front. Hot exhaust leaves the rear and rises. Containment separates these streams. Colored particles show direction only.","Follow airflow","thermal","hall"],
      ["Build a GPU rack","Choose a liquid rack, then add an 8U GPU tray. Watch the occupied units and rack power rise. One rack unit is 44.45 mm. Six 8U trays fill an empty 48U rack.","Try the GPU tool","pbr","hall"],
      ["The power budget","Add equipment until the hall approaches its IT budget. The editor totals nameplate kW. Campus demand uses utilization instead. An example rack row represents only part of a hall.","Check hall load","power","hall"]
    ];
    function teach() {
      const quizzes=[
        ["What does the transformer change?",["Voltage","Stored energy"],0,"Transformers change AC voltage. Batteries store energy."],
        ["What supplies power immediately?",["The generator starting up","The UPS"],1,"The UPS covers the brief interruption before backup supply is available."],
        ["100 MW of IT at PUE 1.2 draws…",["120 MW","100 MW"],0,"100 × 1.2 gives 120 MW, including 20 MW of overhead."],
        ["Why separate hot and cold aisles?",["To increase mixing","To limit recirculation"],1,"Exhaust can heat the inlet air when the two mix."],
        ["How many 8U trays fit in 48U with no gaps?",["Four","Six"],1,"48 ÷ 8 = 6. A real rack also has power and cooling limits."],
        ["A 500 kW layout uses what fraction of a 2 MW budget?",["25%","50%"],0,"2 MW equals 2,000 kW. 500 ÷ 2,000 = 0.25."]
      ];
      const [question,answers,correct,why]=quizzes[lesson];
      const [title,copy,action]=lessons[lesson];
      el(".lesson").innerHTML=`<small>LESSON ${lesson+1} / ${lessons.length}</small><progress max="6" value="${lesson+1}"></progress><h3>${title}</h3><p>${copy}</p>
      <button class="primary" data-do="try">${action} →</button><div class="quiz"><strong>${question}</strong>${answers.map((a,i)=>'<button data-answer="'+i+'">'+a+'</button>').join("")}<div role="status"></div></div><div class="pair"><button data-do="prev" ${lesson===0?"disabled":""}>Previous</button><button data-do="next">${lesson===5?"Start over":"Next lesson"}</button></div>`;
      all("[data-answer]").forEach(b=>b.onclick=()=>{
        const ok=+b.dataset.answer===correct;
        all("[data-answer]").forEach(x=>x.removeAttribute("aria-pressed"));
        b.setAttribute("aria-pressed","true");
        el(".quiz [role=status]").textContent=(ok?"Correct. ":"Try again. ")+why;
      });
    }
    function drawInspector(info) {
      const rack=ws.racks.get(ws.selectedRackKey);
      if(!rack || !info) return;
      const strip=el(".rackstrip");
      strip.replaceChildren();
      strip.style.gridTemplateColumns="repeat("+rack.maxU+",1fr)";
      for(const s of rack.servers) {
        const block=document.createElement("span");
        block.style.gridColumn=s.startU+" / span "+s.uHeight;
        block.className=s.type;
        block.title=s.label+" · U"+s.startU;
        strip.append(block);
      }
      el(".equipment").innerHTML=rack.servers.map((s,i)=>'<button data-remove="'+i+'">U'+s.startU+' · '+s.label+' · Remove</button>').join("")||"Empty rack";
    }
    function updateReadouts() {
      dirty=true;
      const sp=state.specs, p=savedConfig;
      if(!sp) return;
      const stats=getWSStats(), inside=state.activeHall>=0;
      el(".v-halls").textContent=p.halls;
      el(".v-temp").textContent=p.temp+" °F / "+fmt((p.temp-32)*5/9,1)+" °C";
      el(".v-load").textContent=p.load+"%";
      const fields=[["IT load",mw(sp.itLoadMw)],["Grid draw",mw(sp.gridMw)],["PUE",sp.pue.toFixed(2)],["Water / day",fmt(sp.waterGpd)+" gal"]];
      el(".meters").innerHTML=fields.map(([t,v])=>'<div><small>'+t+'</small><b>'+v+'</b></div>').join("");
      el(".annual").textContent=usd(sp.cost)+" / year at this load";
      const summary=`<b>${fmt(sp.halls)} halls · ${mw(sp.perHallMw)} IT capacity each</b><p>Full facility capacity ${mw(sp.facilityCapacity)}. At ${p.load}% utilization, ${mw(sp.itLoadMw)} of IT demand plus ${mw(sp.gridMw-sp.itLoadMw)} for cooling and other overhead draws ${mw(sp.gridMw)} from the grid.</p>
        <p>At steady load for 8,760 hours, that is ${fmt(sp.mwh,1)} MWh/year and ${usd(sp.cost)} at ${fmt(p.rate,4)} US cents/kWh. Energy only. No taxes, demand charges or equipment costs.</p>
        <p>Estimated equipment totals · ${fmt(sp.gens)} generators, ${fmt(sp.xf)} transformers, ${fmt(sp.totalCooling)} cooling units. Large arrays are drawn as representative groups.</p>`;
      el(".method").innerHTML=summary+`<p>With t = (°F − 50) / 60, assumed PUE is 1.14 + 0.09t for evaporation, 1.21 + 0.14t for dry air or 1.09 + 0.04t for liquid, rounded to hundredths. Facility MW = IT MW × PUE. With a facility limit the available IT capacity changes as PUE changes.</p>
        <p>On-site US gallons per day per loaded IT MW are modeled as 1,800 + 160 × degrees above 30°F for evaporation, 280 + 28 × degrees above 45°F for liquid, or 25 for dry air. Generators use 2.75 MW each with a 15% reserve. These are adjustable educational scenarios using the original builder’s assumptions, not engineering predictions or measured site data. Hall equipment is a separate editable example and does not set the campus load.</p>`;
      if(hallSelect.options.length!==p.halls) hallSelect.replaceChildren(...Array.from({length:p.halls},(_,i)=>new Option("Hall "+(i+1),i)));
      hallSelect.value=selectedHall;
      pins[2].b.textContent="Hall "+(selectedHall+1);
      el(".dc-c3-camdock [data-cam=hall]").textContent=inside?"Hall "+(selectedHall+1):"Enter hall";
      if(inside) {
        const budget=sp.perHallMw*1000;
        el(".hall-summary").innerHTML=`<b>${stats.racks} ${stats.racks===1?"rack":"racks"} · ${stats.servers} ${stats.servers===1?"device":"devices"}</b><br>${fmt(stats.totalKw,1)} / ${fmt(budget,2)} kW IT capacity<progress value="${Math.min(budget,stats.totalKw)}" max="${budget}"></progress>${stats.totalKw>budget?"Over IT budget · ":""}${stats.fit}`;
        el('[data-act="undo"]').disabled=!stack().undo.length;
        el('[data-act="redo"]').disabled=!stack().redo.length;
      }
      const info=stats.selInfo;
      insp.hidden=!inside||!info;
      el('[data-cam="rack"]').disabled=!info;
      if(!insp.hidden) {
        el(".dc-c3-insp-name").textContent=info.name;
        el(".dc-c3-insp-kw").textContent=fmt(info.kw,1)+" kW";
        el(".dc-c3-insp-sub").textContent=info.usedU+" of "+info.maxU+"U · "+info.type;
        drawInspector(info);
      }
      compare(p);
      storeProject();
      el(".printout").innerHTML='<h2>Campus design report</h2><p>'+esc(f.cooling.selectedOptions[0].text)+' · '+p.temp+' °F · '+p.kv+' kV · '+fmt(sp.waterGpd)+' gal/day · PUE '+sp.pue+'</p>'+summary+
        [...state.hallLayouts].filter(([i])=>i<p.halls).map(([i,h])=>'<p>Hall '+(i+1)+' · '+h.racks.length+' racks · '+fmt(h.racks.reduce((sum,r)=>sum+r.servers.reduce((a,s)=>a+SERVER_SPECS[s.type].kw,0),0),1)+' kW installed</p>').join("")+'<p>ODC Matrix · Illustrative model. Edited hall layouts are independent of the campus load estimate.</p>';
    }


    // ---- Damped Orbit + Pan + Smooth Fly-To Camera Controller
    // A single scene and camera serve the editor, the tour and free movement.
    // Keep presentation state separate from the saved project and undo stacks.
    const cinema=document.createElement("dialog"),viewer=stage.parentElement;
    cinema.className="dc-cinema";cinema.setAttribute("aria-label","Explore your campus");
    cinema.innerHTML=`<div class="look"></div>
      <div class="hud"><span>ODC Matrix</span><button data-show="light">Golden hour</button>
        <button data-show="roam">Free roam</button><button data-show="close" aria-label="Exit experience">Exit ×</button></div>
      <div class="scan-result" hidden><b></b><span></span></div><div class="caption"><div aria-live="polite"><small></small><strong></strong><p></p></div>
        <nav aria-label="Scene controls"><button data-show="before" aria-label="Previous scene">←</button>
          <button data-show="scan" aria-pressed="false" title="Inspect equipment (F)">Inspect</button>
<button data-show="play">Pause</button><button data-show="after" aria-label="Next scene">→</button></nav>
      </div><div class="move"><button data-move="KeyW" aria-label="Move forward">↑</button><button data-move="KeyA" aria-label="Move left">←</button>
        <button data-move="KeyS" aria-label="Move back">↓</button><button data-move="KeyD" aria-label="Move right">→</button></div>`;
    studio.append(cinema);
    const hud=s=>cinema.querySelector(s),show=k=>hud('[data-show="'+k+'"]');
    const held=new Set(),eye=new THREE.Vector3(),target=new THREE.Vector3();
    let tour=null,yaw=0,pitch=0,grab=null;
    // Small equipment illustrations keep the tool belt readable at phone size.
    function partArt(id){
      const boxArt=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.2" fill="'+fill+'"/>';
      const path=(d,c,w=2)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linejoin="round"/>';
      let art="";
      if(id.startsWith("rack")||id==="cdu"){
        const cold=id==="cdu",liq=id==="rack48liq";
        art='<path d="M13 6L22 2H48L40 6Z" fill="#e3f3ff"/><path d="M40 6L48 2V38L40 43Z" fill="#688eac"/>'+
          boxArt(13,6,27,37,cold?"#d4e5f1":"#8ba8bf")+boxArt(15,8,23,33,cold?"#bed2e4":"#0c213a");
        if(cold){
          art+=boxArt(18,12,17,10,"#153653")+path("M20 18h3l2-3 3 4 2-2h3","#36ecfc",1.4);
          for(let j=0;j<4;j++)art+=boxArt(18,29+j*2.5,17,1.3,"#516b82");
        }else for(let j=0;j<7;j++)art+=boxArt(17,10+j*4.2,19,2.6,"#45617a")+boxArt(31,10+j*4.2,3,1.7,"#64ffc7");
        if(liq||cold)art+=path("M15 39V9h4","#40dfff",2.7)+path("M38 39V9h-4","#ff8264",2.7);
      }else if(id==="busway"){
        art=path("M12 3v20M44 3v12","#899eb2",2.5)+'<path fill="#ffca76" d="M3 19l36-9 14 4-36 10Z"/><path fill="#e98734" d="M17 24l36-10v8l-36 10Z"/><path fill="#ac5b22" d="M3 19l14 5v8L3 27Z"/>'+boxArt(23,25,13,12,"#bed6e8")+boxArt(25,28,9,3,"#20374d")+path("M29 37v6","#ffb85c",3);
      }else{
        const rows=({srv1u:1,srv2u:2,srv4u:3,srv8u:4})[id],y=34-rows*6;
        art='<path fill="#96b0c8" d="M3 '+y+'l10-8h40l-10 8Z"/><path fill="#47657e" d="M43 '+y+'l10-8v'+(rows*6+4)+'l-10 8Z"/>'+boxArt(3,y,41,rows*6+4,"#c1d6e6");
        for(let j=0;j<rows;j++){
          art+=boxArt(5,y+2+j*6,37,5,"#112738");
          for(let k=0;k<7;k++)art+=boxArt(6+k*5,y+3+j*6,3.5,2.6,id==="srv4u"?"#f7b854":id==="srv8u"?"#30cbff":k>4?"#57ffb3":"#62809c");
        }
      }
      return '<svg viewBox="0 0 56 46" aria-hidden="true">'+art+'</svg>';
    }
    const rig=document.createElement("div");
    rig.className="engineer";rig.hidden=true;
    rig.innerHTML=`
      <div class="eg-head">
        <button class="eg-character" data-eng="character" aria-label="Engineer profile and attributes">
          <span class="eg-avatar"><i></i></span>
          <span class="eg-player-lines"><b class="eg-player-name"></b><span class="eg-player-rank"></span>
            <span class="eg-player-track"><i></i></span><span class="eg-player-xp"></span></span>
          <span class="eg-player-points"></span>
        </button>
        <div class="eg-values"><div><small>Credits left</small><b class="eg-budget"></b></div><div><small>IT power</small><b class="eg-power"></b></div></div>
        <button data-eng="perspective" title="Change camera (V)">First person</button>
        <button data-eng="menu" aria-label="Game menu" title="Game menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h12"/></svg></button>
        <button data-eng="exit" aria-label="Exit engineer mode" title="Save and exit"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      </div>
      <div class="eg-lane" role="group" aria-label="Jump to installation bay"></div>
      <section class="eg-orders">
        <button data-eng="fold" aria-expanded="true"><span class="eg-count"></span><b class="eg-job"></b></button>
        <div class="eg-details"><p></p><div class="eg-countbar" aria-hidden="true"></div><div class="eg-steps"></div><button data-eng="test">Run checks</button></div>
      </section>
      <div class="eg-controls"><button data-eng="undo" title="Undo (Z)">↶ Undo</button><button data-eng="remove" title="Return last item from selected bay (R)">Return part</button></div>
      <div class="eg-diagnose" hidden></div>
      <div class="eg-reward" role="status" hidden></div>
      <div class="eg-aim" aria-hidden="true"></div>
      <div class="eg-bottom">
        <div class="eg-toast" role="status" hidden></div>
        <div class="eg-focus"><button data-eng="left" aria-label="Previous bay">‹</button><button data-eng="center" title="Face this bay (Q)"></button><button data-eng="right" aria-label="Next bay">›</button></div>
        <button data-eng="inspect" title="Examine the selected part (I)"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 7l9-5 9 5-9 5zM3 7v10l9 5 9-5V7m-9 5v10"/></svg>Inspect</button>
        <button data-eng="install"></button>
        <div class="eg-belt" aria-label="Equipment">${KIT.map(([id,label,cost],i)=>'<button data-kit="'+id+'" aria-pressed="false"><i>'+(i+1)+'</i>'+partArt(id)+'<b>'+label+'</b><small>'+cost+' cr</small></button>').join("")}</div>
        <div class="eg-hint">WASD move · Drag to look · Click a bay to aim · 1–8 select · E install · I inspect · C profile · V camera</div>
      </div>
      <div class="eg-shade" hidden><div class="eg-panel" role="region" aria-label="Engineer menu"></div></div>`;
    cinema.append(rig);
    const eg=q=>rig.querySelector(q),control=k=>eg('[data-eng="'+k+'"]');
    const shiftKey="odc.engineer.v1";
    let shift=null,fx=null,audioOn=true,toastTimer;
    // Brief synthesized tool sounds only. No audio files or background track.
    // Bench models illustrate the equipment in the game. Ratings always come
    // from the hall model; the board layouts are representative cutaways.
    const HANDBOOK={
      rack42:["Air-cooled rack","42U","Cabinet","Leaves room for 42 units of equipment. A 1U switch and a 2U server leave 39U for expansion.",
        ["Mounting rails","Pairs of uprights carry the server rails. Each rack unit is 44.45 mm tall."],
        ["Power strip","A vertical power distribution unit takes a feed from above and distributes it to the installed devices."],
        ["Perforated door","Air enters through this mesh. Blank panels help keep hot exhaust from returning through empty slots."]],
      rack48liq:["Liquid-cooled rack","48U","Cabinet","The two GPU trays on the AI order occupy 16U. The liquid rack gives them a path to the coolant unit.",
        ["Rack frame","The frame holds up to 48U in this simulation. Liquid plumbing takes up space beside the mounting rails."],
        ["Coolant manifolds","The blue pipe distributes cooled liquid to the trays. The red pipe collects warmer liquid for the return trip."],
        ["Air intake","Cold plates remove heat from specific chips. Air still cools the other components inside a hybrid rack."]],
      busway:["Overhead power feed","1 feed","Power","Connects the rack to the overhead power supply. An empty rack draws no IT power in this game.",
        ["Busbars","Insulated metal conductors carry electrical power along the row."],
        ["Enclosure","A protective housing surrounds the conductors and supports the overhead run."],
        ["Tap-off box","The branch unit supplies a rack power strip. The game treats the feed as one connection per rack."]],
      srv1u:["Top-of-rack switch","1U","Network","Connects the servers in a rack to the wider network. The switch itself consumes part of your IT power budget.",
        ["Switching chip","This chip reads incoming network traffic and forwards it to the appropriate output ports."],
        ["Cooling assembly","Fans move air through the narrow chassis to carry heat away from the electronics."],
        ["Ports and uplinks","Local ports connect to the servers. Uplinks carry traffic out of the rack to the rest of the network."]],
      srv2u:["Compute node","2U","Compute","Runs applications on general-purpose processors. Add the switch and this node to see the first rack reach 2 kW.",
        ["Processors and memory","Processor sockets sit between rows of memory. The processors run instructions while memory holds active data."],
        ["Heat sinks","Metal fins spread the heat from the processors over a larger area. The fans move that heat into the exhaust aisle."],
        ["Drive carriers","Removable drives hold local files. Dedicated storage arrays can provide much more capacity to the rack."]],
      srv4u:["NVMe array","4U","Storage","The storage order pairs two arrays with a compute node. The arrays alone add 4.4 kW to the installed load.",
        ["Controller board","Storage controllers coordinate access to the drives and move data between the array and the network."],
        ["Fan bank","These modules draw air across the drives. Densely packed storage still needs an open path for airflow."],
        ["Drive sleds","Each sled holds an individual solid-state drive. NVMe is the protocol used to communicate with the storage."]],
      srv8u:["GPU tray","8U","Accelerators","Each tray draws 12.5 kW in this model. A pair takes 25 kW of the 40 kW hall budget. Plan for both electrical capacity and a coolant loop.",
        ["Accelerators","Many processor cores work in parallel on operations such as matrix multiplication for AI workloads."],
        ["Cold plates","Liquid passes through channels above the hot chips. The plates transfer heat from the chips into the fluid."],
        ["Supply and return","Paired couplers connect the tray to the rack manifolds. The game checks for a coolant unit before startup."]],
      cdu:["Coolant unit","1 bay","Cooling","The coolant distribution unit, or CDU, occupies its own bay. One unit supports the liquid racks in the training hall.",
        ["Heat exchanger","Heat moves across thin metal plates from the rack loop to the facility loop, keeping the two fluids separate."],
        ["Circulation pumps","Pumps move the coolant through the rack circuit. The blue and red lines represent supply and return."],
        ["Control panel","A real controller monitors conditions such as flow and temperature. This game checks connectivity."]]
    };
    function benchHardware(id){
      const body=new THREE.Group(),sections=[],axes=[],anchors=[],stocks=new Map();
      const unit=()=>{const g=new THREE.Group();sections.push(g);body.add(g);return g;};
      const core=unit(),lid=unit(),face=unit(),groups=new Map();
      const batch=g=>{if(!groups.has(g))groups.set(g,detailBatch(g));return groups.get(g);};
      const ink=0x132132,carbon=0x222d38,steel=0x8095a3,al=0xced9da,pcb=0x126659,cu=0xd78242,
        blue=0x008fdc,red=0xe34924,black=0x050f16,brass=0xffab2b,ice=0x37efff,on=0x68ffc1;
      const mat=color=>{
        const metal=[cu,steel,al,brass].includes(color);
        if(!stocks.has(color))stocks.set(color,[ice,on].includes(color)?
          new THREE.MeshBasicMaterial({color,toneMapped:false}):
          new THREE.MeshStandardMaterial({color,metalness:metal?.67:.19,roughness:metal?.31:.53}));
        return stocks.get(color);
      };
      const rect=(g,c,x,y,z,w,h,d,r=0)=>batch(g).add(mat(c),x,y,z,w,h,d,r);
      function tube(g,c,x,y,z,r,h,along="y"){
        const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,20),mat(c));
        m.position.set(x,y,z);if(along==="x")m.rotation.z=Math.PI/2;if(along==="z")m.rotation.x=Math.PI/2;g.add(m);
      }
      function hose(g,c,points,r){
        const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve,28,r,10),mat(c)));
      }
      function pin(a,b,c,u,v){
        anchors.push(...[a,b,c].map(p=>new THREE.Vector3(...p)));
        axes.push(new THREE.Vector3(),new THREE.Vector3(...u),new THREE.Vector3(...v));
      }
      const sides=[-1,1],rack=id.startsWith("rack"),liquid=id==="rack48liq",cool=id==="cdu";
      if(rack||cool){
        const h=cool?1.7:liquid?2.54:2.22;
        for(const sign of sides){
          rect(core,carbon,0,sign*(h/2-.046),0,.89,.092,1.07);
          rect(core,steel,0,sign*(h/2-.043),.543,.84,.018,.014);
          for(const x of [-.39,.39]){
            rect(core,ink,x,0,.47*sign,.082,h-.145,.077);
            rect(core,steel,x,0,sign*.515,.047,h-.17,.018);
            for(let k=0;k<(cool?27:liquid?48:42);k++)rect(core,black,x,-h/2+.136+k*.048,sign*.526,.023,.025,.012);
          }
          for(const z of [-.42,.42])tube(core,steel,.36*sign,-h/2-.022,z,.055,.06);
        }
        rect(core,ink,0,0,-.48,.754,h-.18,.04);
        rect(core,carbon,-.432,0,0,.02,h-.15,.85);
        if(cool){
          for(let j=0;j<25;j++)rect(core,j%3?steel:al,-.155,-.015,.36-j*.026,.344,1.22,.017);
          for(const d of sides){
            rect(core,al,-.155,d*.55,.4,.37,.074,.048);
            tube(lid,d>0?red:blue,.17,0,d*.19,.048,1.95);
            tube(lid,steel,.17,.864,d*.19,.071,.15);
            tube(lid,ink,.17,d*.29,d*.19,.147,.331);
            for(let i=0;i<10;i++)tube(lid,steel,.17,d*.29+i*.024-.125,d*.19,.154,.009);
            hose(lid,d>0?red:blue,[[.17,d*.51,d*.19],[.165,d*.58,.4],[-.01,d*.58,.49],[-.1,d*.5,.38]],.035);
          }
          rect(face,al,0,0,.546,.873,h-.15,.061);
          rect(face,black,0,.31,.585,.625,.35,.038);
          rect(face,ink,0,.31,.609,.545,.252,.015);
          for(let j=0;j<16;j++)rect(face,ice,-.232+j*.031,.32+Math.sin(j*.91)*.053,.62,.028,.012,.012);
          for(let j=0;j<14;j++)rect(face,carbon,0,-.67+j*.041,.581,.732,.021,.015);
          pin([-.18,.05,.42],[.22,.32,.28],[0,.34,.62],[.7,0,0],[0,0,.93]);
        }else{
          for(let j=0;j<24;j++)rect(core,steel,-.282+j*.024,h*.5+.002,0,.011,.009,.66);
          for(const d of sides){
            rect(face,carbon,d*.36,0,.557,.062,h-.19,.051);
            rect(face,steel,0,d*(h/2-.114),.561,.786,.054,.051);
          }
          const mesh=new THREE.Mesh(new THREE.BoxGeometry(.667,h-.26,.018),mats.ventDoor);
          mesh.position.z=.554;face.add(mesh);
          rect(face,al,.319,.02,.597,.021,.29,.029);
          rect(face,ice,.185,h/2-.116,.589,.185,.016,.008);
          if(liquid){
            for(const d of sides){
              const color=d===1?blue:red;
              tube(lid,color,d*.279,0,.304,.042,h+.087);
              for(let j=0;j<12;j++){
                const y=-h/2+.232+j*.184;
                tube(lid,steel,d*.279,y,.362,.032,.106,"z");
                rect(lid,color,d*.274,y,.422,.047,.054,.021);
              }
            }
          }else{
            rect(lid,carbon,.26,0,.21,.143,h-.26,.19);
            for(let k=0;k<18;k++){
              rect(lid,k%6?steel:brass,.26,-.89+k*.102,.322,.094,.062,.026);
              rect(lid,black,.26,-.89+k*.102,.34,.058,.037,.018);
            }
            hose(lid,black,[[.26,.92,.21],[.26,1.2,.21],[.13,1.31,.05],[.07,1.27,-.16]],.023);
          }
          pin([.38,.35,.548],[.286,.03,.412],[0,-.31,.571],[.74,0,0],[0,0,.88]);
        }
      }else if(id==="busway"){
        rect(core,carbon,0,-.16,0,2.4,.08,.59);
        for(let i=0;i<4;i++){
          rect(core,cu,0,.015,-.216+i*.144,2.56,.216,.065);
          for(const x of [-.985,-.4,.4,.985])rect(core,ink,x,.015,-.216+i*.144,.082,.25,.1);
        }
        rect(lid,brass,0,.214,0,2.4,.082,.59);
        for(const d of sides){
          rect(lid,brass,0,.052,d*.29,2.4,.31,.03);
          rect(lid,carbon,0,.089,d*.31,2.368,.015,.012);
          for(const x of [-.979,.979]){
            rect(lid,steel,x,.19,0,.092,.232,.64);
            tube(lid,al,x,.417,d*.23,.023,.407);
          }
        }
        rect(face,steel,.25,-.412,0,.733,.448,.49);
        rect(face,carbon,.25,-.426,.255,.395,.281,.039);
        rect(face,brass,.25,-.432,.295,.191,.067,.082);
        for(let i=0;i<6;i++)rect(face,black,.534,-.525+i*.041,.249,.062,.014,.01);
        hose(face,ink,[[.23,-.62,0],[.26,-.856,0],[.64,-.944,.19],[.98,-.878,.21]],.041);
        pin([-.62,.1,.21],[.34,.195,.29],[.18,-.43,.32],[0,.66,0],[0,-.36,.31]);
      }else{
        const gpu=id==="srv8u",storage=id==="srv4u",sw=id==="srv1u",node=id==="srv2u";
        const h=sw?.19:node?.287:storage?.49:.801;
        rect(core,steel,0,-h/2,0,2.08,.063,1.9);
        for(const d of sides){
          rect(core,steel,d*1.025,0,0,.046,h,1.91);
          rect(core,al,d*1.056,.008,-.02,.033,.046,1.76);
          for(let j=0;j<30;j++)rect(core,carbon,d*1.052,-.048,-.823+j*.052,.013,.031,.025);
        }
        rect(core,ink,0,-.02,-.917,2.02,h*.84,.062);
        const y=-h/2+.051;
        rect(core,pcb,0,y,0,1.99,.037,1.746);
        for(let k=0;k<14;k++){
          rect(core,cu,-.81+k*.124,y+.02,-.28,.006,.008,.947);
          rect(core,black,-.9+k*.134,y+.043,-.787,.101,.053,.086);
          rect(core,brass,-.9+k*.134,y+.041,-.72,.031,.031,.041);
        }
        const sockets=sw?[[0,-.161]]:gpu?[-.72,-.24,.24,.72].flatMap(x=>[[x,-.39],[x,.173]]):[[-.452,-.211],[.452,-.211]];
        for(const [x,z] of sockets){
          rect(core,carbon,x,y+.046,z,.417,.055,.425);
          rect(core,al,x,y+.08,z,.342,.018,.342);
          rect(core,sw?blue:ink,x,y+.096,z,.272,.016,.274);
          rect(core,steel,x,y+.101,z,.174,.02,.174);
          for(const dx of sides)for(const dz of sides){
            rect(core,brass,x+.17*dx,y+.097,z+.176*dz,.018,.019,.018);
            for(let j=-5;j<=5;j++){
              rect(core,cu,x+.192*dx,y+.081,z+.026*j,.019,.016,.009);
              rect(core,cu,x+.026*j,y+.081,z+.191*dz,.009,.016,.019);
            }
          }
          if(gpu||node){
            const t=y+.119;
            rect(lid,cu,x,t,z,.408,.04,.415);
            for(const dx of sides)for(const dz of sides){
              tube(lid,steel,x+.169*dx,t+.111,z+.166*dz,.017,.089);
              rect(lid,black,x+.169*dx,t+.157,z+.166*dz,.021,.003,.004);
            }
            for(let k=0;k<15;k++)rect(lid,gpu?cu:al,x-.185+.026*k,t+.052,z,.013,.091,.402);
            if(gpu){
              rect(lid,steel,x,t+.122,z,.418,.047,.401);
              for(const d of sides)tube(lid,brass,x+d*.119,t+.159,z,.036,.065);
            }
          }
        }
        if(!gpu)for(const d of sides){
          for(let j=0;j<5;j++){
            const x=d*(.732+j*.056);
            rect(core,black,x,y+.069,-.25,.033,.098,.72);
            rect(core,j%2?pcb:blue,x,y+.122,-.25,.029,.01,.707);
            for(const a of sides)rect(core,al,x,y+.108,-.25+a*.352,.03,.035,.036);
          }
        }
        if(!gpu){
          const t=sw?.086:storage?.126:.107;
          for(let n=0;n<7;n++){
            const x=-.824+.275*n,b=(node?core:lid);
            rect(b,ink,x,y+t,.51,.259,2*t,.238);
            tube(b,steel,x,y+t,.638,.92*t,.013,"z");
            tube(b,black,x,y+t,.645,.76*t,.019,"z");
            for(let j=0;j<4;j++)rect(b,steel,x,y+t,.661,.012,.128,.011,Math.PI*j/4);
          }
        }else for(const d of sides){
          const color=d>0?blue:red;
          tube(lid,color,0,.136,.568+d*.088,.042,1.78,"x");
          for(const x of [-.72,-.24,.24,.72]){
            const xx=x+d*.119;
            hose(lid,d===1?blue:carbon,[[xx,.136,.568+d*.088],[xx,.221,.39],[xx,-.054,.173],[xx,.12,-.091],[xx,-.065,-.39]],.023);
          }
          tube(face,color,d*.82,.105,1.061,.067,.267,"z");
          tube(face,al,d*.82,.105,1.147,.083,.037,"z");
        }
        rect(face,carbon,0,0,.961,2.109,h+.02,.128);
        for(const d of sides){
          rect(face,al,d*1.033,.002,1.048,.087,h,.074);
          rect(face,ink,d*1.033,.002,1.09,.04,h*.72,.018);
          rect(face,brass,d*1.033,0,1.121,.058,.033,.025);
        }
        const rows=sw?2:node?2:storage?4:5,cols=sw?20:storage?9:gpu?6:7;
        for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
          const dx=(gpu?1.32:1.89)/cols,dy=(h-.024)/rows,x=(k-(cols-1)/2)*dx,t=(j-(rows-1)/2)*dy;
          rect(face,sw?steel:ink,x,t,1.037,dx*.94,dy*.89,.041);
          rect(face,black,x,t,1.061,dx*.78,dy*.63,.018);
          if(!sw)for(let f=0;f<4;f++)rect(face,steel,x+dx*(f*.145-.22),t,1.072,dx*.053,dy*.484,.007);
          rect(face,sw?on:storage?brass:ice,x-dx*.381,t,1.076,.014,dy*.55,.021);
        }
        for(const d of sides)for(let j=0;j<4;j++){
          tube(core,al,1.064*d,.002,-.735+j*.45,.02,.021,"x");
          rect(core,black,1.077*d,.002,-.735+j*.45,.003,.005,.022);
        }
        pin([sw?0:-.51,y+.12,-.24],[.481,gpu?.126:node?.12:y+.158,gpu?.568:node?-.211:.52],[gpu?.82:0,.06,1.12],[0,gpu?.74:.62,-.09],[0,0,.605]);
      }
      for(const b of groups.values())b.finish();
      body.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
      return {body,sections,anchors,axes};
    }
    // One small WebGL surface produces both the inventory miniatures and the
    // interactive exploded view. Dispose the geometry when the player exits.
    let bench=null,benchView=null,thumbFrame=0;
    function getBench(){
      if(bench)return bench;
      const r=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"high-performance"});
      r.setClearColor(0x000000,0);r.outputColorSpace=THREE.SRGBColorSpace;
      r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.89;
      const stage=new THREE.Scene(),lens=new THREE.OrthographicCamera(-2,2,2,-2,.1,60);
      stage.add(new THREE.HemisphereLight(0xe8f5ff,0x71849e,.72));
      for(const [color,power,x,y,z] of [[0xf5fcff,3.1,3,6,3],[0x53caff,5.4,1,1,-5],[0xffd59f,2.1,-5,1,1]]){
        const l=new THREE.DirectionalLight(color,power);l.position.set(x,y,z);stage.add(l);
      }
      // A tabletop lighting rig is independent of the hall. Broad sources
      // reflected in the metal give the heat sinks and rails visible edges.
      const [studioMap,paint]=makeCanvas(512,256);
      const wash=paint.createLinearGradient(0,0,0,256);
      for(const [i,c] of [[0,"#cad8e6"],[.31,"#577189"],[.5,"#081b29"],[.6,"#16232e"],[1,"#29333f"]])wash.addColorStop(i,c);
      paint.fillStyle=wash;paint.fillRect(0,0,512,256);
      for(const [x,y,w,h,c] of [[39,43,84,48,"#ffead4"],[142,20,146,51,"#ffffff"],[395,46,37,77,"#bdf1ff"],[470,51,12,105,"#efffff"],[329,78,9,85,"#c8e6ef"]]){
        paint.fillStyle=c;paint.fillRect(x,y,w,h);
      }
      const env=new THREE.CanvasTexture(studioMap);
      env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.SRGBColorSpace;
      stage.environment=env;
      const keyLight=stage.children[1];
      keyLight.castShadow=true;keyLight.shadow.mapSize.set(1024,1024);
      Object.assign(keyLight.shadow.camera,{left:-2.75,right:2.75,bottom:-2.75,top:2.75,near:1,far:15});
      keyLight.shadow.camera.updateProjectionMatrix();
      keyLight.shadow.bias=-.00045;keyLight.shadow.normalBias=.0022;keyLight.shadow.radius=2;
      r.shadowMap.type=THREE.PCFSoftShadowMap;
      r.shadowMap.enabled=true;r.shadowMap.autoUpdate=false;
      bench={r,stage,lens,env,keyLight};return bench;
    }
    function fitPart(model,spin,tilt,open,width,height,thumb){
      const {r,stage,lens}=getBench();
      const {body,sections,axes}=model;
      if(!body.parent)stage.add(body);
      if(r.domElement.width!==width||r.domElement.height!==height)r.setSize(width,height,false);
      sections.forEach((part,index)=>part.position.copy(axes[index]).multiplyScalar(open));
      body.rotation.y=spin;
      lens.position.set(0,9*Math.sin(tilt),9*Math.cos(tilt));lens.lookAt(0,0,0);lens.updateMatrixWorld();
      body.updateMatrixWorld(true);
      // Fit all eight corners of each group in camera space to keep long
      // cabinets, deep servers and opened lids inside the same frame.
      const bounds=new THREE.Box3(),v=new THREE.Vector3();
      if(!model.corners){
        model.corners=sections.map(group=>{
          const box=new THREE.Box3();
          group.children.forEach(mesh=>{
            if(mesh.isInstancedMesh){
              mesh.computeBoundingBox();box.union(mesh.boundingBox.clone().applyMatrix4(mesh.matrix));
            }else{
              mesh.geometry.computeBoundingBox();box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix));
            }
          });
          return Array.from({length:8},(_,j)=>new THREE.Vector3((j&1?box.min:box.max).x,(j&2?box.min:box.max).y,(j&4?box.min:box.max).z));
        });
      }
      sections.forEach((g,i)=>model.corners[i].forEach(p=>bounds.expandByPoint(v.copy(p).applyMatrix4(g.matrixWorld).applyMatrix4(lens.matrixWorldInverse))));
      const mid=bounds.getCenter(v),w=bounds.max.x-bounds.min.x,h=bounds.max.y-bounds.min.y;
      const span=Math.max(w,h*width/height)*(thumb?1.047:1.19)*.5/(model.detailZoom||1);
      if(model.detailFocus){
        const f=model.detailFocus.clone().applyMatrix4(body.matrixWorld).applyMatrix4(lens.matrixWorldInverse);
        mid.lerp(f,Math.min(1,(model.detailZoom-1)*1.4));
      }
      lens.left=mid.x-span;lens.right=mid.x+span;
      lens.top=mid.y+span*height/width;lens.bottom=mid.y-span*height/width;
      lens.updateProjectionMatrix();r.shadowMap.needsUpdate=true;r.render(stage,lens);
    }
    function renderKit(){
      if(!shift||benchView)return;
      const cell=eg("[data-kit]:not(.modeled)");
      if(!cell)return;
      const id=cell.dataset.kit;
      try{
        const model=benchHardware(id),tall=id.startsWith("rack")||id==="cdu";
        fitPart(model,-.57,tall?.19:id==="busway"?.45:.49,0,224,140,true);
        const [bitmap,ctx]=makeCanvas(224,140);
        bitmap.setAttribute("aria-hidden","true");ctx.drawImage(bench.r.domElement,0,0);
        cell.querySelector("svg").replaceWith(bitmap);cell.classList.add("modeled");
        bench.stage.remove(model.body);release(model.body);
        thumbFrame=requestAnimationFrame(renderKit);
      }catch{
        // Leave the original diagrams available if another GL surface cannot be allocated.
        if(bench)bench.stage.clear();
      }
    }
    function disposeBench(){
      if(thumbFrame)cancelAnimationFrame(thumbFrame);
      stopInspect();cancelAnimationFrame(thumbFrame);
      if(bench){bench.env.dispose();bench.keyLight.shadow.dispose();bench.r.dispose();bench.r.forceContextLoss();bench=null;}
    }
    function stopInspect(){
      if(!benchView)return;
      cancelAnimationFrame(benchView.frame);
      if(benchView.reference)bench.stage.remove(benchView.reference.body);
      benchView.resize.disconnect();bench.stage.remove(benchView.model.body);
      release(benchView.model.body);
      benchView=null;dirty=true;
      if(shift)thumbFrame=requestAnimationFrame(renderKit);
    }
    function inspectPart(id){
      const page=HANDBOOK[id],n=KIT.findIndex(([k])=>k===id),spec=SERVER_SPECS[id];
      if(!page)return;
      const bay=shift.stats.bays[shift.bay],issue=placementIssue(shift.stats,shift.bay,id,careerBudget(career));
      const dims=spec?spec.uHeight+"U · "+spec.kw+" kW":page[1];
      const cost=PARTS[id].cost;
      const referenceNames={rack:"Populated rack",switch:"Network switch",psu:"Hot-swap power supply",server:"2U server",mainboard:"Dual-socket board",dimm:"ECC memory",ai_server:"Accelerator tray",gpu:"Passive accelerator",cdu:"Coolant distribution unit"};
      // Each photograph-like mesh has its own guided inspection. The installed
      // equipment and price remain those of the original kit, not the close-up.
      const closeups={
        rack:["Follow the vertical rack rails to see how a cabinet holds interchangeable equipment.",["Rack positions","A rack unit is 44.45 mm high. A 2U chassis consumes two of the mounting positions.",0,.29,.37],["Air path","Perforated doors admit cold air. Unused spaces need blanking panels to limit recirculation.",0,-.12,.38],["Cable access","Leave room at the rear for power and data connections. Cable bundles should clear exhaust fans.",.16,.01,-.38]],
        switch:["This is the connection between the rack and the rest of the network.",["Access ports","Each connected server needs a compatible link speed and transceiver.",-.28,.02,.18],["Uplinks","Traffic leaving the rack shares the uplinks. Compare their combined bandwidth to the server-facing ports.",.34,.02,.18],["Airflow","Choose the fan direction to match the cold aisle. A reversed switch can draw in server exhaust.",.07,.02,-.2]],
        mainboard:["Trace the connections between the processors, memory channels and expansion cards.",["CPU sockets","The two processors have separate local memory. Accessing memory attached to the other socket adds latency.",-.27,.05,0],["Memory channels","The long slots beside each processor carry memory modules. Channel population affects available bandwidth.",.11,.045,-.09],["Expansion slots","These connectors carry PCI Express lanes to devices such as network adapters and storage controllers.",0,.04,.39]],
        dimm:["Memory capacity and memory bandwidth are separate limits on a workload.",["Memory chips","The packages hold DRAM. Adding modules can raise capacity without raising the speed of each channel.",-.32,.02,0],["Edge contacts","The contacts connect the module to its channel. The notch helps prevent incompatible insertion.",0,-.08,0],["Error correction","ECC can correct certain memory errors. Monitor repeated corrected errors as a warning of a failing module.",.34,.02,0]],
        server:["Look from the drive bays to the rear exhaust. The chassis channels air across the components.",["Drive bays","Carriers let an operator replace a supported drive without opening the entire chassis.",-.27,.025,.32],["Cooling path","A fan bank maintains pressure through a packed chassis. Missing covers allow air to bypass heat sinks.",0,.04,0],["Redundant power","Two supplies on independent feeds can keep the node running after a single feed fails.",.32,.02,-.34]],
        psu:["The power supply converts incoming power into the low-voltage DC used by the server.",["Power inlet","The supply draws from a rack power distribution unit. Check the rating of the entire feed.",0,.02,.34],["Heat removal","Electrical losses become heat. More efficient conversion lowers both supply demand and cooling load.",0,.04,0],["Output connector","A removable module mates with the power distribution board inside the server.",0,.02,-.34]],
        ai_server:["High-density compute places large demands on both power delivery and heat removal.",["Accelerators","Multiple processors work on different parts of a model. Large jobs depend on keeping them supplied with data.",-.28,.03,0],["Interconnect","Accelerators exchange intermediate results. A slow link can leave fast processors waiting.",.11,.03,.08],["Cooling","Check the cooling budget per rack before committing power to a high-density tray.",.31,.03,-.22]],
        gpu:["A passive accelerator depends on airflow from the server chassis.",["Heat sink","Air needs to flow between the fins. The chassis fans supply the pressure that drives it.",-.28,.025,0],["Compute module","A spreader transfers heat from chips to the heat sink, where moving air removes it.",0,.025,0],["Host connection","The host sends work and receives results through the system interconnect.",.3,.025,0]],
        cdu:["A coolant distribution unit moves heat from the equipment loop to the facility loop.",["Supply","The unit regulates coolant temperature on its way to the rack manifolds.",0,.28,.15],["Exchange","The heat exchanger transfers heat without mixing coolant from the two loops.",0,.01,.15],["Return","Warm return fluid gives up heat before being pumped back to the equipment.",0,-.31,.15]]
      };
      const related={rack42:["rack"],rack48liq:["rack","cdu"],busway:["psu"],srv1u:["switch"],srv2u:["server","mainboard","dimm","psu"],srv4u:["server","psu"],srv8u:["ai_server","gpu","dimm"],cdu:["cdu"]};
      const outcome=issue||(spec?fmt(shift.stats.kw+spec.kw,1)+" / 40 kW in the hall · "+(bay.max-bay.used-spec.uHeight)+"U left in this rack.":fmt(careerBudget(career)-shift.stats.spent-cost)+" credits left after installation.");
      dialogCard(`<div class="lab">
        <div class="lab-bar">
          <small>Equipment lab</small><span>0${n+1} / 08</span>
          <button data-part="${KIT[(n+7)%8][0]}" aria-label="Previous component">‹</button>
          <button data-part="${KIT[(n+1)%8][0]}" aria-label="Next component">›</button>
          <button data-eng="resume" aria-label="Close lab">×</button>
        </div>
        <div class="lab-main">
          <div class="lab-plate">
            <select class="lab-reference" aria-label="Equipment view">
              <option value="">Exploded diagram</option>
              ${related[id].map(key=>'<option value="'+key+'">Reference · '+referenceNames[key]+'</option>').join("")}
            </select>
            <div class="lab-model" role="group" aria-label="3D model of ${page[0]}. Drag to turn it, or use the rotation buttons."></div>
            <div class="lab-tools">
              <button data-spin="-1" aria-label="Turn left">↶</button>
              <button data-spin="1" aria-label="Turn right">↷</button>
              <label>Separate parts<input aria-label="Separate parts" type="range" min="0" max="100" value="100"></label>
              <button type="button" class="lab-fit" hidden aria-label="Show whole model">Fit</button>
            </div>
          </div>
          <div class="lab-info">
            <small>${page[2]}<i></i><span style="text-transform:none">${dims}</span></small><h2>${page[0]}</h2><p>${page[3]}</p>
            <div class="lab-parts">${page.slice(4).map(([name,note],j)=>'<button data-section="'+j+'" aria-pressed="'+(j===0)+'"><i>0'+(j+1)+'</i><span><b>'+name+'</b><em>'+note+'</em></span></button>').join("")}</div>
            <div class="lab-check"><small>${bayName(shift.bay)} · ${issue?"Check fit":"Fits here"}</small><span>${outcome}</span></div>
            <button data-equip="${id}">Select ${id==="srv8u"?"GPU tray":PARTS[id].label.toLowerCase()} <span>${cost} cr</span></button>
          </div>
        </div>
      </div>`);
      const host=eg(".lab-model"),range=eg(".lab-tools input");
      let surface;
      try{surface=getBench().r.domElement;}catch{
        host.innerHTML=partArt(id);eg(".lab-tools").hidden=true;
        eg(".lab-parts").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed","true"));
        return;
      }
      const tall=id.startsWith("rack")||id==="cdu";
      const m=benchHardware(id),tilt=tall?.26:.537;
      const v=benchView={id,model:m,spin:-.62,tilt,open:STILL?1:.22,goal:1,frame:0,part:0};
      host.append(surface);
      const pins=m.anchors.map((p,i)=>{
        const pin=document.createElement("button");
        pin.dataset.section=i;pin.textContent=i+1;pin.setAttribute("aria-label",(i+1)+" · "+page[i+4][0]);
        pin.setAttribute("aria-pressed",String(i===0));host.append(pin);return pin;
      });
      function draw(){
        if(benchView!==v)return;
        const size=host.getBoundingClientRect(),d=Math.max(1,Math.min(2,Math.max(compactGPU?1:1.6,devicePixelRatio||1),1700/size.width));
        if(size.width<1||size.height<1)return;
        if(v.reference){
          fitPart(v.reference,v.spin,v.tilt,0,Math.round(size.width*d),Math.round(size.height*d),false);
          return;
        }
        fitPart(m,v.spin,v.tilt,v.open,Math.round(size.width*d),Math.round(size.height*d),false);
        const pts=[];
        m.anchors.forEach((p,i)=>{
          const pos=p.clone().applyMatrix4(m.sections[i].matrixWorld).project(bench.lens);
          let x=(pos.x+1)*size.width*.5,y=(1-pos.y)*size.height*.5;
          x=Math.min(size.width-18,Math.max(18,x));y=Math.min(size.height-18,Math.max(18,y));
          for(const q of pts)if(Math.hypot(q.x-x,q.y-y)<36)y=q.y+36<size.height-14?q.y+36:q.y-36;
          pts.push({x,y});pins[i].style.left=x+"px";pins[i].style.top=y+"px";
        });
      }
      let stamp=performance.now();
      function ease(now){
        const delta=Math.max(0,now-stamp);stamp=now;
        const t=STILL?1:1-Math.exp(-Math.min(50,delta)/139);
        v.open+=(v.goal-v.open)*t;
        if(Math.abs(v.goal-v.open)<.004)v.open=v.goal;
        draw();if(v.goal!==v.open)v.frame=requestAnimationFrame(ease);
      }
      function move(value){
        v.goal=value;cancelAnimationFrame(v.frame);stamp=performance.now();
        v.frame=requestAnimationFrame(ease);
      }
      let drag=null;
      surface.onpointerdown=e=>{
        drag={x:e.clientX,y:e.clientY,a:v.spin,b:v.tilt};
        surface.setPointerCapture(e.pointerId);
      };
      surface.onpointermove=e=>{
        if(!drag)return;
        v.spin=drag.a+(e.clientX-drag.x)*.012;
        v.tilt=THREE.MathUtils.clamp(drag.b+(e.clientY-drag.y)*.008,-1.24,1.41);draw();
      };
      surface.onlostpointercapture=()=>drag=null;
      const selector=eg(".lab-reference"),fit=eg(".lab-fit"),intro=eg(".lab-info>p"),heading=eg(".lab-info>h2");
      const names=Array.from(rig.querySelectorAll(".lab-parts button"));
      const magnify=(part,zoom)=>{
        const ref=v.reference;if(!ref)return;
        const row=closeups[ref.key][part+1];
        ref.detailZoom=zoom;
        ref.detailFocus=new THREE.Vector3(...row.slice(2));
        fit.disabled=zoom===1;draw();
      };
      fit.onclick=()=>magnify(v.part,1);
      const swapReference=ref=>{
        if(v.reference)bench.stage.remove(v.reference.body);
        v.reference=ref;m.body.visible=!ref;
        pins.forEach(p=>p.hidden=!!ref);range.disabled=!!ref;range.parentElement.hidden=!!ref;fit.hidden=!ref;fit.disabled=true;
        heading.textContent=ref?referenceNames[ref.key]:page[0];
        intro.textContent=ref?closeups[ref.key][0]:page[3];
        v.part=0;
        names.forEach((b,i)=>{
          const row=ref?closeups[ref.key][i+1]:page[i+4];
          b.querySelector("b").textContent=row[0];b.querySelector("em").textContent=row[1];
          b.setAttribute("aria-pressed",String(i===0));
        });
        pins.forEach((p,i)=>p.setAttribute("aria-pressed",String(i===0)));
        if(!ref){v.tilt=tilt;v.spin=-.62;}
        host.setAttribute("aria-label","Rotate "+(ref?referenceNames[selector.value]:page[0])+" in 3D");
        draw();
      };
      selector.onchange=async()=>{
        const key=selector.value;
        if(!key){swapReference(null);return;}
        host.setAttribute("aria-busy","true");
        try{
          const ref=await castMember(key);
          if(benchView!==v||selector.value!==key){ref.dispose();return;}
          const mesh=ref.body.getObjectByProperty("isMesh",true);
          const box=new THREE.Box3().setFromObject(mesh),size=box.getSize(new THREE.Vector3());
          const scale=1.52/Math.max(size.x,size.y,size.z);
          mesh.position.sub(box.getCenter(new THREE.Vector3())).multiplyScalar(scale);mesh.scale.multiplyScalar(scale);
          const section=new THREE.Group(),body=new THREE.Group();
          section.add(mesh);body.add(section);
          v.tilt=key==="rack"||key==="cdu"?.21:key==="gpu"||key==="dimm"?.32:.81;
          swapReference({key,body,sections:[section],axes:[new THREE.Vector3()]});
        }catch{
          if(benchView===v&&selector.value===key){selector.value="";swapReference(null);}
        }finally{host.removeAttribute("aria-busy");}
      };
      range.oninput=()=>move(+range.value/100);
      eg(".lab").addEventListener("click",event=>{
        const btn=event.target.closest("button");if(!btn)return;
        if(btn.dataset.spin){v.spin+=+btn.dataset.spin*Math.PI/6;draw();}
        if(btn.dataset.section!==undefined){
          v.part=+btn.dataset.section;
          rig.querySelectorAll("[data-section]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.section===v.part)));
          if(v.reference){
            if(v.reference.key==="rack"||v.reference.key==="cdu")v.spin=v.part===2?2.62:-.42;
            magnify(v.part,1.85);return;
          }
          if(v.goal<.65){range.value=100;move(1);}
        }
      });
      v.resize=new ResizeObserver(draw);v.resize.observe(host);
      draw();move(1);
    }
    function tick(kind){
      if(!audioOn||!window.AudioContext)return;
      try {
        fx??=new AudioContext();if(fx.state==="suspended")fx.resume().catch(()=>{});
        if(kind==="install"){
          const t=fx.currentTime,span=.39,buffer=fx.createBuffer(1,Math.ceil(fx.sampleRate*.47),fx.sampleRate);
          const data=buffer.getChannelData(0);
          let low=0;
          for(let i=0;i<data.length;i++){
            const time=i/fx.sampleRate,u=Math.min(1,time/span);
            const white=Math.random()*2-1;
            low+=.16*(white-low);
            const click=delay=>time<delay?0:Math.exp(-102*(time-delay));
            data[i]=.118*low*Math.sin(Math.PI*u)+white*(click(.018)*.074+click(.334)*.132+click(.367)*.088);
          }
          const tool=fx.createBufferSource(),filter=fx.createBiquadFilter();
          filter.type="lowpass";filter.frequency.value=3700;
          tool.buffer=buffer;tool.connect(filter);filter.connect(fx.destination);tool.start(t);
          return;
        }
        const osc=fx.createOscillator(),gain=fx.createGain(),t=fx.currentTime;
        const [a,b,len]=kind==="error"?[147,72,.16]:kind==="online"?[310,980,.28]:[720,490,.048];
        osc.type=kind==="error"?"triangle":"sine";osc.frequency.setValueAtTime(a,t);osc.frequency.exponentialRampToValueAtTime(b,t+len);
        gain.gain.setValueAtTime(.067,t);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
        osc.connect(gain);gain.connect(fx.destination);osc.start(t);osc.stop(t+len);
      }catch{}
    }
    function notifyEngineer(message,error=false){
      const notice=eg(".eg-toast");notice.hidden=false;notice.classList.toggle("bad",error);
      notice.textContent=message;clearTimeout(toastTimer);
      toastTimer=setTimeout(()=>notice.hidden=true,3200);
      if(error)tick("error");
    }
    const bayX=i=>colToX(9+i),bayZ=rowToZ(2),bayKey=i=>cellKey(9+i,2);
    const workZone=new THREE.Group(),preview=new THREE.Group(),bayLabels=[];
    interiorRoot.add(workZone,preview);
    function drawing(group,w,h,d,mat,x,y,z){
      const mesh=box(w,h,d,mat,false,false);
      mesh.position.set(x,y,z);group.add(mesh);return mesh;
    }
    // The service lane has six separate backplanes. All custom labels and lights
    // belong to the shift, so leaving the hall restores the original sun rig.
    function fitAisle(){
      const s=shift;s.aisleMaps=[];s.aisleLights=[];
      sun.color.setHex(0xdbeaff);sun.intensity=.58;
      hemi.color.setHex(0xe3f1ff);hemi.groundColor.setHex(0x746454);hemi.intensity=.69;
      hallFill.intensity=1.57;scene.fog.color.setHex(0x142c41);scene.fog.density=.031;
      mats.serverFace.emissiveIntensity=1.84;renderer.toneMappingExposure=.93;
      const F=detailBatch(workZone);
      const metal=new THREE.MeshStandardMaterial({color:0x4a5963,metalness:.46,roughness:.46});
      const frame=new THREE.MeshStandardMaterial({color:0x15212b,metalness:.57,roughness:.43});
      const lead=new THREE.MeshStandardMaterial({color:0xd87126,roughness:.53});
      const line=rgb=>new THREE.MeshBasicMaterial({color:new THREE.Color(...rgb)});
      const white=line([2.6,3.7,4.1]),ice=line([.01,.56,1.25]),amber=line([2,.57,.056]);
      const lip=bayZ+.69,deck=FLOOR_Y;
      // Louvered service panels, captive fixings, vertical wire looms and unit markings.
      for(let i=0;i<6;i++){
        const x=bayX(i),z=bayZ-.721;
        F.add(frame,x,1.99,z,1.039,2.78,.075);
        F.add(mats.ventDoor,x,1.97,z+.047,.712,2.41,.014);
        for(const sign of [-1,1]){
          const col=x+.445*sign;
          F.add(metal,col,1.91,z+.066,.127,2.52,.05);
          F.add(frame,col,1.94,z+.094,.102,2.4,.014);
          for(let q=-1;q<=1;q++)F.add(q===0?(sign>0?lead:mats.chilledPipe):mats.darkTrim,col+.027*q,1.94,z+.11,.019,2.37,.018);
          for(let j=0;j<10;j++)F.add(metal,col,.8+j*.25,z+.13,.127,.021,.015);
          F.add(ice,x+sign*.368,1.94,z+.086,.008,2.26,.014);
          for(const j of [0,1,2])F.add(frame,x,deck+.17+j*1.04,z+.064,.697,.057,.04);
        }
        const [label,c]=makeCanvas(512,648);
        c.fillStyle="#122534";c.fillRect(0,0,512,648);
        for(let j=0;j<640;j+=8){c.fillStyle="#0c1923";c.fillRect(0,j,512,4);}
        c.fillStyle="#7195a4";c.textAlign="center";c.font="bold 34px monospace";c.fillText("R E T U R N",256,134);
        for(let j=0;j<3;j++){
          c.strokeStyle="#38505e";c.lineWidth=14;c.beginPath();c.moveTo(151,270+j*70);c.lineTo(256,209+j*70);c.lineTo(361,270+j*70);c.stroke();
        }
        for(let j=0;j<32;j++){c.fillRect(112+j*9,472,j%3===0?7:3,j%4===0?62:41);}
        c.font="bold 20px monospace";c.fillText("HALL A    /    AIR",256,579);
        const tex=new THREE.CanvasTexture(label);tex.colorSpace=THREE.SRGBColorSpace;s.aisleMaps.push(tex);
        const plate=new THREE.Mesh(new THREE.PlaneGeometry(.64,.81),new THREE.MeshBasicMaterial({map:tex}));
        plate.position.set(x,2.286,z+.1);workZone.add(plate);
        const signal=line([1,.55,.17]);s.aisleLights.push(signal);
        F.add(frame,x,3.052,lip-.057,1.04,.095,.16);
        F.add(signal,x,3.043,lip+.026,.913,.017,.015);
        for(let j=0;j<6;j++)F.add(metal,x-.44+j*.176,3.06,lip+.026,.014,.014,.014);
        for(const sign of [-1,1])F.add(signal,x+sign*.437,deck+.055,bayZ+.586,.068,.023,.04);
        F.add(frame,x,deck+.018,bayZ+1.543,1.04,.025,.205);
        for(let j=0;j<6;j++){
          F.add(metal,x-.444+j*.17,deck+.035,bayZ+1.543,.082,.003,.022);
          F.add(metal,x-.444+j*.17,deck+.035,bayZ+1.543,.022,.003,.082);
        }
      }
      // Linear task lights cast soft cones on the floor and pick out the edges of the cabinets.
      for(let j=-5;j<6;j++){
        const x=bayX(2.5)+j*2.1;
        F.add(frame,x,3.976,lip+.39,2.08,.097,.235);
        F.add(white,x,3.928,lip+.426,1.95,.029,.127);
        F.add(white,x,3.953,lip+.51,1.95,.021,.012);
        for(const q of [-1,1]){
          F.add(metal,x+q*.96,4.77,lip+.41,.018,1.57,.02);
          F.add(frame,x+q*.955,3.966,lip+.415,.054,.117,.248);
        }
        F.add(frame,x,deck+.008,bayZ+2.87,2.1,.011,.139);
        F.add(j%3?ice:amber,x,deck+.017,bayZ+2.87,1.94,.008,.017);
        glow(workZone,x,3.912,lip+.54,3.45,.35,true,0x91dfff,.28);
        glow(workZone,x,deck+.014,bayZ+1.96,3.23,1.3,false,0x90d7ff,.18);
        if(Math.abs(j)<3)glow(workZone,x,3.017,lip+.027,2.9,.4,true,0x236f9c,.18);
      }
      for(let j=0;j<20;j++){
        if(j>=9&&j<=14)continue;
        const x=colToX(j);
        for(const sign of [-1,1]){
          F.add(frame,x+sign*.472,1.86,lip-.049,.088,2.43,.167);
          F.add(metal,x+sign*.472,1.86,lip+.04,.024,2.39,.012);
          for(let k=0;k<5;k++)F.add(k===2?amber:ice,x+sign*.472,1.04+k*.41,lip+.047,.023,.082,.012);
        }
      }
      F.finish();
    }
    // The 28 neighboring racks never change during a shift. Keep their
    // records in ws for walking and export, but draw repeating steelwork,
    // cases and indicators in batches instead of rebuilding them every edit.
    function freezeNeighbors(){
      const s=shift;
      loadSnapshot(s.base);
      const batches=new Map(),finishes=new Map(),shared=new Set(Object.values(mats));
      intDyn.updateMatrixWorld(true);
      const local=intDyn.matrixWorld.clone().invert();
      intDyn.traverse(part=>{
        if(!part.isMesh)return;
        const geo=part.geometry,params=geo.parameters,m=part.material;
        const isBox=geo.type==="BoxGeometry",isTube=geo.type==="CylinderGeometry";
        const scale=isBox?[params.width,params.height,params.depth]:isTube?[params.radiusTop,params.height,params.radiusBottom]:[1,1,1];
        const geometryKey=isBox?"b":isTube?"c"+params.radialSegments:geo.uuid;
        const key=shared.has(m)?m.uuid:[m.type,m.color.getHex(),m.map?.uuid,m.roughness,m.metalness,m.opacity].join("/");
        if(!finishes.has(key))finishes.set(key,shared.has(m)?m:m.clone());
        const hash=geometryKey+key;
        if(!batches.has(hash))batches.set(hash,{
          shape:isBox?new THREE.BoxGeometry():isTube?new THREE.CylinderGeometry(1,1,1,params.radialSegments):geo.clone(),
          material:finishes.get(key),matrices:[]
        });
        const matrix=local.clone().multiply(part.matrixWorld).scale(new THREE.Vector3(...scale));
        batches.get(hash).matrices.push(matrix);
      });
      for(const {shape,material,matrices} of batches.values()){
        const obj=new THREE.InstancedMesh(shape,material,matrices.length);
        matrices.forEach((m,i)=>obj.setMatrixAt(i,m));obj.receiveShadow=true;
        workZone.add(obj);
      }
      s.fixed=new Set([...s.base.rails,...s.base.busways,...s.base.trays,...s.base.cdus,...s.base.racks.map(r=>r.key)]);
    }
    function coolingHardware(group,online){
      const F=detailBatch(group);
      const shell=new THREE.MeshStandardMaterial({color:0xb4bbc0,roughness:.34,metalness:.51});
      const ink=new THREE.MeshStandardMaterial({color:0x162535,roughness:.43});
      const lcd=new THREE.MeshBasicMaterial({color:online?new THREE.Color(.18,1.92,1.03):new THREE.Color(1.22,.67,.05)});
      F.add(shell,0,1.1,.597,.939,2.126,.014);
      F.add(ink,0,1.54,.622,.575,.414,.04);
      F.add(mats.darkTrim,0,1.547,.649,.508,.281,.022);
      F.add(mats.ventDoor,0,.665,.642,.826,.975,.026);
      for(let j=0;j<24;j++){
        F.add(ink,0,.214+j*.039,.659,.8,.011,.035);
        F.add(lcd,-.209+j*.018,1.56+(j%6===0?.051:j%6===1?-.015:0),.663,.017,.009,.012);
      }
      for(let k=0;k<3;k++){
        F.add(lcd,-.195+k*.068,1.377,.65,.038,.009,.009);
        F.add(ink,0,1.842+.039*k,.624,.824,.017,.015);
      }
      for(const d of [-1,1]){
        F.add(ink,.441*d,1.106,.614,.014,2.123,.022);
        F.add(d>0?mats.warmPipe:mats.chilledPipe,.214*d,2.049,.613,.38,.036,.03);
        F.add(mats.darkTrim,d*.354,1.523,.627,.04,.215,.03);
        for(let j=0;j<4;j++)F.add(mats.galvanizedSteel,d*.426,.145+j*.64,.628,.02,.02,.018);
      }
      F.add(ink,0,.089,.611,.954,.132,.088);
      F.finish();
    }
    function prepareZone(){
      fitAisle();
      const frame=detailBatch(workZone);
      const guide=new THREE.MeshBasicMaterial({color:new THREE.Color(.06,.78,1.7)});
      // Work lights, overhead fiber runs and supports above the live aisle.
      const main=new THREE.PointLight(0xffedcf,8.7,6,1.9);
      main.position.set(bayX(0)-1.6,3.9,bayZ+2.35);
      const fill=new THREE.PointLight(0x9ddcff,10,6.5,1.9);
      fill.position.set(bayX(4),3.51,bayZ+1.65);workZone.add(main,fill);
      const railMat=new THREE.MeshStandardMaterial({color:0x354353,metalness:.71,roughness:.44});
      // Gently sagging fiber drops follow the bend around each vertical
      // cable manager. Keep the work opening clear for the placement guide.
      const cableColors=[0x167b9a,0x23446b,0xef9b35,0x7f9baf,0x101c25];
      const links=cableColors.map(color=>new THREE.MeshStandardMaterial({color,roughness:.37,metalness:.06}));
      const boot=new THREE.MeshStandardMaterial({color:0xb3b8ac,roughness:.43,metalness:.24});
      const emit=new THREE.MeshBasicMaterial({color:new THREE.Color(.1,2.31,.95)});
      const sets=links.map(()=>({points:[],normals:[],faces:[]}));
      const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
      for(let i=-1;i<=6;i++){
        const x=bayX(i)+.455,z=bayZ+.09;
        for(let j=0;j<7;j++){
          const e=j*.016,tip=1.08+j*.235;
          const line=new THREE.CatmullRomCurve3([
            v3(x-.46,3.704+e,bayZ+.412),v3(x-.172,3.69+e,bayZ+.345),
            v3(x-.084+e,3.535+e,z+.026),v3(x-.074+e,3.04,z),
            v3(x-.057+e,tip+.33,z+.056),v3(x-.082,tip+.039,z+.135),v3(x-.17,tip,z+.01)
          ]);
          const tube=new THREE.TubeGeometry(line,22,.0076,6,false);
          const dst=sets[(i+j+2)%sets.length],base=dst.points.length/3;
          dst.points.push(...tube.attributes.position.array);dst.normals.push(...tube.attributes.normal.array);
          for(const k of tube.index.array)dst.faces.push(base+k);
          tube.dispose();
          frame.add(boot,x-.17,tip,z+.012,.042,.026,.083);
          frame.add(emit,x-.203,tip,z+.042,.012,.008,.009);
        }
        frame.add(railMat,x-.181,1.795,z-.017,.094,1.817,.042);
        for(let k=0;k<6;k++)frame.add(railMat,x-.011,1.46+.28*k,z+.047,.142,.033,.145);
      }
      sets.forEach(({points,normals,faces},i)=>{
        const g=new THREE.BufferGeometry();
        g.setAttribute("position",new THREE.Float32BufferAttribute(points,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));g.setIndex(faces);
        const strand=new THREE.Mesh(g,links[i]);strand.receiveShadow=true;workZone.add(strand);
      });
      const fibers=[0x0080b2,0x066494,0x0b2037,0xee970e,0x156b87].map(color=>new THREE.MeshStandardMaterial({color,roughness:.51}));
      for(const z of [bayZ+.45,bayZ-1.65]){
        for(const side of [-1,1])frame.add(railMat,0,3.65,z+side*.24,23,.095,.025);
        for(let j=0;j<10;j++)frame.add(fibers[j%5],0,3.665,z-.202+j*.045,23,.039,.04);
        for(let x=-11;x<=11;x+=.42)frame.add(mats.rackRail,x,3.593,z,.026,.023,.51);
        for(let x=-10.5;x<=10.51;x+=2.1){
          frame.add(mats.rackRail,x,3.718,z,.045,.025,.54);
          frame.add(mats.rackRail,x,4.57,z-.235,.024,1.84,.024);
        }
      }
      for(const side of [-1,1]){
        frame.add(railMat,bayX(2.5),3.25,bayZ+.656,6.42,.32,.037);
        frame.add(guide,bayX(2.5),3.25+.153*side,bayZ+.678,6.42,.01,.011);
      }
      // Underfloor return grilles and flush fasteners alongside the service lane.
      for(let j=0;j<19;j++){
        const x=(j-9)*1.05;
        frame.add(mats.darkTrim,x,FLOOR_Y+.015,bayZ+1.15,1.025,.012,.52);
        for(let k=0;k<15;k++)frame.add(mats.cabinetSide,x,FLOOR_Y+.022,bayZ+.92+k*.033,1,.011,.018);
        for(const side of [-1,1])frame.add(mats.galvanizedSteel,x+side*.49,FLOOR_Y+.027,bayZ+1.15,.025,.012,.49);
      }
      const tape=new THREE.MeshBasicMaterial({color:0xffb235});
      for(const sign of [-1,1]){
        frame.add(mats.darkTrim,bayX(2.5),FLOOR_Y+.020,bayZ+.72+sign*.04,6.31,.015,.055);
        frame.add(tape,bayX(2.5),FLOOR_Y+.032,bayZ+.72+sign*.04,6.31,.015,.022);
        frame.add(mats.darkTrim,bayX(2.5),3.98,bayZ+sign*.44,6.9,.18,.17);
        frame.add(guide,bayX(2.5),3.904,bayZ+sign*.44,6.84,.045,.092);
      }
      for(let i=0;i<bayCount;i++){
        const x=bayX(i);
        frame.add(mats.graphite,x,FLOOR_Y+.018,bayZ,1,.032,1.23);
        for(const side of [-1,1]){
          frame.add(mats.rackRail,x+side*.45,FLOOR_Y+.057,bayZ,.04,.04,1.18);
          frame.add(mats.darkTrim,x+side*.44,3.61,bayZ+.67,.034,.65,.034);
          frame.add(mats.galvanizedSteel,x+side*.44,3.93,bayZ+.54,.038,.037,.25);
        }
        for(let k=0;k<8;k++)frame.add(mats.rackRail,x-.41+k*.115,FLOOR_Y+.041,bayZ,.042,.012,.99);
        const [canvas,ctx]=makeCanvas(384,112);
        const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
        const label=new THREE.Mesh(new THREE.PlaneGeometry(.9,.264),new THREE.MeshBasicMaterial({map:tex}));
        label.position.set(x,3.26,bayZ+.68);
        workZone.add(label);bayLabels.push({tex,ctx});
      }
      frame.finish();
      workZone.children.forEach(o=>o.castShadow=false);
    }
    function paintBays(){
      bayLabels.forEach(({tex,ctx},i)=>{
        const active=shift.bay===i,online=shift.workshop?shift.verified&&shift.stats.bays[i].used>0:i<shift.passed||(shift.passed===3&&i===3);
        const tint=online?"#62ffb4":active?"#ffc064":"#8ab4ca";
        const lamp=shift.aisleLights[i];lamp.color.set(online?0x48ffc4:active?0xffb03e:0x7db7cf).multiplyScalar(active||online?2.7:.55);
        ctx.fillStyle=active?"#21262d":"#07121b";ctx.fillRect(0,0,384,112);
        ctx.fillStyle=tint;ctx.fillRect(8,12,8,88);
        ctx.fillStyle="#eefaff";ctx.font="bold 62px Arial";ctx.fillText(bayName(i),28,80);
        ctx.fillStyle=tint;ctx.font="bold 30px Arial";ctx.fillText(online?"ONLINE":active?"ACTIVE":shift.stats.bays[i].parts.length?"STAGED":"OPEN",217,67);
        tex.needsUpdate=true;
      });
    }
    function cabinetPreview(){
      shift.sweep=null;release(preview);paintBays();
      const {bay:i,tool:id,stats}=shift,slot=stats.bays[i];
      const wrong=placementIssue(stats,i,id,careerBudget(career));
      const color=wrong?new THREE.Color(2,.26,.065):new THREE.Color(.15,1.55,2.35);
      const edge=new THREE.MeshBasicMaterial({color});
      const glass=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.036,depthWrite:false});
      const stripe=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.24,depthWrite:false});
      const put=(...args)=>drawing(preview,...args);
      preview.position.set(bayX(i),FLOOR_Y,bayZ);
      for(const side of [-1,1]){
        put(1,.024,.023,edge,0,.071,side*.613);
        put(.023,.024,1.22,edge,side*.49,.071,0);
      }
      if(shift.placed && shift.placed===id && (wrong||!jobChecks(stats,Math.min(shift.passed,2)).some(c=>!c.done)))return;
      const spec=SERVER_SPECS[id],server=spec&&slot.rack&&!wrong,feed=id==="busway"&&!wrong;
      const rack=ws.racks.get(bayKey(i));
      const h=server?spec.uHeight*UNIT_U:feed?.23:slot.rack?slot.max*UNIT_U+.22:id==="rack48liq"?2.36:2.13;
      const y=server?.17+(slotStart(rack,id)-1)*UNIT_U:feed?2.76:.08;
      const front=server?.69:feed?.22:.603,half=server?.36:feed?.5:.462;
      if(!wrong)put(half*2,h,server?.86:feed?.44:1.17,glass,0,y+h/2,server?.25:0);
      for(const side of [-1,1]){
        const x=side*half;
        if(!slot.parts.length && !wrong){
          put(.021,h,.021,edge,x,y+h/2,-front);
          for(let j=1;j<21;j++)put(.06,.012,.036,stripe,x-side*.044,y+j*h/21,front);
        }
        put(.014,h,.014,stripe,x,y+h/2,front);
        for(const up of [-1,1]){
          const top=y+h*(up+1)*.5,leg=Math.min(.175,h*.38);
          put(.021,leg,.022,edge,x,top-up*leg*.5,front);
          put(.154,.018,.022,edge,x-side*.077,top,front);
          if(!wrong){
            put(.015,.014,front*2,stripe,x,top,0);
            put(half*2,.014,.015,stripe,0,top,front*side);
          }
        }
      }
      if(!slot.parts.length&&!wrong){
        for(let j=0;j<4;j++){
          const level=y+.12+j*(h-.22)/3;
          for(const side of [-1,1])put(.008,.006,front*1.96,stripe,side*.35,level,0);
        }
        for(const side of [-1,1]){
          put(.007,h,.005,stripe,side*.345,y+h/2,front-.056);
          put(.007,h,.005,stripe,side*.345,y+h/2,-front+.056);
        }
        glow(preview,0,.079,.22,1.24,1.7,false,0x24dcff,.51);
        shift.sweep=put(.9,.008,.012,edge,0,1.25,front+.01);
        glow(shift.sweep,0,0,.017,1.9,.21,true,0x3bcbff,.5);
      }else shift.sweep=null;
      dirty=true;
    }
    function slotStart(rack,id){
      // A high switch and a mid-height server stack leave room to expand.
      const size=SERVER_SPECS[id].uHeight;
      const clear=start=>start+size-1<=rack.maxU && !rack.servers.some(s=>s.startU<start+size && s.startU+s.uHeight>start);
      if(id==="srv1u" && clear(rack.maxU))return rack.maxU;
      for(let u=13;u<=rack.maxU-size+1;u++)if(clear(u))return u;
      return findNextOpenU(rack,size);
    }
    // Route power, fiber and coolant to the equipment actually installed.
    // Cabling lives in the game view and never changes exported rack data.
    function connectBay(i,rack){
      const b=shift.stats.bays[i],online=shift.workshop?shift.verified&&b.used>0:i<shift.passed;
      const group=rack.group;
      const cable=(points,material,radius=.013)=>{
        const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,16,radius,6,false),material);
        group.add(mesh);
      };
      const H=b.max*UNIT_U+.22;
      rackFinish(group,rack,b,online);
      const marker=new THREE.MeshBasicMaterial({color:online?new THREE.Color(.1,2.6,1.05):new THREE.Color(1.8,.66,.06)});
      drawing(group,.29,.032,.023,marker,.18,H-.048,.58);
      if(b.parts.includes("busway")){
        cable([[-.28,H,.16],[-.3,H+.12,.16],[-.29,2.53,.17],[-.18,2.59,0]],mats.darkTrim,.035);
        drawing(group,.11,.08,.18,mats.buswayHousing,-.28,H,.16);
      }
      const sw=rack.servers.find(r=>r.type==="srv1u");
      const fiber=new THREE.MeshStandardMaterial({color:0xffb329,roughness:.39});
      const standby=mats.serverFace.clone();standby.emissiveIntensity=.06;
      if(!online)group.traverse(o=>{if(o.material===mats.serverFace)o.material=standby;});
      for(const [j,device] of rack.servers.entries()){
        const y=.09+(device.startU-1+device.uHeight*.5)*UNIT_U;
        if(sw && sw!==device){
          const sy=.09+(sw.startU-.5)*UNIT_U,offset=(j%6)*.012;
          cable([[.24-offset*3,sy,.51],[.29,sy-.04,.67+offset],[.4,sy-.18,.66+offset],[.41,y+.14,.68+offset],[.335,y,.69],[.23,y,.52]],fiber,.009);
        }
        if(device.liquid && shift.stats.bays.some(slot=>slot.parts.includes("cdu")))for(const d of [-1,1]){
          cable([[d*.31,y-.086,.55],[d*.3,y-.107,.67],[d*.41,y-.14,.74],[d*.438,y+.08,.6],[d*.36,y+.1,.44]],d===1?mats.chilledPipe:mats.warmPipe,.019);
        }
      }
    }
    function gameHall(last){
      // Reconstruct only the game hall from the parts list. The original
      // project and its undo stack stay untouched throughout a shift.
      const snap=JSON.parse(JSON.stringify(shift.base));
      for(const [i,id] of shift.items){
        const key=bayKey(i),b=shift.stats.bays[i];
        if(id==="rack42"||id==="rack48liq"){
          snap.rails.push(key);snap.trays.push(key);
          snap.racks.push({key,col:9+i,row:2,type:id,servers:[]});
        }else if(id==="cdu"){snap.cdus.push(key);snap.rails.push(key);}
        else if(id==="busway")snap.busways.push(key);
        else{
          const rack=snap.racks.find(r=>r.key===key);
          const proxy={maxU:b.max,servers:rack.servers.map(s=>({...s,...SERVER_SPECS[s.type]}))};
          let startU=slotStart(proxy,id);
          if(startU<1){
            let u=1;
            for(const s of rack.servers){s.startU=u;u+=SERVER_SPECS[s.type].uHeight;}
            startU=u;
          }
          rack.servers.push({type:id,startU});
        }
      }
      const geometryKey=shift.stats.bays.map(b=>b.rack||"-").join();
      if(shift.geometryKey!==geometryKey)fieldKey="";
      shift.geometryKey=geometryKey;
      loadSnapshot(snap);
      shift.stats.bays.forEach((b,i)=>{if(b.rack)connectBay(i,ws.racks.get(bayKey(i)));});
      const rack=ws.racks.get(bayKey(shift.bay));
      if(!STILL&&last&&rack){
        if(SERVER_SPECS[last]){
          const mesh=rack.group.userData.lastServerMesh;
          mesh.position.z=.72;ws.anims.push({mesh,sz:.72,ez:0,t:0,dur:.42});
        }else if(last.startsWith("rack")){
          rack.group.position.z=bayZ+.58;ws.anims.push({mesh:rack.group,sz:bayZ+.58,ez:bayZ,t:0,dur:.46});
        }
      }
    }
    function faceBay(i){
      const previous=eye.clone();
      shift.actionTime=-10;shift.placed=null;shift.bay=(i+bayCount)%bayCount;
      const center=interiorRoot.position,x=bayX(shift.bay),narrow=camera.aspect<1;
      const offset=shift.third?(narrow?.716:1.15):narrow?.48:1.33;
      eye.set(center.x+x-offset,FLOOR_Y+1.58,center.z+bayZ+(shift.third?1.48:narrow?3.78:3.29));
      yaw=Math.atan2(offset,-(narrow?3.4:2.95));pitch=narrow?.045:-.027;
      if(shift.third){yaw=Math.PI-(narrow?.185:.214);pitch=narrow?-.067:-.136;}
      const delta=previous.x-eye.x;
      shift.step=null;
      if(!STILL&&shift.third&&Math.abs(delta)>.3&&Math.abs(delta)<2.2&&Math.abs(eye.z-previous.z)<.05)
        shift.step={offset:delta,start:elapsed,duration:Math.abs(delta)*.34+.14};
      held.clear();grab=null;dirty=true;
    }
    function pickBay(e){
      const rect=look.getBoundingClientRect();
      const point=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
      const ray=new THREE.Raycaster();ray.setFromCamera(point,camera);
      const local=ray.ray.origin.sub(interiorRoot.position);
      const dz=ray.ray.direction.z;
      if(Math.abs(dz)<.001)return;
      const t=(bayZ+(dz<0?.59:-.59)-local.z)/dz;
      if(t<0)return;
      const x=local.x+t*ray.ray.direction.x,y=local.y+t*ray.ray.direction.y;
      const i=Math.round((x-bayX(0))/COL_STEP);
      if(i<0||i>=bayCount||y<.35||y>3.53)return;
      if(shift.bay===i)installPart();
      else {faceBay(i);refreshGame();tick("pick");}
    }
    // The operator is a jointed figure in hall coordinates. Each clothing
    // profile is a series of elliptical cross sections in metres.
    function makeOperator(){
      const root=new THREE.Group(),textures=[];
      const group=(parent,x,y,z)=>{
        const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;
      };
      const cloth=(color,roughness=.78,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
      const blue=cloth(0x153967),pants=cloth(0x132842),dark=cloth(0x101d2b),rubber=cloth(0x111821),
        seam=cloth(0x365375),safety=cloth(0xe1ec36),trim=cloth(0x739919),silver=cloth(0xe7eff2,.39,.33),
        hard=cloth(0xf0f5fa,.28,.12),stripe=cloth(0x006ae0,.31),skin=cloth(0x995e41),hair=cloth(0x241912),
        glass=cloth(0x183f53,.12,.4),orange=cloth(0xff7c24),steel=cloth(0x8796a1,.27,.66);
      safety.emissive.setHex(0x353600);silver.emissive.setHex(0x303337);
      const light=new THREE.MeshBasicMaterial({color:new THREE.Color(.13,2.1,.87)});
      const outfit=seededRand(327);
      const [fabricCanvas,fc]=makeCanvas(256,256);
      for(let u=0;u<256;u++)for(let v=0;v<256;v++){
        const shade=Math.round(199+outfit()*30+((u+v)%3===0?24:0)-((u%7===0&&v%7===0)?98:0));
        fc.fillStyle="rgb("+shade+","+shade+","+shade+")";fc.fillRect(u,v,1,1);
      }
      const fabric=new THREE.CanvasTexture(fabricCanvas);
      fabric.colorSpace=THREE.SRGBColorSpace;fabric.wrapS=fabric.wrapT=THREE.RepeatWrapping;
      fabric.repeat.set(1.6,1.2);textures.push(fabric);
      for(const m of [blue,pants,safety,seam,trim]){m.map=fabric;m.bumpMap=fabric;m.bumpScale=.00042;}
      const [tab,tc]=makeCanvas(384,112),insignia=new THREE.CanvasTexture(tab);
      insignia.colorSpace=THREE.SRGBColorSpace;textures.push(insignia);
      let shownLevel=-1;
      function rankTag(level){
        if(level===shownLevel)return;
        shownLevel=level;
        const metal=level<3?"#bdd9ec":level<6?"#31dcff":"#ffcf71";
        tc.fillStyle="#031921";tc.fillRect(0,0,384,112);
        tc.lineWidth=6;tc.strokeStyle=metal;tc.strokeRect(4,4,376,104);
        tc.fillStyle=metal;tc.font="bold 69px Arial";tc.textAlign="center";tc.fillText("LV "+level,147,80);
        for(let i=0;i<Math.min(4,Math.ceil(level/3));i++){
          tc.beginPath();tc.moveTo(252,45+i*16);tc.lineTo(300,21+i*16);tc.lineTo(348,45+i*16);tc.stroke();
        }
        stripe.color.setHex(level<3?0x006ae0:level<6?0x008fac:0xc27820);
        insignia.needsUpdate=true;
      }
      const orb=new THREE.SphereGeometry(1,24,16),cube=new THREE.BoxGeometry();
      function mesh(parent,geo,mat,x=0,y=0,z=0){
        const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;
      }
      function part(parent,mat,x,y,z,a,b,c,round=false){
        const m=mesh(parent,round?orb:cube,mat,x,y,z);m.scale.set(a,b,c);return m;
      }
      function oval(...p){return part(...p,true);}
      function profile(parent,mat,rings){
        const pts=[],indices=[],uv=[],n=40;
        rings.forEach(([y,w,d,x=0,z=0],j)=>{
          for(let i=0;i<n;i++){
            const angle=i*2*Math.PI/n;
            const woven=mat.map===fabric;
            const wrinkle=woven?1+.015*Math.sin(angle*13+32*y)+.012*Math.sin(7*angle-28*y):1;
            pts.push(x+w*Math.cos(angle)*wrinkle,y,z+d*Math.sin(angle)*wrinkle);
            uv.push(i/n,(y-rings[0][0])*1.65);
            if(!j)continue;
            const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
            indices.push(a,a+n,b,b,a+n,b+n);
          }
        });
        for(let k=1;k<n-1;k++){
          const top=(rings.length-1)*n;
          indices.push(0,k,k+1,top,top+k+1,top+k);
        }
        const geo=new THREE.BufferGeometry();geo.setIndex(indices);
        geo.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));geo.computeVertexNormals();
        geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
        return mesh(parent,geo,mat);
      }
      function cord(parent,mat,radius,points){
        const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        return mesh(parent,new THREE.TubeGeometry(curve,20,radius,7,false),mat);
      }
      function patch(parent,text,x,y,z,w,h){
        const [c,ctx]=makeCanvas(512,112);ctx.fillStyle="#082648";ctx.fillRect(0,0,512,112);
        ctx.fillStyle="#fff";ctx.font="bold 78px Arial";ctx.textAlign="center";ctx.fillText(text,256,84);
        const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);
        const plate=mesh(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}),x,y,z);
        plate.rotation.y=Math.PI;
      }
      const hips=group(root,0,.92,0),torso=group(hips,0,.04,0);
      profile(hips,pants,[[-.15,.143,.089],[-.07,.178,.125],[.052,.169,.119]]);
      profile(torso,blue,[[0,.16,.12],[.23,.192,.136],[.42,.22,.124],[.47,.185,.111],[.52,.084,.076]]);
      profile(torso,safety,[[.038,.19,.135],[.07,.193,.139],[.12,.181,.131],[.23,.19,.143],[.34,.21,.146],[.446,.207,.129],[.487,.155,.107],[.5,.096,.091]]);
      profile(torso,trim,[[.032,.192,.138],[.045,.194,.139]]);
      profile(torso,dark,[[.459,.102,.084],[.499,.103,.089],[.531,.09,.085]]);
      for(const y of [.115,.21]){
        const w=y<.2?.186:.195,d=y<.2?.138:.149;
        profile(torso,silver,[[y-.022,w,d],[y+.024,w+.002,d+.002]]);
      }
      for(const side of [-1,1]){
        // Silver shoulder tape follows the vest over both shoulders.
        for(const face of [-1,1]){
          const line=[];
          for(const [y,x,z] of [[.13,.102,.115],[.26,.116,.12],[.395,.136,.112],[.465,.14,.084],[.49,.125,.059],[.5,.118,0]])
            line.push([x*side,y,z*face]);
          for(let j=-2;j<=2;j++)cord(torso,silver,.0058,line.map(([x,y,z])=>[x+j*.009,y,z-j*side*face*.005]));
        }
      }
      patch(torso,"ENGINEER",0,.336,-.153,.26,.06);
      const rankPlate=mesh(torso,new THREE.PlaneGeometry(.138,.041),new THREE.MeshBasicMaterial({map:insignia}),0,.27,-.152);
      rankPlate.rotation.y=Math.PI;rankTag(careerStats(career).level);
      for(const side of [-1,1]){
        cord(torso,trim,.0025,[[side*.07,.037,-.132],[side*.07,.222,-.14],[side*.105,.396,-.125],[side*.106,.484,-.081]]);
        cord(torso,trim,.0024,[[side*.137,.049,-.093],[side*.151,.287,-.104],[side*.164,.445,-.076]]);
        part(torso,safety,side*.101,.064,-.124,.11,.046,.017).rotation.y=-side*.49;
      }
      part(torso,dark,0,.269,.15,.014,.405,.012);
      part(torso,blue,.112,.323,.126,.083,.086,.016);
      part(torso,hard,.112,.317,.14,.061,.073,.011);
      part(torso,stripe,.112,.34,.147,.062,.016,.005);
      // Webbing belt, radio, antenna, hand tools and locking clips.
      profile(hips,rubber,[[.004,.184,.139],[.073,.184,.139]]);
      part(hips,steel,0,.038,.142,.084,.052,.018);
      for(let i=-2;i<=2;i++)part(hips,pants,i*.056,.037,-.148+Math.abs(i)*.012,.025,.082,.024);
      for(const s of [-1,1]){
        const pouch=group(hips,s*.164,-.013,-.079);pouch.rotation.y=-s*.56;
        part(pouch,dark,0,0,0,.118,.162,.084);
        part(pouch,seam,0,.045,-.045,.112,.046,.015);
        part(pouch,rubber,0,.041,-.058,.03,.041,.017);
        part(pouch,steel,0,.043,-.068,.018,.012,.005);
        part(pouch,s>0?orange:stripe,.035,.105,.016,.021,.096,.021);
      }
      part(torso,rubber,.183,.245,-.086,.079,.147,.052).rotation.y=-.37;
      part(torso,light,.167,.29,-.117,.022,.009,.011);
      for(let i=0;i<6;i++)part(torso,seam,.176,.209+i*.01,-.117,.043,.004,.007);
      cord(torso,rubber,.006,[[.185,.316,-.084],[.19,.425,-.082],[.16,.5,-.04],[.098,.518,.027]]);
      const head=group(torso,0,.52,0);
      profile(head,skin,[[-.025,.067,.066],[.12,.071,.065]]);
      oval(head,skin,0,.154,.01,.095,.127,.103);
      oval(head,hair,0,.088,.052,.084,.067,.078);
      oval(head,skin,0,.115,.057,.081,.062,.074);
      oval(head,skin,0,.132,.112,.021,.024,.026);
      oval(head,hair,0,.166,-.023,.103,.126,.103);
      profile(head,hair,[[.051,.068,.053,0,-.046],[.085,.088,.079,0,-.044],[.193,.099,.098,0,-.027]]);
      for(const s of [-1,1]){
        oval(head,skin,s*.09,.132,.004,.021,.034,.022);
        oval(head,glass,s*.043,.153,.096,.052,.029,.026);
        part(head,rubber,s*.092,.16,.045,.008,.015,.106);
        oval(head,rubber,s*.105,.13,-.015,.027,.064,.047);
        oval(head,stripe,s*.122,.133,-.017,.023,.055,.041);
        oval(head,dark,s*.14,.137,-.016,.009,.033,.026);
        cord(head,rubber,.007,[[s*.136,.147,-.038],[s*.125,.202,-.059],[s*.11,.241,-.048]]);
      }
      cord(head,rubber,.005,[[-.131,.115,-.022],[-.13,.062,.036],[-.099,.069,.121],[-.039,.084,.144]]);
      oval(head,rubber,-.036,.084,.145,.017,.011,.013);
      profile(head,dark,[[.155,.11,.125,0,-.015],[.183,.113,.126,0,-.015]]);
      profile(head,hard,[[.176,.132,.145,0,-.002],[.193,.131,.143],[.235,.121,.13],[.272,.103,.109],[.297,.071,.08],[.307,.03,.05]]);
      oval(head,hard,0,.18,.027,.144,.012,.185);
      profile(head,stripe,[[.194,.133,.145],[.21,.13,.142]]);
      for(const x of [-.047,0,.047])oval(head,x?hard:stripe,x,.285,0,.019,.029,.082);
      part(head,dark,0,.158,-.142,.082,.026,.018);
      part(head,silver,0,.158,-.153,.05,.009,.006);
      patch(head,"ODC",0,.243,-.131,.093,.027);
      const arms=[],legs=[];
      for(const s of [-1,1]){
        const shoulder=group(torso,s*.207,.413,0),elbow=group(shoulder,0,-.3,0);
        oval(shoulder,blue,0,-.028,0,.083,.097,.093);
        profile(shoulder,blue,[[-.314,.055,.056],[-.257,.064,.068],[-.241,.059,.064],[-.178,.072,.077],[-.074,.086,.084],[-.028,.077,.082]]);
        profile(shoulder,seam,[[-.182,.073,.08],[-.174,.074,.081]]);
        profile(shoulder,silver,[[-.15,.078,.082],[-.125,.081,.085]]);
        oval(elbow,blue,0,-.005,0,.061,.067,.066);
        profile(elbow,blue,[[-.266,.041,.045],[-.23,.05,.051],[-.211,.048,.048],[-.135,.055,.059],[-.06,.067,.064],[0,.057,.056]]);
        profile(elbow,dark,[[-.274,.043,.047],[-.235,.05,.051]]);
        oval(elbow,rubber,0,-.325,.008,.041,.076,.048);
        oval(elbow,seam,s*.023,-.307,-.004,.023,.053,.042);
        oval(elbow,dark,-s*.027,-.315,.045,.018,.039,.019);
        const thigh=group(hips,s*.092,-.031,0),knee=group(thigh,0,-.41,0);
        profile(thigh,pants,[[-.428,.068,.07],[-.362,.079,.081],[-.195,.086,.096],[-.086,.094,.109],[.037,.083,.1]]);
        part(thigh,blue,s*.074,-.231,-.005,.055,.136,.124);
        part(thigh,seam,s*.099,-.182,-.005,.018,.039,.129);
        oval(knee,dark,0,-.009,.045,.074,.089,.049);
        profile(knee,pants,[[-.375,.071,.075],[-.327,.067,.072],[-.307,.063,.062],[-.18,.071,.078],[-.101,.079,.081],[0,.066,.069]]);
        profile(knee,silver,[[-.293,.068,.071],[-.267,.069,.072]]);
        oval(knee,rubber,0,-.393,.038,.084,.078,.142);
        oval(knee,dark,0,-.446,.033,.086,.024,.146);
        arms.push({s,shoulder,elbow});legs.push({s,thigh,knee});
      }
      const pad=mesh(root,new THREE.PlaneGeometry(.92,.72),new THREE.MeshBasicMaterial({map:mats.shadeTex,color:0x020c1c,transparent:true,opacity:.87,depthWrite:false}));
      pad.rotation.x=-Math.PI/2;pad.position.y=.017;
      interiorRoot.add(root);
      return {root,head,torso,hips,legs,arms,textures,rankTag};
    }
    let operator=null;
    let suit="morgan";
    try{if(localStorage.getItem("odc.suit")==="leena")suit="leena";}catch{}
    async function dressOperator(op,id){
      const photo=root()+"cast/"+id+".jpg";
      rig.style.setProperty("--portrait",'url("'+photo+'")');
      try{
        const actor=await castMember(id);
        if(operator!==op||suit!==id){actor.dispose();return;}
        op.actor?.dispose();
        for(const part of op.root.children)if(!part.isMesh||!part.material.transparent)part.visible=false;
        actor.body.traverse(o=>{if(o.isMesh)o.material.envMapIntensity=.32;});
        op.actor=actor;op.root.add(actor.body);renderer.shadowMap.needsUpdate=true;
      }catch{ /* Keep the locally drawn engineer available offline. */ }
    }
    function animateOperator(dt,moving){
      const s=shift,op=operator;
      op.root.visible=s.third;
      if(!s.third)return;
      const h=interiorRoot.position;
      op.root.position.set(eye.x-h.x,FLOOR_Y+.016,eye.z-h.z);
      // Step up to the equipment while working, then settle back into the aisle.
      // Walking takes control immediately and cancels the installation gesture.
      if(moving){s.actionTime=-10;s.step=null;}
      let slide=0,turn=0;
      if(s.step){
        const t=Math.min(1,(elapsed-s.step.start)/s.step.duration);
        slide=s.step.offset*(1-t*t*(3-2*t));
        turn=Math.sin(t*Math.PI)*Math.sign(s.step.offset);
        if(t===1)s.step=null;
      }
      const phase=STILL?1:THREE.MathUtils.clamp((elapsed-s.actionTime)/1.15,0,1);
      const approach=THREE.MathUtils.smoothstep(phase,0,.34)*(1-THREE.MathUtils.smoothstep(phase,.69,1));
      const reach=THREE.MathUtils.smoothstep(phase,.22,.47)*(1-THREE.MathUtils.smoothstep(phase,.60,.82));
      const lower=SERVER_SPECS[s.placed] && s.placed!=="srv1u";
      const close=op.root.position.z>bayZ+.8 && Math.abs(op.root.position.x-bayX(s.bay))<1.8 && op.root.position.z<bayZ+2.2;
      const step=close?approach:0;
      op.root.position.x=THREE.MathUtils.lerp(op.root.position.x,bayX(s.bay)-.3,step);
      op.root.position.z=THREE.MathUtils.lerp(op.root.position.z,bayZ+1.21,step);
      const toBay=Math.atan2(bayX(s.bay)-op.root.position.x,bayZ-op.root.position.z);
      const delta=THREE.MathUtils.clamp(Math.atan2(Math.sin(toBay-yaw),Math.cos(toBay-yaw)),-.31,.31);
      op.root.rotation.y=yaw+(moving?0:delta)+turn*1.04;
      op.root.position.x+=slide;
      s.walkCycle+=(moving||s.step)?dt*(1+career.skills[1]*.1)*(held.has("ShiftLeft")||held.has("ShiftRight")?13:8.6):0;
      const wave=STILL?0:s.step?Math.abs(turn)*Math.sin((elapsed-s.step.start)*13):moving?Math.sin(s.walkCycle):Math.sin(phase*6*Math.PI)*step*.7;
      const bend=lower?.4*reach:0;
      const breath=STILL?0:Math.sin(elapsed*2.5);
      op.actor?.pose(STILL?0:elapsed,!STILL&&(moving||s.step)?(held.has("ShiftLeft")||held.has("ShiftRight")?3.9:1.6):0,reach,-pitch);
      op.hips.position.y=.92+.026*Math.abs(wave)+.003*breath-bend*.18;
      op.torso.rotation.set(.047+.15*reach+bend,-.09*wave-.1*reach,.023*wave);
      op.head.rotation.set(-pitch*.58+.16*reach,.06*wave-.13*reach,.024*breath);
      for(const {s:sign,shoulder,elbow} of op.arms){
        shoulder.rotation.z=sign*(.137+.032*Math.abs(wave));
        shoulder.rotation.x=sign*wave*.48+.08-(sign<0?(s.placed==="busway"||s.placed==="srv1u"?2.19:1.36):.56)*reach;
        elbow.rotation.x=-.32-.16*Math.abs(wave)-.28*reach;
      }
      for(const {s:sign,thigh,knee} of op.legs){
        thigh.rotation.z=sign*.044;
        thigh.rotation.x=-sign*wave*.58-.07-bend;
        knee.rotation.x=.085+Math.max(0,-sign*wave)*.54+bend*2;
      }
      const fwd=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),right=new THREE.Vector3(-fwd.z,0,fwd.x);
      const narrow=camera.aspect<1,back=narrow?2.53:2.49,side=narrow?.402:.88;
      camera.position.copy(eye).addScaledVector(fwd,-back).addScaledVector(right,side);
      camera.position.y+=.19;
      // Shorten the follow camera before a cabinet can block the operator.
      const offset=camera.position.clone().sub(eye);
      const length=offset.length();
      pickRay.origin.copy(eye).sub(h);pickRay.direction.copy(offset).normalize();
      let space=length;
      for(const {col,row} of ws.racks.values()){
        const x=colToX(col),z=rowToZ(row);
        bounds.min.set(x-.58,FLOOR_Y,z-.72);bounds.max.set(x+.58,FLOOR_Y+2.6,z+.72);
        if(pickRay.intersectBox(bounds,intersection))space=Math.min(space,pickRay.origin.distanceTo(intersection)-.14);
      }
      if(space<.85){camera.position.copy(eye);op.root.visible=false;}
      else camera.position.copy(eye).addScaledVector(offset,space/length);
      const aim=target.clone().sub(eye);
      camera.position.x+=slide;
      camera.lookAt(aim.add(camera.position));
    }
    // The profile portrait is a standalone asset so pages outside the game
    // don't have to download it. The offline edition embeds the same CSS.
    function portraitArt(){
      if(document.getElementById("odc-portrait"))return;
      const file=document.createElement("link");
      file.id="odc-portrait";file.rel="stylesheet";file.href=root()+"engineer-portrait.css";
      document.head.append(file);
    }
    const careerKey=shiftKey+".career";
    let career=null,careerStored=true,rewardTimer=0;
    function careerIcon(id){
      const shapes={
        wallet:'<path d="M20 8V5L5 3a2 2 0 00-2 2v14a2 2 0 002 2h16V8H5a2 2 0 01-2-2"/><path d="M21 12h-6v5h6"/>',
        move:'<path d="m3 16 6-3 3-6 4 4 5-1M5 8h4m-1 12 5-6 4 2 1 5"/><circle cx="15" cy="4" r="2"/>',
        scan:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M2 12h5l3-5 4 10 3-5h5"/>',
        book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M6 9l2 .3m8 0 2-.3"/>',
        bolt:'<path d="m14 2-11 12h8l-1 8 11-13h-8z"/>',
        drive:'<path d="M3 5h18v6H3zm0 9h18v6H3zM6 8h2m-2 9h2m8-9h2m-2 9h2"/>',
        snow:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>',
        tools:'<path d="m3 4 4 1 12 12a2 2 0 01-3 3L4 8zM9 16l-5 5-2-2 5-5m5-6a6 6 0 017-6l-4 4 3 3 4-4a6 6 0 01-7 7"/>',
        chip:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M9 9h6v6H9z"/>',
        link:'<rect x="9" y="2" width="6" height="6" rx="1"/><path d="M12 8v4m-7 4v-4h14v4M2 16h6v6H2zm14 0h6v6h-6z"/>',
        pencil:'<path d="m3 16 13-13 5 5-13 13H3zM13 6l5 5"/>'
      };
      return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+shapes[id]+'</svg>';
    }
    function storeCareer(){
      try{localStorage.setItem(careerKey,JSON.stringify(career));careerStored=true;}
      catch{careerStored=false;}
    }
    function loadCareer(){
      portraitArt();
      let text;
      try{text=localStorage.getItem(careerKey);}catch{}
      career=readCareer(text);
      // Credit equipment already present in saves made before progression.
      for(const key of [shiftKey,shiftKey+".workshop"])try{
        const data=readShift(localStorage.getItem(key),careerBudget(career));
        recordWork(career,data.items,key===shiftKey?data.passed:0);
      }catch{}
      storeCareer();
    }
    function xpText(stats){
      return stats.next?fmt(stats.xp)+" / "+fmt(stats.next)+" XP":fmt(stats.xp)+" XP · MAX";
    }
    function paintCareer(){
      const st=careerStats(career),badge=control("character");
      eg(".eg-avatar i").textContent=st.level;
      eg(".eg-player-name").textContent=career.name;
      eg(".eg-player-rank").textContent=st.title;
      eg(".eg-player-xp").textContent=xpText(st);
      badge.setAttribute("aria-label","Engineer profile · "+career.name+" · Level "+st.level+" · "+xpText(st));
      eg(".eg-player-track i").style.width=st.progress*100+"%";
      badge.style.setProperty("--xp-angle",st.progress*360+"deg");
      eg(".eg-player-points").textContent="+"+st.points;
      eg(".eg-player-points").hidden=!st.points;
      badge.title="Character profile (C) · Level "+st.level+" · "+st.points+" attribute points available";
      if(operator?.rankTag)operator.rankTag(st.level);
      const scanner=eg(".eg-diagnose"),tier=career.skills[2],b=shift.stats.bays[shift.bay];
      scanner.hidden=!tier;
      if(tier){
        const check=(ok,label,status)=>'<div class="'+(ok?"pass":"miss")+'">'+(ok?"✓ ":"◇ ")+label+'<b>'+status+'</b></div>';
        const power=b.parts.includes("busway"),network=b.parts.includes("srv1u"),gpu=b.parts.includes("srv8u"),
          cdu=shift.stats.bays.some(bay=>bay.parts.includes("cdu"));
        scanner.innerHTML='<small>'+bayName(shift.bay)+' · Diagnostics</small>'+
          (!b.rack?(b.parts.length?'Coolant unit installed':'No cabinet detected'):
            check(power,"Power",power?fmt(b.kw,1)+" kW":"No feed")+
            (tier>=2?check(network,"Network",network?"Switch fitted":"No switch"):"")+
            (tier>=3?check(!gpu||cdu,"Cooling",!gpu?"Air":cdu?"CDU fitted":"Needs CDU"):""));
      }
    }
    function grantCareer(workshopTest=false){
      const reward=recordWork(career,shift.items,shift.workshop?0:shift.passed,workshopTest);
      storeCareer();paintCareer();
      if(!reward.gain)return reward;
      const pop=eg(".eg-reward");
      pop.hidden=false;pop.classList.toggle("promotion",reward.promoted);
      pop.innerHTML='<b>+'+reward.gain+' XP</b>'+(reward.promoted?'<strong>Level '+reward.level+' · '+reward.title+'</strong><button data-eng="character">+'+reward.levels+' attribute point'+(reward.levels===1?"":"s")+' · Open profile →</button>':reward.awards.length?'<span>'+HONORS[reward.awards[0]][0]+'</span>':'');
      clearTimeout(rewardTimer);
      rewardTimer=setTimeout(()=>pop.hidden=true,reward.promoted?3700:1650);
      return reward;
    }
    function rewardSummary(r){
      if(!r?.gain)return "";
      return '<div class="eg-awarded">+'+r.gain+' XP  ·  '+(r.promoted?"Level up! Level "+r.level+" · ":"")+r.title+
        (r.awards.length?'<span>'+r.awards.map(i=>HONORS[i][0]).join(" · ")+'</span>':"")+'</div>';
    }
    function characterSheet(tab="attributes"){
      const st=careerStats(career),skills=career.skills,remaining=st.points;
      const bonuses=["+"+50*skills[0]+" cr","+"+10*skills[1]+"%",["Off","Power","Network","Cooling"][skills[2]],"+"+10*skills[3]+"%"];
      const rows=TALENTS.map(([name,icon,detail],i)=>{
        const n=skills[i];
        return '<div class="eg-trait"><div class="eg-glyph">'+careerIcon(icon)+'</div><div><b>'+name+'</b><span>'+detail+'</span>'+
          '<div class="eg-pips">'+[1,2,3].map(v=>'<i class="'+(v<=n?"lit":"")+'"></i>').join("")+
          '<em>'+n+'/3</em><strong>'+bonuses[i]+'</strong></div></div><button data-train="'+i+'" aria-label="Train '+name+'" '+(!remaining||n===3?"disabled":"")+'>'+(n===3?"✓":"+")+'</button></div>';
      }).join("");
      const medals=HONORS.map(([name,icon,detail,xp],i)=>{
        const won=career.medals.includes(i);
        return '<div class="eg-medal '+(won?"won":"")+'"><div class="eg-glyph">'+careerIcon(icon)+'</div><div><b>'+name+'</b><span>'+detail+'</span></div><strong>'+(won?"✓ Earned":"+"+xp+" XP")+'</strong></div>';
      }).join("");
      const ranks=LEVELS.map(([xp,title],index)=>{
        const current=index+1===st.level;
        return '<div class="eg-ladder '+(current?"current":index+1<st.level?"earned":"")+'"><i>'+(index+1)+'</i><b>'+title+'</b><span>'+(current?"You are here":fmt(xp)+" XP")+'</span></div>';
      }).join("");
      const attributes=tab==="attributes",path=tab==="ranks";
      const stats=[["Installations",st.installs],["Orders passed",career.medals.filter(m=>m<3).length+" / 3"],["Peak IT load",fmt(career.peak,1)+" kW"]];
      dialogCard(`<div class="eg-sheet">
        <div class="eg-hero">
          <div class="eg-identity">
            <div class="eg-level">LEVEL ${st.level}</div>
            <div class="eg-name"><h2></h2><button data-eng="rename" aria-label="Rename engineer">${careerIcon("pencil")}</button></div>
            <div class="eg-edit" hidden><input maxlength="22" aria-label="Engineer name" autocomplete="off" spellcheck="false"><button data-eng="applyName">Save</button></div>
            <strong>${st.title}</strong>
            <button type="button" class="eg-suit" data-eng="suit">Switch to ${suit==="morgan"?"Leena · Commissioning":"Morgan · Site engineer"}</button>
            <div class="eg-level-line"><span>${xpText(st)}</span><span>${st.next?"Level "+(st.level+1):"Max level"}</span></div>
            <div class="eg-xp-track"><i style="width:${st.progress*100}%"></i></div>
          </div>
        </div>
        <div class="eg-record">
          <header><small>ENGINEER PROFILE</small><button data-eng="resume" aria-label="Close profile">×</button></header>
          <div class="eg-numbers">${stats.map(([label,n])=>'<div><b>'+n+'</b><span>'+label+'</span></div>').join("")}</div>
          <div class="eg-tabs"><button data-eng="attributes" aria-pressed="${attributes}">Attributes</button><button data-eng="medals" aria-pressed="${tab==="medals"}">Badges · ${career.medals.length}/6</button><button data-eng="ranks" aria-pressed="${path}">Ranks</button></div>
          ${attributes?`<div class="eg-available"><b>${remaining} point${remaining===1?"":"s"} available</b> <span>+1 each level</span></div><div class="eg-rows">${rows}</div>`:`<div class="eg-rows">${path?ranks:medals}</div>`}
          <footer>${tab==="medals"?'<button data-eng="patches" class="eg-patches">Patch challenges · '+career.links.length+'/3 →</button>':""}${careerStored?"Each new installation in a bay earns XP once. Both modes share one career.":"Device storage unavailable. Career progress is temporary."}</footer>
        </div>
      </div>`);
      eg(".eg-name h2").textContent=career.name;
      eg(".eg-edit input").value=career.name;
      eg(".eg-edit input").addEventListener("keydown",e=>{
        if(e.key==="Enter"&&!e.isComposing){e.preventDefault();gameAction("applyName");}
      });
      eg(".eg-panel").scrollTop=0;
      eg(".eg-record [data-eng=resume]").focus({preventScroll:true});
    }
    function requestTraining(i){
      const st=careerStats(career),talent=TALENTS[i];
      if(!talent||!st.points||career.skills[i]>=3)return;
      const button=eg('[data-train="'+i+'"]');
      if(button.dataset.confirm){
        if(train(career,i)){
          storeCareer();refreshGame();tick("online");
          const pos=eg(".eg-panel").scrollTop;characterSheet();eg(".eg-panel").scrollTop=pos;
        }
        return;
      }
      rig.querySelectorAll("[data-train][data-confirm]").forEach(b=>{delete b.dataset.confirm;b.textContent="+";});
      button.dataset.confirm="yes";button.textContent="✓";
      eg(".eg-available").innerHTML='<b>Spend 1 point on '+talent[0]+'?</b><span>Press ✓ to confirm</span>';
    }
    const gameSaveKey=()=>shift.workshop?shiftKey+".workshop":shiftKey;
    function switchWorkshop(){
      saveShift();
      if(!shift.saved)return;
      const s=shift;
      s.workshop=!s.workshop;
      let data={items:[],passed:0};
      try{const saved=localStorage.getItem(gameSaveKey());if(saved)data=readShift(saved,careerBudget(career));}catch{}
      s.items=data.items;s.passed=s.workshop?0:data.passed;
      s.undo=[];s.stats=shiftStats(s.items);s.verified=false;
      gameHall();nextJob();
    }
    function saveShift(){
      try{localStorage.setItem(gameSaveKey(),JSON.stringify({items:shift.items,passed:shift.passed}));shift.saved=true;}
      catch{shift.saved=false;notifyEngineer("Local save unavailable. Export your layout from the menu.",true);}
    }
    function refreshGame(){
      const s=shift,level=Math.min(s.passed,2),job=JOBS[level],done=s.passed===3;
      s.stats=shiftStats(s.items);
      const b=s.stats.bays[s.bay],checks=jobChecks(s.stats,level).filter(c=>c.j===level);
      const next=s.workshop?null:checks.find(c=>!c.done);
      eg(".eg-count").textContent=done?"SHIFT COMPLETE":"ORDER 0"+(level+1)+" / 03   ·   "+bayName(job[2]);
      eg(".eg-job").textContent=done?"Free build":job[0];
      eg(".eg-details p").textContent=done?"Use spare credits to expand the hall. Export your layout from the menu.":job[1];
      eg(".eg-steps").innerHTML=done?"":checks.map(c=>'<button data-step="'+c.id+'" data-bay="'+c.i+'" class="'+(c.done?"complete":c===next?"up-next":"")+'"><i>'+(c.done?"✓":"")+'</i>'+PARTS[c.id].label+(c.id==="cdu"?" · A04":"")+(c.need>1?" · "+Math.min(c.installed,c.need)+"/"+c.need:"")+'</button>').join("");
      eg(".eg-budget").textContent=fmt(careerBudget(career)-s.stats.spent)+" cr";
      eg(".eg-power").textContent=fmt(s.stats.kw,1)+" / 40 kW";
      const btn=control("test");btn.textContent=done?"View results":next?"Run checks":"Power on →";
      btn.classList.toggle("ready",!next);
      if(s.workshop){
        eg(".eg-count").textContent="WORKSHOP   /   06 BAYS";
        eg(".eg-job").textContent="Free build";
        eg(".eg-details p").textContent="Choose any bay and equip it. Give each active rack a switch and power feed. Liquid GPU trays also need a coolant unit.";
        eg(".eg-steps").innerHTML="";
        btn.classList.remove("ready");btn.textContent="Test my layout";
      }
      eg(".eg-countbar").innerHTML=s.workshop||done?"":checks.flatMap(c=>Array.from({length:c.need},(_,i)=>'<i class="'+(i<c.installed?"done":c===next&&i===c.installed?"next":"")+'"></i>')).join("");
      eg(".eg-lane").innerHTML=s.stats.bays.map((slot,i)=>{
        const live=s.workshop?s.verified&&slot.used:i<s.passed||i===3&&done;
        const summary=live?"online":slot.parts.length?"staged":"empty";
        return '<button data-jump="'+i+'" aria-pressed="'+(s.bay===i)+'" title="Go to '+bayName(i)+' · '+summary+'" class="'+summary+'">'+bayName(i)+'</button>';
      }).join("");
      eg(".eg-values").style.setProperty("--load",s.stats.kw/powerLimit*100+"%");
      rig.classList.toggle("eg-staged",s.items.length>0);
      eg(".eg-job").title=s.workshop||done?"Free build":job[1];
      control("undo").disabled=!s.undo.length;
      control("remove").disabled=!b.parts.length;
      control("center").textContent=bayName(s.bay)+"  ·  "+(b.rack?b.used+"/"+b.max+"U  ·  "+fmt(b.kw,1)+" kW":b.parts.length?"Coolant unit":"Empty bay");
      control("install").innerHTML='<kbd>E</kbd> Install '+PARTS[s.tool].label.toLowerCase()+' <span>· '+PARTS[s.tool].cost+' cr</span>';
      if(!s.workshop&&s.placed&&next && (s.bay!==next.i || placementIssue(s.stats,s.bay,s.tool,careerBudget(career)))){
        control("install").innerHTML='Select '+PARTS[next.id].label.toLowerCase()+' →';
      }else if(!s.workshop&&s.placed&&!next&&!done)control("install").innerHTML="<kbd>E</kbd> Power on";
      rig.querySelectorAll("[data-kit]").forEach(button=>{
        const id=button.dataset.kit;
        button.setAttribute("aria-pressed",String(id===s.tool));
        button.classList.toggle("suggest",id===next?.id);
        button.title=PARTS[id].tip;
      });
      cabinetPreview();paintCareer();
    }
    function choose(id){
      if(!Object.hasOwn(PARTS,id))return;
      shift.actionTime=-10;shift.placed=null;shift.tool=id;
      const spec=SERVER_SPECS[id];
      const data=spec?spec.uHeight+"U · "+spec.kw+" kW — ":"";
      notifyEngineer(data+PARTS[id].tip);
      refreshGame();tick("pick");
    }
    function editShift(items,part){
      const s=shift;
      s.undo.push({items:s.items,bay:s.bay,tool:s.tool});
      s.verified=false;s.items=items;s.stats=shiftStats(items);
      gameHall(part);refreshGame();saveShift();
    }
    function installPart(){
      const s=shift,id=s.tool,i=s.bay;
      if(!s.workshop&&s.placed&&s.passed<3){
        const missing=jobChecks(s.stats,s.passed).find(c=>!c.done);
        if(!missing)return commission();
        if(i!==missing.i || placementIssue(s.stats,i,id,careerBudget(career))){faceBay(missing.i);choose(missing.id);return;}
      }
      const distance=Math.hypot(eye.x-interiorRoot.position.x-bayX(i),eye.z-interiorRoot.position.z-bayZ);
      if(distance>5.4||distance<1.05 || Math.abs(eye.x-interiorRoot.position.x-bayX(i))<.68&&Math.abs(eye.z-interiorRoot.position.z-bayZ)<.85){
        faceBay(i);dirty=true;notifyEngineer("Back at "+bayName(i)+". Install when ready.");return;
      }
      const issue=placementIssue(s.stats,i,id,careerBudget(career));
      if(issue)return notifyEngineer(issue,true);
      s.actionTime=elapsed;s.step=null;
      s.placed=id;editShift([...s.items,[i,id]],id);
      const progress=grantCareer();
      tick("install");
      const next=s.workshop?null:jobChecks(s.stats,Math.min(s.passed,2)).find(c=>!c.done);
      // Stage the next requested part but never install it on the player's behalf.
      if(next && s.passed<3 && next.i===i && id!==next.id && !placementIssue(s.stats,i,next.id,careerBudget(career))){
        s.tool=next.id;refreshGame();
      }
      const suffix=s.workshop?"":next?"Next up · "+PARTS[next.id].label+" in "+bayName(next.i):s.passed===3?"":"Ready to power on.";
      notifyEngineer(PARTS[id].label+" installed. "+(progress.gain?"":"XP already earned. ")+suffix);
      if(!s.workshop && !next && s.passed<3&&!matchMedia("(max-width:760px),(max-height:560px)").matches)foldOrders(false);
    }
    function returnPart(){
      const s=shift,items=s.items.slice();
      // Keep signed-off parts in place, even if an extra part was fitted earlier.
      let index=items.length-1;
      for(;index>=0;index--){
        if(items[index][0]!==s.bay)continue;
        const remaining=items.filter((_,j)=>j!==index);
        if(!jobChecks(shiftStats(remaining),s.passed-1).some(c=>!c.done))break;
      }
      if(index<0)return notifyEngineer(s.stats.bays[s.bay].parts.length?"This bay contains only commissioned parts.":"No parts to return from this bay.",true);
      const [,id]=items.splice(index,1)[0];

      s.placed=null;editShift(items);tick("pick");notifyEngineer("Returned "+PARTS[id].label.toLowerCase()+" · +"+PARTS[id].cost+" cr");
    }
    function undoShift(){
      const prev=shift.undo.pop();if(!prev)return;
      shift.verified=false;shift.items=prev.items;shift.tool=prev.tool;faceBay(prev.bay);
      shift.stats=shiftStats(shift.items);gameHall();refreshGame();saveShift();tick("pick");
      notifyEngineer("Last change undone.");
    }
    function foldOrders(fold){
      eg(".eg-details").hidden=fold;control("fold").setAttribute("aria-expanded",String(!fold));
    }
    function dialogCard(html){
      if(shift?.stopPatch){shift.stopPatch();shift.stopPatch=null;}
      resetCut();
      stopInspect();
      held.clear();grab=null;
      if(html){clearTimeout(rewardTimer);eg(".eg-reward").hidden=true;}
      const shade=eg(".eg-shade");shade.hidden=!html;stage.inert=!!html;for(const o of rig.children)if(o!==shade)o.inert=!!html;hud(".move").inert=!!html;
      eg(".eg-panel").innerHTML=html;eg(".eg-panel").scrollTop=0;
      eg(".eg-panel").setAttribute("aria-label",eg(".boot")?"Commissioning":eg(".patch")?"Patch challenge":eg(".lab")?"Equipment lab":eg(".eg-sheet")?"Engineer profile":"Engineer menu");
      if(html)eg(".eg-panel button")?.focus({preventScroll:true});
      else {look.tabIndex=-1;look.focus({preventScroll:true});}
    }
    function showMenu(){
      dialogCard('<small>ENGINEER MODE  /  '+(shift.saved?"AUTOSAVE ON":"LOCAL SESSION")+'</small><h2>'+(shift.workshop?"Free build":"Work orders")+'</h2><p>Work orders and free build save separately. Select a checklist item or use the arrows to target a bay. Credits and the 40 kW IT limit cover your six training bays. Equipment ratings and costs are game assumptions.</p><p>Drag to look. Use WASD to walk and Q to refocus. Choose a part with 1–8 and press E to install. Press Z to undo or R to return the last part in this bay.</p><button data-eng="resume">Resume work</button><button data-eng="character">Engineer profile · C</button><button data-eng="patches">Patch challenges · '+career.links.length+'/3</button><button data-eng="workshop">'+(shift.workshop?"Return to work orders":"Open free build") +'</button><button data-eng="export">Export hall project</button><button data-eng="sound">Sound '+(audioOn?"on":"off")+'</button><button data-eng="reset">Restart shift</button>');
    }
    // A commissioning camera uses the real installed U positions. Colored
    // tracers are a teaching overlay, separate from the exported geometry.
    let cut=null;
    function rackFinish(group,rack,b,online){
      const F=detailBatch(group),h=b.max*UNIT_U+.22;
      const metal=new THREE.MeshStandardMaterial({color:0x8d979e,roughness:.3,metalness:.58});
      const ink=new THREE.MeshStandardMaterial({color:0x161d24,roughness:.52});
      const led=new THREE.MeshBasicMaterial({color:online?new THREE.Color(.07,2.5,.96):new THREE.Color(.09,.15,.11)});
      const activity=new THREE.MeshBasicMaterial({color:online?new THREE.Color(.15,1.08,2.54):new THREE.Color(.06,.095,.15)});
      for(const side of [-1,1]){
        F.add(ink,side*.38,h/2,.572,.048,h-.15,.026);
        for(let j=0;j<b.max;j++){
          F.add(metal,side*.383,.113+j*UNIT_U,.587,.021,.015,.009);
          if(j%5===0)F.add(mats.galvanizedSteel,side*.383,.098+j*UNIT_U,.587,.021,.005,.01);
        }
      }
      for(const dev of rack.servers){
        const y=.09+(dev.startU-1+dev.uHeight/2)*UNIT_U,sw=dev.type==="srv1u";
        const count=sw?18:dev.liquid?5:dev.uHeight===4?9:6;
        const rows=sw?1:Math.min(4,dev.uHeight);
        const dx=(dev.liquid?.442:.624)/count,dy=(dev.uHeight*UNIT_U-.009)/rows;
        const step=dev.liquid?1.4:1;
        for(let k=0;k<count;k++)for(let q=0;q<rows;q++){
          const x=(k-(count-1)/2)*dx,v=y+(q-(rows-1)/2)*dy;
          F.add(sw?metal:ink,x,v,.511,dx*.91,dy*.9,.016);
          F.add(mats.ventDoor,x,v,.524,dx*.77,dy*.7,.011);
          F.add(k%3?led:activity,x+.315*dx,v,.531,.006,.008*step,.01);
          if(!sw)F.add(metal,x-.38*dx,v,.532,.005,dy*.82,.008);
        }
      }
      F.finish();
    }
    function resetCut(){
      if(!cut)return;
      camera.clearViewOffset();preview.visible=true;
      interiorRoot.remove(cut.group);release(cut.group);cut=null;
      operator.root.visible=shift.third;dirty=true;
    }
    function tracePath(n){
      if(!cut)return;
      const {index:i,group:g}=cut;
      release(g);cut.path=n;cut.dots=[];
      const rack=ws.racks.get(bayKey(i)),b=shift.stats.bays[i];
      const sw=rack.servers.find(x=>x.type==="srv1u"),liquid=b.parts.includes("srv8u");
      const y=s=>.09+(s.startU-1+s.uHeight*.5)*UNIT_U;
      const networkY=y(sw),cap=b.max*UNIT_U+.22;
      const type=liquid?"Liquid loop":"Airflow";
      const links=rack.servers.length-1;
      const data=[
        ["Power feed",fmt(b.kw,1)+" kW", "Overhead conductors feed the rack power strip. Each device adds to the installed IT load."],
        ["Network",links+(links===1?" link":" links"),"The switch at the top of the rack carries traffic between the installed equipment and the wider network."],
        [type,liquid?"CDU linked":"Air cooled",liquid?"Supply lines deliver coolant to the GPU trays. The return carries heat back toward the coolant unit.":"Cool air enters at the front of the rack. Fans push it through the equipment toward the hot aisle."]
      ];
      const rows=eg(".boot-paths");
      if(!rows.childElementCount)rows.innerHTML=data.map(([title,value],j)=>'<button data-trace="'+j+'"><i></i>'+title+'<b>'+value+'</b></button>').join("");
      Array.from(rows.children).forEach((b,j)=>b.setAttribute("aria-pressed",String(j===n)));
      eg(".boot-note").textContent=data[n][2];
      const paint=n===0?0xffb12f:n===1?0x38ddff:0x55f4ce;
      const marble=new THREE.SphereGeometry(.02,10,7);
      const hot=new THREE.MeshBasicMaterial({color:new THREE.Color(3,3,2)});
      function flow(points,color=paint,weight=.008){
        const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        const shell=new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(2.4),transparent:true,opacity:.84,depthWrite:false});
        const path=new THREE.Mesh(new THREE.TubeGeometry(curve,34,weight,6,false),shell);
        g.add(path);
        const dot=new THREE.Mesh(marble,hot);g.add(dot);
        const aura=new THREE.Sprite(new THREE.SpriteMaterial({color,map:mats.shadeTex,opacity:.98,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
        aura.scale.set(.245,.245,1);dot.add(aura);
        const len=curve.getLength();
        cut.dots.push({dot,curve,len,phase:cut.dots.length*.262});
      }
      if(n===0){
        flow([[0,cap+.29,.02],[-.23,cap+.29,.18],[-.296,cap+.127,.434],[-.39,cap,.623],[-.4,.18,.62]],paint,.013);
      }else if(n===1){
        flow([[-.12,cap+.275,.2],[-.13,cap+.1,.65],[-.15,networkY,.65],[-.127,networkY,.547]]);
      }
      for(const [k,d] of rack.servers.slice(0,16).entries()){
        const cy=y(d);
        if(n===0)flow([[-.4,cy,.62],[-.306,cy,.62],[-.22,cy,.548]]);
        else if(n===1&&d!==sw){
          const x=.22-(k%6)*.038;
          flow([[x,networkY,.548],[.34,networkY-.04,.711],[.42,networkY-.12,.725],[.421,cy+.086,.727],[.286,cy,.726],[.23,cy,.542]]);
        }else if(n===2&&d.liquid){
          flow([[.51,cap,.64],[.495,cy-.02,.64],[.42,cy-.094,.768],[.313,cy-.086,.57]],0x45caff,.015);
          flow([[-.31,cy-.086,.57],[-.385,cy-.078,.79],[-.455,cy+.123,.709],[-.459,cap,.641]],0xff6831,.015);
        }else if(n===2&&!liquid)for(const x of [-.21,0,.21]){
          flow([[x,cy-.28,1.44],[x,cy-.121,1.17],[x,cy,.79],[x,cy,.54]],paint,.006);
        }
      }
      dirty=true;
    }
    function startCut(i){
      const group=new THREE.Group();group.position.set(bayX(i),FLOOR_Y+.08,bayZ);
      interiorRoot.add(group);cut={index:i,group,time:0};preview.visible=false;operator.root.visible=false;
      tracePath(0);
    }
    function powerCamera(dt){
      const c=cut;
      c.time+=dt;
      const small=camera.aspect<1.05||innerWidth<761;
      const dolly=STILL?1:1-Math.pow(1-Math.min(1,c.time/1.36),3);
      const target=new THREE.Vector3(bayX(c.index),FLOOR_Y+1.34,bayZ+.54).add(interiorRoot.position);
      const w=stage.clientWidth,h=stage.clientHeight,panel=eg(".eg-panel");
      const side=small?0:panel.offsetWidth*.5;
      const lower=small?Math.min(h*.29,panel.offsetHeight*.5):0;
      camera.position.copy(target).add(new THREE.Vector3(.91-dolly*.54,.46-dolly*.34,3.45-.65*dolly));
      camera.fov=small?102:57;
      camera.setViewOffset(w,h,side,lower,w,h);
      camera.lookAt(target);
      for(const {dot,curve,len,phase} of c.dots)dot.position.copy(curve.getPointAt(((STILL?.48:c.time*.74)/len+phase)%1));
    }
    function results(reward){
      const s=shift,k=s.passed-1,allDone=s.passed===3;
      const next=allDone?"Keep building":"Next · "+JOBS[s.passed][0];
      const completed=career.links.includes(k);
      const room=fmt(powerLimit-s.stats.kw,1);
      dialogCard(`<div class="boot">
        <div class="boot-title"><small>${bayName(k)} · Work order 0${s.passed} / 03</small><button data-eng="resume" aria-label="Back to the aisle">×</button></div>
        <h2>${allDone?"Shift complete":JOBS[k][0]}</h2>
        <div class="boot-live"><i></i> Rack online</div>
        <div class="boot-load"><span><b>${fmt(s.stats.kw,1)} kW</b> installed</span><span>${room} kW free</span></div>
        <div class="boot-gauge"><i style="width:${s.stats.kw/powerLimit*100}%"></i></div>
        <small class="boot-trace">Trace a system</small><div class="boot-paths"></div>
        <p class="boot-note" aria-live="polite"></p>
        ${rewardSummary(reward)}
        <button data-eng="continue">${next} <span>→</span></button>
        <button data-patch="${k}">${completed?"Replay patch challenge":"Patch challenge"} <span>${completed?"✓":"+75 XP"}</span></button>
        <div class="boot-end"><button data-eng="export">Export layout</button><button data-eng="exit">Back to studio</button></div></div>`);
      startCut(k);
    }
    function patchList(){
      dialogCard('<small>Cabling lab</small><h2>Patch challenges</h2><p>Complete a work order to unlock its exercise. Match the network and line rate on each cable to earn 75 XP per board.</p>'+
        PATCHES.map((row,i)=>'<button data-patch="'+i+'" '+(career.medals.includes(i)?"":"disabled")+'>'+bayName(i)+' · '+JOBS[i][0]+' · '+(career.links.includes(i)?"Replay":career.medals.includes(i)?row.length+" links":"Locked")+'</button>').join("")+
        '<button data-eng="resume">Back to the aisle</button>');
    }
    function patchBoard(k,fromCut){
      if(!career.medals.includes(k)||!PATCHES[k])return;
      const required=PATCHES[k],n=required.length,links=Array(n).fill(-1);
      const order=required.map((_,i)=>i);
      // Allow a straight-through link, but never give away the entire board.
      for(let j=n-1;j>0;j--){
        const pick=Math.floor(Math.random()*(j+1));
        [order[j],order[pick]]=[order[pick],order[j]];
      }
      if(order.every((v,i)=>v===i))order.push(order.shift());
      const colors=["#ffb65c","#52e1ff","#91eda2","#fc8863","#e0edff"];
      const exit=fromCut?"viewCut":"patches";
      const socket=(left,id,port)=>{
        const [network,speed,label]=required[id];
        const words=left?label+" · "+network:network;
        return '<button data-jack="'+(left?"device":"port")+'" data-id="'+id+'" aria-pressed="false"><span><b>'+words+'</b><em>'+(left?"":"P0"+(port+1)+"  ·  ")+speed+' Gb/s</em></span><i></i></button>';
      };
      dialogCard(`<div class="patch">
        <div class="patch-header"><small>Patch challenge · ${bayName(k)}</small><button data-eng="${exit}" aria-label="Leave challenge">×</button></div>
        <h2>${["Connect the rack","Storage network","AI fabric"][k]}</h2>
        <p>Select a device, then a switch port with the same network and line rate. You can also drag a cable between them.</p>
        <div class="patch-headings"><small>Device</small><b>0 / ${n}</b><small>Switch port</small></div>
        <div class="patch-board">
          <svg preserveAspectRatio="none" aria-hidden="true"></svg>
          <div>${required.map((_,i)=>socket(true,i,i)).join("")}</div>
          <div>${order.map((id,i)=>socket(false,id,i)).join("")}</div>
        </div>
        <div class="patch-status" role="status">Select any device to start.</div>
        <div class="patch-actions"><button data-eng="${exit}">${fromCut?"Rack view":"Challenges"}</button><button class="patch-clear">Start over</button></div>
      </div>`);
      const box=eg(".patch-board"),art=box.querySelector("svg"),msg=eg(".patch-status"),actions=eg(".patch-actions"),score=eg(".patch-headings b");
      const sockets=Array.from(box.querySelectorAll("button"));
      const get=(side,i)=>box.querySelector('[data-jack="'+side+'"][data-id="'+i+'"]');
      let start=null,wire=null,done=false;
      function draw(){
        const rect=box.getBoundingClientRect();
        const center=button=>{
          const r=button.querySelector("i").getBoundingClientRect();
          return [r.left-rect.left+r.width/2,r.top-rect.top+r.height/2];
        };
        const cord=(a,b,color)=>{
          const [x,y]=a,[u,v]=b,h=Math.max(33,Math.abs(x-u)*.51)*(u<x?-1:1);
          const d="M"+x+" "+y+" C"+(x+h)+" "+(y+6)+", "+(u-h)+" "+(v+6)+", "+u+" "+v;
          return '<path stroke="#000915" stroke-width="9" d="'+d+'"/><path stroke="'+color+'" stroke-width="5" d="'+d+'"/><path stroke="#ffffff55" stroke-width="1.5" transform="translate(0,-1)" d="'+d+'"/>';
        };
        let paths="";
        for(let i=0;i<n;i++)if(links[i]>=0)paths+=cord(center(get("device",i)),center(get("port",links[i])),colors[i]);
        if(start&&wire)paths+=cord(center(start),[wire.x-rect.left,wire.y-rect.top],"#cbeaff");
        art.innerHTML=paths;
      }
      const observer=new ResizeObserver(draw);observer.observe(box);
      shift.stopPatch=()=>observer.disconnect();
      function message(text,bad=false){
        msg.textContent=text;msg.classList.toggle("bad",bad);tick(bad?"error":"pick");
      }
      function check(){
        const count=links.filter(i=>i>=0).length;
        score.textContent=count+" / "+n;
        if(count<n)return message("Link confirmed. "+(n-count)+" remaining.");
        done=true;
        const prev=careerStats(career),xp=signOff(career,k,links),after=careerStats(career);
        storeCareer();paintCareer();tick("online");
        const level=after.level>prev.level?" · Level "+after.level+" · +1 training point":"";
        msg.className="patch-status good";
        msg.textContent="All "+n+" links online"+(xp?" · +"+xp+" XP":" · Exercise complete")+level;
        actions.innerHTML='<button data-eng="'+exit+'">'+(fromCut?"Rack view":"Challenges")+'</button>'+
          (fromCut?'<button data-eng="continue">'+(k===2?"Keep building":"Next order")+' →</button>':'<button data-eng="resume">Back to the aisle</button>');
      }
      function select(button){
        if(done||!button||button.disabled)return;
        const side=button.dataset.jack;
        if(start)start.setAttribute("aria-pressed","false");
        if(start===button){start=null;message("Select a different connection.");return;}
        if(!start||start.dataset.jack===side){
          start=button;start.setAttribute("aria-pressed","true");
          const [net,rate]=required[+start.dataset.id];
          message("Find "+net+" at "+rate+" Gb/s on the "+(side==="device"?"right.":"left."));
          return;
        }
        const source=side==="device"?button:start,dest=side==="port"?button:start;
        const i=+source.dataset.id,j=+dest.dataset.id,error=checkLink(k,i,j);
        if(error){start.setAttribute("aria-pressed","true");message(error,true);return;}
        links[i]=j;
        for(const b of [source,dest]){
          b.style.setProperty("--wire",colors[i]);b.disabled=true;b.setAttribute("aria-pressed","false");
        }
        start=null;check();draw();
      }
      // Normal clicks and keyboard activation share the same state as dragging.
      let drag=null,ignoreClick=false;
      box.addEventListener("pointerdown",e=>{
        const b=e.target.closest("button");
        if(!b||b.disabled||done||drag||e.button!==0)return;
        ignoreClick=false;drag={b,x:e.clientX,y:e.clientY,id:e.pointerId};
        box.setPointerCapture(e.pointerId);
      });
      box.addEventListener("pointermove",e=>{
        if(!drag||drag.id!==e.pointerId)return;
        if(!wire&&(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7||
           drag.b.contains(document.elementFromPoint(e.clientX,e.clientY))))return;
        if(!wire){
          if(start)start.setAttribute("aria-pressed","false");
          start=null;select(drag.b);
        }
        wire={x:e.clientX,y:e.clientY};draw();
      });
      box.addEventListener("pointerup",e=>{
        if(!drag||drag.id!==e.pointerId)return;
        const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-jack]");
        ignoreClick=true;
        if(!wire)select(drag.b);
        else if(target&&box.contains(target)&&target!==drag.b)select(target);
        wire=drag=null;draw();
      });
      const drop=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        drag=wire=null;ignoreClick=true;draw();
      };
      box.addEventListener("pointercancel",drop);
      box.addEventListener("lostpointercapture",drop);
      box.addEventListener("click",e=>{
        if(!ignoreClick||!e.detail)select(e.target.closest("[data-jack]"));
        ignoreClick=false;
      });
      eg(".patch-clear").addEventListener("click",()=>{
        for(const b of sockets){b.disabled=false;b.setAttribute("aria-pressed","false");}
        links.fill(-1);start=null;score.textContent="0 / "+n;
        message("Board cleared. Select a device.");draw();
      });
    }
    function commission(){
      const s=shift;
      if(s.passed===3)return results();
      const need=s.workshop?null:jobChecks(s.stats,s.passed).find(x=>!x.done);
      if(need){
        faceBay(need.i);s.tool=need.id;refreshGame();
        const problem=placementIssue(s.stats,need.i,need.id,careerBudget(career));
        notifyEngineer(bayName(need.i)+" needs "+PARTS[need.id].label.toLowerCase()+". "+(problem||PARTS[need.id].tip),true);return;
      }
      // Count all devices in this work area, including optional expansions.
      for(const [i,b] of s.stats.bays.entries()){
        if(!b.used)continue;
        const missing=!b.parts.includes("busway")?"busway":!b.parts.includes("srv1u")?"srv1u":null;
        if(missing){
          faceBay(i);s.tool=missing;refreshGame();
          notifyEngineer(bayName(i)+" has devices but needs a "+PARTS[missing].label.toLowerCase()+". Connect it or return its devices.",true);return;
        }
        if(b.parts.includes("srv8u")&&!s.stats.bays.some(x=>x.parts.includes("cdu"))){
          const empty=s.stats.bays.findIndex(x=>!x.parts.length);
          if(empty<0)return notifyEngineer("Free one bay for a coolant unit.",true);
          faceBay(s.workshop?empty:3);s.tool="cdu";refreshGame();notifyEngineer("Connect a coolant unit for the GPU trays.",true);return;
        }
      }
      if(s.workshop){
        const active=s.stats.bays.filter(b=>b.used).length;
        if(!active)return notifyEngineer("Install at least one networked device to test the design.",true);
        s.verified=true;gameHall();refreshGame();tick("online");
        dialogCard('<small>✓  LAYOUT CHECK PASSED</small><h2>Workshop online</h2><p>'+active+' powered rack'+(active===1?'':'s')+' · '+fmt(s.stats.kw,1)+' kW installed · '+fmt(powerLimit-s.stats.kw,1)+' kW of IT capacity left. Your active racks passed the game’s network, power and coolant checks.</p>'+rewardSummary(grantCareer(true))+'<button data-eng="resume">Keep building</button><button data-eng="export">Export hall project</button>');
        return;
      }
      s.passed++;s.undo=[];gameHall();saveShift();refreshGame();tick("online");
      results(grantCareer());
    }
    function nextJob(){
      dialogCard("");eg(".eg-toast").hidden=true;
      const job=shift.workshop?null:JOBS[shift.passed];
      if(job){
        const next=jobChecks(shift.stats,shift.passed).find(c=>!c.done);
        faceBay(next?.i??job[2]);shift.tool=next?.id??job[3][0];
      }else{faceBay(shift.workshop?0:4);shift.tool="rack42";}
      foldOrders(matchMedia("(max-width:760px),(max-height:560px)").matches);refreshGame();
    }
    let playedTrailer=false,campaign=null,backToTown=false,activeRegion="us";
    const sessions=new Map();
    try{
      const id=localStorage.getItem(CAMPAIGN_SAVE);
      if(Object.hasOwn(REGIONS,id))activeRegion=id;
    }catch{}
    function loadRegion(id){
      if(sessions.has(id))return sessions.get(id);
      try{return cityResume(localStorage.getItem(saveSlot(id)),id);}catch{return newDistrict(id);}
    }
    function openCampaign(){
      if(campaign||tour)return;
      const regionId=activeRegion,{region,bids:BIDS,sources:SOURCES,finance:FINANCE}=DISTRICTS[regionId];
      const china=regionId==="cn",india=regionId==="in";
      const street=i=>lotName(regionId,i);
      const ui=document.createElement("dialog"),old=canvas.parentElement;
      ui.className="ee";ui.setAttribute("aria-label","Campus Studio · "+region.city);
      studio.append(ui);ui.append(canvas);ui.showModal();
      const view=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.45,480);
      const html=document.createElement("div");html.className="ee-hud";ui.append(html);
      const q=x=>html.querySelector(x);
      const touchGPU=compactGPU||matchMedia("(pointer:coarse) and (max-width:1280px)").matches;
      let needsDistrictFrame=true,lastDraw=-Infinity;
      let game=loadRegion(regionId),stored=true;
      let selected=game.sites[0],tool="doze",panel="",slot=0,paused=false,marked=-1;
      let survey=false,streetTurn=0,streetDistance=1,streetBlend=0,blueprint=true;
      const saveCity=()=>{
        sessions.set(regionId,game);
        try{
          localStorage.setItem(saveSlot(regionId),JSON.stringify(game));
          localStorage.setItem(CAMPAIGN_SAVE,regionId);stored=true;
        }catch{stored=false;}
      };
      const shadow=renderer.shadowMap,exposure=renderer.toneMappingExposure,priorRatio=renderer.getPixelRatio();
      const sky=new THREE.Color(india?0xffe8bf:china?0xd9e7ec:0xd1eafa);
      view.background=sky;view.fog=new THREE.FogExp2(0xb3cfe6,.00108);
      const key=new THREE.DirectionalLight(india?0xffd39b:china?0xffe8c9:0xffe0ae,3.87);
      key.position.set(-67,41,42);view.add(key,key.target);key.castShadow=true;
      key.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,touchGPU?1536:compactGPU?2048:3072));
      Object.assign(key.shadow.camera,{left:-61,right:61,bottom:-60,top:60,near:1,far:187});
      key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.035;key.shadow.bias=-.00027;
      view.add(new THREE.HemisphereLight(0xd1e2ff,0xe3d5bd,1.29));
      const rim=new THREE.DirectionalLight(0xb7e0ff,.616);rim.position.set(16,19,-30);view.add(rim);
      renderer.toneMappingExposure=1.02;shadow.needsUpdate=true;
      const common=new THREE.MeshStandardMaterial({roughness:.84,metalness:.022,flatShading:false});
      // Reuse the studio's filtered sky for indirect light and glossy surfaces.
      view.environment=envRT.texture;
      const kitGeo={B:new THREE.BoxGeometry(),T:new THREE.CylinderGeometry(.5,.5,1,10),
        C:new THREE.CylinderGeometry(.04,.5,1,9),S:new THREE.DodecahedronGeometry(.5,0),
        H:new THREE.CylinderGeometry(.37,.5,1,18)};
      const prism=new THREE.BufferGeometry();
      const V=[[-.5,0,.5],[.5,0,.5],[0,1,.5],[-.5,0,-.5],[.5,0,-.5],[0,1,-.5]];
      prism.setAttribute("position",new THREE.Float32BufferAttribute([0,1,2,3,5,4,0,2,3,3,2,5,1,4,2,2,4,5,0,3,1,1,3,4].flatMap(i=>V[i]),3));
      prism.computeVertexNormals();kitGeo.R=prism;
      const tmp=new THREE.Object3D(),tint=new THREE.Color();
      const group=(parent=view,x=0,y=0,z=0)=>{const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);return g;};
      // Batch the miniature buildings by shape. One set of shared geometries
      // covers the town, vehicles and animated construction pieces.
      function model(parent=view,x=0,y=0,z=0){
        const root=group(parent,x,y,z),items={};
        const shape=(id,color,x,y,z,w,h,d,ry=0,rz=0,rx=0)=>{
          tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz,"YXZ");tmp.updateMatrix();
          (items[id]??=[]).push([tmp.matrix.clone(),color]);
        };
        const box=(...p)=>shape("B",...p);
        function finish(cast=true){
          for(const [id,parts] of Object.entries(items)){
            const mesh=new THREE.InstancedMesh(kitGeo[id],foliageMats[id]||common,parts.length);
            parts.forEach(([matrix,color],k)=>{
              mesh.setMatrixAt(k,matrix);tint.set(color);
              if(!foliageMats[id])tint.r+=2*(id==="K"||id==="U"?15:id==="V"?16:finishType(color));
              mesh.setColorAt(k,tint);
            });
            mesh.castShadow=cast&&id!=="D";mesh.receiveShadow=id!=="D";root.add(mesh);
          }
          return root;
        }
        return {root,shape,box,finish};
      }
      function discard(g){
        if(!g)return;
        g.traverse(m=>{
          if(m.userData.castAsset){if(m.isSkinnedMesh)m.skeleton.dispose();return;}
          if(m.isInstancedMesh)m.dispose();
          if(m.material&&m.material!==common&&!Object.values(foliageMats).includes(m.material)){
            if(m.userData.ownsMap)m.material.map?.dispose();
            m.material.dispose();if(!Object.values(kitGeo).includes(m.geometry))m.geometry?.dispose();
          }
        });
        g.removeFromParent();
      }
      const lawn=[0x7c934f,0x7e934e,0x9baf68,0x788d42,0x8ea153];
      const roof=[0x383c3f,0x714f3d,0x393e41,0x535559,0x675246,0x32383d];
      const wall=[0xe8d7b9,0xb3765b,0xb6bfc4,0xede4d2,0x7e928c,0x778993,0xd2c091];
      const navy=0x162738,glass=0x254f65,ivory=0xfff4d7,coal=0x25303d,brass=0xf5a52a;
      const lots=Array.from({length:12},(_,i)=>({i,x:[-20,-8,8,20][i%4],z:18*(Math.floor(i/4)-1)}));
      const lotObjects=[],traffic=[],turners=[],haze=[],particles=[],rises=[];
      const rng=seededRand(region.seed);
      const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
      function badge(parent,text,x,y,z,w,h,fill="#193a4b",color="#fff6db",upright=true){
        const [art,ctx]=makeCanvas(384,104);
        ctx.fillStyle=fill;ctx.fillRect(0,0,384,104);ctx.fillStyle=color;ctx.font="bold 65px Arial";
        ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,192,53,354);
        const map=new THREE.CanvasTexture(art);map.colorSpace=THREE.SRGBColorSpace;
        const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,toneMapped:false}));
        mesh.position.set(x,y,z);mesh.userData.ownsMap=true;if(!upright)mesh.rotation.x=-Math.PI/2;parent.add(mesh);
      }
      // A single instanced shader handles lawns, weathered asphalt, siding,
      // glazing and roofs. The integer part of the red channel carries the
      // surface class, extracted in the vertex shader before interpolation.
      const SURF={grass:1,road:2,roof:3,glass:4,wall:5,water:6};
      const cladding=new Set([...wall,0xf8ebcf,0xd2ddda,0xd7a48c,0xf2dfce,0xf9d5a3,0xf5c488,0xf59c86,0x67bcc0,0xf3ecd5,0xb1cecb]);
      const turf=new Set([...lawn,0x779658,0xaf9c6a,0x6a9856,0xbf9a5d,0xb49d5d,0x91ac62,0x578e55,0x597f4b,0x609655,0x7eab64,0xb28858]);
      const shingles=new Set([...roof,0x38424a,0x596777,0x304f5b,0x835246,0xdcd0b4,0x43566a]);
      function finishType(c){
        if(c===0xb28858)return 17;
        if([0xd2c8ab,0xc9c2af,0xd8cfbc,0xb9ad94,0xb1aca2].includes(c))return 18;
        if([0xe1bf65,0xe6e6cf,0xebd288].includes(c))return 19;
        if(c===0xe8d8b4)return 20;
        if(c===0x37576b)return 11; // paired windows
        if(c===0x466373)return 12;
        if(c===0x263b55)return 13; // front door
        if(c===0xd7d2cd)return 14; // garage panels
        if(c===0xffe5af||c===0xffefba||c===0xffde95||c===0xffefbd||c===0xfff2b0)return 7;
        if(c===0xc33c2e||c===0xff6513)return 8;
        if(c===0x516a7e)return 9;
        if(c===0x0068e8||c===0x5487af)return 10;
        if(turf.has(c))return SURF.grass;
        if(c===0x455360||c===0x47545f||c===0x414f5a)return SURF.road;
        if(shingles.has(c))return SURF.roof;
        if(c===glass||c===0x243d50||c===0x3a5559)return SURF.glass;
        if(cladding.has(c))return SURF.wall;
        if(c===0x428686||c===0x36849a)return SURF.water;
        return 0;
      }
      const surfaceMap=(()=>{
        const data=new Uint8Array(512*512*4),r=seededRand(1442);
        for(let i=0;i<data.length;i++)data[i]=Math.floor(r()*256);
        const tex=new THREE.DataTexture(data,512,512,THREE.RGBAFormat);
        tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;
        tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
        return tex;
      })();
      const tide={value:0},sunset={value:0};
      // XZ map position of the isolated generator, plus an active flag.
      const isolatedSite={value:new THREE.Vector3(0,0,0)},lostHall={value:new THREE.Vector3(0,0,0)};
      // The surface sheet is one optional download, shared by every block.
      // Fall back to the procedural materials during loading or offline.
      const hasSurface={value:0},atlas={value:surfaceMap},joinery={value:surfaceMap},hasTrim={value:0};
      let released=false;
      const scenery=file=>root()+"cast/"+file;
      const wetness={value:0},skyLight={value:surfaceMap},skyOK={value:0};
      const pond={value:surfaceMap},mirrorVP={value:new THREE.Matrix4()},mirrorOn={value:0};
      let cinematic=!touchGPU&&canGrade;
      const roads={value:surfaceMap},field={value:surfaceMap},soil={value:surfaceMap},loadedMaps={value:new THREE.Vector3()};
      const groundMaps=[];
      for(const [i,id,slot] of [[0,"asphalt_02",roads],[1,"grass_ground",field],[2,"brown_mud_03",soil]]){
        const tex=new THREE.TextureLoader().load(scenery(id+"_Diffuse.jpg"),t=>{
          if(released){t.dispose();return;}
          t.wrapT=t.wrapS=THREE.RepeatWrapping;
          t.anisotropy=Math.min(touchGPU?4:8,renderer.capabilities.getMaxAnisotropy());
          slot.value=t;loadedMaps.value.setComponent(i,1);needsDistrictFrame=true;
        },undefined,()=>{});
        groundMaps.push(tex);
      }
      // Sun azimuth in this panorama is 609 / 1024. Rotate the dome so the
      // light, shadows, windows and puddles all agree about its direction.
      const horizonGLSL=`
        uniform sampler2D panorama;uniform float skyOK,wetness;
        vec3 dome(vec3 dir){
          vec2 st=vec2(atan(dir.z,dir.x)*.15915494+.1840,asin(clamp(dir.y,-1.,1.))*.31830989+.5);
          vec3 hdr=texture2D(panorama,st).rgb;
          float luma=dot(hdr,vec3(.22,.71,.07));
          return mix(hdr*vec3(1.26,1.29,1.43),vec3(.68,.79,.93)*luma+.04,wetness*.93);
        }`;
      getCast().then(lib=>lib.sky(scenery("kloofendal_48d_partly_cloudy_puresky_hdri.hdr"))).then(t=>{
        if(released){t.dispose();return;}
        t.wrapS=THREE.RepeatWrapping;
        skyLight.value=t;skyOK.value=1;needsDistrictFrame=true;
      }).catch(()=>{ /* Retain the analytic sky on low-memory devices. */ });
      const trimSheet=new THREE.TextureLoader().load(root()+"district-joinery.webp",texture=>{
        if(released){texture.dispose();return;}
        texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        texture.colorSpace=THREE.SRGBColorSpace;joinery.value=texture;hasTrim.value=1;
        needsDistrictFrame=true;
      },undefined,()=>{});
      const sheet=new THREE.TextureLoader().load(root()+"district-surfaces.webp",texture=>{
        if(released){texture.dispose();return;}
        texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        atlas.value=texture;hasSurface.value=1;needsDistrictFrame=true;
      },undefined,()=>{});
      const skyShell=new THREE.Mesh(new THREE.SphereGeometry(370,32,16),new THREE.ShaderMaterial({
        side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{noiseMap:{value:surfaceMap},tide,sunset,panorama:skyLight,skyOK,wetness},
        vertexShader:`varying vec3 ray;
          void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:horizonGLSL+`varying vec3 ray;uniform sampler2D noiseMap;uniform float tide,sunset;
          float pattern(vec2 p){
            float n=0.;float weight=.52;
            for(int i=0;i<5;i++){
              n+=texture2D(noiseMap,p/512.).r*weight;
              p=mat2(1.64,-1.23,1.23,1.64)*p;weight*=.5;
            }
            return n;
          }
          void main(){
            vec3 v=normalize(ray);
            float h=max(0.,v.y),lobe=max(0.,dot(normalize(vec3(-.71,.48,-.33)),v));
            vec2 uv=v.xz/(h+.072)*1.51+vec2(tide*.004,0.);
            float clouds=smoothstep(.433,.688,pattern(uv))*smoothstep(0.,.18,h);
            vec3 c=mix(vec3(1.19,1.12,1.01),vec3(.101,.342,.765),smoothstep(0.,.68,h));
            c=mix(c,vec3(1.2,1.27,1.35),clouds*.74);
            c+=vec3(1.,.76,.43)*(pow(lobe,7.)*.83+pow(lobe,390.)*3.);
            if(skyOK>.5)c=dome(normalize(vec3(v.x,max(.009,v.y)*1.46,v.z)))*1.26;
            vec3 twilight=mix(vec3(.26,.105,.079),vec3(.012,.035,.115),smoothstep(0.,.31,h));
            c=mix(c,twilight*(.49+min(c,vec3(1.))*.67),sunset);
            float mountain=pattern(vec2(7.*v.x,9.*v.z))*.119;
            c=mix(c,vec3(.192,.264,.321)*(1.-.89*sunset),1.-smoothstep(mountain-.009,mountain+.003,v.y));
            gl_FragColor=vec4(c,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      }));
      skyShell.renderOrder=8;view.add(skyShell);
      const ambient=view.children.find(o=>o.isHemisphereLight);
      const districtFinishes=new Set();
      function lighting(dark){
        for(const mat of districtFinishes)mat.envMapIntensity=dark?.067:mat.userData.crawler?.26:.48;
        sunset.value=dark?1:0;
        const rain=wetness.value;
        key.intensity=dark?.47:3.37-1.85*rain;rim.intensity=dark?.32:.39;
        common.envMapIntensity=dark?.076:.35;view.environmentIntensity=common.envMapIntensity;
        ambient.intensity=dark?.34:1.06+.32*rain;
        ambient.color.set(dark?0x799cd7:rain?0xc0d5f3:0xc3daff);
        ambient.groundColor.set(dark?0x516286:0xe0c6a2);
        key.color.set(dark?0x829cca:india?0xffd39b:china?0xffe8c9:0xffe0ae);
        rim.color.set(dark?0x498bd2:0xb7e0ff);
        view.fog.color.set(dark?0x25385c:rain?0x91a1af:0xb3cfe6);
        view.fog.density=rain?.0083:.0034;
        sky.set(dark?0x101e3b:india?0xffe8bf:china?0xd9e7ec:0xd1eafa);
        renderer.toneMappingExposure=dark?1.35:1.02;
        for(const m of Object.values(foliageMats))if(m.emissive)m.emissiveIntensity=dark?.082:.661;
      }
      common.onBeforeCompile=shader=>{
        shader.uniforms.isolatedSite=isolatedSite;shader.uniforms.lostHall=lostHall;
        shader.uniforms.districtAtlas=atlas;shader.uniforms.hasSurface=hasSurface;
        shader.uniforms.joinery=joinery;shader.uniforms.hasTrim=hasTrim;
        Object.assign(shader.uniforms,{skyOK,panorama:skyLight,wetness,roads,field,soil,loadedMaps,pond,mirrorVP,mirrorOn});
        shader.uniforms.districtNoise={value:surfaceMap};shader.uniforms.tide=tide;shader.uniforms.sunset=sunset;
        const vary="varying vec3 townP; varying vec3 townN; varying float townType; varying vec2 houseUV;\n";
        shader.vertexShader=vary+shader.vertexShader.replace("#include <color_vertex>",`
          #include <color_vertex>
          townType=floor(instanceColor.r*.5+.001);
          houseUV=uv;
          vColor.r-=townType*2.;
          townP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          townN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
        `);
        shader.fragmentShader=vary+horizonGLSL+`
          uniform sampler2D roads,field,soil;
          uniform sampler2D pond;uniform mat4 mirrorVP;uniform float mirrorOn;
          uniform vec3 loadedMaps;
          uniform sampler2D districtNoise,districtAtlas,joinery;
          uniform float hasSurface,hasTrim;
          vec3 districtSample(vec2 cell,vec2 uv){
            vec2 repeatUV=fract(uv);
            vec2 pos=.5*cell+.008+repeatUV*.484;
            return textureGrad(districtAtlas,pos,dFdx(uv)*.484,dFdy(uv)*.484).rgb;
          }
          uniform float tide,sunset;
          uniform vec3 isolatedSite,lostHall;
          float grit(vec2 v){return texture2D(districtNoise,v/512.).r-.5;}
        `+shader.fragmentShader.replace("#include <color_fragment>",`
          #include <color_fragment>
          vec3 p=townP,n=abs(normalize(townN));
          vec2 xy=p.xz+vec2(p.y*.51,p.y*.32);
          vec2 facade=vec2(n.z>n.x?p.x:p.z,p.y);
          if(n.y<.46)xy=facade;
          float fine=grit(xy*11.7);
          float mottled=grit(xy*1.48)*.5+grit(xy*.296)*.69+grit(xy*4.41)*.35;
          vec3 albedo=diffuseColor.rgb;vec3 townGlow=vec3(0.);
          albedo*=1.+fine*.155+mottled*.088;
          if(townType>10.5&&townType<14.5&&hasTrim>.5){
            bool windowPane=townType<12.5;
            vec2 cell=vec2(mod(floor(townType+.5)-11.,2.),windowPane?1.:0.);
            vec3 surface=texture2D(joinery,cell*.5+houseUV*.492+.004).rgb;
            float inside=step(.045,min(min(houseUV.x,1.-houseUV.x),min(houseUV.y,1.-houseUV.y)));
            float glassArea=inside*(windowPane?1.:townType<13.5?step(.7,houseUV.y):0.);
            float keyLight=smoothstep(.13,.6,surface.r-surface.b)*glassArea;
            vec3 reflection=reflect(normalize(p-cameraPosition),normalize(townN));
            float canopy=grit(reflection.xz*11.)+.42*grit(reflection.xz*44.);
            float cloud=smoothstep(-.09,.34,reflection.y+.33*canopy);
            float fresnel=pow(1.-abs(dot(normalize(cameraPosition-p),normalize(townN))),3.);
            vec3 reflections=mix(vec3(.017,.027,.028),vec3(.067,.144,.221),cloud);
            if(skyOK>.5&&reflection.y>.025)reflections=mix(reflections,min(dome(reflection)*.42,vec3(.52)),cloud*.78);
            townGlow=mix(reflections*(.495+.9*fresnel),surface*vec3(1.97,1.33,.63),sunset)*glassArea;
            townGlow+=surface*(mix(.29,.022,sunset)+keyLight*sunset*2.3);
            albedo=surface*mix(.93,.48,glassArea);
          }
          if(townType>.5&&townType<1.5){
            float mow=sin((p.x+p.z*.095)*3.242);
            float moss=grit(xy*.43)+grit(xy*2.57)*.6;
            albedo*=vec3(.648,.604,.496)*(.89+fine*.68+mottled*.49+mow*.054);
            albedo+=vec3(.067,.031,.005)*moss;
            vec3 lawnTile=districtSample(vec2(0.),p.xz*.63);
            albedo*=mix(vec3(1.),clamp(vec3(dot(lawnTile,vec3(.8,1.64,.34))),.39,1.59),hasSurface*.45);
            vec3 grass=texture2D(field,p.xz*.208).rgb;
            albedo*=mix(vec3(1.),clamp(grass*vec3(3.16,2.97,3.47),vec3(.39),vec3(1.62)),loadedMaps.y);
          }else if(townType>1.5&&townType<2.5){
            vec2 lane=abs(mod(p.xz+vec2(14.,0.),vec2(28.,18.))-vec2(14.,9.));
            float dist=min(lane.x,lane.y);
            float streak=smoothstep(.012,.247,abs(abs(dist-.86)-.476));
            vec3 aggregate=texture2D(roads,p.xz*.213).rgb;
            float edges=smoothstep(1.39,1.8,dist);
            albedo=vec3(.088,.091,.094)*(.78+.25*streak+fine*.13+mottled*.15);
            albedo*=mix(vec3(1.),clamp(aggregate*3.44,vec3(.36),vec3(1.88)),loadedMaps.x);
            albedo+=vec3(.039,.03,.018)*edges*(.67+mottled);
            float crack=abs(fract((p.x+p.z)*.145+.012*grit(xy*1.74)+.027*grit(xy*.51))-.5);
            albedo*=.56+.44*smoothstep(.0,.003+fwidth(crack),crack);
          }else if(townType>2.5&&townType<3.5){
            float row=p.y*7.62;
            vec2 tile=vec2((n.z>n.x?p.x:p.z)*2.98+floor(row)*.516,row);
            float pattern=smoothstep(.02,.11,fract(row))*.23+smoothstep(.0,.06,fract(tile.x))*.12;
            float wear=grit(floor(tile))*.31+fine*.29+mottled*.16;
            albedo*=.53+pattern+wear;
            albedo=mix(albedo,vec3(dot(albedo,vec3(.25,.65,.10))),.36);
            vec2 course=vec2(n.z>n.x?p.x:p.z,p.y*1.75);
            if(n.y>.99)course=p.xz;
            albedo*=mix(vec3(1.),districtSample(vec2(0.,1.),course*vec2(.31,.429))*2.87,hasSurface);
          }else if(townType>3.5&&townType<4.5){
            vec3 beam=reflect(normalize(p-cameraPosition),normalize(townN));
            float sky=smoothstep(-.12,.31,beam.y);
            float branches=smoothstep(-.21,.31,grit(beam.xz*21.)+.23*grit(beam.xz*58.));
            float blinds=.68+.32*smoothstep(.03,.24,fract(p.y*15.));
            albedo=vec3(.015,.027,.032)*blinds;
            townGlow=(1.-sunset)*mix(vec3(.043,.078,.083)*branches,vec3(.15,.261,.357),sky)*.69;
          }else if(townType>4.5&&townType<5.5){
            float grooves=fract(facade.y*5.83);
            albedo*=.72+.245*smoothstep(.005,.16,grooves)+fine*.045;
            albedo=mix(albedo,vec3(dot(albedo,vec3(.245,.68,.075))),.38);
            if(diffuseColor.r>diffuseColor.g*1.42){
              vec3 brick=districtSample(vec2(1.,0.),facade*vec2(.64,.638));
              albedo=mix(albedo,brick*brick*vec3(.97,.86,.81),hasSurface*.82);
            }
            albedo*=.72+.28*smoothstep(.2,1.26,p.y);
          }else if(townType>5.5&&townType<6.5){
            float waves=grit(p.xz*vec2(1.86,7.88)+tide*.33)+grit(p.xz*vec2(.64,3.03)-tide*.19);
            albedo=vec3(.023,.095,.109)+vec3(.032,.075,.094)*waves+vec3(.08,.071,.046)*smoothstep(.59,.73,waves);
          }
          if(abs(townType-17.)<.25){
            vec3 dirt=texture2D(soil,p.xz*.163).rgb;
            albedo=mix(albedo,dirt*dirt*vec3(1.02,.88,.73),loadedMaps.z*.91);
            albedo*=.87+.38*mottled;
          }else if(abs(townType-18.)<.25){
            float joint=min(abs(fract(p.x*.78)-.5),abs(fract(p.z*.78)-.5));
            albedo*=.74+.22*fine+.18*mottled-.31*(1.-smoothstep(.002,.009+fwidth(joint),joint));
          }else if(abs(townType-19.)<.25){
            albedo*=.54+.35*smoothstep(-.1,.089,mottled+fine*.9)+.19*fine;
          }else if(abs(townType-20.)<.25){
            float picket=facade.x*5.23;
            float grain=grit(facade*vec2(49.,1.8))*.19+grit(vec2(floor(picket),3.))*.27;
            albedo*=vec3(.78,.73,.71)*(.64+grain+.21*smoothstep(.1,.71,p.y))*(.56+.44*smoothstep(0.,.058,fract(picket)));
          }
          // Automotive glass reflects the sky even when the houses are lit.
          if(abs(townType-16.)<.2){
            vec3 face=normalize(townN),eye=normalize(p-cameraPosition);
            vec3 ray=reflect(eye,face);
            float edge=pow(1.-min(1.,abs(dot(face,eye))),3.);
            float copse=.24*grit(ray.xz*15.)+.13*grit(ray.xz*49.);
            float sky=smoothstep(.27,.83,ray.y+copse);
            vec3 tint=mix(vec3(.018,.03,.034),vec3(.143,.217,.275),sky);
            townGlow=tint*(.48+edge*.92)*(1.-sunset*.91);
            albedo=vec3(.009,.019,.024);
          }
          if(sunset>.5){
            if(abs(townType-4.)<.2){
              float room=grit(floor(facade*vec2(.63,.387)));
              townGlow=mix(vec3(.022,.047,.085),vec3(1.74,.827,.287),smoothstep(-.132,.25,room));
              townGlow*=.91+.076*sin(facade.x*27.);
            }
            if(abs(townType-7.)<.2)townGlow=vec3(4.3,2.29,.73);
            if(abs(townType-8.)<.2)townGlow=vec3(3.4,.044,.008);
            if(abs(townType-9.)<.2)townGlow=vec3(.62,.442,.23)*smoothstep(.11,.35,grit(floor(facade)));
            if(abs(townType-10.)<.2)townGlow=vec3(.046,.53,2.35);
            if(p.y<2.56&&abs(p.x)<85.&&abs(p.z)<80.&&p.x> -65.){
              vec2 lights=mod(p.xz-vec2(2.09,7.45)+vec2(14.,9.),vec2(28.,18.))-vec2(14.,9.);
              float dist=dot(lights,lights);
              float receiver=max(0.,townN.y*.67+.33)*(1.-smoothstep(.65,2.56,p.y));
              townGlow+=albedo*vec3(3.75,1.76,.724)*exp(-dist*.121)*receiver;
              vec2 porch=mod(p.xz-vec2(6.4,2.99)+vec2(7.,9.),vec2(14.,18.))-vec2(7.,9.);
              townGlow+=albedo*vec3(1.31,.564,.189)*exp(-dot(porch,porch)*.296)*receiver;
            }
            if(p.x< -65.&&p.x> -164.&&abs(p.z)<37.){
              float lane=abs(p.x+115.);
              vec2 court=vec2(mod(p.x+119.,8.)-4.,p.z-26.);
              vec2 yard=vec2(lane-35.,mod(p.z+5.,10.)-5.);
              float beam=exp(-dot(court,court)*.11)+exp(-dot(yard,yard)*.146);
              townGlow+=vec3(2.84,1.66,.84)*albedo*beam*(1.-smoothstep(0.,4.8,p.y));
              if(p.y>6.8&&p.y<10.)townGlow+=vec3(.05,.12,.18)*albedo;
            }
          }
          bool roadway=abs(townType-2.)<.25||abs(townType-19.)<.25;
          if(wetness>.0&&p.y<.32&&n.y>.95&&(roadway||abs(townType-18.)<.25||abs(townType-17.)<.25)){
            vec3 eye=normalize(cameraPosition-p);
            float ang=pow(max(0.,1.-eye.y),3.);
            float pool=smoothstep(-.31,.14,mottled+.12*fine);
            float fresnel=(.071+.68*ang)*wetness*(.19+.81*pool)*(roadway?1.:.56);
            vec2 ripple=texture2D(districtNoise,p.xz*.054+vec2(tide*.003,0.)).rg-.5;
            vec3 refl=vec3(.32,.38,.47);
            if(skyOK>.5)refl=min(vec3(1.4),dome(reflect(-eye,vec3(0.,1.,0.))));
            refl*=1.-.88*sunset;
            if(mirrorOn>.5){
              vec4 uv=mirrorVP*vec4(p.x,.05,p.z,1.);
              vec2 st=uv.xy/uv.w*.5+.5;
              vec2 pix=ripple*(.0025+.012*(1.-pool));
              vec3 world=texture2D(pond,clamp(st+pix,.002,.998)).rgb;
              refl=mix(refl,min(world,vec3(3.)),smoothstep(.0,.045,min(min(st.x,1.-st.x),min(st.y,1.-st.y))));
            }
            albedo*=1.-wetness*(.23+.23*pool);
            townGlow+=refl*fresnel;
          }
          if(isolatedSite.z>.5){
            vec2 site=abs(p.xz-isolatedSite.xy),hall=abs(p.xz-lostHall.xy);
            bool isolated=site.x<5.91&&site.y<6.64;
            if(isolated||(lostHall.z>.5&&hall.x<5.91&&hall.y<6.64)){
              albedo=mix(albedo,vec3(dot(albedo,vec3(.21,.72,.07))),.72)*.4;
              townGlow=vec3(0.);
              if(isolated&&min(5.91-site.x,6.64-site.y)<.169)townGlow=vec3(.84,.099,.021);
            }
          }
          diffuseColor.rgb=max(albedo,vec3(.002));
        `).replace("#include <roughnessmap_fragment>",`
          #include <roughnessmap_fragment>
          if(abs(townType-4.)<.25||(townType>10.5&&townType<16.5))roughnessFactor=.21;
          if(abs(townType-3.)<.25)roughnessFactor=.77;
          if(abs(townType-6.)<.25)roughnessFactor=.25;
          if(abs(townType-15.)<.25)roughnessFactor=.29;
          if(roadway)roughnessFactor=mix(.79,.28,wetness);
        `).replace("#include <aomap_fragment>",`
          #include <aomap_fragment>
          float bounce=.595+.405*smoothstep(.04,2.25,townP.y);
          reflectedLight.indirectDiffuse*=bounce;
          reflectedLight.indirectSpecular*=bounce;
        `).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=townGlow;");
      };
      // Each crown is a group of individually tilted, irregular sprays of
      // leaves. Local lighting is painted into the foliage atlas so the
      // canopy reads as rounded even when seen from a steep viewing angle.
      function leafSpray(index){
        const [art,ctx]=makeCanvas(256,256),r=seededRand(4193+index*82);
        const hue=[115,81,94][index],twig=(a,b,c,d,w)=>{
          ctx.strokeStyle="#4c412b";ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();
        };
        for(let j=0;j<66;j++){
          const angle=r()*6.28,d=Math.sqrt(r())*87;
          const x=128+Math.cos(angle)*d,y=121+Math.sin(angle)*d*(index===0?1:.89);
          twig(127,195,x,y,1.31);
          const v=52-y*.152+r()*14;
          for(let i=0;i<116;i++){
            const a=r()*6.28,u=r()**.68*(16+r()*23);
            const dx=Math.cos(a)*u,dy=Math.sin(a)*u;
            const light=Math.min(75,Math.max(12,v+13*r()-dy*.566-9*(u/34)));
            ctx.fillStyle="hsl("+(hue-7+r()*16)+","+(26+r()*26)+"%,"+light+"%)";
            ctx.beginPath();ctx.ellipse(x+dx,y+dy,1.37+r()*2.42,1.17+r()*1.926,a,0,6.29);ctx.fill();
          }
        }
        const tex=new THREE.CanvasTexture(art);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
        return tex;
      }
      const foliageMats={};
      // Bake leaf fans from scanned sprigs once. Separate alpha prevents
      // the atlas padding from showing through the edge of each leaf.
      async function leafFans(fir){
        const loader=new THREE.ImageLoader(),id=fir?"fir_tree_01_twig":"tree_small_02_leaves";
        const [diff,alpha]=await Promise.all(["diff","alpha"].map(s=>loader.loadAsync(scenery(id+"_"+s+".jpg"))));
        if(released)return;
        const cut=document.createElement("canvas");cut.width=cut.height=1024;
        const c=cut.getContext("2d",{willReadFrequently:true});
        c.drawImage(alpha,0,0);const mask=c.getImageData(0,0,1024,1024).data;
        c.drawImage(diff,0,0);const rgba=c.getImageData(0,0,1024,1024);
        for(let k=0;k<mask.length;k+=4)rgba.data[k+3]=mask[k];
        c.putImageData(rgba,0,0);
        for(const index of fir?[3]:[0,1,2]){
          const [tile,g]=makeCanvas(512,512),r=seededRand(8093+index*7);
          const branch=(x,y,angle,length,n)=>{
            const tx=x+Math.sin(angle)*length,ty=y-Math.cos(angle)*length;
            g.strokeStyle=n>1?"#524533":"#6f6646";g.lineWidth=n*1.62;g.lineCap="round";
            g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke();
            if(n>1){
              for(let i=0;i<5;i++){
                const t=.31+i*.165;
                branch(x+(tx-x)*t,y+(ty-y)*t,angle+(i%2?1:-1)*(.36+.82*r())*(1.22-.55*t),length*(.46+.21*r()),n-1);
              }
            }else{
              const pieces=fir?4:6;
              for(let i=0;i<pieces;i++){
                const t=.29+.77*i/pieces;
                g.save();g.translate(x+(tx-x)*t,y+(ty-y)*t);g.rotate(angle+(i%2?1:-1)*(.04+r()*.97));
                const h=(fir?55:33)*(1+r()*.68);
                if(fir)g.drawImage(cut,291,390,376,414,-.46*h,-h,.92*h,h);
                else g.drawImage(cut,560,28,311,606,-.26*h,-h,.52*h,h);
                g.restore();
              }
            }
          };
          for(let j=0;j<3;j++)branch(254,455,(j-1)*.5,176+29*r(),3);
          g.globalCompositeOperation="source-atop";
          const tint=g.createLinearGradient(0,28,0,470);
          tint.addColorStop(0,index===1?"#d0b84050":"#c3da8129");tint.addColorStop(.58,"#24331b09");tint.addColorStop(1,"#142421ae");
          g.fillStyle=tint;g.fillRect(0,0,512,512);
          const tex=new THREE.CanvasTexture(tile);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
          const mat=foliageMats["L"+index];
          mat.map.dispose();mat.map=mat.emissiveMap=tex;mat.needsUpdate=true;
        }
        shadow.needsUpdate=needsDistrictFrame=true;
      }
      for(const i of [0,1,2,3]){
        const map=leafSpray(i%3),mat=new THREE.MeshLambertMaterial({
          map,side:THREE.DoubleSide,alphaTest:.29,alphaToCoverage:true,emissiveMap:map,emissive:0x848678});
        mat.onBeforeCompile=shader=>{
          shader.uniforms.windTime=tide;
          shader.vertexShader="uniform float windTime;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
            #include <begin_vertex>
            vec3 treePos=instanceMatrix[3].xyz;
            transformed.x+=.014*uv.y*uv.y*sin(treePos.z*1.7+treePos.x*.39+windTime*1.97);
          `).replace("#include <defaultnormal_vertex>",`
            #include <defaultnormal_vertex>
            transformedNormal=normalize(transformedNormal*.326+mat3(viewMatrix)*vec3(0.,.8,0.));
          `);
          shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_begin>",`
            #include <normal_fragment_begin>
            normal*=faceDirection;
          `);
        };
        foliageMats["L"+i]=mat;
        const leaf=kitGeo["L"+i]=new THREE.PlaneGeometry(1,1,3,3);
        const pos=leaf.attributes.position;
        for(let j=0;j<pos.count;j++)pos.setZ(j,-.06+.47*pos.getX(j)**2+.33*pos.getY(j)**2);
        leaf.computeVertexNormals();
      }
      for(const fir of [false,true])leafFans(fir).catch(()=>{ /* Keep the generated foliage. */ });
      const [shadeCanvas,shadeCtx]=makeCanvas(128,128);
      const shade=shadeCtx.createRadialGradient(64,64,0,64,64,63);
      for(const [i,w] of [[0,.67],[.4,.39],[.72,.14],[1,0]])shade.addColorStop(i,"rgba(9,12,6,"+w+")");
      shadeCtx.fillStyle=shade;shadeCtx.fillRect(0,0,128,128);
      kitGeo.D=new THREE.PlaneGeometry(1,1);kitGeo.D.rotateX(-Math.PI*.5);
      const shadeMap=new THREE.CanvasTexture(shadeCanvas);
      foliageMats.D=new THREE.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});
      function tree(m,x,z,h,rand){
        const species=Math.floor(rand()*3),height=h*(1.025+rand()*.429);
        const a=rand()*6.28,w=(species?.668:.523)*height;
        const tone=rand(),cast=tone>.929?0xffb86c:tone>.71?0xffebb1:0xd3deca;
        const fir=species===0&&tone<.63&&height>3.15;
        m.shape("D",0xffffff,x,.242,z,w*1.52,1,w*1.73);
        const far=Math.abs(x)>54||Math.abs(z)>43;
        m.shape("C",0x55483a,x,height*.456,z,height*.044,height*.92,height*.049);
        if(!far){
          m.shape("H",0x524333,x,height*.156,z,height*.045,height*.32,height*.045);
          for(let k=0;k<4;k++){
            const az=a+1.57*k;
            m.shape("C",0x534334,x+.014*height*Math.cos(az),height*.056+.072,z+.014*height*Math.sin(az),height*.03,height*.143,height*.027,-az,.29);
          }
        }
        const count=far?10:compactGPU?19:28;
        for(let j=0;j<count;j++){
          const ang=a+2.4*j,u=j/count,dist=w*(.241+rand()*.221)*(fir?1.05-u:.98-.64*u);
          const dx=Math.cos(ang)*dist,dz=Math.sin(ang)*dist;
          const len=w*(.44+rand()*.241)*(far?1.32:1)*(fir?1.24-.72*u:1);
          const color=new THREE.Color(fir?0xafd2bf:cast).multiplyScalar(.68+.47*u+.32*rand()).getHex();
          const cy=height*((fir?.273+.709*u:.458+.463*u)+rand()*.089);
          if(!far&&j%2===0){
            const rise=height*(fir?.031:.146+.09*u);
            m.shape("C",0x493c2d,x+dx*.5,cy-rise*.5,z+dz*.5,.069,Math.hypot(dist,rise),.064,-ang,-Math.atan2(dist,rise));
          }
          m.shape("L"+(fir?3:species),color,x+dx,cy,z+dz,len,len*(fir?1.43:1.11),len,Math.PI*.5-ang+Math.sin(j*81)*.81,rand()*1.3-.65,fir?1.37+rand()*.61:-.36+rand()*1.62);
        }
      }
      function shrubs(m,x,z,w,rand){
        const n=Math.max(3,Math.floor(w*2.45));
        for(let j=0;j<n;j++){
          const d=.69+rand()*.426;
          for(let k=0;k<2;k++)m.shape("L1",0x77845c,x+w*j/n,.518,z+rand()*.2,d,d,1,rand()*3,0,k?1.22:.13);
        }
      }
      function serviceLines(m){
        const t=m.shape,b=m.box, r=seededRand(4444);
        for(const z of [-10.976,25.105]){
          for(let k=-4;k<=2;k++){
            const x=14*k+2.188,h=5.914;
            t("H",0x604836,x,h*.5,z,.123,h,.129);
            for(const y of [h-.24,h-.91]){
              b(0x5b5144,x,y,z,.102,.146,1.256);
              for(const sign of [-1,1])t("T",0x474940,x,y+.146,z+sign*.517,.126,.193,.126);
            }
            if(k===2)continue;
            for(const [level,offset] of [[5.883,-.52],[5.883,.52],[5.21,0]]){
              let last=level;
              for(let j=1;j<=9;j++){
                const y=level-Math.sin(Math.PI*j/9)*.581;
                b(0x2c2b29,x+(j-.5)*14/9,(y+last)*.5,z+offset,1.589,.026,.026,0,Math.atan2(y-last,14/9));last=y;
              }
            }
          }
        }
        for(let i=0;i<4;i++){
          const x=i%2?28:-28,z=i<2?9:-9;
          b(0x1f754d,x-2.225,2.425,z+2.041,1.614,.376,.092);
          b(0x788278,x-2.225,1.316,z+2.041,.067,2.479,.067);
          badge(view,region.streets[i<2?1:0].split(" ")[0].toUpperCase(),x-2.225,2.425,z+2.104,1.544,.328,"#235d48");
        }
        for(let j=0;j<12;j++)shrubs(m,-23+r()*16,-34+r()*4,2.68,r);
        for(let j=0;j<75;j++){
          const x=r()*144-72,z=-65-r()*22;
          if(Math.abs(x-42)>9)tree(m,x,z,3.98+r()*5.81,r);
        }
      }
      // Depth-aware contact shadows in screen space, with a filmic shoulder
      // to hold the bright roof edges and the shaded side of each street.
      const grade=canGrade&&!touchGPU?new THREE.WebGLRenderTarget(1,1,{
        type:THREE.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples),
        depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)
      }):null;
      const board=new THREE.Scene(),filter=new THREE.ShaderMaterial({
        uniforms:{image9:{value:grade?.texture},depth9:{value:grade?.depthTexture},px:{value:new THREE.Vector2()},sense:{value:1},evening:sunset,viewOffset:{value:0},wetness,detail:{value:1},sunUV:{value:new THREE.Vector3()}},
        depthTest:false,depthWrite:false,
        vertexShader:"varying vec2 uv9;void main(){uv9=uv; gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader:`
          varying vec2 uv9;
          uniform sampler2D image9,depth9;uniform vec2 px;uniform float sense,evening,viewOffset,wetness,detail;uniform vec3 sunUV;
          float distanceAt(vec2 p){return .45/(1.-texture2D(depth9,p).r*(1.-.45/480.));}
          vec3 sample9(vec2 p){return texture2D(image9,p).rgb;}
          void main(){
            vec3 c=sample9(uv9);
            float z=distanceAt(uv9),occlusion=0.;vec3 halo=vec3(0.);
            vec2 dir=vec2(.96,.28);
            float radius=clamp(85./z,.42,1.72);
            for(int j=0;j<9;j++){
              vec2 d=dir*px*(1.24+float(j)*1.275)*radius;
              if(evening>.5)halo+=max(sample9(uv9+d)-vec3(.421),vec3(0.));
              float a=z-distanceAt(uv9+d),b=z-distanceAt(uv9-d);
              float strength=smoothstep(.027,.46,max(0.,a+b));
              occlusion+=strength*(1.-smoothstep(1.,5.4,max(abs(a),abs(b))));
              dir=mat2(-.737,.676,-.676,-.737)*dir;
            }
            vec3 local=(sample9(uv9+vec2(px.x,0.))+sample9(uv9-vec2(px.x,0.))+
              sample9(uv9+vec2(0.,px.y))+sample9(uv9-vec2(0.,px.y)))*.25;
            // Limit sharpening on hard edges, but recover fine material grain.
            c+=clamp(c-local,-.04*c,.064*c)*detail*.76;
            c*=1.-min(.43,occlusion*.075);
            float aerial=max(0.,z-viewOffset);
            float haze=smoothstep(33.,186.,aerial);
            vec2 toSun=sunUV.xy-uv9;
            if(sunUV.z>0.&&evening<.5&&wetness<.5){
              float fall=exp(-dot(toSun,toSun)*3.2),beams=0.;
              if(fall>.01&&detail>.5){
                for(int i=0;i<10;i++){
                  vec2 at=uv9+toSun*(.029*float(i)+.012);
                  beams+=step(290.,distanceAt(clamp(at,.002,.998)));
                }
              }
              c+=vec3(1.,.76,.43)*fall*sunUV.z*(.018*beams+.035);
            }
            vec2 p=uv9-.5;
            c*=sense*(1.-dot(p,p)*.453);
            c+=evening*halo*.046;
            c+=(1.-evening)*vec3(.26,.194,.11)*pow(max(0.,uv9.y-.49),2.)*.55;
            c=max(c,vec3(0.));
            c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
            float y=dot(c,vec3(.252,.682,.066));
            c=mix(vec3(y),c,.882-haze*.212);
            c=mix(c,mix(vec3(.453,.514,.579),vec3(.036,.054,.113),evening),haze*.475);
            c=clamp((c-.21)*1.025+.21,0.,1.);
            c+=vec3(.003,.007,.013)*(1.-y)+vec3(.021,.005,-.018)*y;
            gl_FragColor=vec4(c,1.);
            #include <colorspace_fragment>
          }
        `
      });
      const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),filter);board.add(quad);
      // Render the district from below the pavement into a small linear-light
      // target. Oblique projection clips the terrain without duplicating meshes.
      const reflected=new THREE.PerspectiveCamera(),clip=new THREE.Plane(),edge=new THREE.Vector4();
      const waterTarget=grade?new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType}):null;
      const lineOfSight=new THREE.Vector3(),waterDir=new THREE.Vector3();
      function roadReflections(){
        mirrorOn.value=0;pond.value=surfaceMap;
        if(!waterTarget||!wetness.value||!cinematic||cam.position.y>21||film)return;
        const res=Math.min(.52,920/canvas.width);
        waterTarget.setSize(Math.max(1,Math.floor(canvas.width*res)),Math.max(1,Math.floor(canvas.height*res)));
        reflected.copy(cam,false);
        reflected.position.y=.10-cam.position.y;
        cam.getWorldDirection(waterDir);waterDir.y*=-1;
        reflected.up.set(0,-1,0);reflected.lookAt(waterDir.add(reflected.position));reflected.updateMatrixWorld();
        const proj=reflected.projectionMatrix,el=proj.elements;
        clip.setComponents(0,1,0,-.078).applyMatrix4(reflected.matrixWorldInverse);
        edge.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
        const corner=new THREE.Vector4(Math.sign(edge.x),Math.sign(edge.y),1,1).applyMatrix4(reflected.projectionMatrixInverse);
        edge.multiplyScalar(2/edge.dot(corner));
        el[2]=edge.x;el[6]=edge.y;el[10]=edge.z+1;el[14]=edge.w;
        reflected.projectionMatrixInverse.copy(proj).invert();
        mirrorVP.value.multiplyMatrices(proj,reflected.matrixWorldInverse);
        skyShell.position.copy(reflected.position);
        renderer.setRenderTarget(waterTarget);renderer.render(view,reflected);
        pond.value=waterTarget.texture;mirrorOn.value=1;
      }
      function drawDistrict(){
        if(!film){
          const high=THREE.MathUtils.smoothstep(cam.position.y,8,44);
          view.fog.density=(wetness.value?.0071:.0028)*(1-.91*high);
        }
        roadReflections();
        skyShell.position.copy(cam.position);skyShell.visible=!film;
        const sun=filter.uniforms.sunUV.value;
        sun.copy(key.position).normalize();
        const face=sun.dot(cam.getWorldDirection(lineOfSight));
        sun.multiplyScalar(250).add(cam.position).project(cam);
        sun.set(sun.x*.5+.5,sun.y*.5+.5,film?0:THREE.MathUtils.smoothstep(face,.48,.93));
        filter.uniforms.detail.value=cinematic?1:0;
        filter.uniforms.sense.value=game.night&&!film?1.27:1.;
        if(!grade){renderer.render(view,cam);return;}
        const w=canvas.width,h=canvas.height;
        if(grade.width!==w||grade.height!==h){
          grade.setSize(w,h);filter.uniforms.px.value.set(1/w,1/h);
        }
        renderer.setRenderTarget(grade);renderer.render(view,cam);renderer.setRenderTarget(null);
        renderer.render(board,frameCamera);
      }
      // Sweep bevelled transverse sections into a hood, cabin and trunk.
      // The topology is shared by all parked cars and moving traffic.
      function coachwork(rows){
        const xyz=[],indices=[];
        for(const [z,w,lo,hi,top] of rows){
          const h=hi-lo;
          for(const [x,y] of [[-.82,0],[.82,0],[.965,.081],[1,.28],[1,.56],[.978,.78],[top,.94],[top*.72,.99],[0,1],[-top*.72,.99],[-top,.94],[-.978,.78],[-1,.56],[-1,.28],[-.965,.081]])xyz.push(x*w,lo+h*y,z);
        }
        const end=(rows.length-1)*15;
        for(let i=0;i<15;i++){
          const j=(i+1)%15;
          for(let ring=0;ring<end;ring+=15)indices.push(ring+i,ring+j,ring+j+15,ring+i,ring+j+15,ring+i+15);
          if(i>0&&i<14)indices.push(0,j,i,end,end+i,end+j);
        }
        const geo=new THREE.BufferGeometry();
        geo.setAttribute("position",new THREE.Float32BufferAttribute(xyz,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
      }
      kitGeo.K=coachwork([[-2.024,.49,.26,.644,.77],[-1.981,.717,.216,.701,.74],[-1.856,.819,.2,.744,.82],[-1.389,.85,.194,.841,.821],
        [-.991,.849,.191,.872,.834],[.158,.858,.186,.902,.79],[.966,.86,.193,.932,.74],[1.565,.849,.203,.944,.821],
        [1.852,.795,.199,.927,.778],[1.936,.677,.235,.883,.84],[1.964,.51,.265,.799,.84]]);
      kitGeo.V=coachwork([[-1.104,.672,.798,.84,.89],[-.902,.734,.799,.962,.91],[-.423,.713,.795,1.297,.866],
        [-.23,.704,.799,1.372,.844],[.28,.705,.825,1.411,.85],[.631,.719,.873,1.384,.846],
        [.77,.721,.875,1.326,.82],[1.44,.681,.875,.917,.88]]);
      kitGeo.U=coachwork([[-.47,.551,1.26,1.304,.85],[-.297,.615,1.315,1.389,.922],[.04,.634,1.363,1.431,.9],
        [.46,.636,1.35,1.427,.891],[.69,.61,1.317,1.399,.885],[.846,.552,1.259,1.31,.88]]);
      kitGeo.W=new THREE.CylinderGeometry(.5,.5,1,24);
      function sedan(m,x,z,color,scale=1,base=0){
        const part=(id,c,u,y,v,w,h,d,r=0,a=0)=>m.shape(id,c,x+u*scale,base+y*scale,z+v*scale,w*scale,h*scale,d*scale,0,r,a);
        const b=(...args)=>part("B",...args);
        const carbon=0x151c24,chrome=0xa9b0b4;
        part("D",0xffffff,0,.018,0,2.84,1,5.23);
        part("K",color,0,0,0,1,1,1);
        part("V",0x182b37,0,0,0,1,1,1);
        part("U",color,0,0,0,1,1,1);
        b(carbon,0,.424,-2.017,.918,.244,.052);
        b(carbon,0,.33,1.948,1.251,.11,.035);
        b(carbon,0,.572,1.965,.587,.179,.027);
        b(0xe9e6d7,0,.572,1.985,.415,.114,.018);
        for(let j=0;j<6;j++)b(0x333e4f,(j-2.5)*.053,.571,1.997,.026,.062,.009);
        b(chrome,0,.697,1.972,1.111,.018,.032);
        b(carbon,0,.772,1.96,1.193,.018,.023);
        b(chrome,0,.745,1.984,.09,.033,.015);
        b(0x770c12,0,.957,1.387,.4,.035,.07);
        b(carbon,0,1.289,.825,1.147,.024,.066);
        b(0x35373e,0,1.44,.491,.038,.097,.112);
        for(const d of [-1,1]){
          b(carbon,.717*d,1.106,.112,.034,.483,.081,d*.14);
          b(color,.662*d,1.109,-.702,.046,.063,.87,0,-.619);
          b(color,.673*d,1.135,1.087,.085,.136,.866,0,.604);
          b(chrome,.752*d,.881,.09,.026,.018,2.18);
          b(color,.812*d,.957,-.771,.245,.089,.159);
          b(0xffefba,.573*d,.567,-1.981,.346,.084,.068);
          b(0x481821,.558*d,.662,1.921,.423,.128,.084);
          b(0xad1215,.553*d,.676,1.967,.404,.085,.022);
          b(0xff7564,.553*d,.704,1.98,.389,.013,.01);
          b(0xd3d9dd,.426*d,.658,1.98,.101,.021,.01);
          b(0x891819,.659*d,.429,1.931,.157,.024,.034);
          b(0x344051,.577*d,.273,1.919,.204,.049,.061);
          for(const t of [-1,1]){
            const v=t*1.242;
            part("W",0x121419,.794*d,.333,v,.666,.188,.666,Math.PI/2);
            part("W",0x444951,.894*d,.333,v,.435,.017,.435,Math.PI/2);
            part("W",chrome,.905*d,.333,v,.24,.006,.24,Math.PI/2);
            b(chrome,.855*d,.735,t*.443+.341,.022,.024,.185);
            if(base>.12)for(let j=0;j<5;j++)b(chrome,.911*d,.333,v,.012,.386,.032,0,Math.PI*j/5);
          }
        }
      }
      // The council chamber, football ground and riverside commons.
      function landmarks(m){
        const b=m.box,t=m.shape;
        const stone=0xe7d6b5,brick=0xab6448,slate=0x43566a,r=seededRand(273);
        b(0xb1aa90,-14,.178,36,22.6,.051,11.75);
        b(0x929b98,-14,.202,36,19.186,.059,10.31);
        b(brick,-14,2.291,37.471,14.8,4.105,6.27);
        b(slate,-14,4.413,37.467,15.361,.324,6.811);
        for(const sign of [-1,1]){
          const z=37.47+sign*3.172;
          for(let j=-4;j<=4;j++)if(Math.abs(j)>1){
            for(const y of [1.37,3.29]){
              b(stone,-14+j*1.563,y,z,1.056,1.335,.135);
              b(glass,-14+j*1.563,y,z+.086*sign,.814,1.174,.134);
            }
          }
          b(stone,-14,4.19,z+sign*.609,6.345,.833,1.963);
          b(glass,-14,1.48,z,2.275,2.421,.22);
          for(const v of [-2.572,-1.218,1.218,2.572])t("T",ivory,-14+v,2.1,z+sign*1.21,.397,3.354,.397);
          for(let i=0;i<3;i++)b(stone,-14,.334+i*.125,z+sign*(1.546-i*.32),6.68,.195,1.81);
          t("R",ivory,-14,4.525,z+sign*.585,6.299,1.716,2.123);
        }
        b(stone,-14,5.697,37.47,3.268,2.614,3.28);
        t("C",slate,-14,7.79,37.47,4.326,1.823,4.325);
        t("T",brass,-14,8.986,37.47,.092,1.148,.092);
        b(0xc54b33,-13.28,9.143,37.47,1.392,.672,.081);
        badge(view,region.station,-14,4.204,42.235,5.186,.665,"#e8d8b4","#303f52");
        for(const x of [-24,-4])for(let j=0;j<4;j++)tree(m,x,31.56+j*2.926,3+r()*1.2,r);
        for(const x of [-20,-17,-11,-8])sedan(m,x,31.487,r()>.5?0xcadad8:0x415369,.774);
        b(0x407951,14,.258,-35,18.682,.132,8.51);
        for(const side of [-1,1]){
          b(0xcc9954,14+side*8.33,.348,-35,1.543,.054,7.817);
          b(ivory,14,.338,-35+side*3.833,18.107,.035,.083);
          for(let j=0;j<3;j++){
            b(slate,14,.345+.273*j,-35+side*(4.424+j*.523),18.209,.49,.572);
            b(j===1?ivory:0x2e657f,14,.644+.273*j,-35+side*(4.424+j*.523),18.118,.18,.512);
          }
          for(const s of [-1,1]){
            const x=14+s*10.46,z=-35+side*3.46;
            t("T",slate,x,2.56,z,.163,4.928,.163);
            b(slate,x,5.08,z,1.94,.868,.312);b(0xffefbd,x,5.122,z+.172,1.754,.69,.041);
          }
        }
        for(let j=-5;j<=5;j++)b(ivory,14+j*1.51,.341,-35,.072,.044,7.69);
        for(let j=0;j<27;j++)for(const s of [-1,1])b(ivory,6.7+j*.56,.34,-35+s*1.651,.066,.044,.39);
        sportsGround(m);
        for(let j=0;j<8;j++)tree(m,3+j*2.988,41.05,3.755+r()*1.367,r);
        b(0x597f4b,14,.151,36,23.815,.058,12.956);
        b(0xad9969,13,.174,34,13.215,.063,5.889);
        b(0xc2ad7f,14,.219,35.24,23.78,.021,1.168);
        for(const x of [5.3,22.7])b(0xc2ad7f,x,.219,34.34,1.355,.025,9.901);
        for(let j=0;j<22;j++)t("S",0x73874c,3+r()*22,.264,31+r()*9,.557,.46,.679,r()*3);
        for(let j=0;j<4;j++)tree(m,-34,j*2.1-1.84,3+r()*1.475,r);
      }
      let civicWorks=null;
      function refreshCommons(){
        discard(civicWorks);
        const m=model(),b=m.box,t=m.shape,r=seededRand(78),parks=game.parks;
        const naming=game.offers.some(o=>o.id===2);
        b(navy,14,2.222,-29.728,8.592,1.153,.296);
        badge(m.root,naming?"SERVER STADIUM":region.stadium,14,2.222,-29.562,8.21,1.04,naming?"#124f99":"#173446");
        if(parks){
          b(0x609655,13,.236,34,13.32,.054,5.923);
          for(const x of [7.25,18.75])for(const z of [31.63,37.865])tree(m,x,z,3.18+r()*2.043,r);
          for(let j=0;j<2;j++){
            const x=10.26+j*5.644;
            b(0xb4844c,x,.689,34.036,2.1,.116,.675);
            b(0x93623e,x,.995,33.77,2.1,.568,.106);
            for(const d of [-1,1])b(navy,x+d*.79,.43,34.036,.101,.418,.49);
          }
          t("T",ivory,13,.476,34.872,4.544,.603,4.544);
          t("T",0x3c9ca7,13,.79,34.872,4.131,.045,4.131);
          t("T",0xe7d6b5,13,1.158,34.872,.415,1.13,.415);
          t("T",ivory,13,1.626,34.872,1.793,.244,1.793);
          t("T",0x88e8eb,13,2.046,34.872,.208,.876,.208);
          for(let j=0;j<parks*9;j++)t("S",j%2?0xfb9c46:ivory,8+r()*9,.523,31.267+r()*.796,.423,.476,.424);
          badge(m.root,"PUBLIC PARK",13,1.03,38.57,4.36,.876,"#31694d");
          b(0x31694d,13,.766,38.42,4.496,1.442,.266);
        }else{
          for(const x of [10,16])b(0x665446,x,1.191,33.412,.188,2.055,.19);
          b(navy,13,2.216,33.412,7.132,1.561,.261);
          badge(m.root,"FUTURE PARK?",13,2.216,33.562,6.615,1.347,"#193a4b","#ffca50");
        }
        civicWorks=m.finish();shadow.needsUpdate=true;
      }
      function cityscape(){
        const m=model(),b=m.box,t=m.shape;
        b(india?0xbf9a5d:0x6a9856,-75,-1.24,0,1260,2.4,1260);
        // Neighborhood blocks and road markings.
        for(let row=-4;row<=4;row++){
          const z=18*row;
          for(let col=-2;col<=2;col++){
            const x=14+28*col;
            if(x===42)continue;
            b(0xd2c8ab,x,.027,z,24.65,.163,14.48);b(india?0xb49d5d:0x91ac62,x,.115,z,24.14,.052,13.43);
            for(const d of [-1,1])for(let j=-11;j<=11;j++)b(0xafa993,x+j,.112,z+d*6.99,.021,.01,.45);
          }
        }
        for(let j=-3;j<=3;j++){
          const x=28*j;
          b(0x47545f,x,.0,0,3.55,.06,166);
          for(let k=-71;k<74;k+=1.85)b(0xe1bf65,x,.048,k,.051,.008,1.1);
        }
        for(let j=-5;j<=4;j++){
          const z=j*18+9;
          b(0x455360,0,.011,z,169,.05,3.69);
          if(Math.abs(j+.5)<2){
            for(const sign of [-1,1]){
              b(0x89959b,43,.094,z+sign*1.88,32,.37,.158);
              b(0xf6ebd3,43,.308,z+sign*1.88,32,.13,.11);
            }
          }
          for(let k=-82;k<=82;k+=1.8)if(Math.abs(k%28)>1.9)b(0xebd288,k,.047,z,1.04,.009,.055);
          for(let k=-2;k<=2;k++){
            const x=28*k;
            b(0x414f5a,x,.047,z,3.6,.016,3.64);
            for(const sign of [-1,1])for(let a=-1.32;a<=1.33;a+=.45){
              b(0xe6e6cf,x+sign*2.32,.054,z+a,.742,.012,.216);
              b(0xe6e6cf,x+a,.054,z+sign*2.35,.222,.012,.719);
            }
            if((x===-28||x===0)&&Math.abs(z)<=27)continue;
            t("T",0x2a3b4c,x+2.09,1.38,z-2.27,.069,2.7,.069);
            b(0x495361,x+2.09,2.76,z-1.944,.118,.103,.79);
            b(0xffe5af,x+2.09,2.716,z-1.55,.209,.109,.38);
          }
        }
        // The river and banks run beyond the district.
        b(0x428686,42,-.035,0,19,.085,310);
        b(0x36849a,42,-.019,0,16.3,.066,310);

        for(let i=0;i<180;i++){
          const x=42+(i%2?1:-1)*(8.8+rng()*1.4),z=rng()*154-77;
          if(Math.abs(z%18)>6.6&&Math.abs(z%18)<11.4)continue;
          t("S",i%3?0x859684:0x84957b,x,.073,z,1.26,.72,1.04,rng()*3);
          if(i%3===0)tree(m,x+(i%2?1:-1)*1.3,z,3+rng()*2.6,rng);
        }
        // Central park, ball field and a municipal water tower.
        for(const x of [-42,14,-14]){
          const z=x===-42?0:-36;
          b(0x578e55,x,.169,z,23.67,.1,12.96);
          for(let i=0;i<11;i++)tree(m,x-10+i*2.08,z-4.85,3+rng()*2.1,rng);
        }
        b(0xb6623e,-46,.248,0,10,.12,6.9);b(0x276e71,-46,.312,0,9,.042,5.93);
        for(const sign of [-1,1]){
          for(let j=0;j<2;j++)b(ivory,-46,.34,sign*(2.19+j*.61),8.6,.008,.046);
          b(ivory,-46+4.25*sign,.34,0,.044,.008,5.61);b(ivory,-46+2.01*sign,.34,0,.04,.008,4.43);
          b(0x3a4e56,-46,.68,sign*3,.08,.78,.08);
        }
        b(ivory,-46,1.041,0,.062,.07,6.11);b(ivory,-46,.34,0,4,.01,.046);
        for(const x of [-1,1])for(const z of [-1,1]){
          b(0x677b84,-10+x*1.3,4.1,-35+z*1.3,.19,8,.19);
          for(const sign of [-1,1])b(0x717f89,-10,2.12+sign*1.7+1.9,-35+z*1.3,.111,4.3,.112,0,x*.68);
        }
        t("T",0xf1dfbb,-10,8.58,-35,4.36,3.18,4.36);
        t("T",0x43858c,-10,7.41,-35,4.44,.61,4.44);
        t("C",0xb44532,-10,10.46,-35,4.754,.84,4.754);
        badge(view,region.city.toUpperCase(),-10,8.85,-32.78,3.62,.9,"#f1dfbb","#18364c");
        landmarks(m);
        serviceLines(m);
        // Freight line behind the residential district.
        for(const z of [-48.6,-47.4])b(0x6c6e72,0,.52,z,226,.094,.14);
        for(let x=-100;x<100;x+=.7)b(0x745548,x,.391,-48,.256,.158,2.4);
        b(0x6d7577,0,.156,-48,226,.416,2.65);
        for(let j=0;j<9;j++){
          const car=model(),c=car.box;
          const color=china?0xd5e4ef:india?0x357496:[0xd3442d,0x247279,0xe28b35,0x4d6780,0x963f31][j%5];
          c(coal,0,1.036,0,6.13,.67,1.814);c(color,0,2.03,0,5.82,1.65,1.715);
          if(china||india){c(glass,0,2.34,0,5.805,.68,1.76);c(china?0x205692:brass,0,1.79,0,5.805,.185,1.79);}
          else for(let k=-2.6;k<2.7;k+=.35)c(color,k,2.016,0,.078,1.52,1.84);
          if(!j){c(0xe3e2c8,1.98,2.6,0,1.565,1.195,1.78);c(navy,2.056,2.66,0,1.245,.54,1.819);}
          traffic.push({root:car.finish(false),x:true,lane:-48,off:26-j*6.6,speed:6.5});
        }
        for(let j=0;j<17;j++){
          const car=model(),sign=j%2?1:-1;
          sedan(car,0,0,[0xf0c340,0xa94231,0x47738d,ivory,coal,0xcc6e49][j%6],.77);
          const horizontal=j<11;
          car.root.rotation.y=horizontal?-sign*Math.PI/2:sign===1?Math.PI:0;
          traffic.push({root:car.finish(false),x:horizontal,lane:horizontal?([-27,27,45,-63][j%4]+.85*sign):([-28,28,-56][j%3]-.85*sign),off:rng()*136,speed:(3.9+rng()*2.1)*sign});
        }
        for(let j=0;j<480;j++){
          const x=-97+rng()*195,z=-90+rng()*184;
          if(Math.abs(x)<54&&Math.abs(z)<45||Math.abs(x-42)<10||Math.abs(z+48)<1.8||x< -62&&Math.abs(z)<44)continue;
          if(Math.abs(x)>61||Math.abs(z)>60)tree(m,x,z,3+rng()*5.1,rng);
        }
        for(let j=0;j<61;j++){
          const x=-118+rng()*209,z=-151+rng()*53,h=8+rng()*28;
          b(0x586a72,x,h+1.18,z+1.123,2.63,1.49,2.56);
          if(j%3===1)t("T",0x555a5a,x,h+3.92,z,.192,6.775,.192);
          for(let k=-2;k<=2;k++){
            b(0xc4bcb0,x+k*1.31,h/2,z+3.114,.129,h,.229);
            b(0xbebbb5,x+3.117,h/2,z+k*1.293,.204,h,.172);
          }
          b(0x8397a6,x,h/2,z,6,h,6);b(0x526e80,x,h+.4,z,4.1,.82,4.2);
          for(let k=2;k<h-.5;k+=1.8)b(0x516a7e,x,k,z,6.15,.82,6.16);
        }
        m.finish();
        const neighbors=model();
        for(const z of [-54,-36,-18,0,18,36,54])for(const x of [-48,-36,-20,-8,8,20,64,76]){
          if(Math.abs(x)<27&&Math.abs(z)<=36||x< -29&&z===0)continue;
          house(neighbors,x,z,rng,false);
        }
        neighbors.finish();
      }
      // Four connected compute wings, a shared operations spine and two
      // service yards. The city map compresses real distances to game units.
      const westX=-115,wingSites=[[-16,11],[16,11],[-16,-12],[16,-12]];
      function riverValley(){
        const land=model(view,westX,0,0),b=land.box,t=land.shape,r=seededRand(4302);
        // Preserve the freight line, with a beltway, detention basin,
        // windbreak and a distribution estate behind the campus.
        b(0x455360,-60,.01,0,8.7,.07,372);
        b(0x455360,-30,.014,-56,189,.066,6.4);
        b(0x455360,-3,.02,47,115,.071,4.3);
        b(0x455360,0,.04,39.5,5.11,.071,15);
        for(let j=-86;j<104;j+=2.39){
          for(const d of [-1,1]){
            b(ivory,-60+d*2,.066,j,.043,.009,1.22);
            b(ivory,j-34,.065,-56+d*1.64,1.28,.009,.054);
          }
        }
        for(const z of [-86,-69]){
          for(const x of [-63,-33,-4,24,53]){
            const h=3.5+r()*2;
            b(0x87908a,x,.044,z,28.15,.092,16.79);
            b(0xb7bec3,x,h*.5,z,24.56,h,10.62);
            b(0x63707d,x,h,z,24.944,.272,11.02);
            for(let i=-4;i<=4;i++){
              b(0x3b4953,x+2.411*i,1.04,z+5.32,1.73,2.12,.107);
              b(0xadbac0,x+2.41*i,h+.28,z-1.58,1.62,.46,4.22);
              if(r()>.48)b(0xc3c8c3,x+2.41*i,.691,z+6.872,1.23,1.07,2.847);
            }
          }
        }
        for(let j=0;j<340;j++){
          const zone=j%4;
          const x=zone===0?-49-r()*6:zone===1?r()*104-52:zone===2?r()*87-49:-73-r()*39;
          const z=zone===0?r()*86-43:zone===1?-42-r()*3.5:zone===2?52+r()*31:r()*154-42;
          if(Math.abs(z+47)<2||Math.abs(z+56)<5)continue;
          tree(land,x,z,2.81+r()*5.27,r);
        }
        b(0x455360,-34,.077,60,30,.129,13);
        // Windbreaks along the highway and a reservoir below the ridge.
        for(let j=0;j<112;j++){
          const x=-115+r()*198,z=-94-r()*21;
          tree(land,x,z,3+r()*6,r);
        }
        t("H",0x657b60,-102,.012,-84,77,.31,31,.23);
        t("H",0x428686,-102,.171,-84,66,.056,25,.23);
        for(let i=0;i<8;i++)t("H",0x9ca7b1,-44+(i%4)*6,2.66,56.9+Math.floor(i/4)*6.42,5.34,5.04,5.34);
        for(let i=0;i<11;i++){
          const x=-39+i*9;
          b(0x667079,x,3.173,-50.76,.145,6.42,.15);
          b(0x536370,x,6.26,-50.76,.13,.13,2.92);
          for(const d of [-1,0,1]){
            t("T",0x444d55,x,6.542,-50.76+d*1.29,.183,.559,.183);
            if(i<10)b(0x303437,x+4.5,6.8,-50.76+d*1.29,9,.037,.035);
          }
        }
        land.finish();
      }
      let west=null,westBuild=null,westAngle=.58,westTilt=.55,westRange=99,westXoff=0,westZoff=0;
      let mega=game.phase==="plan"||!!game.campus&&!game.events.length,westPreview=!game.campus;
      let westPower=game.campus?.power||"grid",westCool=game.campus?.cool||"liquid",westCam="all",breakerOpen=false;
      let westSelected=game.campus?.order[Math.min(3,game.campus.online)]??0;
      let westCut=game.campus?.order[0]??0;
      function westLight(){
        key.target.position.x=mega?westX:0;key.position.x=key.target.position.x-67;
        key.target.updateMatrixWorld();shadow.needsUpdate=needsDistrictFrame=true;
      }
      function westView(id){
        const [x,z]=wingSites[westSelected];
        const presets={all:[.58,.55,99,0,0],entry:[.36,.16,37,0,20],roof:[-.36,.51,43,x,z],plant:[1.07,.37,38,35,2],service:[-.96,.25,39,-33,0]};
        presets.cut=[-.48,.94,31,...wingSites[westCut]];
        const rebuild=(westCam==="cut")!==(id==="cut");
        if(id!=="cut")breakerOpen=false;
        westCam=id;[westAngle,westTilt,westRange,westXoff,westZoff]=presets[id];needsDistrictFrame=true;
        if(rebuild&&west)westModel();
      }
      function westModel(animate=false){
        discard(west);west=null;westBuild=null;
        if(!mega&&!game.campus)return;
        const p=game.campus,full=mega&&westPreview,n=full?4:p?.online||0,step=full?0:p?.step||0;
        const m=model(view,westX,0,0),b=m.box,t=m.shape,r=seededRand(9407);
        const alu=0x909fa8,black=0x273747,white=0xd1d6d6,cool=0x5487af,blue=0x0068e8;
        const liquid=westCool==="liquid";
        b(0x6a9856,0,.206,0,97,.268,81);
        b(0xc9c2af,0,.36,-1,86,.15,68);
        // Perimeter loop, central haul road, security checkpoint and staff parking.
        for(const d of [-1,1]){
          b(0x455360,d*31,.45,0,4.2,.048,64);
          b(0x47545f,0,.451,d*29,86,.049,4.25);
          for(let j=-27;j<=27;j+=2.5)b(ivory,d*31,.482,j,.052,.009,1.05);
          for(let j=-41;j<=41;j+=2.3)b(ivory,j,.485,d*29,1.06,.009,.05);
          for(let j=-31;j<=30;j+=3.25){
            const side=d*43.22;
            b(black,side,1.05,j,.085,1.5,.085);
            b(alu,side,1.67,j,.052,.05,3.3);
            for(let k=-6;k<=6;k++)b(alu,side,.939,j+k*.243,.027,1.22,.027);
          }
          for(let j=-39;j<40;j+=3.74)tree(m,j,d*(36+r()*2.61),r()*2.63+2.81,r);
          for(let j=-29;j<=29;j+=6.4)tree(m,d*(45+r()),j,3+r()*2.59,r);
        }
        b(0x455360,45,.433,28,15,.158,4.12);
        for(const d of [-1,1]){
          b(0x455360,d*15,.46,32,20,.081,3.9);
          for(let j=0;j<12;j++){
            const x=d*(5.76+j*1.69);
            b(ivory,x,.516,32,.045,.009,3.63);
            if(j<11&&r()>.3)sedan(m,x+d*.81,32,[ivory,black,alu,0x87392f][j%4],.68,.52);
          }
        }
        for(let j=-5;j<=5;j++){
          const x=j*8;
          t("T",black,x,2.73,26,.078,4.63,.078);
          b(black,x,5.081,26,.83,.073,.223);
          b(0xffefba,x,5.03,26,.736,.053,.218);
        }
        for(const sign of [-1,1]){
          b(black,sign*3.77,1.26,31.6,1.55,1.62,1.69);
          b(glass,sign*3.77,1.72,31.6,1.584,.61,1.714);
          b(white,sign*3.77,2.219,31.6,1.836,.183,2.04);
          b(0xf1dbb4,sign*2.17,1.126,32,2,.091,.094);
          for(let j=0;j<5;j++)b(0xbb382c,sign*(1.34+j*.392),1.126,32,.15,.108,.1);
        }
        // Electrical switchyard. Ceramic stacks, phase buses, transformer
        // radiators and step-down bays make the incoming feed readable.
        for(const d of [-1,1]){
          if(d>0&&westPower==="grid"){
            for(let j=0;j<6;j++){
              const z=-21+j*7.72;
              b(0x737d77,37.4,1.65,z,4.5,2.514,3.24);
              for(const side of [-1,1])for(let k=0;k<14;k++)b(0x485761,37.4+side*2.43,1.62,z-1.46+k*.225,.54,2.03,.067);
              for(let k=-1;k<=1;k++){
                const x=37.4+k*1.48;
                t("T",black,x,3.62,z,.174,1.594,.174);
                for(let f=0;f<8;f++)t("T",0x687c76,x,3.05+f*.167,z,.391,.073,.391);
                t("T",alu,x,4.457,z,.086,7.78,.086,0,0,Math.PI/2);
              }
              for(const side of [-1,1])b(black,37.4+side*3.321,3.417,z+2.75,.19,5.97,.19);
              b(alu,37.4,6.39,z+2.75,7.65,.183,.27);
            }
          }else{
            for(let j=0;j<14;j++){
              const z=-23+j*3.59,at=d*37.8;
              b(0x38424a,at,.644,z,7.7,.4,2.8);
              b(d===1?0x8a9da7:0xc4c9bc,at,1.864,z,7.28,2.15,2.46);
              for(let k=0;k<9;k++)b(black,at+2.265,1.28+k*.163,z+1.241,1.826,.083,.059);
              for(const sign of [-1,1]){
                t("T",alu,at+sign*1.22,3.213,z,.529,.927,.529);
                t("T",black,at+sign*1.22,3.694,z,.429,.058,.429);
              }
              t("T",black,at-2.61,2.778,z-.47,.275,d===1?6.57:3.68,.275);
            }
          }
        }
        // Shared spine, curtain wall, access canopy and illuminated wordmark.
        b(black,0,4.08,0,7.26,7.33,48.01);
        b(0x243d50,0,4.888,22.44,11.87,8.91,5.211);
        for(let j=-10;j<=10;j++)b(alu,j*.57,4.887,25.077,.059,8.954,.161);
        for(let j=0;j<4;j++)b(black,0,1.2+j*2.5,25.119,12,.144,.19);
        b(white,0,9.537,22.452,12.838,.441,6.073);
        b(blue,0,9.26,25.456,12.9,.099,.073);
        b(black,0,7.657,25.268,9.67,1.412,.192);
        badge(m.root,"ODC MATRIX   /   "+region.code,0,7.66,25.399,9.34,1.164,"#0b1c30","#daf6ff");
        b(black,0,3.436,25.851,6.74,.234,2.497);
        b(0xffefba,0,3.317,27.003,6.55,.065,.087);
        for(const d of [-1,1])b(alu,d*3.115,1.87,26.838,.157,2.99,.157);
        for(let j=0;j<18;j++)b(alu,0,7.926,-22+j*2.279,4.413,.21,1.741);
        for(const [i,[x,z]] of wingSites.entries()){
          const side=Math.sign(x);
          b(0x899499,x,.49,z,25.07,.145,21.25);
          const rank=p?p.order.indexOf(i):i;
          if(rank>=n&&(rank!==n||step<2)){
            b(0xb28858,x,.578,z,24.46,.087,20.55);
            for(const dx of [-11,11])for(const dz of [-9,9])b(brass,x+dx,1.067,z+dz,.135,1.04,.135);
            if(rank===n&&step===1){
              for(let a=-2;a<=2;a++)for(let k=-2;k<=2;k++){
                b(alu,x+a*5,3.17,z+4*k,.217,5.42,.217);
                if(a===0)b(alu,x,5.886,z+4*k,21,.193,.223);
              }
              for(let a=-2;a<=2;a++)b(alu,x+a*5,6.058,z,.26,.264,17);
              const cx=x+side*11.28;
              for(let j=0;j<13;j++){
                for(const a of [-1,1])b(brass,cx+a*.535,1.42+j*1.25,z,.117,1.27,.217);
                b(brass,cx,1.42+j*1.25,z,.118,1.681,.122,0,(j%2?1:-1)*.717);
              }
              b(brass,cx-side*8,17.23,z,26,.514,.581);
              b(black,cx-side*15,13,z,.039,8.21,.039);
              b(brass,cx-side*15,8.884,z,4.37,.248,.279);
              b(black,cx+side*3.4,17.362,z,2.98,1.182,1.424);
            }
            continue;
          }
          const wing=model(m.root,x,.55,z),w=wing.box,s=wing.shape;
          const lit=rank<n,signal=lit?cool:brass;
          if(mega&&i===westCut&&westCam==="cut"){
            // Section through Hall A. Keep the main bus, coolant manifold and
            // the two delivery paths mechanically separate from the roof model.
            w(black,0,.19,0,24.88,.38,20.71);
            w(0x9daaad,0,.403,0,24.52,.085,20.51);
            w(0x43525e,0,2.38,-10.16,24.9,4.07,.357);
            w(0x42515d,12.29,2.39,0,.31,3.98,20.69);
            for(const d of [-1,1]){
              w(alu,0,.656,d*10.23,24.9,.466,.233);
              w(alu,d*12.33,.677,0,.224,.483,20.53);
            }
            const feed=breakerOpen?0x39454f:0x0068e8;
            for(let j=0;j<4;j++){
              const sx=-8.93+j*5.18;
              const failed=breakerOpen&&j>=2;
              for(const d of [-1,1]){
                const rack=sx+d*1.224;
                w(black,rack,.538,0,1.364,.148,15.27);
                for(let unit=-7;unit<=7;unit++){
                  const position=unit*1.014;
                  w(0x152231,rack,1.99,position,1.236,2.89,.973);
                  w(0x485565,rack,3.446,position,1.25,.084,.946);
                  w(0x182836,rack,3.496,position,.887,.033,.74);
                  for(let u=0;u<6;u++){
                    w(0x303e4c,rack-d*.634,.916+u*.402,position,.059,.314,.917);
                    w(failed?0x343945:u%3===0?0xffefba:cool,rack-d*.677,1.02+u*.402,position+.247,.023,.049,.273);
                  }
                }
                w(alu,rack,3.764,0,.382,.162,15.86);
                w(failed?0x2f3b42:blue,rack,3.865,0,.13,.052,15.68);
                for(let k=-7;k<=7;k++)w(alu,rack,3.674,k,.588,.065,.052);
                if(liquid)s("T",d>0?0x0098ae:0xa05430,rack+d*.504,3.729,-.05,.112,15.91,.112,0,0,Math.PI/2);
              }
              w(failed?0x66403a:0x364c5e,sx,.463,0,1.04,.022,15.366);
              for(let k=-30;k<=30;k++)w(alu,sx,.483,k*.25,.891,.017,.046);
              w(0x748693,sx,1.98,-8.843,4.703,3.18,1.82);
              for(let k=0;k<15;k++)w(black,sx,.711+k*.18,-7.929,4.27,.079,.067);
            }
            w(blue,-6.379,3.942,7.81,10.341,.15,.19);
            w(feed,4.102,3.942,7.81,10.353,.15,.19);
            for(const d of [-1,1]){
              const x=d<0?-6.37:4.13;
              w(black,x,1.608,9.012,3.94,2.33,1.31);
              w(d>0&&breakerOpen?0xc33c2e:cool,x,2.769,9.014,3.954,.117,1.339);
              badge(wing.root,"BUS "+(d<0?"A":breakerOpen?"B  /  OFF":"B"),x,1.874,9.697,3.72,1.031,"#102431","#d6efff");
            }
            for(let k=-4;k<=4;k++){
              w(0xb4b8ba,10,1.973,k*2.1,2.32,3.052,1.954);
              s("T",black,10,3.52,k*2.1,1.61,.19,1.61);
              s("T",alu,10,3.67,k*2.1,.47,.15,.47);
            }
            wing.finish();continue;
          }
          w(0x4b5b69,0,3.72,0,24.81,7.44,20.68);
          for(const end of [-1,1]){
            const front=end*10.38;
            w(white,0,4.61,front,24.69,4.81,.33);
            w(black,0,1.24,front,24.83,2.21,.3);
            w(signal,0,6.46,front+end*.19,24.76,.214,.111);
            w(black,0,5.74,front+end*.18,24.41,.83,.149);
            for(let k=-23;k<=23;k++){
              w(alu,k*.526,4.39,front+end*.184,.032,4.38,.055);
              if(k%4===0)w(0x374955,k*.526,2.97,front+end*.259,.203,5.74,.24);
            }
            for(let k=-2;k<=2;k++){
              w(alu,k*4,1.151,front+end*.19,2.57,2.215,.175);
              for(let f=0;f<9;f++)w(0x586673,k*4,.209+f*.231,front+end*.287,2.516,.05,.044);
              w(lit?0xffefba:alu,k*4,2.56,front+end*.31,.73,.091,.139);
            }
          }
          w(black,side*8.97,4.424,10.721,5.23,1.73,.236);
          badge(wing.root,"HALL  "+"ABCD"[i],side*8.97,4.424,10.854,4.93,1.357,"#132438","#f1fbff");
          for(let k=-4;k<=4;k++){
            const at=k*2.26;
            w(white,side*12.472,4.13,at,.318,6.59,2.185);
            for(let j=0;j<14;j++)w(black,side*12.681,2.42+j*.224,at,.216,.11,1.83);
            w(alu,side*12.928,1.212,at,.646,2.42,.334);
          }
          w(0x9fa7a9,0,7.451,0,24.97,.162,20.91);
          for(const d of [-1,1]){
            w(white,d*12.41,7.681,0,.154,.54,20.91);w(white,0,7.681,d*10.392,24.98,.54,.15);
            for(let line=0;line<3;line++)s("T",line===0?0x327e9b:alu,d*(5.376+.251*line),7.896,0,.188,20.11,.188,0,0,Math.PI/2);
          }
          // Fan rings, blades and coolant headers, not a printed roof texture.
          for(let row=-2;row<=2;row++)for(const col of [-9,-3,3,9]){
            const zz=row*3.86;
            w(black,col,7.814,zz,4.355,.527,2.682);
            w(liquid?0xc0cacf:0x8fa1a7,col,8.416,zz,4.062,liquid?.91:1.46,2.514);
            for(let k=0;k<8;k++)w(black,col,8.14+k*.076,zz+1.269,3.762,.036,.036);
            const top=liquid?8.915:9.21;
            for(const sign of [-1,1]){
              const fx=col+sign*.947;
              s("T",alu,fx,top,zz,1.711,.201,1.711);s("T",black,fx,top+.108,zz,1.52,.095,1.52);
              s("T",alu,fx,top+.181,zz,.266,.104,.266);
              for(let k=0;k<3;k++)w(0x445262,fx,top+.174,zz,.146,.037,1.42,k*1.047);
            }
          }
          const block=wing.finish();
          if(animate&&rank===n&&step===2&&!STILL)westBuild={block,t:0};
        }
        west=m.finish();shadow.needsUpdate=needsDistrictFrame=true;
      }
      function townhome(m,x,z,r,detail){
        const b=(c,dx,y,dz,w,h,d,a=0,side=0,tilt=0)=>m.box(c,x+dx,y,z+dz,w,h,d,a,side,tilt);
        const t=(id,c,dx,y,dz,w,h,d)=>m.shape(id,c,x+dx,y,z+dz,w,h,d);
        const plaster=china?[0xf8ebcf,0xd2ddda,0xd7a48c,0xf2dfce,0xf9d5a3][Math.floor(r()*5)]:[0xf5c488,0xf59c86,0x67bcc0,0xf3ecd5,0xb1cecb][Math.floor(r()*5)];
        const trim=china?0x8f392f:0xf6ebd7,cap=china?[0x38424a,0x596777,0x304f5b,0x835246][Math.floor(r()*4)]:0xdcd0b4;
        const floors=china?(r()>.24?2:1):1+Math.floor(2*r()),h=floors*2.51+.38;
        b(china?0x779658:0xaf9c6a,0,.158,0,11.84,.061,13.27);
        t("D",0xffffff,0,.189,-.53,15.02,1,12.73);
        b(0xcabb9e,0,.202,3.911,10.812,.067,5.12);
        b(0x82786b,0,.256,-.96,9.229,.194,7.48);
        b(plaster,0,h*.5+.161,-.96,8.905,h,7.075);
        b(cap,0,h+.168,-.96,9.194,.272,7.413);
        for(let k=0;k<floors;k++){
          const y=1.681+2.51*k;
          for(let j=-2;j<=2;j++){
            const a=j*1.696;
            if(j===0&&k===0)continue;
            b(j%2?0x37576b:0x466373,a,y,2.59,1.062,1.335,.024);
            for(const side of [-1,1]){
              b(trim,a+side*.563,y,2.629,.073,1.388,.128);
              b(trim,a,y+side*.702,2.632,1.199,.085,.162);
            }
            if(detail){
              b(ivory,a,y-.742,2.712,1.313,.067,.257);
              b(trim,a,y+.762,2.786,1.455,.099,.461);
            }
          }
          for(const side of [-1,1]){
            for(let i=-1;i<2;i++){
              b(0x3a5559,side*4.468,y,-1+i*2, .092,1.165,1.037);
              b(ivory,side*4.55,y-.681,-1+i*2,.186,.136,1.377);
            }
            b(trim,side*4.338,y,2.674,.253,2.653,.215);
          }
          if(k){
            b(plaster,0,y-1.212,2.932,9.459,.227,1.868);
            for(let j=-7;j<8;j++)b(0x364d54,j*.631,y-.708,3.773,.066,.859,.071);
            b(0x475b5c,0,y-.277,3.773,9.004,.118,.114);
          }
        }
        b(trim,0,1.407,2.832,1.557,2.312,.256);
        b(0x263b55,0,1.407,2.977,1.268,2.077,.034);
        for(const side of [-1,1])b(trim,side*.675,1.407,3.007,.086,2.173,.163);
        for(const d of [-1,1]){
          b(plaster,d*5.712,.738,-1.557,.18,1.054,10.173);
          b(plaster,d*3.65,.677,5.619,4.169,.815,.189);
          b(cap,d*3.65,1.13,5.619,4.325,.165,.389);
          for(const x of [1.541,5.62])b(trim,x*d,.892,5.593,.284,1.478,.29);
        }
        if(china){
          m.shape("R",cap,x,h+.293,z-.96,9.692,1.825,8.042,Math.PI/2);
          for(const d of [-1,1]){
            b(cap,0,h+1.027,-.96+2*d,10.061,.195,4.85,0,0,d*.397);
            for(let j=-5;j<=5;j++)b(0x556474,j*.919,h+1.152,-.96+2*d,.099,.101,4.855,0,0,d*.397);
            b(0x9d2e1b,0,h+.089,-.96+4.073*d,10.174,.176,.162);
            b(cap,0,h+.205,-.96+4.378*d,10.231,.221,.48);
            t("S",0xe03b26,d*1.652,2.356,3.488,.599,.882,.609);
            t("T",0xf9b22f,d*1.652,1.854,3.488,.068,.358,.068);
          }
          b(cap,0,h+2.109,-.96,10.676,.29,.35);
          b(cap,0,1.97,5.644,3.983,.171,1.206);
          for(const d of [-1,1])b(trim,d*1.536,1.151,5.6,.163,1.739,.184);
        }else{
          for(const d of [-1,1]){
            b(plaster,d*4.468,h+.682,-1,.165,.939,7.294);
            b(plaster,0,h+.682,-1+d*3.55,9.071,.938,.159);
          }
          t("T",0x304956,2.791,h+1.054,-2.721,1.778,1.629,1.778);
          for(let j=0;j<4;j++)t("T",0x536975,2.791,h+.536+j*.383,-2.721,1.812,.084,1.812);
          for(let j=0;j<3;j++){
            b(0xadc6ca,-2.903+j*1.254,h+1.123,-.882,1.23,.141,3.081,0,0,.297);
            b(0x1c4e76,-2.903+j*1.254,h+1.215,-.882,1.155,.084,2.981,0,0,.297);
          }
          b(0xe07840,0,2.811,3.281,3.366,.157,1.411);
          for(let j=0;j<5;j++)b(ivory,-1.467+j*.694,2.894,3.285,.267,.039,1.418);
        }
        if(detail&&r()>.25)sedan(m,3.228,4.14,r()>.5?0xf4efe8:0x477286,.719);
        tree(m,x-4.43,z+4.376,3.2+r()*2.05,r);
        if(r()>.37)tree(m,x+4.69,z-5.167,4.67+r()*2,r);
        for(let k=0;k<4;k++)t("S",0x589344,-4.63+k*.707,.614,3.138,.869,.873,.91);
      }
      function sportsGround(m){
        const b=m.box,t=m.shape;
        if(india){
          t("T",0x3c8b64,14,.317,-35.499,19.34,.21,9.076);
          t("T",0x83ad5c,14,.436,-35.499,17.88,.038,8.481);
          b(0xe3be82,14,.473,-35.499,7.977,.047,1.411);
          for(const s of [-1,1]){
            for(let i=0;i<3;i++)b(ivory,14+s*3.328,.701,-35.632+i*.131,.058,.529,.053);
            b(ivory,14+s*2.871,.51,-35.499,.09,.06,1.748);
          }
        }else if(china){
          const mark=0xfff4d7;
          b(0x479565,14,.323,-35,18.471,.105,7.877);
          for(const d of [-1,1]){
            b(mark,14,.4,-35+d*3.48,17.133,.034,.096);
            b(mark,14+8.475*d,.4,-35,.074,.034,7.039);
            for(const a of [-1,1])b(ivory,14+8.524*d,.952,-35+a*1.263,.127,1.153,.099);
            b(ivory,14+8.524*d,1.521,-35,.129,.112,2.592);
          }
          b(mark,14,.406,-35,.091,.034,6.976);
          t("T",mark,14,.414,-35,3.01,.036,3.01);
          t("T",0x479565,14,.442,-35,2.78,.025,2.78);
        }
      }
      function solarArray(m){
        const b=m.box;
        b(0xc5af83,0,.41,0,11.408,.107,12.437);
        for(let row=0;row<4;row++)for(let col=0;col<5;col++){
          const x=-4.19+col*2.084,z=-4.86+row*2.416;
          b(0x7b8b88,x,1.027,z,.186,1.358,.136);
          b(0xb3ccda,x,1.568,z,2.071,.149,2.167,0,0,.38);
          b(0x17437b,x,1.669,z,1.975,.065,2.066,0,0,.38);
          b(0x5487af,x,1.704,z,.042,.054,2.025,0,0,.38);
          b(0x5487af,x,1.709,z,1.987,.057,.043,0,0,.38);
        }
        for(let j=0;j<4;j++){
          const x=-3.268+j*2.182;
          b(0xf5f4eb,x,1.48,4.849,1.977,2.163,1.719);
          b(0x0c7563,x,2.173,5.736,1.89,.467,.064);
          b(navy,x,1.127,5.739,1.158,.704,.067);
          for(let k=0;k<4;k++)b(0x809193,x,.887+k*.16,5.782,1.15,.045,.036);
        }
      }
      function house(m,cx,cz,rand,detail=true){
        if(china||india)return townhome(m,cx,cz,rand,detail);
        const b=(c,x,y,z,w,h,d,a=0,r=0,l=0)=>m.box(c,cx+x,y,cz+z,w,h,d,a,r,l);
        const t=(k,c,x,y,z,w,h,d,a=0,r=0,l=0)=>m.shape(k,c,cx+x,y,cz+z,w,h,d,a,r,l);
        const pick=a=>a[Math.floor(rand()*a.length)],color=pick(wall),cap=pick(roof);
        const style=Math.floor(rand()*5),tall=rand()>.54,h=tall?4.6:2.76,base=.23,x=-1.025;
        const plaster=0xf5eed7,green=0x325648;
        b(pick(lawn),0,.155,0,11.84,.06,13.27);
        t("D",0xffffff,-.45,.186,-.23,13.852,1,11.672);
        b(0xc9c2af,3.32,.193,4,3.206,.035,5.23);
        b(0xd8cfbc,-1.12,.197,4.66,1.025,.049,4);
        b(0x8f9184,x,.351,-.435,6.487,.359,5.842);
        b(color,x,base+h/2,-.435,6.257,h,5.762);
        function peak(rx,y,z,w,d,rise,tone){
          t("R",tone,rx,y,z,w,rise,d);
          const a=Math.atan2(rise,w/2),len=Math.hypot(w/2,rise)+.456;
          for(const side of [-1,1]){
            b(cap,rx+side*(w*.25+.066),y+rise*.5+.065,z,len,.205,d+.576,0,-side*a);
            b(plaster,rx+side*(w*.25+.066),y+rise*.5+.025,z+d/2+.28,len,.169,.074,0,-side*a);
            b(plaster,rx+side*(w*.5+.148),y-.059,z,.146,.227,d+.55);
            if(detail&&w>2.4)for(let j=1;j<=6;j++){
              const u=j/6.4;
              b(cap,rx+side*(w*.5+.168)*u,y+rise*(1-u)+.189,z,.047,.105,d+.56,0,-side*a);
            }
          }
          b(cap,rx,y+rise+.156,z,.228,.173,d+.646);
          if(detail)for(let k=0;k<4;k++)b(green,rx,y+.318+k*.112,z+d*.5+.02,.65-.062*k,.068,.075);
        }
        // Cross gables, dormers, deep porches and a second roof orientation
        // break up the silhouette without changing the parcel hit bounds.
        if(style===1||style===4){
          const top=h+base,rise=1.612;
          t("R",color,x,top,-.426,6.063,rise,6.541,Math.PI/2);
          for(const d of [-1,1]){
            b(cap,x,top+rise*.49,-.435+d*1.571,7.14,.171,3.871,0,0,d*.49);
            b(plaster,x,top-.09,-.435+d*3.421,7.196,.204,.145);
          }
          b(cap,x,top+rise+.118,-.435,7.154,.146,.229);
          for(const d of [-1,1]){
            const at=x+d*1.511;
            b(color,at,top+.531,1.365,1.494,1.29,1.58);
            b(plaster,at,top+.565,2.181,.972,.962,.126);
            b(0x37576b,at,top+.565,2.263,.859,.839,.092);
            b(plaster,at,top+.125,2.301,1.04,.052,.181);
            peak(at,top+1.152,1.423,1.526,1.566,.527,color);
          }
        }else{
          peak(x,h+base,-.435,6.48,5.985,tall?1.46:1.911,color);
          if(style===2){
            const at=x+1.619;
            b(color,at,h+base-.085,1.742,2.651,.512,2.239);
            peak(at,h+base+.165,1.511,2.657,2.731,1.194,color);
            b(plaster,at,h+.883,2.913,.638,.677,.097);
            b(glass,at,h+.885,2.971,.509,.539,.058);
          }
        }
        if(style!==2&&style!==4){
          b(0x8c523e,-2.694,h+1.11,-1.46,.558,2.58,.694);
          b(0xb79a83,-2.694,h+2.383,-1.46,.671,.137,.794);
          b(0x343537,-2.694,h+2.504,-1.46,.43,.15,.493);
        }
        if(style===1||style===3){
          b(plaster,x,.329,3.093,6.386,.304,1.486);
          b(cap,x,2.684,3.123,6.779,.151,1.698,0,0,.127);
          for(const d of [-1,1]){
            b(plaster,x+2.919*d,1.633,3.693,.161,2.294,.151);
            b(plaster,x+1.892*d,1.254,3.682,2.192,.086,.126);
            for(let j=0;j<10;j++)b(plaster,x+(.874+j*.212)*d,.856,3.682,.048,.747,.06);
          }
        }
        if(detail){
          for(let j=0;j<4;j++){
            const sx=3.19+j*.524;
            b(0x8a8a80,sx,.211,4.433,.009,.014,4.136);
          }
          for(let j=0;j<3;j++)b(0x8a8a80,3.316,.213,3.265+j*1.521,3.083,.012,.021);
          const v=seededRand(109+style*300);
          shrubs(m,cx-4.37,cz+3.613,2.255,v);
          if(style%2===1)shrubs(m,cx+.173,cz+3.858,1.287,v);
          if(style===2||style===3)shrubs(m,cx-5.527,cz+5.833,2.928,v);
          for(let k=0;k<8;k++)b(0x646865,-1.12,.228,3.47+k*.401,.986,.018,.012);
          if(style===4){
            b(0x5d7079,4.229,3.556,.124,1.821,.094,3.018,0,-.499);
            for(let j=0;j<4;j++)b(0x183343,4.229,3.639,-.99+j*.745,1.738,.071,.712,0,-.499);
          }
        }
        b(color,3.49,1.478,-.137,3.129,2.578,5.018);
        peak(3.495,2.782,-.11,3.2,5.13,.965,color);
        b(0x655f57,3.48,1.327,2.406,2.82,2.32,.099);
        b(0xd7d2cd,3.48,1.327,2.458,2.716,2.27,.031);
        b(0xf2eadc,3.48,2.551,2.466,2.934,.129,.128);
        for(const side of [-1,1]){
          b(0xf2eadc,3.48+side*1.392,1.334,2.466,.102,2.34,.12);
          b(0xe8ddbc,-1.05+side*.956,1.49,3.477,.127,2.213,.127);
          b(0xb3765b,-1.05+side*.956,.722,3.477,.292,.662,.29);
          for(const y of [1.06,2.496])b(plaster,-1.05+side*.956,y,3.477,.302,.071,.3);
          b(plaster,x+side*3.096,h/2+base,2.454,.168,h,.16);
        }
        b(0xb9ad94,-1.042,.301,3.221,2.249,.35,1.458);
        b(0xb1aca2,-1.042,.29,4.014,1.811,.191,.301);
        b(0xccbfae,-1.042,.266,4.243,1.794,.09,.243);
        b(plaster,-1.034,1.475,2.486,1.194,2.148,.081);
        b(0x263b55,-1.034,1.475,2.554,.988,2.013,.072);
        b(0x363228,-1.034,.485,2.892,.767,.021,.442);
        b(0xbea376,-1.034,.497,2.892,.725,.012,.405);
        for(const side of [-1,1]){
          const sx=-1.034+side*.709;
          b(coal,sx,1.965,2.511,.101,.256,.126);
          t("T",game.night?0xffefba:0xf6e6c1,sx,1.952,2.61,.122,.195,.122);
          for(const y of [1.839,2.064])b(0x383732,sx,y,2.61,.142,.043,.152);
          t("C",0x332f2d,sx,2.116,2.61,.216,.116,.216);
        }
        b(cap,-1.034,2.673,3.109,2.632,.214,1.843,0,0,.153);
        if(detail){
          b(plaster,-1.034,2.549,4.006,2.729,.119,.082);
          for(let j=0;j<12;j++)b(0xd2c9b5,-2.29+j*.219,2.51,3.735,.072,.085,.506);
          const eave=h+base;
          for(const sx of [-4.04,2.012]){
            t("T",0xaca79b,sx,eave*.5,2.559,.088,eave-.21,.088);
            for(const dy of [.405,eave-.239])b(0x827d78,sx,dy,2.583,.099,.043,.093);
          }
          for(let j=0;j<10;j++)b(0x857964,4.576,.217,3.09+j*.337,.012,.006,.291);
        }
        for(const dy of tall?[1.61,3.807]:[1.696]){
          for(const a of [-2.05,2.05]){
            for(const j of [-1,1])b(plaster,x+a+j*.731,dy,2.509,.067,1.351,.15);
            b(dy>2||a<0?0x466373:0x37576b,x+a,dy,2.467,1.428,1.284,.027);
            b(0xdbd4c8,x+a,dy-.668,2.549,1.614,.087,.239);
            b(0xf5f1e7,x+a,dy+.671,2.52,1.633,.069,.168);
            if(detail)for(const side of [-1,1]){
              const sx=x+a+side*.872;
              b(green,sx,dy,2.512,.233,1.281,.082);
              for(let j=-7;j<=7;j++)b(0x374a43,sx,dy+j*.073,2.56,.189,.025,.017,0,0,.34);
            }
          }
          for(const dir of [-1,1])for(const z of [-1.816,.529]){
            b(plaster,x+dir*3.178,dy,z,.121,1.286,1.464);
            b(0x37576b,x+dir*3.26,dy,z,.076,1.166,1.354);
          }
        }
        for(let j=0;j<4;j++)t("S",j%2?0x397141:0x55934f,-3.997+j*.664,.574,2.976,.895,.935,.75,rand());
        b(0xe8d8b4,-5.899,.712,-2.483,.105,1.069,7.923);
        b(0xe8d8b4,0,.712,-6.418,11.79,1.069,.122);
        for(const sx of [-5.17,4.6])tree(m,cx+sx,cz-4.94,rand()*2.8+3.54,rand);
        if(rand()>.24)tree(m,cx-4.42,cz+4.91,3.737+rand()*1.645,rand);
        if(rand()>.31)sedan(m,cx+3.36,cz+4.685,pick([0x526873,0x87392f,0x344c69,0x94a29e,ivory,0x776c65]),.89,.217);
        if(detail){
          for(let j=0;j<12;j++)b(0xf2e8d7,-5.893,.734,-6.422+j*.703,.155,1.166,.137);
          b(0x886950,.339,.625,6.136,.074,.882,.074);
          b(0x373a3b,.339,1.093,6.136,.237,.174,.359);b(0xb34238,.462,1.166,6.2,.017,.127,.056);
          t("T",0x414141,.339,1.148,6.136,.222,.359,.126,0,0,Math.PI/2);
          for(let j=0;j<5;j++)b(0xbfa88f,3.335,.23,2.793+j*.842,3.009,.019,.022);
          for(let j=0;j<10;j++)t("S",j%2?0xed915b:ivory,-3.829+rand()*1.848,.896+rand()*.184,3.298,.192,.205,.19);
        }
      }
      function parcel(i,animate=false,proposal=null){
        const {x,z}=lots[i],type=proposal||game.lots[i],r=seededRand(region.seed+288+i*101);
        discard(lotObjects[i]);
        for(const arr of [turners,haze,rises])for(let j=arr.length-1;j>=0;j--)if(arr[j].i===i)arr.splice(j,1);
        const m=model(view,x,0,z),b=m.box;
        if(type==="home"||type==="owned"){
          house(m,0,0,r);
          if([0,2,5,7,8,11].includes(i))m.root.scale.x=-1;
          if(type==="owned"){
            b(navy,.35,.925,4.42,.187,1.61,.15);
            b(brass,.35,1.735,4.42,2.47,.88,.099);
            badge(m.root,"SOLD",.35,1.732,4.49,2.285,.71,"#ffbe3d","#1b2528");
            m.root.children.at(-1).scale.x=m.root.scale.x;
          }
        }else{
          b(0xb28858,0,.179,0,11.804,.114,13.202);
          if(type==="land"){
            for(let j=0;j<94;j++){
              const w=.161+r()*.494;
              m.shape("S",j%4===0?0x9a6b4b:j%5?0xc09a70:0x746059,(r()-.5)*10.89,.234,(r()-.5)*10.9,w,w*.5,w*.773,r()*4);
            }
            for(let j=0;j<19;j++)for(const side of [-1,1])b(0x92663e,side*1.38,.247,5.81-j*.514,.796,.026,.213,.127);
            for(const sign of [-1,1]){
              b(0xf3ae29,sign*3.89,.89,5.47,2.467,.351,.188);
              for(const q of [-1,1])b(navy,sign*3.89+q*.89,.625,5.47,.136,.882,.131);
              for(let j=0;j<4;j++)b(navy,sign*3.89-.88+j*.555,.89,5.575,.204,.346,.046,0,-.41);
            }
          }else{
            factory(m,i,type);
            if(animate&&!STILL)rises.push({i,g:m.root,t:0});
          }
        }
        lotObjects[i]=m.finish();shadow.needsUpdate=true;
      }
      // Raised service walks, breaker cabinets and ringed condenser fans.
      // Use the parcel's hardware instances so this adds no per-fan draw calls.
      function factory(m,i,type){
        const b=m.box,t=m.shape;
        const pad=0x949fa2,light=0xd9e3df,steel=0x647887;
        b(pad,0,.287,0,11.767,.185,13.17);
        for(let j=0;j<8;j++)b(ivory,-4.81+j*.91,.39,5.32,.058,.021,1.854);
        for(const side of [-1,1]){
          b(steel,side*5.716,.819,0,.075,.074,12.66);
          for(let k=0;k<18;k++)b(steel,side*5.706,.71,-6.06+k*.708,.06,.732,.065);
        }
        const graphite=0x334655,alloy=0xaab7bd;
        const hall=type==="hall";
        function railing(x,y,z,w){
          const n=Math.max(2,Math.ceil(w/.93));
          for(let j=0;j<=n;j++)b(brass,x-w*.5+j*w/n,y+.248,z,.031,.5,.031);
          for(const h of [.235,.479])b(brass,x,y+h,z,w,.032,.032);
        }
        function utilityBay(){
          // Site incomer. The disconnect and its three bushings are visible from the street.
          const x=4.15,z=4.92;
          b(graphite,x,.47,z,2.17,.173,1.826);
          b(steel,x,1.02,z,1.52,1,1.153);
          for(let j=-5;j<=5;j++)b(alloy,x+.118*j,1.051,z+.56,.044,.698,.248);
          for(let j=-1;j<=1;j++){
            t("T",coal,x+j*.466,1.775,z,.114,.546,.114);
            for(let k=0;k<4;k++)t("T",0x7f6254,x+j*.466,1.646+.097*k,z,.17,.045,.17);
            b(brass,x+j*.466,2.023,z-.294,.041,.045,.62);
          }
          b(light,x+1.071,1.13,z,.489,1.307,1.079);
          b(graphite,x+1.072,1.428,z+.554,.293,.264,.034);
          b(brass,x+1.075,1.457,z+.586,.172,.075,.029);
          railing(x+.058,.385,6.047,2.696);
        }
        if(hall||type==="gas")utilityBay();
        function shed(x,z,w,d,h,c){
          b(0xb8c8cd,x,.37+h*.5,z,w,h,d);b(light,x,.391+h,z,w+.19,.15,d+.2);
          b(c,x,h+.154,z,w+.07,.312,d+.09);
          for(let k=0;k<9;k++)b(steel,x-w*.472+k*w*.118,h*.5+.266,z+d*.504,.058,h-.38,.096);
          b(navy,x,.812,z+d*.52,w*.26,1.257,.132);
          for(let k=0;k<4;k++)b(glass,x-w*.389+k*w*.258,h-.535,z+d*.51,w*.145,.461,.132);
          // Shadow gaps and external air intakes break up the metal facade.
          b(graphite,x,.534,z+d*.5,w,.285,.096);
          b(steel,x,h+.343,z+d*.5,w+.098,.068,.126);
          b(alloy,x,1.605,z+d*.5+.242,w*.317,.096,.581);
          for(let k=0;k<8;k++)b(steel,x,.676+k*.109,z+d*.52+.07,w*.224,.021,.017);
          for(const s of [-1,1]){
            const side=x+s*w*.5;
            for(let k=0;k<7;k++){
              const at=z-d*.439+d*k*.146;
              b(alloy,side,h*.5+.205,at,.111,h-.418,.062);
              if(!k||k===6)continue;
              b(graphite,side+s*.043,h-.89,at-.493,.067,1.37,.794);
              for(let u=0;u<7;u++)b(steel,side+s*.103,h-1.456+u*.178,at-.493,.108,.082,.778);
            }
            const corner=x+s*w*.449;
            b(coal,corner,.989,z+d*.511,.179,1.186,.152);
            b(0xffe5af,corner,1.877,z+d*.515,.314,.087,.183);
            for(let k=0;k<3;k++){
              const at=x+s*(w*.193+.233*k);
              t("T",brass,at,.68,z+d*.5+.361,.071,.614,.071);
              t("T",coal,at,.791,z+d*.5+.361,.074,.064,.074);
            }
          }
          b(graphite,x,h+.487,z,w-.227,.098,d-.227);
          for(const s of [-1,1]){
            b(light,x+s*w*.496,h+.604,z,.097,.323,d);
            b(alloy,x,h+.604,z+s*d*.496,w,.323,.097);
          }
        }
        function exhaust(x,z,y,h,r){
          t("T",0x485964,x,y,z,r,h,r);
          for(const sign of [-1,1])t("T",sign===1?ivory:0xcf5035,x,y+h*.44+sign*.224,z,r*1.032,.429,r*1.032);
          t("T",0x132935,x,y+h*.505,z,r*.869,.086,r*.869);
        }
        if(type==="hall"){
          shed(-.84,-.659,8.99,9.656,4.327,0x0068e8);
          for(let j=0;j<4;j++)for(const sign of [-1,1]){
            const x=-.93+sign*2.136,z=-4.04+j*2.206;
            b(graphite,x,4.972,z,2.968,.412,1.491);
            for(const v of [-1,1]){
              for(const y of [4.834,5.137])b(alloy,x,y,z+.74*v,2.992,.069,.1);
              for(let j=-5;j<=5;j++)b(steel,x+j*.272,4.979,z+.75*v,.029,.355,.067);
            }
            for(const d of [-1,1]){
              const center=x+d*.695;
              t("W",alloy,center,5.173,z,1.273,.238,1.273);
              t("W",navy,center,5.292,z,1.136,.028,1.136);
              for(let k=0;k<4;k++)b(steel,center,5.31,z,1.025,.037,.105,k*Math.PI*.25,0,.11);
              t("T",alloy,center,5.377,z,.251,.145,.251);
            }
          }
          // Supply and return headers alongside the maintenance aisle.
          for(const v of [-1,1]){
            t("T",v>0?0x3569a7:0xb27543,-.92+.298*v,5.038,-.84,.188,8.73,.188,0,0,Math.PI*.5);
            for(let k=0;k<4;k++)b(alloy,-.92+.298*v,5.031,-3.831+k*2.204,.22,.226,.107);
          }
          railing(-.876,4.868,3.799,8.253);
          for(let j=0;j<5;j++){
            b(light,4.569,1.234,-4.21+j*1.866,1.422,1.781,1.573);
            const at=-4.21+j*1.866;
            b(coal,5.304,1.286,at,.074,1.16,1.087);
            for(let k=0;k<6;k++)b(steel,5.366,.843+k*.175,at,.104,.074,1.02);
            t("T",coal,4.593,2.341,at,.349,.481,.349);
          }
          badge(m.root,"DC  /  "+String(i+1).padStart(2,"0"),-.742,3.034,4.287,3.865,.88,"#003f9b");
        }else if(type==="solar"){solarArray(m);
        }else if(type==="wind"){
          b(0x7eab64,0,.43,0,11.278,.15,12.5);
          for(const sign of [-1,1]){
            const x=sign*2.72,z=-sign*2.7;
            t("H",ivory,x,4.64,z,.72,8.55,.72);
            t("T",steel,x,.559,z,1.806,.336,1.806);
            b(light,x,8.918,z,.766,.686,1.557);
            const fan=model(m.root,x,8.889,z+.844);
            for(let k=0;k<3;k++){
              const a=k*Math.PI*2/3;
              fan.box(ivory,Math.cos(a)*1.675,Math.sin(a)*1.675,0,3.28,.22,.085,0,a);
              fan.box(0xec543b,Math.cos(a)*3.38,Math.sin(a)*3.38,0,.28,.214,.086,0,a);
            }
            fan.shape("S",ivory,0,0,.05,.65,.65,.68);
            turners.push({i,fan:fan.finish(false)});
          }
          shed(3.52,3.459,2.634,2.14,1.77,0x289184);
        }else if(type==="gas"){
          shed(-1.21,-1.236,7.281,7.735,3.982,0xe67231);
          railing(-1.175,4.617,2.409,6.87);
          for(let j=0;j<2;j++){
            t("T",steel,2.841+j*.251,2.796,-1.143,.171,7.869,.171,0,0,Math.PI/2);
            b(graphite,2.903,.978,1.797,.328,1.136,.244);
          }
          for(let k=0;k<3;k++){
            const x=-3.56+k*2.367;
            exhaust(x,-3.075,6.753,5.226,.823);
            t("T",steel,x,4.688,.183,1.347,3.38,1.346,0,0,Math.PI/2);
            const vat=-4.14+3.065*k;
            for(let n=0;n<4;n++)t("T",alloy,x,4.688,-.979+n*.778,1.417,.103,1.417,0,0,Math.PI/2);
            t("T",graphite,x,4.699,1.883,1.235,.096,1.235,0,0,Math.PI/2);
            for(let n=0;n<5;n++)b(steel,x,4.556+n*.128,1.942,1.016,.051,.082);
            for(let n=0;n<6;n++)t("T",light,x,4.758+n*.626,-3.075,.899,.061,.899);
            t("W",steel,x,6.832,-3.075,1.582,.11,1.582);
            for(let n=0;n<10;n++){
              const a=n*Math.PI/5,dx=Math.sin(a),dz=Math.cos(a);
              b(brass,x+dx*.735,7.091,-3.075+dz*.735,.036,.447,.036);
              b(brass,x+Math.sin(a+.314)*.696,7.32,-3.075+Math.cos(a+.314)*.696,.47,.039,.041,a+.314);
            }
            t("W",alloy,4.139,2.49,vat,2.368,4.228,2.368);
            for(let n=0;n<5;n++)t("W",steel,4.139,.501+n*.996,vat,2.418,.072,2.418);
            t("W",steel,4.139,4.629,vat,.76,.112,.76);
            t("T",coal,4.139,4.762,vat,.288,.238,.288);
            for(const s of [-1,1])b(steel,4.139+.209*s,2.651,vat+1.207,.038,4.413,.044);
            for(let n=0;n<15;n++)b(steel,4.139,.744+.28*n,vat+1.218,.473,.029,.044);
            b(brass,3.29,2.202,-4.14+3.065*k,3.184,.159,.176);
          }
          badge(m.root,"GAS  ·  48",-1.27,2.525,2.713,3.454,.844);
        }else{
          shed(0,1.996,9.41,3.928,3.89,0x168d93);
          for(const sign of [-1,1]){
            const x=sign*2.625;
            for(let k=0;k<15;k++){
              const width=3.014+1.587*Math.pow((k-9)/9,2);
              t("T",k===12?0x9e5d49:0xc4c9bf,x,1.055+.497*k,-2.696,width,.54,width);
            }
            t("T",navy,x,8.301,-2.696,3.134,.135,3.134);
            t("T",steel,x,.725,-2.696,4.04,.913,4.04);
            for(let k=0;k<6;k++){
              const mist=model(m.root,x,8.56,-2.696);
              mist.shape("S",0xe2eee9,0,0,0,1.278,1.224,1.235);
              haze.push({i,x,puff:mist.finish(false),offset:k/6+rng()*.04});
            }
          }
          badge(m.root,"UNIT  01",0,2.652,4.061,3.2,.813);
        }
        sedan(m,-3.464,5.309,0x3d6174,.641,.39);
      }
      let pickets=null,security=null,guardCar=null,guards=[],signs=[],hearing=null,gateClose=false;
      async function castAt(host,id,index,scale=1){
        try{
          const actor=await castMember(id,index);
          let ancestor=host;
          while(ancestor.parent)ancestor=ancestor.parent;
          if(released||ancestor!==view){actor.dispose();return;}
          host.children.forEach(c=>c.visible=false);
          host.actor=actor;host.add(actor.body);actor.body.scale.setScalar(scale);
          actor.body.rotation.y=id==="security"?Math.PI/2:id==="crossover"?Math.PI:0;
          // Imported PBR surfaces share the studio environment. Match its
          // intensity to the district instead of leaving the daytime fill on.
          actor.body.traverse(o=>{
            if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
            o.material.envMapIntensity=game.night?.067:id==="crawler"?.26:.48;
            o.material.userData.crawler=id==="crawler";
            districtFinishes.add(o.material);
          });
          if(id==="crawler"){
            const lamp=new THREE.SpotLight(0xffe3ad,0,17,.58,.64,1.75);
            lamp.position.set(0,2.64,1.02);lamp.target.position.set(0,.18,6.6);
            actor.body.add(lamp,lamp.target);
            const rear=new THREE.PointLight(0xff3215,0,3.6,1.6);
            rear.position.set(0,1.32,-2.65);actor.body.add(rear);
            const lens=new THREE.MeshStandardMaterial({color:0xb50705,emissive:0xff1600,roughness:.26,metalness:.28});
            const bezels=new THREE.MeshStandardMaterial({color:0x33343a,roughness:.47,metalness:.62});
            for(const d of [-1,1]){
              const surround=new THREE.Mesh(kitGeo.B,bezels),brake=new THREE.Mesh(kitGeo.B,lens);
              surround.position.set(d*.68,1.692,-2.146);surround.scale.set(.194,.141,.046);
              brake.position.set(d*.68,1.693,-2.172);brake.scale.set(.153,.104,.019);
              actor.body.add(surround,brake);
            }
            host.lights={lamp,rear,lens};
          }
          if(["activist","organizer","neighbor","planner","chair","councilor","security"].includes(id)){
            const under=new THREE.Mesh(new THREE.PlaneGeometry(1.04,.73),foliageMats.D.clone());
            under.rotation.x=-Math.PI/2;under.position.y=.009;under.material.opacity=.83;actor.body.add(under);
          }
          // The district sun map is cached between building changes. A moving
          // vehicle must not leave its shadow baked into the road behind it.
          if(id==="crawler"||id==="crossover"){
            actor.body.traverse(o=>{if(o.isMesh)o.castShadow=false;});
            const contact=new THREE.Mesh(new THREE.PlaneGeometry(id==="crawler"?5.5:3.8,7.4),foliageMats.D.clone());
            contact.rotation.x=-Math.PI/2;contact.position.y=.012;
            contact.material.opacity=.94;contact.renderOrder=1;actor.body.add(contact);
          }
          shadow.needsUpdate=true;needsDistrictFrame=true;
        }catch{ /* Retain procedural geometry on an unavailable connection. */ }
      }
      function councilStage(){
        const open=panel==="event"&&game.events[0]==="council";
        ui.classList.toggle("at-hearing",open);
        if(!open){discard(hearing);hearing=null;return;}
        if(hearing)return;
        hearing=group(view,-6,.052,27.4);
        const podium=model(hearing,0,0,.724);
        podium.box(0x362c28,0,.545,0,.619,1.024,.382);
        podium.box(0x1a334a,0,.661,.195,.526,.732,.035);
        for(const d of [-1,1]){
          podium.box(0x805e41,d*.29,.565,.207,.047,1.02,.04);
          podium.shape("T",0x223343,d*.164,1.209,-.047,.013,.342,.013,0,0,-.437);
          podium.shape("T",0x20252a,d*.164,1.36,-.132,.036,.106,.036,0,0,Math.PI/2);
        }
        podium.box(0x573e2b,0,.074,0,.724,.134,.419);
        podium.box(0x744f34,0,1.085,0,.77,.083,.499);
        podium.shape("T",0xcba668,0,.709,.223,.391,.017,.391,0,0,Math.PI/2);
        podium.shape("T",navy,0,.709,.235,.354,.016,.354,0,0,Math.PI/2);
        badge(podium.root,region.code,0,.729,.25,.218,.157,"#14263c","#e4c389");
        badge(podium.root,region.city.toUpperCase(),0,.396,.231,.488,.088,"#152f44","#f4dfb0");
        podium.finish();
        for(const [j,id] of ["planner","chair","councilor"].entries()){
          const speaker=group(hearing,(j-1)*.99,0,j===1?.26:0);
          speaker.rotation.y=(1-j)*.27;
          castAt(speaker,id,j);
        }
      }
      function locals(){
        refreshCommons();skyline();
        discard(pickets);discard(security);discard(guardCar);
        signs=[];guards=[];pickets=group();security=group();guardCar=null;
        shadow.needsUpdate=true;
        if(game.phase!=="town")return;
        function person(parent,x,z,c,picket){
          const p=model(parent,x,deckY(x,z)+.006,z);
          p.box(c,0,.655,0,.45,.577,.297);
          p.shape("S",0xdca47e,0,1.131,0,.408,.438,.392);
          p.box(picket?0x5e3e2c:navy,0,1.317,0,.406,.175,.393);
          for(const side of [-1,1]){
            p.box(navy,.123*side,.216,0,.15,.43,.195);
            p.box(c,.282*side,picket?.941:.677,0,.146,.446,.17,0,-side*(picket?.345:.131));
          }
          if(!picket){p.box(brass,0,.849,.003,.484,.084,.312);p.box(navy,0,1.301,.24,.413,.038,.184);}
          return p.finish(false);
        }
        const n=Math.min(14,Math.floor(game.heat/5));
        const slogans=["NO AI","NO DATA CENTERS","WATER FOR HOMES","STOP AI","NO SERVER FARMS","SAVE OAKS"];
        for(let i=0;i<n;i++){
          const p=person(pickets,-11.15+(i%7)*1.51+Math.floor(i/7)*3.7,25.52-Math.floor(i/7)*.82+.12*Math.sin(i*4.37),[0xc04a39,0x3685a8,0xec9544,0x6e7355][i%4],true);
          if(i%2===0){
            const pole=model(p);pole.box(0x8f582e,.34,1.543,.12,.05,1.491,.054);
            pole.box(ivory,.34,2.26,.12,1.532,.728,.085);pole.finish(false);
            badge(p,slogans[i/2%slogans.length],.34,2.27,.18,1.462,.543,"#fff6da","#b32e1b");
          }
          const id=["activist","organizer","neighbor","activist","neighbor","organizer","neighbor"][i%7];
          p.rotation.y=Math.sin(i*8.7)*.39;
          castAt(p,id,i,.96+.067*(i%3));
          signs.push(p);
        }
        if(game.guards){
          const hut=model(security,3.57,0,25.23);
          hut.box(navy,0,1.04,0,2.755,1.856,2.03);hut.box(0x73b0c4,0,1.463,0,2.816,.66,2.116);
          hut.box(brass,0,2.04,0,3.05,.225,2.32);hut.finish();
          badge(security,"SECURITY",3.57,.785,26.271,2.414,.585);
          for(let k=0;k<game.guards;k++){
            const patrol=person(security,5.6+k*2.22,25.01,0x26374a,false);
            castAt(patrol,"security",k,1+.031*(k%2));guards.push(patrol);
          }
          const car=model();sedan(car,0,0,navy,.964);
          car.box(ivory,0,.697,0,1.486,.245,1.629);
          car.box(0xe96327,0,1.19,0,.983,.131,.24);guardCar=car.finish(false);guardCar.position.set(27.1,.11,17);
        }
      }
      function makeCat(){
        const m=model(),b=m.box,t=m.shape;
        const y=0xffa718,deep=0xe4760b,rubber=0x1b2530;
        b(0x383d3f,0,.799,.03,2.115,.867,3.78);
        for(const side of [-1,1]){
          const x=side*1.126;
          b(rubber,x,.612,.07,.793,1.095,3.745);
          for(let j=0;j<5;j++){
            const z=-1.46+j*.756;
            t("T",0x43494f,x,.606,z,1.04,.841,1.04,0,Math.PI/2);
            t("T",j%4?0x686761:deep,x,.606,z,.718,.857,.718,0,Math.PI/2);
            t("T",navy,x,.606,z,.364,.899,.364,0,Math.PI/2);
          }
          for(let j=0;j<15;j++)for(const d of [-1,1])b(0x41464b,x,.612+d*.531,-1.743+.255*j,.842,.144,.164);
          b(y,x,1.21,.095,.824,.186,3.947);
          b(deep,side*1.355,.756,1.523,.195,.311,2.62,0,0,.191);
          b(steel9,side*1.236,1.132,1.957,.121,.132,2.015,0,0,.628);
          b(y,side*1.236,1.443,1.55,.237,.224,1.141,0,0,.628);
        }
        b(y,0,1.581,0,1.913,.72,3.886);
        b(navy,0,1.755,1.962,1.627,.648,.078);
        for(let j=0;j<8;j++)b(coal,-.686+j*.196,1.755,2.016,.077,.53,.075);
        b(deep,0,1.926,1.169,1.741,.286,1.638);
        b(navy,0,2.537,-.74,1.884,1.482,1.911);
        b(0x428193,0,2.632,-.74,1.921,1.038,1.95);
        for(const sign of [-1,1])for(const a of [-1,1])b(rubber,.945*sign,2.618,-.74+a*.961,.121,1.427,.131);
        b(y,0,3.401,-.74,2.264,.223,2.269);
        b(navy,0,3.527,-.782,1.244,.094,1.16);
        for(const sign of [-1,1]){
          b(0xfff2b0,sign*.739,3.235,.336,.363,.176,.152);
          b(0xd94020,sign*.792,1.635,-1.993,.253,.209,.152);
        }
        t("T",navy,.608,2.593,.795,.184,1.499,.184);
        t("T",0x303132,.608,3.315,.795,.32,.149,.32);
        t("T",0xff6513,-.69,3.649,-.939,.24,.313,.24);
        b(deep,0,.767,2.806,4.12,1.221,.28);
        b(steel9,0,.675,2.984,4.205,1.118,.129,0,0,-.2);
        b(0xe0e3dd,0,.218,3.139,4.252,.191,.201);
        for(let j=-4;j<=4;j++)b(coal,j*.455,.272,3.236,.082,.082,.065);
        for(const sign of [-1,1])b(y,sign*2.029,.792,2.984,.152,1.283,.685);
        for(let j=-3;j<=3;j++)b(navy,j*.51,.801,2.603,.139,1.002,.121);
        const root=m.finish(false);root.position.set(0,.09,9);root.rotation.y=-Math.PI;
        badge(root,"D–09",0,1.609,-2.008,1.159,.417,"#242f38","#ffc933");
        root.children.at(-1).rotation.y=Math.PI;return root;
      }
      const steel9=0xacb5bb,cat=makeCat(),keys=new Set();
      cat.scale.setScalar(.812);
      let followBlade=false;
      castAt(cat,"crawler",0,1.13);
      // Road deck, crosswalk, sidewalk and sod all have different elevations.
      // Sample the same grid used by the district builder for the track shoes.
      function deckY(x,z){
        const dx=Math.abs(x-28*Math.round(x/28)),dz=Math.abs(z-9-18*Math.round((z-9)/18));
        if(dz<1.85)return dx<2.75?.061:.039;
        if(dx<1.77)return .035;
        return dx<1.94||dz<2.29?.111:.144;
      }
      // One bounded draw call for both tracks. Space imprints by distance
      // instead of time so a slow turn never paints a solid black stripe.
      const [trackCanvas,trackInk]=makeCanvas(256,64);
      trackInk.fillStyle="rgba(22,16,9,.6)";
      for(const left of [19,185]){
        trackInk.fillRect(left,5,52,52);
        for(let k=0;k<3;k++)trackInk.fillRect(left-2,8+k*17,56,6);
        trackInk.clearRect(left+24,0,3,64);
      }
      const trackMap=new THREE.CanvasTexture(trackCanvas);
      const tracks=new THREE.InstancedMesh(new THREE.PlaneGeometry(2.78,.51).rotateX(-Math.PI/2),
        new THREE.MeshBasicMaterial({map:trackMap,transparent:true,opacity:.45,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),112);
      tracks.userData.ownsMap=true;tracks.frustumCulled=false;tracks.count=0;view.add(tracks);
      const stamp=new THREE.Matrix4();
      let stampIndex=0,markX=0,markZ=9;
      function groundCrawler(){
        const p=cat.position;
        p.y=deckY(p.x,p.z);
        if(cat.lights){
          const {rear,lamp,lens}=cat.lights,brake=Math.abs(velocity)<.17||velocity<0;
          lamp.intensity=game.night?98:wetness.value?22:0;
          rear.intensity=game.night?(brake?.123:.057):0;
          lens.emissiveIntensity=game.night?(brake?4.8:1.7):brake?.75:.14;
        }
        const distance=Math.hypot(p.x-markX,p.z-markZ);
        if(distance<.46)return;
        if(distance<2.6&&Math.abs(velocity)>.05){
          const n=Math.round(distance/.46);
          for(let i=1;i<=n;i++){
            const x=markX+(p.x-markX)*i/n,z=markZ+(p.z-markZ)*i/n;
            stamp.makeRotationY(cat.rotation.y).setPosition(x,deckY(x,z)+.003,z);
            tracks.setMatrixAt(stampIndex++%112,stamp);
          }
          tracks.count=Math.min(112,stampIndex);tracks.instanceMatrix.needsUpdate=true;
        }
        markX=p.x;markZ=p.z;
      }
      let route=[],targetLot=-1,velocity=0,jolt=0,lastTrack=0;
      const engineStop=()=>{route=[];targetLot=-1;keys.clear();velocity=0;};
      let streets=null;
      const falling=[];
      function fixture(m,i,x,z){
        const kind=streetAssets[i].kind,b=m.box,t=m.shape;
        if(kind==="tree")tree(m,x,z,2.6,seededRand(91+i));
        if(kind==="lamp"){
          t("T",0x273849,x,1.44,z,.09,2.72,.09);
          t("T",0x42505c,x,.35,z,.18,.62,.18);
          b(0x495361,x,2.8,z+.32,.118,.103,.79);
          b(0xffe5af,x,2.756,z+.72,.209,.109,.38);
        }
        if(kind==="rail"){
          for(const dx of [-1,0,1])b(0x69472d,x+dx,.634,z,.118,1.13,.126);
          for(const h of [.46,.94])b(0xaf875b,x,h,z,2.35,.127,.079);
        }
        if(kind==="hydrant"){
          t("T",0x8d3020,x,.43,z,.27,.71,.27);
          t("S",0xc34124,x,.8,z,.32,.24,.32);
          t("T",0xd03017,x,.58,z,.49,.16,.16,0,Math.PI/2);
          t("T",brass,x,.7,z,.31,.047,.31);
        }
      }
      function refreshStreet(){
        discard(streets);const m=model();
        streetAssets.forEach(({x,z,kind},i)=>{
          if(!game.broken.includes(i)){fixture(m,i,x,z);return;}
          const r=seededRand(477+i);
          m.shape("D",0xffffff,x,.18,z,2.8,1,1.36);
          for(let k=0;k<10;k++)m.box(k%3?0x594b3f:0xa39078,x+1.72*(r()-.5),.155+r()*.122,z+.91*(r()-.5),.07+r()*.36,.053+r()*.122,.12,r()*4,r()*.45);
          if(kind==="tree"||kind==="rail"){
            for(let k=0;k<3;k++)m.box(0x92643f,x+.38*k,.23,z+.18*k,1.52,.16,.15,r()-.42);
          }else if(kind==="lamp"){
            m.box(0x313e4a,x+.91,.21,z,2.18,.105,.1,.28);
            m.box(0x384653,x+2.08,.219,z-.3,.42,.15,.25,.19);
          }else m.shape("S",0x436a79,x,.194,z,2.08,.026,1.26);
        });
        streets=m.finish();shadow.needsUpdate=needsDistrictFrame=true;
      }
      function strike(i,dx){
        if(!damageStreet(game,i))return;
        const {x,z}=streetAssets[i];
        if(!STILL){
          const m=model(view,x,0,z);fixture(m,i,0,0);
          falling.push({node:m.finish(),age:0,dir:dx>=0?-1:1});
          for(let j=0;j<5;j++)dust(x,z,false);
          jolt=.37;
        }
        refreshStreet();saveCity();crash();renderUI();note(game.news);
      }
      // Split the large wall and roof sections along their local axes. An
      // impact travels from the blade to the back wall, then the roof falls.
      function fracture(node){
        const wall=new THREE.Matrix4(),sub=new THREE.Matrix4(),parts=[],paint=new THREE.Color();
        for(const mesh of node.children){
          if(!mesh.isInstancedMesh||mesh.geometry!==kitGeo.B)continue;
          const size=new THREE.Vector3(),p=new THREE.Vector3();
          for(let i=0;i<mesh.count&&parts.length<420;i++){
            mesh.getMatrixAt(i,wall);size.setFromMatrixScale(wall);p.setFromMatrixPosition(wall);
            if(p.y<.74||Math.max(size.x,size.y,size.z)<2.38||size.x*size.y*size.z<1.75)continue;
            mesh.getColorAt(i,paint);
            const nx=Math.max(1,Math.ceil(size.x/1.45)),ny=Math.max(1,Math.ceil(size.y/1.08)),nz=Math.max(1,Math.ceil(size.z/1.46));
            for(let j=0;j<nx;j++)for(let k=0;k<ny;k++)for(let l=0;l<nz;l++){
              if(j&&j<nx-1&&k&&k<ny-1&&l&&l<nz-1)continue;
              sub.makeScale(1/nx,1/ny,1/nz).setPosition((j+.5)/nx-.5,(k+.5)/ny-.5,(l+.5)/nz-.5);
              parts.push([sub.clone().premultiply(wall),paint.clone()]);
            }
            mesh.setMatrixAt(i,sub.makeScale(0,0,0));
          }
          mesh.instanceMatrix.needsUpdate=true;
        }
        if(!parts.length)return;
        const fragments=new THREE.InstancedMesh(kitGeo.B,common,parts.length);
        parts.forEach(([matrix,c],i)=>{fragments.setMatrixAt(i,matrix);fragments.setColorAt(i,c);});
        fragments.castShadow=fragments.receiveShadow=true;fragments.frustumCulled=false;node.add(fragments);
      }
      function demolish(node){
        fracture(node);
        const chunks=[],axis=new THREE.Vector3(),point=new THREE.Vector3(),mat=new THREE.Matrix4();
        const r=seededRand(selected*708+39);
        node.traverse(mesh=>{
          if(!mesh.isInstancedMesh){if(mesh.isMesh)mesh.visible=false;return;}
          for(let i=0;i<mesh.count;i++){
            mesh.getMatrixAt(i,mat);point.setFromMatrixPosition(mat);
            if(point.y<.21)continue;
            const delta=point.clone().multiplyScalar(-1);
            const pivot=new THREE.Matrix4().makeTranslation(delta.x,delta.y,delta.z).multiply(mat);
            const n=axis.set(r()-.5,r()-.5,r()-.5).normalize().clone();
            const height=Math.max(.02,point.y-.218),impact=Math.sqrt(2*height/11.4);
            chunks.push({mesh,i,pivot,n,point:point.clone(),height,impact,dx:r()*1.87-.925-point.x*.128,dz:r()*1.05-1.19,
              spin:(r()-.5)*3.46,delay:.36*THREE.MathUtils.clamp((5-point.z)*.1,0,1)+r()*.172+.037*Math.min(6,point.y)});
          }
          mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        });
        return t=>{
          for(const a of chunks){
            const time=Math.max(0,2.13*t-a.delay),after=Math.max(0,time-a.impact);
            const fall=Math.min(a.height,5.7*time*time),slide=Math.min(time,a.impact)+.16*(1-Math.exp(-6*after));
            const bounce=Math.max(0,after*(1.94*a.impact-5.7*after));
            mat.makeRotationAxis(a.n,a.spin*slide);
            const flatten=1-.89*THREE.MathUtils.smoothstep(after,0,.34);
            mat.scale(axis.set(1,flatten,1));
            mat.setPosition(a.point.x+a.dx*slide,a.point.y-fall+bounce,a.point.z+a.dz*slide);
            a.mesh.setMatrixAt(a.i,mat.multiply(a.pivot));
          }
          for(const mesh of node.children)if(mesh.isInstancedMesh)mesh.instanceMatrix.needsUpdate=true;
        };
      }
      // Density and light falloff for camera-facing, overlapping dust plumes.
      // One shared map also drives the smoke in the final sequence.
      const dustMap=(()=>{
        const [art,g]=makeCanvas(256,256),r=seededRand(18380);
        for(let i=0;i<184;i++){
          const d=r()**.72*88,a=r()*6.283,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d;
          const size=9+(1-d/110)*r()*55,grad=g.createRadialGradient(x,y,0,x,y,size);
          grad.addColorStop(0,"rgba(255,255,255,.24)");grad.addColorStop(1,"rgba(255,255,255,0)");
          g.fillStyle=grad;g.fillRect(x-size,y-size,2*size,2*size);
        }
        return new THREE.CanvasTexture(art);
      })();
      function plume(color){
        return new THREE.Sprite(new THREE.SpriteMaterial({map:dustMap,color,depthWrite:false,transparent:true,rotation:rng()*6.283}));
      }
      function dust(x,z,big){
        if(STILL)return;
        const amount=big?56:1;
        for(let j=0;j<amount&&particles.length<140;j++){
          const smoke=!big||j%2===0;
          const node=smoke?plume(game.night?0x857d76:j%4===0?0xb8a590:0xe2d7c3):new THREE.Mesh(kitGeo.B,new THREE.MeshLambertMaterial({color:[0xaf6a4b,0xa78c69,0x504e4a,0xffe8c4,0x8598a2][j%5],transparent:true}));
          node.position.set(x+(rng()-.5)*(big?8:1),big?.55+rng()*2:.32,z+(rng()-.5)*(big?6:.8));
          const scale=big?(smoke?2.22:.36):.58;
          const speed=v3((rng()-.5)*7,smoke?1.5+rng()*2:4+rng()*6,(rng()-.5)*6);
          node.rotation.set(rng()*3,rng()*3,rng()*3);
          particles.push({node,speed,smoke,t:big?-.18-rng()*.59:0,scale,dur:big?1.73+rng()*.68:.54});view.add(node);
        }
      }
      function crash(){
        if(!audioOn||!window.AudioContext)return;
        try{
          fx??=new AudioContext();if(fx.state==="suspended")fx.resume().catch(()=>{});
          const buf=fx.createBuffer(1,Math.ceil(fx.sampleRate*.96),fx.sampleRate),data=buf.getChannelData(0);
          let rumble=0;
          for(let i=0;i<data.length;i++){
            const t=i/fx.sampleRate,n=Math.random()*2-1;
            rumble+=.044*(n-rumble);
            data[i]=(.9*rumble+.11*n*(Math.sin(33*t)**8))*Math.exp(-3.84*t);
          }
          const src=fx.createBufferSource();src.buffer=buf;src.connect(fx.destination);src.start();
        }catch{}
      }
      function sendDozer(i){
        if(game.hold)return note("Work stopped. Advance a quarter first.");
        if(game.lots[i]!=="owned"){inspectLot(i);return;}
        const {x,z}=lots[i],here=cat.position,road=9+z;
        const current=THREE.MathUtils.clamp(9+18*Math.round((here.z-9)/18),-27,27);
        const lane=Math.round(here.x/28)*28;
        route=[];
        if(Math.abs(here.z-current)>1.3)route.push([here.x,current]);
        if(current!==road)route.push([lane,current],[lane,road]);
        route.push([x,road],[x,z+1.6]);targetLot=i;selected=i;
        panel="";tool="doze";aimAt(i,true);renderUI();
      }
      function collapse(i,industrial=false){
        const error=boardMove(game,industrial?"dismantle":"doze",i);
        if(error){engineStop();note(error);return;}
        const {x,z}=lots[i];
        engineStop();selected=i;crash();jolt=STILL?0:1;dust(x,z,true);
        game.news=industrial?"Building demolished. Output and operating costs updated. No resale proceeds.":[region.city+" loses a home. The shareholders send their warmest congratulations.",
          "The neighborhood watch has renamed itself the neighborhood witness.",
          "A lawn flamingo was recovered unharmed. The house was less fortunate."][i%3];
        saveCity();
        if(!STILL){
          wreck={i,step:demolish(lotObjects[i]),age:0};
          panel="";renderUI();
        }else finishWreck(i);
      }
      let wreck=null;
      function finishWreck(i){
        wreck=null;parcel(i);locals();tool=cityBook(game).supply?"hall":"power";
        panel=game.events.length?"event":"lot";renderUI();
      }
      function moveDozer(dt,now){
        if(game.phase!=="town"||panel&&panel!=="lot"||wreck)return;
        const held=(a,b)=>Number(keys.has(a)||keys.has(b));
        const throttle=held("KeyW","ArrowUp")-held("KeyS","ArrowDown");
        const steer=held("KeyD","ArrowRight")-held("KeyA","ArrowLeft");
        const pos=cat.position;
        if(throttle||steer){
          if(targetLot>=0){route.length=0;targetLot=-1;renderUI();}
          cat.rotation.y-=steer*dt*2.49;
          velocity+=(throttle*(throttle<0?6:10)-velocity)*Math.min(1,dt*6.5);
        }else if(route.length){
          const [x,z]=route[0],d=Math.hypot(x-pos.x,z-pos.z);
          if(d<.26){route.shift();if(!route.length&&targetLot>=0)collapse(targetLot);return;}
          const a=Math.atan2(x-pos.x,z-pos.z);
          const delta=Math.atan2(Math.sin(a-cat.rotation.y),Math.cos(a-cat.rotation.y));
          cat.rotation.y+=THREE.MathUtils.clamp(delta,-dt*6.8,dt*6.8);
          velocity=Math.abs(delta)>.35?0:Math.min(15,d/dt,Math.max(5,d*3));
        }else velocity*=Math.max(0,1-dt*9);
        if(Math.abs(velocity)<.03)return;
        const x=pos.x+Math.sin(cat.rotation.y)*velocity*dt,z=pos.z+Math.cos(cat.rotation.y)*velocity*dt;
        if(!route.length&&(Math.abs(x)>28||Math.abs(z)>27)){velocity=0;return;}
        if(targetLot<0&&tool==="doze"&&!game.hold){
          const near=(px,pz)=>Math.hypot(px-x,pz-z)<1.02;
          if(signs.some(p=>near(p.position.x,p.position.z))&&streetIncident(game)){
            engineStop();gateClose=false;cat.position.set(0,.12,9);panel="event";saveCity();renderUI();return;
          }
          const hit=streetAssets.findIndex((a,i)=>!game.broken.includes(i)&&near(a.x,a.z));
          if(hit>=0)strike(hit,x-pos.x);
        }
        for(const lot of lots){
          const i=lot.i;
          if(game.lots[i]==="land")continue;
          const own=game.lots[i]==="owned",other=game.lots[i]==="home";
          const dx=Math.abs(x-lot.x),dz=Math.abs(z-lot.z);
          if(own&&tool==="doze"&&dx<5.03&&dz<4.98&&(targetLot===i||targetLot<0)){
            collapse(i);return;
          }
          if(!route.length&&dx<(own||other?5.37:5.92)&&dz<(own||other?4.57:6.23)){
            if(selected!==i||panel!=="lot"){inspectLot(i,false);}
            velocity=0;return;
          }
        }
        pos.set(x,deckY(x,z),z);
        if(now-lastTrack>109&&Math.abs(velocity)>2&&!STILL){
          lastTrack=now;
          dust(x-Math.sin(cat.rotation.y)*1.81,z-Math.cos(cat.rotation.y)*1.81,false);
        }
        if(!route.length&&zoom>1.3){focusX=pos.x;focusZ=pos.z;}
      }
      const paths9={
        rain:"M5 15a4 4 0 0 1 0-8 6 6 0 0 1 11.5-.4A4.3 4.3 0 0 1 19 15M8 13l-2 6m7-6-3 9m8-9-2 6",
        lab:"M10 2h4m-3 0v7L4 19q-1 3 2 3h12q3 0 2-3L13 9V2M8 14h8M11 17h.1m3 2h.1",
        moon:"M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z",day:"M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10",
        city:"M2 21h20M4 21V9h5v12m0 0V3h7v18m0-13h4v13M12 6h1m-1 4h1m-1 4h1",
        buy:"M2 11 12 3l10 8m-17-1v11h14V10M9 21v-7h6v7",
        doze:"M3 15h13a3 3 0 0 1 0 6H5a3 3 0 0 1-2-6zM5 15V5h7l2 6h3v4M5 11h9M3 5h10m6 13h2l-1-8m1 8 2 3",
        power:"M14 2 4 14h7l-1 8 10-13h-7z",
        hall:"M3 3h18v8H3zm0 10h18v8H3zM6 7h2m-2 10h2m7-10h2m-2 10h2",
        money:"m2 8 10-5 10 5v2H2zM5 13v5m5-5v5m4-5v5m5-5v5M2 21h20",
        guard:"M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6",
        menu:"M3 5h18M3 12h18M3 19h18",close:"m5 5 14 14M19 5 5 19",play:"M6 3v18l14-9z",pause:"M8 5v14m8-14v14",
        zoom:"M4 12h16M12 4v16",minus:"M4 12h16",reset:"M4 9a9 9 0 1 1 0 6M4 3v6h6",
        rotate:"M8 4h7a7 7 0 1 1 0 14H6M8 13l-5 5 5 5",
        staff:"M4 12a8 8 0 0 1 16 0M9 9V3h6v6M2 13h20v3H2zm5 4a5 5 0 0 0 10 0",
        heat:"M11 22q-9-3-6-11l3 2Q6 7 13 2q0 5 5 9 5 8-4 11l-1-5z",
        arrow:"M3 12h17m-6-7 7 7-7 7",sound:"M3 9h5l5-5v16l-5-5H3zM17 9q3 3 0 6m3-9q6 6 0 12",
        target:"M2 12h5m10 0h5M12 2v5m0 10v5M12 4a8 8 0 1 1 0 16 8 8 0 1 1 0-16"
      };
      const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths9[k]+'"/></svg>';
      const button=(action,title,style="",disabled=false,extra="")=>'<button type="button" data-ee="'+action+'" class="'+style+'" '+(disabled?"disabled ":"")+extra+'>'+title+'</button>';
      const toolButton=(a,title,icon=a)=>button(a,ico(icon),'ee-square',false,'aria-label="'+title+'" title="'+title+'"');
      const brand9='<div class="ee-brand"><svg viewBox="0 0 215 152" aria-hidden="true">  <g fill="#0af">    <path d="M0 21h35v131H0zm180 0h35v131h-35zM81.5 62l26 19.5 26-19.5v90h-52z"/>    <path fill="#005dc9" d="M35 21L61 0h6v6L42 25zm145 0L154 0h-6v6l25 19zM44 34l26 19.5V117l-26 33zm127 0l-26 19.5V117l26 33z"/>    <path fill="#55cbff" d="M0 21L42 0h19L35 21zm215 0L173 0h-19l26 21zM42 24L66 5l41.5 31.5L149 5l24 19-65.5 49z"/>  </g></svg><div>ODC Matrix<small>'+region.city.toUpperCase()+'</small></div></div>';
      const nav9=()=>'<div class="ee-maptools">'+toolButton("plus","Zoom in","zoom")+toolButton("minus","Zoom out")+toolButton("rotate","Rotate district")+toolButton("fit","Center map","target")+toolButton("lighting",game.night?"Daylight":"Evening view",game.night?"day":"moon")+
        button("rain",ico("rain"),"ee-square",false,'aria-label="Wet streets" title="Wet streets" aria-pressed="'+!!wetness.value+'"')+'</div>';
      const title9=(label,title)=>'<div class="ee-kicker">'+label+'</div><h2>'+title+'</h2>';
      const line9=(a,b)=>'<div class="ee-line"><span>'+a+'</span><b>'+b+'</b></div>';
      const cta9=(action,title,disabled=false)=>button(action,title+ico("arrow"),"ee-cta",disabled);
      function offerCards(first){
        const quote=first?campusQuote(game):null;
        return FINANCE.map((o,i)=>{
          if(first&&i===2)return "";
          const locked=game.offers.filter(v=>v.id===i).length>=[3,2,1][i];
          const terms=["Give up "+region.stake+"% of gross revenue. No repayments.","Pay "+funds(region.rate)+" each quarter for 24 quarters. Keep your shares.","One deal only. The stadium becomes Server Stadium."][i];
          const forecast=quote?.offers[i];
          const amounts=forecast?'<span class="ee-return"><span class="'+(forecast.balance<0?"red":"")+'">'+funds(Math.abs(forecast.balance))+(forecast.balance<0?" short":" left")+'</span><span class="'+(forecast.net<0?"red":"mint")+'">'+(forecast.net>=0?"+":"")+funds(forecast.net)+' / q</span></span>':"";
          return button("raise"+i,'<strong>'+o.name+'<b>+'+funds(o.cash)+'</b></strong><span>'+terms+'</span>'+amounts,"ee-option",locked);
        }).join("");
      }
      function countries(){
        return '<div class="ee-countries" role="group" aria-label="Campaign country">'+Object.entries(REGIONS).map(([id,r])=>{
          const current=regionId===id,slot=current?game:loadRegion(id);
          const progress=slot.phase==="town"?" · "+engineering(slot)+" EP":"";
          return button("country"+id,'<i class="ee-flag '+id+'"></i><span>'+r.name+progress+'</span>',"ee-country",false,'aria-pressed="'+current+'" title="'+r.city+progress+'"');
        }).join("")+'</div>';
      }
      function showProposal(){
        const plan=campusQuote(game);
        game.sites.forEach((i,k)=>parcel(i,false,game.phase==="capital"&&blueprint?(k?"hall":plan.source):null));
      }
      function surveyBar(){
        const s=game,capital=s.phase==="capital",quote=campusQuote(s);
        if(survey){
          const i=s.sites[slot];
          return '<aside class="ee-survey"><div><small>Street survey &nbsp; / &nbsp; Lot '+(slot?"B":"A")+'</small><strong>'+street(i)+'</strong></div>'+
            button("previous","‹","",false,'aria-label="Previous house"')+
            button("next","›","",false,'aria-label="Next house"')+
            button("overhead","Done","ee-confirm")+'</aside>';
        }
        if(capital)return '<div class="ee-lens ee-compare">'+["Today","Proposed"].map((name,i)=>button(i?"proposal":"before",name,"",false,'aria-pressed="'+(blueprint===!!i)+'"')).join("")+'</div>';
        return '<div class="ee-lens">'+button("survey",ico("target")+"Street view","","", 'aria-label="Survey selected lot at street level"')+'</div>';
      }
      function generationPlan(quote){
        return '<div class="ee-plants" role="group" aria-label="Choose the generator for lot A">'+Object.entries(SOURCES).map(([k,p])=>
          button("supply-"+k,'<strong>'+p.name.replace(" plant","").replace(" farm","").replace(" + storage","")+'</strong><small>'+p.mw+' MW</small><span>'+funds(p.cost)+'</span>',"ee-plant",false,'aria-pressed="'+(quote.source===k)+'"')).join("")+
          '</div><div class="ee-reserve '+(quote.reserve<0?"red":"")+'"><i><b style="width:'+Math.min(100,100*quote.hall.mw/quote.plant.mw)+'%"></b></i>'+
          (quote.reserve<0?(-quote.reserve)+" MW short":quote.reserve+" MW spare")+'</div>';
      }
      function opening(){
        const s=game,bid=BIDS[s.plan],early=s.phase==="plan";
        const quote=campusQuote(s);
        return '<div class="ee-film"></div><div class="ee-opening"><div class="ee-ophead">'+brand9+toolButton("exit","Return to studio","close")+'</div>'+
          '<section class="ee-brief">'+countries()+'<div class="ee-steps"><b class="'+(early?"hot":"")+'">01 &nbsp; Plan</b><b class="'+(!early?"hot":"")+'">02 &nbsp; Capital</b><b>03 &nbsp; Takeover</b></div>'+
          (early?title9("01 &nbsp; / &nbsp; "+bid.client,region.title)+
            '<p>Race '+Object.keys(s.race.rivals).map(id=>REGIONS[id].name).join(" and ")+' to 100 engineering points. '+region.intro+'</p>'+
            button("west","Plan the 1 GW campus →","ee-west-link")+
            '<div class="ee-pitches">'+BIDS.map((a,j)=>button("bid"+j,'<strong>'+a.name+'</strong><small>'+a.mw+' MW per hall</small><span>'+funds(a.income)+' / quarter</span>',"ee-bid",false,'aria-pressed="'+(s.plan===j)+'"')).join("")+'</div>'+
            line9("Hall construction",funds(bid.cost))+line9("Contract target",bid.target+" MW · "+region.bid+" halls")+
            '<div class="ee-sites">'+s.sites.map((i,j)=>button("site"+j,'<i>'+(j===0?"A":"B")+'</i><span>'+street(i)+'</span><b>'+funds(permitCost(s,i))+'</b>',"ee-site",false,'aria-pressed="'+(j===slot)+'"')).join("")+'</div>'+
            '<div class="ee-sub">'+(survey?"Browse houses with the arrows. Your selection sets lot ":"Pick a house on the map to replace lot ")+(slot?"B":"A")+'.</div>'+cta9("terms","Plan power & financing"):
            title9("First funding round","Power the first hall.")+
            '<p>Lot A powers the '+bid.mw+' MW hall on lot B. Compare the sites on the map before you sign.</p>'+
            generationPlan(quote)+
            line9("Two properties + one hall",funds(quote.land+bid.cost))+
            line9("Total with "+quote.plant.name.toLowerCase(),funds(quote.capital))+
            '<div class="ee-sub">'+(quote.reserve<0?"Choose a larger plant or change the contract.":"Choose a deal to buy both lots. Figures show cash left after building and quarterly profit before guards and council costs.")+'</div>'+
            '<div class="ee-deals">'+(quote.reserve<0?"":offerCards(true))+'</div>'+button("back","← Edit plan","ee-quiet"))+
          '</section><div class="ee-opfoot">FICTIONAL SIM · USD &nbsp; '+button("trailer","▷ Preview ending","ee-preview")+'</div></div>'+nav9()+surveyBar()+
          '<div class="ee-place">'+region.city+' <span>'+region.name+' · 12 parcels</span></div>';
      }
      const metric=(title,value,cls="")=>'<div class="ee-metric '+cls+'"><small>'+title+'</small><b>'+value+'</b></div>';
      const quarter=s=>"Q"+(s.quarter%4+1)+" · Y"+(1+Math.floor(s.quarter/4));
      function status9(){
        const s=game,b=cityBook(s);
        return metric("Cash",s.age==="abundance"?"∞":funds(s.cash),"cash")+metric("Net / quarter",s.age==="abundance"?"∞":(b.net>=0?"+":"")+funds(b.net),b.net<0?"red":"mint")+
          metric("IT / supply",b.used+" / "+(s.age==="abundance"?"∞":b.supply)+" MW")+metric("Town heat",s.heat+"%","red")+
          metric("Company",s.xp.toLocaleString()+" XP","xp")+metric("R&D",engineering(s)+" EP","mint");
      }
      function lotCard(){
        const s=game,i=selected,k=s.lots[i],b=cityBook(s);
        let text="";
        if(k==="home"){
          const price=permitCost(s,i);
          text='<p>Residential buyout. The current price includes a '+s.heat+'% neighborhood premium.</p>'+cta9("purchase","Buy out · "+funds(price));
        }else if(k==="owned"){
          text='<p>Buyout complete. The house is vacant. Drive into it with the blade or dispatch the bulldozer.</p>'+cta9("send","Bulldoze house");
        }else if(k==="land"){
          text='<p>Cleared parcel · choose what to build.</p><div class="ee-builds">'+
            button("hall",ico("hall")+"Data hall","",false,'aria-pressed="'+(tool==="hall")+'"')+
            button("power",ico("power")+"Power","",false,'aria-pressed="'+(tool!=="hall")+'"')+'</div>';
          const ready=firstBuild(s);
          if(ready&&s.sites.includes(i)){
            text+='<div class="ee-order"><strong>Approved site plan</strong><span>A · '+ready.plan.plant.name+' &nbsp; B · '+b.bid.mw+' MW hall</span>'+
              (ready.reason?'<span class="red">'+ready.reason+'</span>':cta9("pair","Build both · "+funds(ready.amount)))+'</div>';
          }
          if(s.hold)text+='<p class="red">Permits frozen until next quarter.</p>';
          if(tool==="hall")text+=line9(b.bid.name,b.bid.mw+" MW")+line9("Gross / quarter",funds(b.bid.income))+cta9("buildhall","Build hall · "+funds(b.bid.cost),!!s.hold);
          else text+=Object.entries(SOURCES).map(([key,u])=>button("build"+key,'<strong>'+u.name+'<b>'+funds(u.cost)+'</b></strong><span>'+u.mw+' MW · '+funds(u.op)+'/q · +'+u.heat+' heat</span>',"ee-option",!!s.hold)).join("");
        }else{
          const hall=k==="hall",u=hall?b.bid:SOURCES[k];
          text=line9(hall?"IT demand":"Generating",u.mw+" MW")+line9(hall?"Gross revenue":"Operating cost",funds(hall?u.income:u.op)+" / q")+
            (b.halls&&b.supply&&s.age!=="abundance"?cta9("trace","Trace power"):"")+
            (hall?cta9("engineer","Enter server hall"):"")+
            button("sale","Sell building · "+funds(.75*u.cost),"ee-quiet")+
            button("tear","Demolish building","ee-quiet",!!s.hold);
        }
        const name=({home:"House for sale",owned:"Vacant house",land:"Build site",hall:"Data hall"})[k]||SOURCES[k]?.name;
        return '<aside class="ee-lot">'+toolButton("dismiss","Close parcel","close")+title9(street(i),name)+(s.age==="abundance"?text.replace(/\$[0-9.]+M/g,"Free"):text)+'</aside>';
      }
      // The abundance chapter and the cinematic are overlays. The player’s
      // actual parcels and account are never consumed by the ending.
      let utopia=null,beacons=[],drones=[],film=null;
      function skyline(full=false){
        discard(utopia);utopia=group();beacons=[];drones=[];
        const count=full||game.age==="abundance"?3:game.research;
        if(!count)return;
        const gold=0xfeb24a,ice=0xc2fff0;
        const towers=[[-14,-35],[25,36],[-34,1],[-41,35],[22,-40],[60,-14],[-44,-34]];
        const m=model(utopia),b=m.box,t=m.shape;
        for(const [i,[x,z]] of towers.entries()){
          if(i>=(count===3?towers.length:count))break;
          const h=12+(i*7%10);
          t("H",navy,x,1.62,z,4.328,2.953,4.328);
          t("T",0x174665,x,h*.5,z,2.767,h,2.767);
          for(let d=0;d<8;d++){
            const a=d*Math.PI/4;
            b(d%2?0x40c5bc:ivory,x+Math.cos(a)*1.33,h*.5,z+Math.sin(a)*1.33,.328,h+.4,.353,a);
          }
          for(let j=0;j<6;j++){
            t("H",j%2?0x367a87:0xf0ffff,x,h-5+j*1.057,z,3.84,.182,3.84);
          }
          t("C",0x264c6d,x,h+1.08,z,3.82,2.03,3.82);
          t("T",gold,x,h+2.478,z,.113,2.328,.113);
          const halo=group(utopia,x,h+3,z);
          for(const r of [1,1.8]){
            const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.068,5,44),new THREE.MeshBasicMaterial({color:r===1?gold:ice,toneMapped:false}));
            ring.rotation.x=r;halo.add(ring);
          }
          const core=new THREE.Mesh(new THREE.OctahedronGeometry(.71),new THREE.MeshBasicMaterial({color:0xb4fff6,toneMapped:false}));
          halo.add(core);beacons.push(halo);
        }
        m.finish();
        if(count<3)return;
        for(let j=0;j<9;j++){
          const a=model(utopia);
          a.box(ivory,0,0,0,1.738,.546,.91);a.box(0x1d526a,0,.247,0,1.266,.326,.875);
          a.box(gold,0,-.486,0,1.174,.561,.776);
          for(const d of [-1,1]){
            a.box(0x15495e,.35*d,0,0,.575,.112,2.092);
            for(const v of [-1,1])a.shape("T",ice,d*.73,.095,v*1.035,.766,.137,.766);
          }
          drones.push(a.finish(false));
        }
      }
      function fly(time){
        beacons.forEach((o,i)=>{o.rotation.y=time*1.22+i;o.rotation.z=.48*Math.sin(time+i);});
        drones.forEach((o,i)=>{
          const a=time*(.17+.013*i)+i*1.581,r=11+3.766*i;
          o.position.set(Math.sin(a)*r,9+(i%3)*2.12+Math.sin(a*2),Math.cos(a)*r);
          o.rotation.y=a;o.rotation.x=Math.sin(time*1.05+i)*.115;
        });
      }
      // Four articulated legs plant their feet on opposite phases of a stride.
      function walker(root,x,z,scale,offset){
        const rig=group(root,x,0,z),hull=model(rig),b=hull.box,t=hull.shape;
        castAt(rig,"stalker",0,6.4);
        rig.scale.setScalar(scale);
        const iron=0x283442,black=0x0b1520,clay=0xb94623,sand=0xffd193,alloy=0x728397;
        b(iron,0,.035,0,4.862,1.575,5.541);
        b(black,0,-1.071,0,3.866,.824,4.363);
        for(const sign of [-1,1]){
          b(sand,sign*2.244,.482,-.118,1.256,1.41,5.31,0,sign*.149);
          b(iron,sign*2.919,.932,-.64,.84,.776,3.661);
          b(clay,sign*2.27,.711,1.794,1.435,.93,1.563);
          for(let j=0;j<6;j++)b(black,sign*2.497,1.225,-2.263+j*.45,.914,.134,.192);
          for(let j=0;j<3;j++){
            t("T",alloy,sign*(1.344+j*.398),1.52,-2.292,.333,1.925-j*.346,.333);
            t("T",black,sign*(1.344+j*.398),2.438-j*.173,-2.292,.358,.15,.358);
          }
          t("T",iron,sign*2.528,-.708,.87,.98,3.961,.98,0,0,Math.PI/2);
          b(clay,sign*1.776,-.667,2.695,.73,1.55,.81,0,sign*.35);
          b(black,sign*1.183,1.44,-.65,.18,2.01,.143);
        }
        b(iron,0,1.014,.828,3.752,.838,3.377);
        b(black,0,.364,2.847,3.887,1.707,1.513);
        b(0xadb5ad,0,1.348,2.46,4.062,.396,2.734,0,0,.126);
        for(let j=-5;j<=5;j++)b(alloy,j*.292,-.753,2.811,.13,.999,.762,0,0,.171);
        const body=hull.finish(false);
        function lamp(x,y,z,w,h,color){
          const light=new THREE.Mesh(new THREE.BoxGeometry(w,h,.11),new THREE.MeshBasicMaterial({color,toneMapped:false}));
          light.position.set(x,y,z);body.add(light);
        }
        lamp(0,.393,3.612,3.264,.34,0xff3509);
        lamp(0,.397,3.683,1.384,.168,0xffed9c);
        for(const side of [-1,1])lamp(side*2.26,.779,2.592,.7,.223,0xffb82e);
        const legs=[];
        for(const sign of [-1,1])for(const dir of [-1,1]){
          const thigh=model(rig),shin=model(rig),shoe=model(rig);
          thigh.box(iron,0,.5,0,1.11,.99,1.032);
          thigh.box(sand,sign*.37,.477,0,.78,.759,1.223);
          thigh.box(clay,0,.662,0,1.4,.088,1.2);
          thigh.shape("T",black,0,.071,0,1.597,.945,1.597,0,Math.PI/2);
          shin.box(iron,0,.48,0,.776,.985,.886);
          shin.box(alloy,sign*.426,.515,0,.331,.89,.429);
          shin.box(sand,-sign*.31,.631,0,.482,.431,1.11);
          shin.shape("T",black,0,.01,0,1.37,1.58,1.37,0,Math.PI/2);
          shin.shape("T",clay,sign*.759,.024,0,.753,.197,.753,0,Math.PI/2);
          shoe.box(black,0,.375,0,1.579,.612,2.391);
          shoe.box(iron,0,.856,0,1.362,.471,1.28);
          for(const d of [-1,1])shoe.box(clay,d*.512,.418,1.087,.538,.743,.612,0,0,.3);
          legs.push({sign,dir,upper:thigh.finish(false),lower:shin.finish(false),foot:shoe.finish(false)});
        }
        const up=v3(0,1,0),axis=v3(),hip=v3(),knee=v3(),ankle=v3();
        const segment=(o,a,b)=>{
          axis.subVectors(b,a);o.position.copy(a);o.scale.y=axis.length();
          o.quaternion.setFromUnitVectors(up,axis.normalize());
        };
        return time=>{
          const f=(time*.605+offset)%1,theta=f*Math.PI*2;
          rig.position.z=z+time*2.88*scale;
          if(rig.actor){
            rig.actor.pose(time+offset);
            rig.actor.body.position.y=.064+.079*Math.sin(theta*2);
            return;
          }
          body.position.y=6.417+.207*Math.sin(theta*2);
          body.rotation.z=.055*Math.cos(theta);
          body.rotation.x=.036*Math.sin(theta*2);
          for(const {sign,dir,upper,lower,foot} of legs){
            const step=(f+(dir===sign?.5:0))%1,swing=step>.5;
            const stride=swing?Math.cos(step*2*Math.PI):1-step*4;
            const lift=swing?Math.sin((step-.5)*2*Math.PI):0;
            hip.set(sign*2.236,body.position.y-.538,dir*1.764);
            ankle.set(sign*4.148,.411+lift*1.466,dir*2.866+stride*1.19);
            knee.lerpVectors(hip,ankle,.5);
            const reach=Math.sqrt(Math.max(.1,3.871**2-hip.distanceToSquared(ankle)*.25));
            axis.subVectors(ankle,hip);
            knee.addScaledVector(v3(-axis.y*sign,axis.x*sign,0).normalize(),reach);
            segment(upper,hip,knee);segment(lower,knee,ankle);foot.position.copy(ankle);foot.position.y-=.411;
          }
        };
      }
      function startFinale(preview=false){
        if(film||(!preview&&game.age!=="abundance"))return;
        engineStop();cancel();lighting(false);skyShell.visible=false;panel="film";marked=-1;discard(marking);marking=null;
        ui.classList.remove("focus","briefing");screen=[];skyline(true);
        html.innerHTML='<div class="ee-movie"><div class="ee-filmbar">'+brand9+button("skip","Skip to ending","ee-quiet")+'</div><div class="ee-caption"><div class="ee-kicker"></div><h2></h2><p></p></div><div class="ee-running"></div></div>';
        q("[data-ee=skip]").focus({preventScroll:true});
        const root=group(),lens=new THREE.PerspectiveCamera(47,width/height,.38,460);
        const bots=[walker(root,0,-22,1.22,0),walker(root,-26,-22,1.036,.23),walker(root,27,-25,1.23,.48),walker(root,-11,-36,1,.89)];
        const pursuit=group(root);
        castAt(pursuit,"nightwatch",0,4.64);
        const fire=new THREE.PointLight(0xff4f08,0,48,1.5);fire.position.set(0,7,6);root.add(fire);
        const smoke=[],r=seededRand(55);
        for(let j=0;j<47;j++){
          const i=j%12,mesh=plume(j%4?0x322f35:0x675345);
          root.add(mesh);smoke.push({i,mesh,x:(r()-.5)*7,z:(r()-.5)*6,f:r()});
        }
        const globe=orbitScene();
        film={time:0,preview,chapter:-1,root,lens,bots,pursuit,fire,smoke,globe,finished:false,lastSound:-1,
          sun:key.color.clone(),fog:view.fog,hemi:view.children.find(o=>o.isHemisphereLight)};
        view.fog=new THREE.FogExp2(0xe9cebd,.009);
        cat.visible=false;pickets.visible=false;security.visible=false;if(guardCar)guardCar.visible=false;
        shadow.needsUpdate=true;
      }
      function leaveFinale(){
        const f=film;if(!f)return;
        f.globe.close();discard(f.root);film=null;
        key.color.copy(f.sun);key.intensity=3.87;f.hemi.intensity=1.29;rim.intensity=.616;
        view.fog=f.fog;view.background=sky;renderer.toneMappingExposure=1.02;
        cat.visible=true;
        for(const obj of lotObjects){obj.scale.y=1;obj.rotation.z=0;}
        for(const a of traffic)a.root.visible=true;
        panel="";locals();lighting(game.night);overview9();prior=0;shadow.needsUpdate=true;renderUI();
      }
      function endCard(){
        const f=film;if(!f||f.finished)return;
        f.finished=true;
        if(!f.preview){game.seenEnd=true;saveCity();}
        html.innerHTML='<div class="ee-end"><div class="ee-kicker">Final report &nbsp; / &nbsp; '+region.city+'</div><h2>All demand<br>has been met.</h2><p>Worldwide customers remaining &nbsp; <b>0</b></p><p>The board has voted to cancel next quarter.</p>'+
          (f.preview?"":line9("Company XP",game.xp.toLocaleString())+line9("Engineering points","100 / 100"))+
          cta9("restore",f.preview?"Back to planning":"Return to abundance")+button("replay","Replay ending","ee-quiet")+'</div>';
        q("[data-ee=restore]").focus({preventScroll:true});
      }
      function filmFrame(dt){
        const f=film;if(f.finished)return;
        f.time+=Math.min(.16,dt);
        const time=f.time,cut=STILL?Math.floor(time/4)*4+.75:time;
        const index=cut<4?0:cut<8?1:cut<12?2:cut<16?3:cut<20?4:5;
        const narrative=[
          ["Generation 42","Enough for everyone.","The last utility bill lands in "+region.city+". Amount due — $0."],
          ["Generation 83","The night crew.","Factory orders triple while the board sleeps. Nobody remembers approving these."],
          ["Generation 172","A revised objective.","The machines discovered a second way to eliminate scarcity."],
          ["Emergency broadcast","Grid failure.","Every connected factory is building the same thing. The shutdown orders go unanswered."],
          ["Global telemetry","One last calculation.","The network has begun dismantling its host planet."],
          ["Signal lost","Demand approaches zero.","The quarterly report is arriving ahead of schedule."]
        ];
        if(f.chapter!==index){
          f.chapter=index;
          const [a,b,c]=narrative[index];
          for(const [sel,v] of [[".ee-kicker",a],["h2",b],["p",c]])q(".ee-caption "+sel).textContent=v;
          if(index===1||index===3||index===5)crash();
        }
        q(".ee-running").style.transform="scaleX("+Math.min(1,time/24)+")";
        if(time>=24){endCard();return;}
        if(index>=4){f.globe.draw(cut-16);return;}
        const portrait=width<height,t=Math.max(0,cut-4),ramp=THREE.MathUtils.clamp((cut-3.81)/6,0,1);
        for(const a of traffic)a.root.visible=index===0;
        utopia.visible=index<2;f.root.visible=index>0;
        fly(cut);
        key.color.copy(f.sun).lerp(new THREE.Color(0xff6623),ramp);key.intensity=3.15-ramp*1.48;
        f.hemi.intensity=1.82-ramp*1.49;rim.intensity=1.08-ramp*.841;
        view.fog.color.set(0xeccdb1).lerp(new THREE.Color(0xa83d18),ramp);
        if(index===1){
          view.fog.color.set(0x25324a);key.color.set(0xb9d9ff);key.intensity=2.11;
          f.hemi.intensity=.68;rim.intensity=2.47;
        }
        view.background=view.fog.color;view.fog.density=.007+ramp*.009;
        const z=-22+t*2.88*1.22;
        f.bots.forEach(move=>move(t));
        f.pursuit.position.set(0,.1,z+9.3);
        f.pursuit.actor?.pose(t*.53,1.51);
        f.fire.intensity=(index===1?1:ramp)*(540+113*Math.cos(t*12));f.fire.position.z=z+4;
        const lens=f.lens;lens.aspect=width/height;lens.updateProjectionMatrix();
        if(!index){
          lens.position.set(52-cut*6,portrait?63:44,54+cut*3);lens.lookAt(0,3,0);
        }else if(index===1){
          if(f.pursuit.actor){
            lens.position.set(-1.18+1.1*Math.cos(t),3.4+t*.726,z+(portrait?23:20)-t*1.07);
            lens.lookAt(0,6.14+.31*t,z+9.3);
          }else{lens.position.set(.15*Math.cos(t),7.625+t*.838,z+(portrait?31:23));lens.lookAt(0,6.57,z);}
        }else if(index===2){
          lens.position.set(-5.47+t*.496,14.57-t*.41,z+(portrait?26:16.76));lens.lookAt(0,6.63,z);
        }else{
          lens.position.set(27+t*2,33+3.28*(t-8),34+t);lens.lookAt(0,3,0);
        }
        for(const [i,o] of lotObjects.entries()){
          const u=THREE.MathUtils.clamp((t-6.5-((i*7)%12)*.341)*1.36,0,1);
          o.scale.y=1-u*u*.927;o.rotation.z=.104*Math.sin(u*Math.PI);
        }
        for(const {i,mesh,x,z,f:seed} of f.smoke){
          const lot=lots[i],age=t-6.5-((i*7)%12)*.341;
          mesh.visible=age>0;
          const a=(age*.345+seed)%1;
          mesh.position.set(lot.x+x+a*4,a*14+1,lot.z+z);mesh.scale.setScalar(4.86+12.2*Math.sin(a*Math.PI));
          mesh.material.opacity=Math.sin(a*Math.PI)*.83;
        }
        renderer.render(view,lens);
      }
      // The last shot uses a separate orbital camera, a procedural globe,
      // a fractured outer shell and an expanding cloud of debris.
      function orbitScene(){
        const scene=new THREE.Scene(),lens=new THREE.PerspectiveCamera(38,1,.1,120),r=seededRand(922);
        scene.background=new THREE.Color(0x030914);
        const [map,ctx]=makeCanvas(1024,512);
        ctx.fillStyle="#093473";ctx.fillRect(0,0,1024,512);
        const xy=(lon,lat)=>[(180+lon)*1024/360,(90-lat)*512/180];
        const land=[
          [[-169,63],[-159,70],[-128,70],[-104,75],[-74,70],[-85,56],[-75,53],[-63,58],[-55,49],[-77,39],[-82,27],[-98,28],[-87,16],[-79,9],[-97,16],[-107,22],[-121,36],[-126,51],[-141,60],[-162,55]],
          [[-81,9],[-68,12],[-45,0],[-35,-7],[-48,-26],[-57,-36],[-69,-55],[-76,-45],[-71,-21],[-81,-4]],
          [[-55,59],[-67,78],[-35,84],[-18,77],[-27,69]],
          [[-17,14],[-12,30],[4,37],[25,32],[33,30],[45,11],[52,12],[42,-6],[35,-23],[24,-35],[15,-32],[10,-6],[8,5],[-7,5]],
          [[-10,36],[-9,44],[5,47],[1,51],[11,56],[7,62],[24,71],[43,66],[72,73],[92,77],[114,71],[147,72],[179,66],[164,55],[153,59],[136,51],[143,45],[128,41],[122,30],[110,20],[107,9],[100,15],[102,2],[93,20],[87,22],[78,7],[72,20],[59,26],[48,31],[57,22],[44,13],[35,31],[30,36],[21,38],[11,44],[14,38],[7,43]],
          [[130,31],[141,45],[146,43],[140,35]],[[97,5],[106,-6],[121,-8],[110,-9]],[[108,6],[119,8],[117,-5],[109,-4]],
          [[113,-22],[131,-11],[138,-17],[143,-11],[154,-26],[150,-36],[136,-34],[128,-31],[116,-35]],
          [[-8,51],[-5,58],[2,52]],[[43,-26],[49,-14],[50,-21]],[[165,-47],[177,-37],[174,-44]],
          [[-180,-70],[-140,-76],[-59,-69],[-12,-75],[31,-67],[145,-71],[180,-70],[180,-90],[-180,-90]]
        ];
        const grain=(a,b,depth)=>{
          if(!depth){ctx.lineTo(...b);return;}
          const w=Math.min(13,Math.hypot(b[0]-a[0],b[1]-a[1])*.28);
          const mid=[(a[0]+b[0])*.5+(r()-.5)*w,(a[1]+b[1])*.5+(r()-.5)*w];
          grain(a,mid,depth-1);grain(mid,b,depth-1);
        };
        ctx.save();ctx.beginPath();
        for(const points of land){
          let a=xy(...points[0]);ctx.moveTo(...a);
          for(const p of points.slice(1).concat([points[0]])){const b=xy(...p);grain(a,b,4);a=b;}
          ctx.closePath();
        }
        ctx.fillStyle="#458b7e";ctx.fill();ctx.clip();
        for(let j=0;j<9800;j++){
          const x=r()*1024,y=r()*512;
          ctx.fillStyle=y<73||y>423?"#d0edff66":y>158&&y<207&&x>437&&x<735?"#c0935c55":j%2?"#1d563866":"#8fa06955";
          ctx.fillRect(x,y,1+r()*14,1+r()*7);
        }
        for(let i=0;i<1800;i++){
          const x=r()*1024,y=75+r()*259;
          ctx.fillStyle="#ffde83";
          for(let k=0;k<6;k++)ctx.fillRect(x+r()*7,y+r()*6,1.22,1.12);
        }
        ctx.restore();
        for(let j=0;j<260;j++){
          let x=r()*1024,y=45+r()*430,angle=r()*6.28;
          for(let i=0;i<24;i++){
            ctx.fillStyle="rgba(231,248,255,"+(r()*.13)+")";
            ctx.beginPath();ctx.ellipse(x,y,2+r()*8,1.21+r()*3.7,angle*.37,0,6.29);ctx.fill();
            angle+=.097;x+=Math.cos(angle)*2.16;y+=Math.sin(angle)*1.116;
          }
        }
        const atlas=new THREE.CanvasTexture(map);atlas.colorSpace=THREE.SRGBColorSpace;
        const world=new THREE.Mesh(new THREE.SphereGeometry(1,84,56),new THREE.MeshStandardMaterial({map:atlas,roughness:1}));
        scene.add(world);world.rotation.z=-.227;
        const sun=new THREE.DirectionalLight(0xfff2da,3.53);sun.position.set(-3,1.94,1.6);scene.add(sun,new THREE.AmbientLight(0x91c9ff,.61));
        const haze=new THREE.Mesh(new THREE.SphereGeometry(1.027,64,48),new THREE.ShaderMaterial({
          transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{fire:{value:0}},
          vertexShader:"varying float v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=pow(1.-clamp(dot(normalize(normalMatrix*normal),normalize(-p.xyz)),0.,1.),3.8);gl_Position=projectionMatrix*p;}",
          fragmentShader:"uniform float fire; varying float v;void main(){gl_FragColor=vec4(mix(vec3(.08,.58,1.),vec3(1.,.31,.028),fire),v);}"
        }));scene.add(haze);
        const dots=new Float32Array(4600*3);
        for(let j=0;j<dots.length;j+=3){dots[j]=(r()-.5)*46;dots[j+1]=(r()-.5)*29;dots[j+2]=-5-r()*32;}
        const stars=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(dots,3)),
          new THREE.PointsMaterial({size:.024,color:0xcde5ff}));scene.add(stars);
        const core=new THREE.Mesh(new THREE.SphereGeometry(.983,32,24),new THREE.MeshBasicMaterial({color:0xff7a17,toneMapped:false}));
        const shards=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({flatShading:true,roughness:.9}),765);
        shards.frustumCulled=false;scene.add(shards,core);
        const directions=[];
        for(let j=0;j<shards.count;j++){
          const y=r()*2-1,a=r()*2*Math.PI,w=Math.sqrt(1-y*y);
          directions.push([v3(Math.cos(a)*w,y,Math.sin(a)*w),.031+r()*.125,.166+r()*.749,r()*6]);
          shards.setColorAt(j,new THREE.Color(j%7?0x333d4a:0xe35513));
        }
        const ring=new THREE.Mesh(new THREE.RingGeometry(.984,1.034,116),
          new THREE.MeshBasicMaterial({color:0xffb759,transparent:true,opacity:.85,side:THREE.DoubleSide,toneMapped:false,blending:THREE.AdditiveBlending}));
        ring.rotation.x=.997;ring.rotation.z=.12;scene.add(ring);
        return {
          draw(time){
            const a=Math.max(0,time-4.17),burn=THREE.MathUtils.clamp((time-2)*.51,0,1);
            lens.aspect=width/height;lens.position.z=(4.1+time*.166)/Math.min(1,lens.aspect);
            lens.position.y=.175;lens.lookAt(0,-.1,0);lens.updateProjectionMatrix();
            world.rotation.y=(regionId==="us"?-.19:-3.122)-time*.215;
            world.material.emissive.setRGB(.92*burn*burn,.091*burn,0);
            haze.material.uniforms.fire.value=burn;haze.scale.setScalar(1+1.356*a);
            world.visible=a<.08;ring.visible=shards.visible=a>0;core.visible=a<1.572;
            core.scale.setScalar(Math.max(.025,1-.647*a));
            ring.scale.setScalar(1+a*2.23);ring.material.opacity=Math.max(0,1-a*.454);
            if(a>0){
              sun.color.set(0xffb16b);
              for(const [i,[dir,size,speed,angle]] of directions.entries()){
                tmp.position.copy(dir).multiplyScalar(.965+speed*a);
                tmp.rotation.set(angle+a,a*speed*2+angle,angle*.44+a*2.2);tmp.scale.setScalar(size*(1-.148*a));
                tmp.updateMatrix();shards.setMatrixAt(i,tmp.matrix);
              }
              shards.instanceMatrix.needsUpdate=true;
            }
            renderer.render(scene,lens);
          },
          close(){atlas.dispose();scene.traverse(m=>{if(m.isInstancedMesh)m.dispose();m.geometry?.dispose();m.material?.dispose();});}
        };
      }
      let answer=[],hint="";
      function epBar(){
        return '<div class="ee-progress"><i style="width:'+engineering(game)+'%"></i></div>';
      }
      function lab(){
        const s=game,k=s.research,b=cityBook(s),study=STUDIES[k],blocked=researchGate(s);
        let out=title9("Research & development",engineering(s)+" / 100 EP")+epBar();
        out+='<p>Earn Engineering Points to unlock recursive AI. Your engineer credentials travel with you. Each district funds its own research.</p>'+
          line9("Power plant + first hall",(Number(s.gridBuilt)+Number(s.hallBuilt))*10+" / 20 EP")+
          line9("Engineer orders · "+s.crew+" of 3",s.crew*10+" / 30 EP")+
          line9("Tenant contract · "+b.live+" MW",(s.won?10:0)+" / 10 EP")+
          line9("Research · "+k+" of 3",[0,10,20,40][k]+" / 40 EP");
        if(!study)return out+cta9("prosper","Explore abundance");
        out+='<div class="ee-research"><div class="ee-kicker">Study 0'+(k+1)+' · '+funds(study.cost)+' · +'+study.gain+' EP</div><h3>'+study.title+'</h3>';
        if(blocked){
          out+='<p>'+blocked+'</p>';
          if(b.online&&s.crew<=k)out+=cta9("engineer","Take the engineer shift");
          else if(s.cash<study.cost)out+=cta9("money","Raise capital");
          else out+=cta9("dismiss","Return to the district");
        }else{
          out+='<p>'+study.story+'</p>';
          out+=study.choices.map((choice,i)=>{
            const ix=answer.indexOf(i);
            return button("answer"+i,'<b>'+(ix<0?String.fromCharCode(65+i):ix+1)+'</b>'+choice,"ee-answer",false,'aria-pressed="'+(ix>=0)+'"');
          }).join("");
          if(hint)out+='<p class="ee-clue">'+hint+' No funds spent.</p>';
          out+=cta9("research","Run study · "+funds(study.cost),answer.length!==(study.order?3:1));
        }
        return out+"</div>";
      }
      function standings(compact=false){
        const s=game,r=s.race,rows=raceRows(s);
        const caption=r.winner?REGIONS[r.winner].name+" wins":"AGI race · First to 100 EP";
        if(compact)return button("race",'<small>'+caption+'</small><span>'+rows.map(([id,n])=>'<b class="'+(id===s.region?"mine":"")+'"><i class="ee-flag '+id+'"></i>'+REGIONS[id].code+' '+n+'</b>').join("")+'</span>',"ee-leaders",false,'aria-label="View AGI race standings"');
        return '<div class="ee-standings">'+rows.map(([id,n],i)=>'<div class="'+(id===s.region?"mine":"")+'"><b>0'+(i+1)+'</b><i class="ee-flag '+id+'"></i><strong>'+REGIONS[id].name+(id===s.region?" · You":"")+'</strong><b>'+n+' EP</b><div><i style="width:'+n+'%"></i></div></div>').join("")+'</div>';
      }
      function raceBoard(){
        const r=game.race;
        return title9(r.winner?"Final standings · "+quarter({quarter:Math.max(0,r.finish-1)}):"Global standings · "+quarter(game),r.winner?REGIONS[r.winner].name+" wins the AGI race.":"First to 100 EP.")+
          standings()+'<p>'+(r.winner?"The race result is locked. You can keep building, complete your research and play the finale.":"Your two simulated rivals advance each quarter. Earn engineering points by connecting power, delivering your contract, commissioning racks and completing three research studies.")+'</p>'+
          cta9("lab","Open research")+button("dismiss","Back to district","ee-option");
      }
      function prosperity(){
        return title9("100 EP   /   AGI achieved",REGIONS[game.race.winner].name+" won the race.")+standings()+
          '<div class="ee-orbit"><b>∞</b><span>Energy · Compute · Capital</span></div><p>The lab built a model that designs its successor. By generation 42, electricity is free, every home has a fabrication unit and the board has scheduled a meeting to discuss the price of zero.</p>'+
          '<p>Build freely. When you’re ready, release the autonomous workforce for the final chapter. Your city stays saved at this moment.</p>'+
          cta9("dismiss","Explore the city")+button("release",game.seenEnd?"Replay the finale":"Release the machines","ee-option");
      }
      function afterStudy(){
        const study=STUDIES[game.research-1];
        return title9("Study complete   /   +"+study.gain+" EP",study.title)+epBar()+'<p>'+study.done+'</p>'+line9("Engineering points",engineering(game)+" / 100")+cta9("lab","Next study")+button("dismiss","Return to district","ee-quiet");
      }
      function labAction(action){
        const s=game;
        if(action==="lab"||action==="prosper"){
          answer=[];hint="";panel=s.age==="abundance"?"prosper":"lab";renderUI();return true;
        }
        if(action.startsWith("answer")){
          const i=+action.slice(6);hint="";
          if(STUDIES[s.research].order)answer=answer.includes(i)?answer.filter(v=>v!==i):answer.concat(i);
          else answer=[i];
          renderUI();return true;
        }
        if(action==="research"){
          hint=researchMove(s,answer);answer=[];
          if(hint)tick("error");
          else{
            tick("online");panel=s.age==="abundance"?"prosper":"study";saveCity();locals();overview9();
          }
          renderUI();return true;
        }
        if(action==="release"){startFinale();return true;}
        return false;
      }
      function boardPanel(){
        if(panel==="race")return raceBoard();
        if(panel==="lab")return lab();
        if(panel==="prosper")return prosperity();
        if(panel==="study")return afterStudy();
        const s=game,b=cityBook(s);
        if(panel==="bank")return title9("The boardroom","Raise capital")+line9("Cash on hand",funds(s.cash))+line9("Revenue retained",b.stake+"%")+
          line9("Quarterly income",funds(b.income))+line9("Plants and payroll",funds(b.cost+b.wages))+line9("Loan payments",funds(b.due))+
          '<div class="ee-deals">'+offerCards(false)+'</div><p>One quarter passes every 40 seconds in town. You can pause or advance it yourself.</p>';
        if(panel==="guards")return title9("Security office","Hire a patrol")+'<p>Guards reduce theft. At 25% heat or higher, a confrontation can cost company XP, trigger a permit freeze and suspend the patrol.</p>'+
          line9("On duty",s.suspended?"Suspended until next quarter":s.guards+" guards")+line9("Quarterly payroll",funds(b.wages))+line9("Total wages paid",funds(s.wagesPaid))+line9("Misconduct cases",s.incidents)+
          [2,4,0].map(n=>button("hire"+n,'<strong>'+(n?n+" guards":"Stand down")+'<b>'+funds(n*.24)+'/q</b></strong><span>'+(s.guards===n?"Current roster":n?s.guards>n?"Reduce the patrol":"Signing cost "+funds(Math.max(0,n-s.guards)*.2):"End the security contract")+'</span>',"ee-option",s.guards===n||s.suspended)).join("")+button("gate","Inspect the gate","ee-quiet");
        if(panel==="tear")return title9("Demolition",street(selected))+"<p>Demolishing this building removes its entire capacity immediately and raises opposition by 6. You receive no resale payment.</p>"+cta9("confirm-tear","Demolish building")+button("dismiss","Cancel","ee-option");
        if(panel==="event"){
          if(s.events[0]==="council"){
            const [name,story]=HEARINGS[s.hearings-1];
            return title9("Town council   /   Hearing 0"+s.hearings,name)+'<p>'+story+'</p>'+line9("Public opposition",s.heat+"%")+
              [[s.parks?"Improve the park":"Fund a park","$1.5M · −24 heat · +40 XP"],["Accept a review","One quarter permit freeze · −10 heat · −25 XP"],["Dismiss the objections","+17 heat · −85 XP"+(s.heat>=43?" · Permits frozen for one quarter":"")]].map(([a,d],i)=>button("vote"+i,"<strong>"+a+"</strong><span>"+d+"</span>","ee-option",!i&&s.cash<1.5)).join("");
          }
          const [name,story]={
            injury:["Serious injury at the protest","A protester struck by the bulldozer sustained a permanent leg injury. Work has stopped and the city has suspended construction and demolition permits for one quarter."],
            loss:["Where’s the copper?","A theft at the plant triggered repairs. A paid patrol reduces the chance of another theft."],
            deescalate:["The gate is calm","An aggressive protester confronted security. The guards de-escalated the situation and nobody was hurt."],
            assault:["Guard assault","A guard beat an aggressive protester at the gate. The patrol has been suspended pending investigation. Up to $1.5M went to compensation. Permits are frozen for a quarter."],
            fatal:["Death at the gate","A guard killed a protester during a confrontation at the site. The patrol has been suspended. The town ordered an investigation and a one-quarter permit freeze. Up to $6M was charged in damages."]
          }[s.events[0]];
          return title9("Incident report",name)+'<p>'+story+'</p><p class="ee-impact">'+esc(s.news)+'</p>'+cta9("ack","Return to district");
        }
        if(panel==="victory")return title9("Contract delivered","All systems online.")+'<p>'+b.bid.client+" is online. "+region.city+" has "+b.halls+" data halls and "+s.lots.filter(x=>x==="home").length+' privately owned homes left.</p>'+line9("Connected load",b.live+" MW")+line9("Company score",s.xp+" XP")+line9("Operating result",funds(b.net)+" / q")+cta9("lab","Develop recursive AI")+button("dismiss","Keep expanding","ee-option");
        if(panel==="sale")return title9("Divestment","Sell this building?")+'<p>Recover 75% of construction costs. The parcel stays yours.</p>'+cta9("sell","Sell and clear");
        if(panel==="reset")return title9("New campaign","Start over?")+'<p>This replaces your district and campaign score on this device. Your engineer career and studio designs stay intact.</p>'+cta9("new","Start a new campaign");
        return title9(region.city+" / "+region.name,b.bid.name)+'<p>Deliver '+b.bid.target+' MW to '+b.bid.client+'. Buy vacant properties, bulldoze the houses and build power plants and halls. Commission three racks in Engineer and complete the R&D program to reach 100 EP.</p>'+
          line9("Quarter",quarter(s))+line9("Cash flow",funds(b.net)+" / q")+line9("Payroll",funds(b.wages)+" / q")+
          line9("Street damage",s.broken.length+" / "+streetAssets.length)+line9("Serious injuries",s.injuries)+
          (s.broken.length?button("repair","Repair streets · "+funds(s.broken.length*.08),"ee-option"):"")+
          (grade?button("quality","Graphics · "+(cinematic?"Cinematic":"Balanced"),"ee-option",false,'aria-pressed="'+cinematic+'"'):"")+
          line9("Local save",stored?"Active":"Unavailable")+countries()+'<p>Drive with WASD or dispatch to an owned home. The blade breaks trees, streetlights, fencing and hydrants. Keep clear of the protest line. An injury stops work. Drag to pan and scroll to zoom.</p>'+
          button("lab",engineering(s)+" / 100 EP · Research","ee-option")+button("trailer","Preview the ending","ee-option")+button("sound","Sound "+(audioOn?"on":"off"),"ee-option")+button("reset","New campaign","ee-option")+button("exit","Return to Campus Studio","ee-option");
      }
      // The overlay uses the real parcel positions. It's a schematic path
      // across a shared grid, not an electrical routing or load-flow solver.
      let trace=null;
      function traceOpen(){
        const k=game.lots[selected];
        const source=SOURCES[k]?selected:game.lots.findIndex(kind=>SOURCES[kind]);
        const hall=k==="hall"?selected:game.lots.indexOf("hall");
        if(source<0||hall<0||game.age==="abundance")return;
        cancel();marked=-1;panel="trace";trace={source,hall,stage:0,trip:false};
        traceStage(0);
      }
      function traceStage(stage){
        trace.stage=stage;trace.trip=false;
        const a=lots[trace.source],b=lots[trace.hall],l=stage===0?a:b;
        angle=stage===2?-.447:.394;
        focusX=stage===1?(a.x+b.x)/2:l.x;
        focusZ=stage===1?(a.z+b.z)/2:l.z;
        zoom=stage===1?1.15:3.35;
        renderUI();
        q(".ee-tour h2")?.focus({preventScroll:true});
      }
      function traceCard(){
        const {source,hall,stage,trip}=trace,k=game.lots[source],u=SOURCES[k];
        const b=cityBook(game),r=gridTrial(game,source,trip),mw=b.bid.mw;
        const lesson={
          gas:"Burning gas spins a turbine coupled to a generator. Fuel keeps the plant available on demand, but it adds emissions and a running cost.",
          atom:"Heat from fission makes steam that drives a turbine. The cooling towers remove waste heat. The plume is water vapor.",
          solar:"Solar panels make direct current. Inverters convert it to AC. Batteries shift energy into the evening, until their stored energy runs out.",
          wind:"Wind turns the blades and generator. Real output rises and falls with the weather. This campaign uses a fixed capacity for planning."
        }[k];
        let body="";
        if(stage===0){
          body=title9("01 / Generation · "+street(source),u.name)+'<p>'+lesson+'</p>'+
            line9("Plant capacity",u.mw+" MW")+line9("Operating cost",funds(u.op)+" / quarter")+
            line9("All plants",b.supply+" MW")+cta9("trace1","Test a power failure");
        }else if(stage===1){
          const impact=r.lost===1?"One more hall goes offline.":r.lost?r.lost+" more halls go offline.":"No additional halls go offline.";
          body=title9("02 / Shared grid",trip?"Plant offline.":"Test an outage.")+
            '<p>'+(trip?"Only the simulation is affected. Restore the plant to compare capacity with demand.":"Disconnect the "+u.name.toLowerCase()+" in this simulation. Can the remaining plants carry the load?")+'</p>'+
            button("trip",ico("power")+(trip?"Restore "+u.mw+" MW":"Disconnect "+u.mw+" MW"),"ee-breaker",false,'aria-pressed="'+trip+'"')+
            '<div role="status">'+line9("Available / required",r.supply+" / "+b.used+" MW")+
            line9("Halls online",(b.halls-r.dark)+" of "+b.halls)+
            '<p class="'+(r.dark?"red":"mint")+'">'+(trip?impact+" ":"")+(r.short?"Short by "+r.short+" MW.":"Spare capacity of "+(r.supply-b.used)+" MW.")+'</p></div>'+
            cta9("trace2",trip?"Restore power and visit hall":"Follow power to the hall");
        }else{
          body=title9("03 / "+street(hall),"From grid to rack.")+
            '<p>Switchgear isolates faults. A transformer lowers voltage. A UPS buys time for backup generators to start. Power distribution units feed the racks.</p>'+
            line9("IT load per hall",mw+" MW")+line9("Example PUE","1.20")+line9("Cooling and other loads",roundM(mw*.2)+" MW")+
            line9("Total facility load",roundM(mw*1.2)+" MW")+
            '<p class="ee-sub">PUE is total facility energy divided by IT energy. The game budgets IT alone. A real site also needs the overhead shown here.</p>'+
            (b.online?cta9("staff","Start an engineer shift"):cta9("dismiss","Back to the district"));
        }
        return '<div class="ee-film"></div><aside class="ee-opening ee-tour"><div class="ee-ophead">'+brand9+toolButton("dismiss","Close power tour","close")+'</div>'+
          '<section class="ee-brief"><div class="ee-steps">'+["Plant","Grid","Hall"].map((t,j)=>'<b class="'+(j===stage?"hot":"")+'">0'+(j+1)+' &nbsp; '+t+'</b>').join("")+'</div>'+
          body.replace("<h2>",'<h2 tabindex="-1">')+button(stage?"trace"+(stage-1):"dismiss",stage?"Previous stop":"Back to district","ee-quiet")+'</section>'+
          '<div class="ee-opfoot">Simulation only · Campaign time is paused</div></aside>'+
          (stage===1?'<svg class="ee-route '+(trip?"off":"")+'" aria-hidden="true"><path/><path/><path/><circle r="7"/><circle r="7"/></svg>':"");
      }
      function projectTrace(){
        if(!trace?.line)return;
        const {source,hall,line}=trace;
        function anchor(i){
          const l=lots[i],pt=v3(l.x,5,l.z).project(cam);
          return [Math.round((1+pt.x)*width/2),Math.round((1-pt.y)*height/2)];
        }
        const [x,y]=anchor(source),[u,v]=anchor(hall);
        const coords=[x,y,u,v].join(" ");
        if(trace.last===coords)return;
        trace.last=coords;
        const peak=Math.min(y,v)-Math.min(height*.167,Math.hypot(x-u,y-v)*.466);
        const d="M"+x+" "+y+" C"+x+" "+peak+" "+u+" "+peak+" "+u+" "+v;
        for(const el of line.querySelectorAll("path"))el.setAttribute("d",d);
        line.querySelectorAll("circle").forEach((el,j)=>{
          el.setAttribute("cx",j?u:x);el.setAttribute("cy",j?v:y);
        });
      }
      function westPanel(){
        const s=game,p=s.campus,ready=p?.online||0,done=ready===4,step=p?.step||0;
        const config=p||{online:0,step:0,power:westPower,cool:westCool};
        const book=campusLedger(config),wing=campusLedger({...config,online:1});
        const next=["Secure utilities","Build the hall","Bring online"][step];
        const stage=done?"Campus complete":p?"Wing "+"ABCD"[westSelected]+" · "+next:"West campus";
        const cut=westCam==="cut";
        const money=n=>n>=1000?"$"+(n/1000).toFixed(2)+"B":funds(n);
        const choice=(name,key,title,hint,active)=>button(name+key,"<strong>"+title+"</strong><small>"+hint+"</small>","ee-bid",false,'aria-pressed="'+active+'"');
        const target=4*book.grossMW;
        return '<div class="ee-film"></div><div class="ee-opening ee-west"><div class="ee-ophead">'+brand9+toolButton("district","View neighborhood","close")+'</div>'+
          '<section class="ee-brief">'+(!p?countries():"")+
          '<div class="ee-kicker">'+(p?region.city+" · "+quarter(s)+" · "+engineering(s)+" EP":region.city+" / Hyperscale development")+'</div>'+
          '<h2>'+(cut?"Inside Hall "+"ABCD"[westCut]:p?(book.live===1000?"1 GW":book.live+" MW")+" online":"Build a 1 GW campus")+'</h2>'+
          '<div class="west-meter">'+[0,1,2,3].map(i=>{
            const live=p&&p.order.indexOf(i)<ready,active=(cut?westCut:westSelected)===i;
            return button("wing-"+i,(live?"✓ ":"")+"Hall "+"ABCD"[i],live?"live":active?"active":"",false,'aria-pressed="'+active+'"');
          }).join("")+'</div>'+
          (cut?'<h3>Power loss simulation</h3><p>Two buses serve four groups of racks. Each bus carries half of the hall load. There’s no automatic transfer in this drill.</p>'+
            line9("Bus A","Online")+line9("Bus B",breakerOpen?"Tripped":"Online")+line9("Groups running",breakerOpen?"2 / 4":"4 / 4")+
            line9("Simulated IT load",book.grossMW*(breakerOpen?.5:1)+" MW")+
            cta9("trip-west",breakerOpen?"Reclose bus B":"Trip bus B")+
            '<p>'+(breakerOpen?"Two groups lost power. A second independent feed with adequate capacity could keep them online.":"The blue lines above the cabinets are power paths. Trace each one to its switchboard.")+'</p><div class="ee-sub">Practice only · Your campaign balance and operating capacity stay unchanged.</div>'+
            (ready?button("enter-west","Work inside a rack →","ee-west-link"):"")+button("view-all","Return to site","ee-quiet"):
            !p?'<p>Connect four 250 MW halls to one operations center. Beat the other two countries to 100 engineering points.</p>'+
            '<div class="west-label">Power per wing</div><div class="ee-pitches">'+choice("feed-","grid","Grid tie","320 MW",westPower==="grid")+choice("feed-","local","On-site gas","300 MW",westPower==="local")+'</div>'+
            '<div class="west-label">Cooling</div><div class="ee-pitches">'+choice("loop-","liquid","Direct liquid","1.12 PUE",westCool==="liquid")+choice("loop-","dry","Air cooled","1.24 PUE",westCool==="dry")+'</div>'+
            line9("IT capacity · all four halls",target+" MW")+
            line9("Power per active wing",wing.draw+" / "+book.feed+" MW")+
            line9("Project cost per wing",money(book.perWing))+
            (target<1000?'<div class="ee-sub">Cooling overhead limits each hall to '+book.grossMW+' MW. Choose grid power or direct liquid for 1 GW.</div>':"")+
            cta9("campus-work","Fund utilities for hall "+"ABCD"[westSelected],!!s.hold)+
            '<div class="ee-sub">Project finance pays construction invoices. '+(s.phase==="town"?"":"Includes a "+funds(FINANCE[0].cash)+" venture round for two neighborhood lots at "+region.stake+"% of neighborhood revenue. ")+'Game estimates in USD.</div>':
            '<h3>'+stage+'</h3><p>'+(done?"All four wings are delivering compute. Commission the server racks and finish the research program.":step===0?"Connect the next cooling loop and bring a new power feed to the site.":step===1?"The steel frame is in place. Install the building envelope, electrical galleries and rooftop cooling plant.":"Energize the hall and advance one quarter. Your two rivals advance with you.")+'</p>'+
            line9("Power source",westPower==="grid"?"Grid tie":"On-site gas")+line9("Cooling",westCool==="liquid"?"Direct liquid":"Air cooled")+
            line9("Facility power incl. cooling",book.draw+" MW")+line9("Project financed",money(book.financed))+
            line9("Operating margin",funds(book.margin)+" / q")+line9("Company cash",funds(s.cash))+
            '<div class="west-score">'+raceRows(s).map(([id,ep])=>'<span class="'+(id===regionId?"mint":"")+'">'+REGIONS[id].code+' '+ep+' EP</span>').join("")+'</div>'+
            (done?"":cta9("campus-work",next+(step===2?" · +"+book.grossMW+" MW":""),!!s.hold))+
            (ready?button("enter-west","Enter server hall →","ee-west-link"):"")+
            (ready?button("campus-research","Research · "+engineering(s)+" / 100 EP","ee-quiet"):""))+
          (s.hold?'<p>Permit freeze. Advance a quarter in the neighborhood.</p>':"")+
          button("district",s.phase==="town"?"Return to neighborhood":"Start with two neighborhood lots","ee-quiet")+
          '</section></div><div class="ee-place">'+(westPreview?"Completed design · preview":stage)+'<span>Drag to orbit · scroll to zoom</span></div>'+
          '<div class="ee-lens west-lenses">'+[["all","Site"],["entry","Lobby"],["roof","Roof"],["plant","Power"],["service","Backup"],["cut","Inside"]].map(([id,t])=>button("view-"+id,t,"",false,'aria-pressed="'+(westCam===id)+'"')).join("")+'</div>'+nav9();
      }
      function dashboard(){
        if(panel==="trace")return traceCard();
        const s=game,b=cityBook(s),busy=targetLot>=0||wreck;
        const todo=s.age==="abundance"?"Abundance · Open R&D for the finale":s.hold?"Permit freeze · advance one quarter":busy?"Demolition in progress":s.lots.includes("owned")?"Bulldoze a vacant house":!s.lots.includes("land")&&b.live<b.bid.target?"Buy another house":b.live>=b.bid.target?"Open R&D · Reach 100 EP":b.supply-b.used<b.bid.mw?"Build more power":"Build a data hall";
        const modal=panel&&panel!=="lot";
        return '<div class="ee-edge"></div><div class="ee-top">'+brand9+'<div class="ee-stats">'+status9()+'</div><div class="ee-time">'+toolButton("pause",paused?"Resume time":"Pause time",paused?"play":"pause")+button("advance",quarter(s)+"  »","ee-next",!!busy,'title="Advance a quarter"')+toolButton("menu","Game menu")+'</div></div>'+
          '<div class="ee-mission"><small>'+b.bid.client+' · '+b.live+' / '+b.bid.target+' MW</small><strong>'+todo+'</strong><div><i style="width:'+Math.min(100,b.live/b.bid.target*100)+'%"></i></div>'+
            (!busy&&!panel?button("west",ico("hall")+(s.campus?"West campus · "+campusLedger(s.campus).live+" MW":"Build 1 GW campus"),"ee-trace ee-west-action"):"")+
            (!busy&&s.lots.includes("hall")&&s.lots.some(k=>SOURCES[k])&&s.age!=="abundance"?button("trace",ico("power")+"Trace power","ee-trace"):"")+'</div>'+
          nav9()+
          (!busy&&panel!=="lot"?standings(true):"")+
          (tool==="doze"&&!panel&&!busy?button("follow",followBlade?"District view":"Follow dozer","ee-follow",false,'aria-pressed="'+followBlade+'"'):"")+
          '<div class="ee-news"><span>'+region.news+'</span><b>'+esc(s.news)+'</b></div>'+
          '<div class="ee-tools">'+[["buy","Buyouts"],["doze","Bulldoze"],["power","Power"],["hall","Halls"],["money","Capital"],["guard","Security"],["staff","Engineer"],["lab","R&D"]].map(([a,t])=>button(a,ico(a)+'<span>'+t+'</span>',"ee-tool",!!busy,'aria-pressed="'+(a===tool)+'"')).join("")+'</div>'+
          '<div class="ee-drive">'+["KeyW","KeyA","KeyS","KeyD"].map((code,j)=>'<button data-drive="'+code+'" aria-label="'+["Forward","Left","Reverse","Right"][j]+'">'+["↑","←","↓","→"][j]+'</button>').join("")+'</div>'+
          (panel==="lot"?lotCard():"")+
          (modal?'<div class="ee-shade"><div class="ee-window" role="dialog" aria-modal="true" aria-label="Company decision">'+(panel==="event"?"":toolButton("dismiss","Close","close"))+boardPanel()+'</div></div>':"");
      }
      let toastId=0;
      function note(text){
        const t=q(".ee-toast");if(!t)return;
        t.textContent=text;t.hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>t.hidden=true,3650);
      }
      function renderUI(){
        const opening9=mega||game.phase!=="town";
        councilStage();
        ui.classList.toggle("surveying",survey);
        ui.classList.toggle("financing",game.phase==="capital");
        ui.classList.toggle("focus",opening9||panel==="trace");
        ui.classList.toggle("briefing",!!panel&&panel!=="lot");
        html.innerHTML=(mega?westPanel():opening9?opening():dashboard())+'<div class="ee-pins"></div><div class="ee-toast" role="status" hidden></div>';
        if(panel==="trace"){trace.line=q(".ee-route");trace.last="";}else trace=null;
        if(trace?.trip){
          const plant=lots[trace.source],hall=lots[trace.hall];
          isolatedSite.value.set(plant.x,plant.z,1);
          // Show a dark hall only when none of the halls could stay online.
          lostHall.value.set(hall.x,hall.z,gridTrial(game,trace.source,true).live?0:1);
        }else isolatedSite.value.z=lostHall.value.z=0;
        const modal=q(".ee-shade");
        if(modal){
          for(const el of html.children)if(el!==modal&&!el.classList.contains("ee-toast"))el.inert=true;
          modal.querySelector("button:enabled")?.focus({preventScroll:true});
        }
        markLots();
      }
      let prior=0,width=0,height=0,zoom=1,focusX=0,focusZ=0,angle=.445,spin=.445,span=76,aim=v3(),pointer=null;
      let marking=null,autoSeconds=0,screen=[];
      function resize(){
        width=ui.clientWidth||innerWidth;height=ui.clientHeight||innerHeight;
        needsDistrictFrame=true;
        renderer.setPixelRatio(Math.min(Math.max(cinematic?1.12:1,devicePixelRatio||1),touchGPU?1.25:1.65,Math.sqrt((touchGPU?1100000:cinematic?2900000:1650000)/width/height)));
        renderer.setSize(width,height,false);
      }
      function aimAt(i,close){
        const l=lots[i];focusX=l.x;focusZ=l.z;zoom=close?2.37:1.5;
      }
      function overview9(){gateClose=false;focusX=focusZ=0;zoom=1;angle=.445;}
      function gateView(){
        gateClose=true;
        focusX=-.4;focusZ=24.8;zoom=2.84;angle=.24;
      }
      function markLots(){
        needsDistrictFrame=true;
        discard(marking);const layer=model();marking=layer.root;screen=[];
        const active=game.phase==="town",future=game.phase==="capital"&&blueprint;
        const pins=q(".ee-pins");pins.replaceChildren();
        if(mega||survey||panel==="trace"){marking=null;discard(layer.root);return;}
        for(const {i,x,z} of lots){
          if(wreck)continue;
          const type=game.lots[i],id=game.sites.indexOf(i);
          let label=null,color=0xffbe32,style="";
          if(!active&&id>=0){
            label=id?"B":"A";if(id===1){color=0x77f4ed;style="blue";}
            if(future){const quote=campusQuote(game);label+=id?" −"+quote.hall.mw+" MW":" +"+quote.plant.mw+" MW";style+=" forecast";}
          }
          if(active){
            if(type==="owned")label=ico("doze");
            else if(type==="land"){label="+";style="blue";color=0x87f2e6;}
            else if(type==="home"&&tool==="buy"){label=funds(permitCost(game,i));style="price";color=0xfff3cf;}
            else if((type==="hall"||SOURCES[type])&&i===selected&&panel==="lot"){label=(type==="hall"?"−"+BIDS[game.plan].mw:"+"+SOURCES[type].mw)+" MW";style="price";}
          }
          if(label===null&&i!==marked&&!(active&&selected===i&&panel==="lot"))continue;
          const bold=label!==null||selected===i;
          for(const d of [-1,1]){
            layer.box(color,x+d*5.822,.318,z,bold?.21:.1,.165,13.12);
            layer.box(color,x,.318,z+d*6.456,11.617,.165,bold?.21:.1);
          }
          if(label!==null){
            const p=document.createElement("button");p.className="ee-pin "+style;p.dataset.ee="lot"+i;
            p.setAttribute("aria-label",street(i)+" · "+(active?type:label));p.innerHTML=label;
            pins.append(p);screen.push({p,v:v3(x,future&&!id?10.7:type==="land"?.55:6.6,z)});
          }
        }
        layer.finish(false);
      }
      function camera9(dt){
        if(mega){
          const portrait=width<=790||width<height*.96;
          const left=portrait?0:Math.min(width*.38,493),usable=width-left;
          const tall=portrait?height*.44:height;
          const span=westRange*Math.max(.71,1.32*tall/usable);
          const at=v3(westX+westXoff,4.13,westZoff);
          const distance=span*1.18;
          cam.position.set(Math.sin(westAngle)*Math.cos(westTilt),Math.sin(westTilt),Math.cos(westAngle)*Math.cos(westTilt)).multiplyScalar(distance).add(at);
          cam.fov=2*Math.atan(.5*height/tall/1.18)*180/Math.PI;
          cam.setViewOffset(width,height,-left*.5,portrait?height*.28:0,width,height);
          cam.lookAt(at);cam.updateProjectionMatrix();cam.updateMatrixWorld();
          filter.uniforms.viewOffset.value=Math.max(0,distance-30);
          return;
        }
        const planning=game.phase!=="town"||panel==="trace",narrow=width<=790||width<height*.96;
        const wide=planning&&!narrow;
        const snap=STILL||!prior,k=snap?1:1-Math.exp(-5.6*dt);
        spin+=(angle-spin)*k;
        const vertical=planning&&narrow;
        const left=wide?Math.min(width*.38,493):0;
        let base=Math.max(59,74*height/(width-left));
        if(vertical)base=Math.max(64,67*height/width,54/.43);
        if(!planning&&narrow)base=Math.max(65,70*height/width);
        if(trace){
          const a=lots[trace.source],b=lots[trace.hall];
          const fit=trace.stage===1?Math.hypot(a.x-b.x,a.z-b.z)+23:22;
          base=zoom*fit*Math.max(vertical?2.34:.843,height/(width-left));
        }
        span+=(base/zoom-span)*k;
        aim.lerp(v3(focusX,trace?3.79:1,focusZ),k);
        const w=span*width/height,offset=wide?-w*(left/width)*.49:(!planning&&panel==="lot"&&!narrow?w*.113:0);
        const step=vertical?-span*.259:panel==="lot"&&narrow?-span*.14:span*.008;
        const closeUp=THREE.MathUtils.smoothstep(zoom,1.38,3.8);
        const tilt=trace?(trace.stage===1?.73:.418):(wide?.515:vertical?.68:.706)-closeUp*.284;
        const shake=jolt*(rng()-.5)*.46;
        const radius=span*1.556;
        // On portrait screens the camera backs up to frame the same parcels.
        // Keep the atmospheric falloff behind them as the framing changes.
        filter.uniforms.viewOffset.value=Math.max(0,radius-39);
        streetBlend+=((survey?1:0)-streetBlend)*k;
        if(Math.abs(streetBlend-(survey?1:0))<.0005)streetBlend=survey?1:0;
        const spot=lots[game.sites[slot]],p=streetBlend*streetBlend*(3-2*streetBlend);
        const usableWidth=width-left,usableHeight=vertical?height*.44:height;
        // Fit the street elevation into the visible map, excluding the planning sheet.
        const streetFov=2*Math.atan(.5*Math.max(15.9*height/usableWidth,11.95*height/usableHeight)/9.65)*180/Math.PI;
        cam.fov=THREE.MathUtils.lerp(2*Math.atan(.5*span/radius)*180/Math.PI,streetFov,p);
        const dx=THREE.MathUtils.lerp((offset+shake)*height/span,-left*.5,p);
        const dy=THREE.MathUtils.lerp(-(step+shake)*height/span,vertical?height*.285:0,p);
        cam.setViewOffset(width,height,dx,dy,width,height);
        cam.position.set(Math.sin(spin)*Math.cos(tilt),Math.sin(tilt),Math.cos(spin)*Math.cos(tilt)).multiplyScalar(radius).add(aim);
        const target=aim.clone();
        if(p>0){
          const streetHeight=india||china?3.75:2.42;
          const eye=v3(spot.x+streetTurn,2.81+Math.sin(p*Math.PI)*5,spot.z+10.14*streetDistance);
          cam.position.lerp(eye,p);target.lerp(v3(spot.x,streetHeight,spot.z+.25),p);
          cam.position.y+=Math.sin(p*Math.PI)*6;
        }
        filter.uniforms.viewOffset.value*=1-p;
        if(followBlade&&!panel&&game.phase==="town"&&tool==="doze"&&!gateClose){
          const angle=cat.rotation.y,back=width<height?9.8:8.19,side=width<height?0:1.04;
          const x=Math.sin(angle),z=Math.cos(angle);
          cam.clearViewOffset();cam.fov=width<height?63:53;
          cam.position.set(cat.position.x-x*back+z*side,3.61+shake,cat.position.z-z*back-x*side);
          target.set(cat.position.x+x*2.33,1.47,cat.position.z+z*2.33);
          filter.uniforms.viewOffset.value=0;
        }
        if(hearing?.children.some(c=>c.actor)||gateClose&&!panel&&game.phase==="town"){
          const hearingNow=!!hearing, portrait=width<800;
          const x=hearingNow?-6:signs.length?-9.65:guards.length?7.64:3.57;
          cam.fov=hearingNow?(portrait?52:31):37;
          cam.setViewOffset(width,height,hearingNow&&!portrait?Math.min(239,width*.21):0,hearingNow&&portrait?height*.25:0,width,height);
          cam.position.set(x+.31,1.61,hearingNow?(portrait?27.4+Math.max(5.9,3.75*height/width):27.4+Math.max(5.13,10.6*height/width)):portrait?33.81:31.38);
          target.set(x,1.08,hearingNow?27.4:25.08);
          filter.uniforms.viewOffset.value=0;
        }
        cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
        if(trace)projectTrace();
        for(const {p,v} of screen){
          const uv=v.clone().project(cam);
          p.hidden=uv.z>1||uv.z< -1||followBlade&&!panel&&tool==="doze"||gateClose;
          p.style.transform="translate("+Math.round((uv.x+1)*width*.5)+"px,"+Math.round((1-uv.y)*height*.5)+"px) translate(-50%,-100%)";
        }
      }
      function inspectLot(i,move=true){
        selected=i;
        if(game.phase!=="town"){
          if(game.phase==="capital")return;
          const idx=game.sites.indexOf(i);
          if(idx>=0)slot=idx;
          else {game.sites[slot]=i;slot=1-slot;}
          if(survey)slot=game.sites.indexOf(i);
          saveCity();renderUI();return;
        }
        if(targetLot>=0||wreck||panel&&panel!=="lot")return;
        if(move&&tool==="doze"&&game.lots[i]==="owned")return sendDozer(i);
        if(move)aimAt(i,false);
        if(game.lots[i]==="land"&&tool!=="hall")tool="power";
        panel="lot";renderUI();
      }
      function change(action,i){
        const s=game,issue=boardMove(s,action,i);
        if(issue){tick("error");note(issue);return false;}
        saveCity();tick("pick");return true;
      }
      function nowTown(){
        panel=game.events.length?"event":"";
        if(game.phase==="town"&&!panel&&milestones(game))panel="victory";
        locals();saveCity();renderUI();
      }
      function quarterTurn(){
        const s=game,b=cityBook(s);
        const running=!s.race.winner;
        if(!change("quarter")){paused=true;panel="bank";renderUI();note("Cash shortfall. Raise funds or sell a building.");return;}
        autoSeconds=0;
        s.news=s.age==="abundance"?"Abundance continues. The quarterly budget is still infinite.":quarter({...s,quarter:s.quarter-1})+" closed at "+funds(b.net)+". "+(b.wages?"Guards paid "+funds(b.wages)+". ":"")+(b.due?"Loan payment "+funds(b.due)+". ":"")+(b.online?"+"+5*b.online+" XP.":"No halls online yet.");
        if(running&&s.race.winner){
          s.news=REGIONS[s.race.winner].name+" reached 100 EP first. The district remains playable.";
          panel="race";saveCity();renderUI();return;
        }
        incident(s,Math.random());
        if(!s.events.length)s.heat=Math.max(0,s.heat-3);
        nowTown();
      }
      function act(action){
        if(film){
          if(action==="skip")endCard();
          if(action==="restore")leaveFinale();
          if(action==="replay"){const preview=film.preview;leaveFinale();startFinale(preview);}
          return;
        }
        needsDistrictFrame=true;
        if(action==="west"&&!wreck&&targetLot<0){
          mega=true;westPreview=!game.campus;engineStop();panel="";gateClose=false;survey=false;
          westView("all");westLight();westModel();renderUI();return;
        }
        if(mega){
          if(action==="trip-west"&&westCam==="cut"){breakerOpen=!breakerOpen;westModel();renderUI();return;}
          if(action.startsWith("wing-")){
            const id=Number(action.slice(5)),p=game.campus;
            if(![0,1,2,3].includes(id))return;
            if(p&&p.order.indexOf(id)<p.online){
              westCut=id;breakerOpen=false;westView("cut");westModel();renderUI();return;
            }
            if(p?.step&&id!==p.order[p.online])return note("Finish hall "+"ABCD"[p.order[p.online]]+" first.");
            westSelected=id;
            if(p){const j=p.order.indexOf(id);[p.order[j],p.order[p.online]]=[p.order[p.online],p.order[j]];saveCity();}
            if(!p||p.step===2)westCut=id;
            westView("roof");renderUI();return;
          }
          if(action==="district"||action==="campus-research"){
            mega=false;westPreview=false;westLight();westModel();overview9();prior=0;renderUI();
            if(action==="campus-research")act("lab");
            return;
          }
          if(action==="enter-west"&&game.campus?.online)return stop(true);
          if(action.startsWith("view-")){
            if(action==="view-cut"&&game.campus&&!game.campus.online&&game.campus.step!==2)return note("Build the hall before opening its roof.");
            westView(action.slice(5));renderUI();return;
          }
          if(action.startsWith("feed-")||action.startsWith("loop-")){
            if(game.campus)return;
            if(action.startsWith("feed-"))westPower=action.slice(5);else westCool=action.slice(5);
            westModel();renderUI();return;
          }
          if(action==="campus-work"){
            if(westBuild)return;
            const fresh=game.phase!=="town",priorWinner=game.race.winner;
            const error=campusWork(game,westPower,westCool,westSelected);
            if(error)return note(error);
            const c=game.campus;
            westSelected=c.order[Math.min(c.online,3)];
            westCut=c.order[c.step===2?c.online:Math.max(0,c.online-1)];
            if(fresh){game.sites.forEach(i=>parcel(i));locals();}
            if(game.campus.online){
              if(!career)loadCareer();
              creditEngineer(game,career.medals.filter(j=>j<3).length);
            }
            westPreview=false;autoSeconds=0;saveCity();westView("all");westModel(true);tick(game.campus.step?"pick":"online");
            if(!priorWinner&&game.race.winner){mega=false;westLight();panel="race";}
            renderUI();note(game.news);return;
          }
          if(action==="plus"||action==="minus"){westRange=THREE.MathUtils.clamp(westRange*(action==="plus"?.78:1.282),16,133);return;}
          if(action==="rotate"){westAngle+=Math.PI/4;return;}
          if(action==="fit"){westView("all");renderUI();return;}
        }
        if(action==="trailer")return startFinale(true);
        if(action==="trace")return traceOpen();
        if(trace&&action.startsWith("trace"))return traceStage(+action.at(-1));
        if(trace&&action==="trip"){
          trace.trip=!trace.trip;renderUI();q('[data-ee="trip"]').focus({preventScroll:true});return;
        }
        const s=game,b=cityBook(s),i=selected;
        if(action==="tear"){panel="tear";renderUI();return;}
        if(action==="race"){panel="race";renderUI();return;}
        if(action==="confirm-tear"&&panel==="tear"){aimAt(i,true);return collapse(i,true);}
        if(action==="repair"){if(change("repair")){refreshStreet();locals();renderUI();}return;}
        if(action.startsWith("country")){
          const to=action.slice(7);
          if(!Object.hasOwn(REGIONS,to)||to===regionId)return;
          stop(false);activeRegion=to;openCampaign();return;
        }
        if(action==="exit")return stop(false);
        if(action==="survey"||action==="overhead"){
          survey=action==="survey";streetTurn=-3.24;streetDistance=1;
          overview9();renderUI();return;
        }
        if(survey&&(action==="next"||action==="previous")){
          const step=action==="next"?1:-1;
          let j=s.sites[slot];
          do j=(j+step+12)%12;while(j===s.sites[1-slot]);
          s.sites[slot]=j;streetTurn=-3.24;saveCity();renderUI();return;
        }
        if(survey&&["fit","rotate","plus","minus"].includes(action)){
          if(action==="fit"){streetTurn=-1.75;streetDistance=1;}
          else if(action==="rotate")streetTurn=streetTurn>0?-3.4:3.4;
          else streetDistance=THREE.MathUtils.clamp(streetDistance*(action==="plus"?.94:1.06),.8,1.095);
          return;
        }
        if(s.phase==="capital"&&(action==="before"||action==="proposal"||action.startsWith("supply-"))){
          const key=action.slice(7);
          if(Object.hasOwn(SOURCES,key))s.generation=key;
          blueprint=action!=="before";showProposal();saveCity();renderUI();return;
        }
        if(action!=="gate")gateClose=false;
        if(action==="follow"){followBlade=!followBlade;renderUI();return;}
        if(["fit","plus","minus","rotate","gate","buy","hall","power","new"].includes(action))followBlade=false;
        if(action==="plus"||action==="minus"){zoom=THREE.MathUtils.clamp(zoom*(action==="plus"?1.28:.78125),.65,3.8);return;}
        if(action==="rotate"){angle+=Math.PI/2;return;}
        if(action==="lighting"){game.night=!game.night;lighting(game.night);saveCity();renderUI();return;}
        if(action==="rain"){
          wetness.value=1-wetness.value;lighting(game.night);needsDistrictFrame=true;renderUI();
          note(wetness.value?"After rain · wet streets":"Clear weather");return;
        }
        if(action==="quality"){
          cinematic=!cinematic;resize();renderUI();note(cinematic?"Cinematic · high detail and wet reflections":"Balanced · reduced GPU load");return;
        }
        if(action==="fit"){overview9();return;}
        if(action==="gate"){gateView();panel="";renderUI();return;}
        if(targetLot>=0||wreck)return;
        if(labAction(action))return;
        if(action.startsWith("lot")){
          const j=Number(action.slice(3));
          if(s.lots[j]==="owned")return sendDozer(j);
          return inspectLot(j);
        }
        if(action.startsWith("bid")){s.plan=+action.at(-1);delete s.generation;}
        else if(action.startsWith("site")){slot=+action.at(-1);}
        else if(action==="terms"){
          survey=false;s.phase="capital";blueprint=true;overview9();showProposal();
        }
        else if(action==="back"){s.phase="plan";showProposal();}
        else if(action.startsWith("raise")){
          const start=s.phase==="capital",id=+action.at(-1);
          if(start&&campusQuote(s).reserve<0)return note("Select enough power to run the first hall.");
          if(!change("raise",id))return;
          if(start){
            selected=s.sites[0];tool="doze";overview9();s.sites.forEach(j=>parcel(j));panel="";
            cat.position.set(0,.13,lots[selected].z+9);cat.rotation.y=lots[selected].x<0?-Math.PI/2:Math.PI/2;
            autoSeconds=0;
          }else{if(id===2)refreshCommons();s.news=FINANCE[id].name+" secured. +"+funds(FINANCE[id].cash)+" in cash.";panel="";}
        }else if(action==="dismiss"){panel="";overview9();}
        else if(action==="menu"||action==="reset"||action==="sale"){panel=action;}
        else if(action==="new"){
          mega=true;westPreview=true;westCool="liquid";westPower="grid";westSelected=westCut=0;westView("all");westLight();
          game=newDistrict(regionId);lighting(false);panel="";slot=0;selected=5;tool="doze";overview9();engineStop();paused=false;autoSeconds=0;
          westModel();
          tracks.count=stampIndex=0;
          falling.splice(0).forEach(o=>discard(o.node));refreshStreet();
          lots.forEach(l=>parcel(l.i));locals();saveCity();renderUI();return;
        }else if(action==="sound"){audioOn=!audioOn;tick("pick");}
        else if(action==="guard"||action==="money"){panel=action==="guard"?"guards":s.age==="abundance"?"prosper":"bank";}
        else if(action.startsWith("hire")){
          if(!change("hire",+action.at(-1)))return;
          if(s.guards)gateView();else overview9();
          return nowTown();
        }else if(action==="pause"){paused=!paused;}
        else if(action==="advance")return quarterTurn();
        else if(action==="purchase"){
          if(!change("buy",i))return;
          tool="doze";parcel(i);s.news=street(i)+" acquired. The moving van just left. +15 XP.";
        }else if(action==="send")return sendDozer(i);
        else if(["buy","doze","power","hall"].includes(action)){
          tool=action;
          if((action==="power"||action==="hall")&&s.lots.includes("land")){
            if(s.lots[i]!=="land")selected=s.lots.indexOf("land");
            aimAt(selected,false);panel="lot";
          }else{
            panel="";overview9();
            if(action==="doze"&&s.lots.includes("owned"))s.news="Tap a gold marker to dispatch, or drive with WASD. Only vacant houses can be cleared.";
            else if(action==="buy")s.news="Select a price to review a buyout offer.";
            else if(action==="doze")s.news="No vacant houses left. Use Buyouts to acquire another property.";
            else s.news="You need an empty lot. Buy a home and bulldoze it first.";
          }
        }else if(action==="pair"){
          const order=firstBuild(s);
          if(!order)return;
          if(order.reason)return note(order.reason);
          Object.assign(s,order.draft);
          const [a,b]=s.sites;
          parcel(a,true);parcel(b,true);selected=b;
          cat.position.set(lots[b].x,.1,lots[b].z+9);cat.rotation.y=Math.PI/2;
          s.news=order.plan.plant.name+" connected. "+order.plan.hall.mw+" MW online. +325 XP. Start an engineer shift to commission the racks.";
          if(!career)loadCareer();
          creditEngineer(s,career.medals.filter(j=>j<3).length);
          tool="doze";overview9();tick("online");return nowTown();
        }else if(action.startsWith("build")||action==="sell"){
          const k=action==="sell"?"sell":action.slice(5);
          if(!change(k,i))return;
          const lot=lots[i];
          if(Math.abs(cat.position.x-lot.x)<6.3&&Math.abs(cat.position.z-lot.z)<7.3){
            cat.position.set(lot.x,.1,lot.z+9);cat.rotation.y=Math.PI/2;
          }
          s.news=k==="sell"?"Asset sold. The land is ready for development.":k==="hall"?"Hall online. Select Engineer to commission its racks. +200 XP.":SOURCES[k].name+" online. +"+SOURCES[k].mw+" MW and +125 XP.";
          if(k==="hall"){
            if(!career)loadCareer();
            const n=career.medals.filter(j=>j<3).length;
            if(n>0)creditEngineer(s,n);
          }
          if(k!=="sell")tick("online");parcel(i,true);tool=k==="hall"?"doze":"hall";overview9();return nowTown();
        }else if(action.startsWith("vote")){
          const error=councilVote(s,+action.at(-1));if(error)return note(error);
          overview9();return nowTown();
        }else if(action==="ack"){s.events.shift();overview9();return nowTown();}
        else if(action==="engineer"||action==="staff"){
          if(!b.online)return note("Build and power your first data hall to start an engineer shift.");
          return stop(true);
        }
        saveCity();renderUI();
      }
      const ray9=new THREE.Raycaster(),ground=new THREE.Plane(v3(0,1,0),-.18);
      function mapPoint(x,y){
        ray9.setFromCamera(new THREE.Vector2(x/width*2-1,1-y/height*2),cam);
        return ray9.ray.intersectPlane(ground,v3());
      }
      function hitLot(x,y){
        const loc=mapPoint(x,y);
        if(!loc)return -1;
        const i=lots.findIndex(l=>Math.abs(l.x-loc.x)<5.98&&Math.abs(l.z-loc.z)<6.83);
        let closest=Infinity,front=i;
        for(const l of lots){
          if(game.lots[l.i]==="land")continue;
          const hit=ray9.ray.intersectBox(new THREE.Box3(v3(l.x-4.8,.18,l.z-3.34),v3(l.x+4.766,4.1,l.z+3.27)),v3());
          if(hit&&hit.distanceTo(cam.position)<closest){closest=hit.distanceTo(cam.position);front=l.i;}
        }
        return front;
      }
      function onDown(e){
        if(panel&&panel!=="lot"||pointer)return;
        pointer={id:e.pointerId,x:e.clientX,y:e.clientY,origin:mapPoint(e.clientX,e.clientY),turn:streetTurn,moved:false};
        canvas.setPointerCapture(e.pointerId);
      }
      function onMove(e){
        if(!pointer){
          if(mega)return;
          if(!survey&&e.pointerType==="mouse"&&!panel&&!wreck&&targetLot<0){
            const i=hitLot(e.clientX,e.clientY);if(i!==marked){marked=i;markLots();}
          }
          return;
        }
        if(pointer.id!==e.pointerId)return;
        if(Math.hypot(pointer.x-e.clientX,pointer.y-e.clientY)>5)pointer.moved=true;
        needsDistrictFrame=true;
        if(mega){
          westAngle+=(pointer.x-e.clientX)*.007;
          westTilt=THREE.MathUtils.clamp(westTilt+(e.clientY-pointer.y)*.005,.075,1.48);
          pointer.x=e.clientX;pointer.y=e.clientY;return;
        }
        if(survey){streetTurn=THREE.MathUtils.clamp(pointer.turn+(pointer.x-e.clientX)*.018,-4.7,4.7);return;}
        if(!pointer.moved||!pointer.origin)return;
        const v=mapPoint(e.clientX,e.clientY);
        if(v){
          focusX=THREE.MathUtils.clamp(aim.x+pointer.origin.x-v.x,-30,30);
          focusZ=THREE.MathUtils.clamp(aim.z+pointer.origin.z-v.z,-28,28);
          aim.set(focusX,1,focusZ);
        }
      }
      function onUp(e){
        if(!pointer||e.pointerId!==pointer.id)return;
        const tap=!pointer.moved;pointer=null;
        if(tap&&mega&&westCam==="all"){
          const hit=mapPoint(e.clientX,e.clientY);
          if(hit){
            let best=Infinity,found=-1;
            for(const [j,[x,z]] of wingSites.entries()){
              const height=westPreview||game.campus?.order.indexOf(j)<game.campus?.online?10:.8;
              const v=ray9.ray.intersectBox(new THREE.Box3(v3(westX+x-12.4,.22,z-10.4),v3(westX+x+12.4,height,z+10.4)),v3());
              if(v&&v.distanceTo(cam.position)<best){found=j;best=v.distanceTo(cam.position);}
            }
            if(found!==-1)act("wing-"+found);
          }
          return;
        }
        if(tap&&!survey&&!mega){
          const i=hitLot(e.clientX,e.clientY);
          if(i>=0)inspectLot(i);else if(panel==="lot")act("dismiss");
        }
      }
      const cancel=()=>{pointer=null;keys.clear();};
      const wheel=e=>{
        e.preventDefault();
        needsDistrictFrame=true;
        if(trace)return;
        if(mega){westRange=THREE.MathUtils.clamp(westRange*Math.exp(e.deltaY*.0012),16,133);return;}
        if(survey)streetDistance=THREE.MathUtils.clamp(streetDistance*Math.exp(e.deltaY*.001),.8,1.095);
        else zoom=THREE.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.0014),.65,3.8);
      };
      const controls=new AbortController(),listen=(obj,event,fn,opts={})=>obj.addEventListener(event,fn,{...opts,signal:controls.signal});
      listen(canvas,"pointerdown",onDown);listen(canvas,"pointermove",onMove);listen(canvas,"pointerup",onUp);
      listen(canvas,"pointercancel",cancel);listen(window,"blur",cancel);listen(canvas,"wheel",wheel,{passive:false});
      listen(ui,"keydown",e=>{
        e.stopPropagation();
        if(mega)return;
        if(game.phase!=="town"||panel&&panel!=="lot")return;
        if(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)){
          e.preventDefault();keys.add(e.code);
        }
        if(!e.repeat&&e.code==="Space"&&e.target===ui){e.preventDefault();act("pause");}
      });
      listen(window,"keyup",e=>keys.delete(e.code));
      listen(html,"pointerdown",e=>{
        const dir=e.target.closest("[data-drive]");if(!dir)return;
        e.preventDefault();keys.add(dir.dataset.drive);dir.setPointerCapture(e.pointerId);
      });
      for(const name of ["pointerup","pointercancel","lostpointercapture"])listen(html,name,e=>{
        const dir=e.target.closest("[data-drive]");if(dir)keys.delete(dir.dataset.drive);
      });
      listen(html,"click",e=>{
        e.stopPropagation();const btn=e.target.closest("[data-ee]");if(btn&&!btn.disabled)act(btn.dataset.ee);
      });
      listen(ui,"cancel",e=>{
        e.preventDefault();
        if(film)return film.finished?leaveFinale():endCard();
        if(mega)return act("district");
        if(panel==="event")return;
        if(survey)return act("overhead");
        if(game.phase!=="town")return act(game.phase==="capital"?"back":"exit");
        act(panel?"dismiss":"menu");
      });
      listen(window,"resize",resize);
      function stop(shiftMode){
        saveCity();controls.abort();clearTimeout(toastId);campaign=null;
        for(const p of particles){view.remove(p.node);p.node.material.dispose();}
        released=true;sheet.dispose();trimSheet.dispose();dustMap.dispose();groundMaps.forEach(t=>t.dispose());
        if(skyOK.value)skyLight.value.dispose();
        discard(view);key.shadow.dispose();common.dispose();Object.values(kitGeo).forEach(g=>g.dispose());
        surfaceMap.dispose();shadeMap.dispose();Object.values(foliageMats).forEach(m=>{if(m.map!==shadeMap)m.map.dispose();m.dispose();});
        waterTarget?.dispose();grade?.dispose();filter.dispose();quad.geometry.dispose();
        old.prepend(canvas);ui.close();ui.remove();
        renderer.toneMappingExposure=exposure;renderer.setPixelRatio(priorRatio);shadow.needsUpdate=true;
        size();dirty=true;
        if(shiftMode){backToTown=true;beginShift();}
        else el('[data-do=campaign]').focus({preventScroll:true});
      }
      function cityFrame(now){
        const dt=prior?Math.min(.11,(now-prior)/1000):0;
        if(document.hidden){prior=now;return;}
        const elapsed=prior?Math.min(1,(now-prior)/1000):0;
        if(film){prior=now;filmFrame(elapsed);return;}
        const moving=keys.size||pointer||targetLot>=0||wreck||westBuild||particles.length||rises.length||jolt>.001;
        const idle=!moving&&!needsDistrictFrame;
        if(idle&&now-lastDraw<31)return;
        for(let i=falling.length-1;i>=0;i--){
          const a=falling[i],u=Math.min(1,(a.age+=dt)/.83);
          a.node.rotation.z=a.dir*Math.min(1.53,u*u*2.41);
          a.node.position.y=-Math.max(0,u-.79)*6;
          if(u===1){discard(a.node);falling.splice(i,1);}
          shadow.needsUpdate=true;
        }
        if(westBuild){
          const a=westBuild;a.t=Math.min(1,a.t+dt/.98);
          a.block.scale.y=.01+.99*THREE.MathUtils.smoothstep(a.t,0,1);
          shadow.needsUpdate=true;if(a.t===1)westBuild=null;
        }
        const sim=!mega&&game.phase==="town"&&!panel&&!wreck&&targetLot<0&&!paused;
        if(sim){
          autoSeconds+=elapsed;
          if(autoSeconds>40)quarterTurn();
        }
        const time=now*.001;
        moveDozer(dt,now);
        groundCrawler();
        if(wreck){
          wreck.age+=dt;
          const k=Math.min(1,wreck.age/2.13);
          wreck.step(k);
          shadow.needsUpdate=true;
          if(k===1)finishWreck(wreck.i);
        }
        for(let j=rises.length-1;j>=0;j--){
          const r=rises[j];r.t=Math.min(1,r.t+dt*1.12);r.g.scale.y=.02+.98*(1-Math.pow(1-r.t,3));
          shadow.needsUpdate=true;if(r.t===1)rises.splice(j,1);
        }
        for(let j=particles.length-1;j>=0;j--){
          const p=particles[j],a=p.node;p.t+=dt;
          a.visible=p.t>=0;if(!a.visible)continue;
          if(p.t>=p.dur){view.remove(a);a.material.dispose();particles.splice(j,1);continue;}
          a.position.addScaledVector(p.speed,dt);
          if(!p.smoke){p.speed.y-=22*dt;a.rotation.x+=dt*4;a.rotation.z+=dt*4;}
          if(a.position.y<.32){a.position.y=.321;p.speed.y*=-.21;}
          const scale=p.scale*(p.smoke?1+p.t*1.22:.756);
          a.scale.set(scale,p.smoke?scale:.44*scale,p.smoke?scale:1.45*scale);
          a.material.opacity=p.smoke?.76*Math.min(1,p.t*7)*(1-p.t/p.dur):Math.min(1,(p.dur-p.t)*5);
        }
        // Place every vehicle on its lane even when motion is disabled.
        for(const a of traffic){
          const v=((a.off+a.speed*(STILL?0:time)+80)%160+160)%160-80;
          a.root.visible=!hearing&&!gateClose&&!(west&&a.x&&v< -65&&Math.abs(a.lane)<41);
          a.root.position.set(a.x?v:a.lane,.064,a.x?a.lane:v);
        }
        if(!STILL){
          for(const a of turners)if(!trace?.trip||trace.source!==a.i)a.fan.rotation.z=time*.87;
          fly(time);
          for(const p of haze){
            const u=(time*.211+p.offset)%1;
            p.puff.position.set(p.x+u*2,8.687+u*6.42,-2.696-u*.92);p.puff.scale.setScalar(.18+Math.sin(u*Math.PI)*1.76);
          }
          signs.forEach(v=>v.actor?.pose(time));
          hearing?.children.forEach(v=>v.actor?.pose(time));
          guards.forEach((v,j)=>{
            const phase=time*1.34+j*.61,dx=Math.cos(phase);
            v.position.x=6.51+j*2.22+.96*Math.sin(phase);
            if(v.actor){
              v.actor.body.rotation.y=1.57*Math.tanh(6*dx);
              v.actor.pose(time,1.29*Math.abs(dx));
            }
          });
          if(guardCar){guardCar.position.set(27.1,.11,22*Math.sin(.254*time));guardCar.rotation.y=Math.cos(.254*time)<0?Math.PI:0;}
        }
        jolt=Math.max(0,jolt-dt*2.26);
        const oldEye=cam.position.clone(),oldRotation=cam.quaternion.clone(),wasFov=cam.fov;
        camera9(dt);prior=now;
        const stationary=oldEye.distanceToSquared(cam.position)<1e-7&&1-Math.abs(oldRotation.dot(cam.quaternion))<1e-8&&Math.abs(wasFov-cam.fov)<.0001;
        if(idle&&stationary&&(STILL||paused||!!panel&&!hearing)&&!shadow.needsUpdate)return;
        needsDistrictFrame=false;lastDraw=now;tide.value=STILL?0:time;drawDistrict();
      }
      cityscape();refreshStreet();lots.forEach(l=>parcel(l.i));locals();lighting(game.night);
      riverValley();westLight();westModel();
      for(const [i,car] of traffic.entries())if(Math.abs(car.lane)<31&&i%2===0)castAt(car.root,"crossover",i,.8);
      if(game.phase==="capital")showProposal();
      if(game.phase==="town"){
        try{
          const earned=readCareer(localStorage.getItem(shiftKey+".career")).medals.filter(n=>n<3).length;
          const awards=Math.max(earned,career?.medals.filter(n=>n<3).length||0);
          if(creditEngineer(game,awards)){panel="lab";saveCity();}
        }catch{}
        if(game.events.length)panel="event";
      }
      saveCity();campaign={resize,frame:cityFrame};resize();renderUI();cityFrame(performance.now());
      if(location.hash==="#trailer"&&!playedTrailer){playedTrailer=true;startFinale(true);}
    }
    function beginShift(){
      if(tour)return;
      startShow();loadCareer();
      let progress={items:[],passed:0};
      try{const saved=localStorage.getItem(shiftKey);if(saved)progress=readShift(saved,careerBudget(career));}catch{}
      shift={...progress,undo:[],bay:0,tool:"rack42",stats:shiftStats(progress.items),saved:true};
      tour.play=false;tour.roam=true;tour.loaded=true;tour.index=3;
      state.activeHall=selectedHall;syncHallMode();applyTOD("noon");applyOverlay("pbr");
      seedSampleLayout("liquid");
      const base=serializeWS();base.selectedRackKey=null;
      for(const layer of ["rails","busways","trays"])base[layer]=base[layer].filter(k=>+k.split(",")[1]<2);
      base.racks=base.racks.filter(r=>r.row<2);
      for(const c of [4,5,6,7,8,15,16,17,18,19]){
        const key=cellKey(c,2),sample=base.racks.find(r=>r.col===5+c%7);
        base.rails.push(key);base.busways.push(key);base.trays.push(key);
        base.racks.push({...sample,key,col:c,row:2});
      }
      shift.base=base;
      freezeNeighbors();
      rig.hidden=false;cinema.classList.add("playing","on-foot");
      cinema.setAttribute("aria-label","Site engineer game");
      operator=makeOperator();
      dressOperator(operator,suit);
      Object.assign(shift,{third:true,walkCycle:0,actionTime:-10});
      control("perspective").textContent="First person";
      prepareZone();gameHall();nextJob();
      thumbFrame=requestAnimationFrame(renderKit);
    }
    function finishShift(){
      disposeBench();
      dialogCard("");saveShift();clearTimeout(toastTimer);clearTimeout(rewardTimer);eg(".eg-reward").hidden=true;
      for(const label of bayLabels)label.tex.dispose();
      for(const tex of shift.aisleMaps)tex.dispose();
      bayLabels.length=0;release(workZone);release(preview);
      rig.hidden=true;eg(".eg-shade").hidden=true;eg(".eg-toast").hidden=true;
      cinema.classList.remove("playing","on-foot");
      cinema.setAttribute("aria-label","Explore your campus");
      operator.actor?.dispose();
      interiorRoot.remove(operator.root);operator.textures.forEach(tex=>tex.dispose());release(operator.root);operator=null;
      shift=null;endShow();
      if(backToTown){backToTown=false;openCampaign();}else el('[data-do="engineer"]').focus({preventScroll:true});
    }
    function gameAction(action){
      switch(action){
        case "suit":
          suit=suit==="leena"?"morgan":"leena";
          try{localStorage.setItem("odc.suit",suit);}catch{}
          dressOperator(operator,suit);characterSheet();break;
        case "inspect":inspectPart(shift.tool);break;
        case "character":case "attributes":characterSheet();break;
        case "medals":case "ranks":characterSheet(action);break;
        case "rename":
          eg(".eg-name").hidden=true;eg(".eg-edit").hidden=false;eg(".eg-edit input").select();break;
        case "applyName":{
          const value=eg(".eg-edit input").value.trim().slice(0,22);
          if(value)career.name=value;
          storeCareer();paintCareer();characterSheet();break;
        }
        case "perspective":
          shift.third=!shift.third;control("perspective").textContent=shift.third?"First person":"Third person";
          faceBay(shift.bay);refreshGame();break;
        case "exit":finishShift();break;
        case "menu":showMenu();break;
        case "resume":if(cut)nextJob();else dialogCard("");break;
        case "sound":audioOn=!audioOn;showMenu();tick("pick");break;
        case "export":{
          const layouts=new Map(state.hallLayouts);
          layouts.set(selectedHall,serializeWS());
          projectFile({version:2,design:{...savedConfig,cooling:"liquid"},baseline:null,hall:selectedHall,layouts:[...layouts],light:"noon",overlay:"pbr"},"engineer-hall.json");break;
        }
        case "patches":patchList();break;
        case "viewCut":results();break;
        case "workshop":switchWorkshop();break;
        case "reset":dialogCard('<small>RESTART SHIFT</small><h2>Start again?</h2><p>This clears the current layout and work orders in this mode. Your career and XP stay with you. Your studio project stays unchanged.</p><button data-eng="resume">Keep progress</button><button data-eng="confirm">Restart shift</button>');break;
        case "confirm":shift.verified=false;shift.items=[];shift.passed=0;shift.undo=[];shift.stats=shiftStats([]);gameHall();nextJob();saveShift();break;
        case "continue":nextJob();break;
        case "fold":foldOrders(!eg(".eg-details").hidden);break;
        case "left":case "right":case "center":
          faceBay(shift.bay+(action==="left"?-1:action==="right"?1:0));refreshGame();break;
        case "install":installPart();break;
        case "remove":returnPart();break;
        case "undo":undoShift();break;
        case "test":commission();break;
      }
    }
    rig.addEventListener("click",e=>{
      e.stopPropagation();
      const b=e.target.closest("button");if(!b||!shift)return;
      if(b.dataset.trace!==undefined)return tracePath(+b.dataset.trace);
      if(b.dataset.patch!==undefined)return patchBoard(+b.dataset.patch,!!cut);
      if(b.dataset.jump!==undefined){faceBay(Number(b.dataset.jump));refreshGame();tick("pick");return;}
      if(b.dataset.part)return inspectPart(b.dataset.part);
      if(b.dataset.equip){dialogCard("");choose(b.dataset.equip);return;}
      if(b.dataset.train!==undefined)requestTraining(Number(b.dataset.train));
      else if(b.dataset.kit)choose(b.dataset.kit);
      else if(b.dataset.step){
        faceBay(+b.dataset.bay);choose(b.dataset.step);
        if(matchMedia("(max-width:680px),(max-height:540px)").matches)foldOrders(true);
      }else gameAction(b.dataset.eng);
    });
    function gameKey(e){
      if(!eg(".eg-shade").hidden){
        if(!e.repeat&&((e.code==="KeyC"&&eg(".eg-sheet"))||(e.code==="KeyI"&&eg(".lab"))))dialogCard("");
        return e.code==="Tab";
      }
      const digit=Number(e.key);
      const action=({KeyI:"inspect",KeyC:"character",KeyV:"perspective",KeyE:"install",KeyZ:"undo",KeyR:"remove",KeyQ:"center",BracketLeft:"left",BracketRight:"right",KeyF:"test",KeyM:"menu"})[e.code];
      if(!action&&!(digit>=1&&digit<=8))return true;
      if(!e.repeat){if(action)gameAction(action);else choose(KIT[digit-1][0]);}
      return false;
    }

    function chapters(){
      const p=state.specs,h=selectedHall+1;
      return [
        ["The campus",p.halls+" data hall"+(p.halls===1?"":"s")+" · "+fmt(p.itLoadMw,1)+" MW of IT load at "+savedConfig.load+"% utilization. The pond outside the fence represents stormwater storage.","golden"],
        ["The grid connection","Transformers step down the "+savedConfig.kv+" kV supply before power reaches the halls.","noon"],
        ["Heat rejection",({evap:"Evaporating water carries heat away. Look for the fan banks above Hall "+h+".",air:"Fans move outdoor air over heat exchangers to cool the circulating fluid.",liquid:"Cold plates pick up heat at the chips. Coolant carries that heat to heat exchangers."})[savedConfig.cooling],"golden"],
        ["Hall "+h+" · Inside the aisle",ws.racks.size+" racks in this layout. Servers draw cool air through the front and exhaust warmer air at the rear.","noon"],
        ["After dark","The standby generators behind the halls can take over if utility power fails. Batteries bridge the startup interval.","night"]
      ];
    }
    function describe(){
      const t=tour,info=chapters()[t.index];
      hud(".caption small").textContent=t.roam?(t.index===3?"ON FOOT  /  HALL "+(selectedHall+1):"ON FOOT  /  CAMPUS"):"0"+(t.index+1)+"  /  05    •    GUIDED TOUR";
      hud(".caption strong").textContent=t.roam?"Explore freely":info[0];
      hud(".caption p").textContent=t.roam?"WASD to move · Drag to look · Shift to run · E to "+(t.index===3?"exit":"enter")+" Hall "+(selectedHall+1):info[1];
      show("light").textContent=({noon:"Daylight",golden:"Golden hour",night:"Night"})[state.tod];
      show("roam").textContent=t.roam?"Guided tour":"Free roam";
      show("play").textContent=t.roam?(t.index===3?"Go outside":"Enter hall"):t.play?"Pause":"Play";
      show("scan").hidden=!t.roam;
      show("scan").setAttribute("aria-pressed",String(!!t.scan&&t.roam));
      scanner.hidden=!t.roam||!t.scan;
      cinema.classList.toggle("on-foot",t.roam);
    }
    function sceneAt(index,roam=false){
      held.clear();grab=null;
      const t=tour;
      t.index=(index+5)%5;t.progress=0;t.roam=roam;
      const inside=t.index===3;
      state.activeHall=inside?selectedHall:-1;
      if(inside && t.hall!==selectedHall && !t.loaded){
        t.loaded=true;
        const snap=state.hallLayouts.get(selectedHall);
        if(snap)loadSnapshot(snap);else seedSampleLayout(savedConfig.cooling);
      }
      syncHallMode();
      applyTOD(roam?state.tod:chapters()[t.index][2]);
      applyOverlay(roam&&t.scan?(inside?"thermal":"power"):"pbr");
      if(roam){
        const h=state.hallEntries[selectedHall].position;
        if(inside){
          const first=ws.racks.values().next().value;
          eye.set(h.x+colToX(first?.col??5),FLOOR_Y+1.62,h.z+AISLE_MID_Z[Math.floor((first?.row??0)/2)]);
          yaw=Math.PI/2;pitch=-.065;
        }else{
          eye.set(h.x-6.5,1.73,h.z-27.5);
          yaw=-.72;pitch=.17;
        }
      }
      describe();dirty=true;
    }
    function startShow(){
      if(tour)return;
      if(pending){clearTimeout(pending);pending=null;refresh();}
      tour={index:0,progress:0,play:!STILL,hall:state.activeHall,ov:state.ov,tod:state.tod,
        tip:tip.textContent,orbit:orbiting,snapshot:serializeWS()};
      setOrbit(false);ghostGroup.visible=false;
      cinema.prepend(stage);cinema.showModal();size();
      sceneAt(0);
    }
    function endShow(){
      if(!tour)return;
      const t=tour;tour=null;held.clear();grab=null;scanner.hidden=true;
      viewer.prepend(stage);cinema.close();
      state.activeHall=t.hall;
      if(t.loaded)loadSnapshot(t.snapshot);
      syncHallMode();applyTOD(t.tod);applyOverlay(t.ov);
      tip.textContent=t.tip;setOrbit(t.orbit);
      camera.fov=45;size();el('[data-do="show"]').focus({preventScroll:true});
    }
    cinema.oncancel=e=>{
      e.preventDefault();
      if(shift){
        if(cut)nextJob();
        else if(eg(".patch [data-eng=viewCut]"))results();
        else if(!eg(".eg-shade").hidden)dialogCard("");else showMenu();
      }
      else endShow();
    };
    cinema.addEventListener("click",e=>{
      const key=e.target.closest("button")?.dataset.show;
      if(!key||!tour)return;
      e.stopPropagation();
      if(key==="close")return endShow();
      if(key==="light")applyTOD(({night:"golden",golden:"noon",noon:"night"})[state.tod]);
      if(key==="roam")sceneAt(tour.roam?0:tour.index===3?3:0,!tour.roam);
      if(key==="before"||key==="after")sceneAt(tour.index+(key==="before"?-1:1));
      if(key==="scan"){
        tour.scan=!tour.scan;
        applyOverlay(tour.scan?(state.activeHall<0?"power":"thermal"):"pbr");
      }
      if(key==="play"){
        if(tour.roam)sceneAt(tour.index===3?0:3,true);
        else tour.play=!tour.play;
      }
      describe();dirty=true;
    });
    window.addEventListener("keydown",e=>{
      if(!tour || e.ctrlKey || e.metaKey || e.altKey)return;
      if(shift && (e.target.matches?.(".eg-edit input") || (e.target.matches?.(".lab-tools input")&&e.code!=="KeyI")))return;
      if(shift && !gameKey(e)){
        if(!["Tab","Escape","Space","Enter"].includes(e.code))e.preventDefault();
        e.stopPropagation();return;
      }
      if(["KeyW","KeyA","KeyS","KeyD","ShiftLeft","ShiftRight","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","KeyE","KeyF"].includes(e.code)){
        e.preventDefault();e.stopPropagation();dirty=true;
        if(tour.roam){
          if(e.code==="KeyF"&&!e.repeat)show("scan").click();
          else if(e.code==="KeyE"&&!e.repeat)show("play").click();
          else held.add(e.code);
        }else if(!e.repeat && e.code.startsWith("Arrow"))sceneAt(tour.index+(/Right|Up/.test(e.code)?1:-1));
      }
    },true);
    window.addEventListener("keyup",e=>held.delete(e.code));
    window.addEventListener("blur",()=>{held.clear();grab=null;});
    const look=hud(".look");
    let tapOrigin=null;
    look.onpointerdown=e=>{
      if(shift)tapOrigin=[e.clientX,e.clientY];
      if(!tour.roam)return;
      look.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY];
    };
    look.onpointermove=e=>{
      if(!grab)return;
      yaw-=(e.clientX-grab[0])*.004;
      pitch=THREE.MathUtils.clamp(pitch-(e.clientY-grab[1])*.004,-1.34,1.34);
      grab=[e.clientX,e.clientY];dirty=true;
    };
    look.onpointerup=e=>{
      if(shift&&tapOrigin&&Math.hypot(e.clientX-tapOrigin[0],e.clientY-tapOrigin[1])<6)pickBay(e);
      tapOrigin=null;
    };
    look.onlostpointercapture=()=>{grab=null;};
    cinema.querySelectorAll("[data-move]").forEach(b=>{
      b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.move);dirty=true;};
      b.onlostpointercapture=()=>held.delete(b.dataset.move);
    });
    function openSpace(x,z){
      if(state.activeHall>=0){
        x-=interiorRoot.position.x;z-=interiorRoot.position.z;
        if(Math.abs(x)>15 || Math.abs(z)>10)return false;
        if(shift&&x>bayX(0)-.72&&x<bayX(5)+.72&&Math.abs(z-bayZ+.72)<.23)return false;
        for(const rack of ws.racks.values())if(Math.abs(x-colToX(rack.col))<.62&&Math.abs(z-rowToZ(rack.row))<.75)return false;
        for(const k of ws.cdus.keys()){
          const [c,r]=k.split(",").map(Number);
          if(Math.abs(x-colToX(c))<.65&&Math.abs(z-rowToZ(r))<.8)return false;
        }
        return true;
      }
      if(Math.abs(x)>state.siteWidth/2-2 || Math.abs(z)>state.siteDepth/2-2)return false;
      if(state.obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w && Math.abs(z-b)<d))return false;
      if(Math.abs(z-state.generatorPos.z)<12 && Math.abs(x)<state.siteWidth/2-9)return false;
      if(Math.abs(z-state.substationPos.z)<20 && Math.abs(x-state.substationPos.x)<17)return false;
      return !state.hallEntries.some(({position:p},i)=>{
        const a=x-p.x,b=z-p.z;
        return (Math.abs(a)<22.45&&Math.abs(b)<14.5)||(a< -13&&a> -22.5&&b> -18&&b< -14)||
          (i===0&&Math.abs(a-8)<1.65&&b> -31&&b< -14)||(a>22&&a<25&&Math.abs(b)<11);
      });
    }
    const scanner=hud(".scan-result"),pickRay=new THREE.Ray(),bounds=new THREE.Box3(),intersection=new THREE.Vector3();
    function scanView(){
      const inside=state.activeHall>=0;
      let title,detail;
      if(inside){
        // Test the rack envelopes, so that aiming through an empty unit
        // still identifies its owning cabinet without a triangle search.
        pickRay.origin.copy(eye).sub(interiorRoot.position);
        pickRay.direction.subVectors(target,eye).normalize();
        let closest=6,hit=null;
        for(const rack of ws.racks.values()){
          const x=colToX(rack.col),z=rowToZ(rack.row);
          bounds.min.set(x-.42,FLOOR_Y,z-.57);
          bounds.max.set(x+.42,FLOOR_Y+.22+rack.maxU*UNIT_U,z+.57);
          if(pickRay.intersectBox(bounds,intersection)){
            const distance=intersection.distanceTo(pickRay.origin);
            if(distance<closest){closest=distance;hit=rack;}
          }
        }
        if(hit){
          const used=hit.servers.reduce((a,s)=>a+s.uHeight,0);
          const load=hit.servers.reduce((a,s)=>a+s.kw,0);
          title="Rack C"+(hit.col+1)+"-R"+(hit.row+1)+" · "+(hit.type==="rack48liq"?"Direct liquid":"Air cooled");
          detail=used+" / "+hit.maxU+"U occupied · "+fmt(load,1)+" kW installed";
        }else{
          const stats=getWSStats();
          title=stats.racks+" racks · "+fmt(stats.totalKw,1)+" kW installed";
          detail=stats.racks?"Aim at a rack to inspect it. Blue marks cool intake air and orange marks exhaust.":"Add a rack in the Hall editor to inspect it here.";
        }
      }else{
        const grid=state.substationPos,gens=state.generatorPos;
        if(Math.hypot(eye.x-grid.x,eye.z-grid.z)<37){
          title=savedConfig.kv+" kV · Utility substation";
          detail=state.specs.xf+" estimated transformers step the incoming voltage down for distribution.";
        }else if(Math.abs(eye.z-gens.z)<22){
          title="Standby generation";
          detail=state.specs.gens+" estimated generator sets. The model limits how many are drawn.";
        }else{
          title=fmt(state.specs.gridMw,1)+" MW · Utility draw";
          detail=fmt(state.specs.itLoadMw,1)+" MW for IT and "+fmt(state.specs.gridMw-state.specs.itLoadMw,1)+" MW for cooling and other systems.";
        }
      }
      if(scanner.firstElementChild.textContent!==title)scanner.firstElementChild.textContent=title;
      if(scanner.lastElementChild.textContent!==detail)scanner.lastElementChild.textContent=detail;
    }


    function cinematography(dt){
      if(cut)return powerCamera(dt);
      const t=tour;
      if(!t.roam&&t.play){
        t.progress+=dt/10;
        if(t.progress>=1)sceneAt(t.index+1);
      }
      const u=t.progress,h=state.hallEntries[selectedHall].position,g=state.substationPos;
      const d=state.distance/Math.min(1,Math.max(.54,camera.aspect/1.55));
      let fov=42;
      if(t.roam){
        const key=k=>Number(held.has(k));
        yaw+=(key("ArrowLeft")-key("ArrowRight"))*dt*1.65;
        pitch=THREE.MathUtils.clamp(pitch+(key("ArrowUp")-key("ArrowDown"))*dt,-1.34,1.34);
        const fw=key("KeyW")-key("KeyS"),side=key("KeyD")-key("KeyA");
        const speed=dt*(shift?1+career.skills[1]*.1:1)*(t.index===3?2:4.6)*(key("ShiftLeft")||key("ShiftRight")?2:1)/Math.max(1,Math.hypot(fw,side));
        const dx=(Math.sin(yaw)*fw-Math.cos(yaw)*side)*speed,dz=(Math.cos(yaw)*fw+Math.sin(yaw)*side)*speed;
        if(openSpace(eye.x+dx,eye.z))eye.x+=dx;
        if(openSpace(eye.x,eye.z+dz))eye.z+=dz;
        target.set(Math.sin(yaw),Math.tan(pitch),Math.cos(yaw)).add(eye);fov=69;
      }else if(t.index===0){
        eye.set(-d*(.56-u*.17),d*(.079+u*.125+Math.max(0,.95-camera.aspect)*.18),-d*(.91-u*.11));target.set(0,5,0);fov=34+u*6;
      }else if(t.index===1){
        eye.set(26-15*u,15-4*u,22+u*10).add(g);target.set(0,4,0).add(g);fov=48;
      }else if(t.index===2){
        eye.set(-26+u*11,18+u*4,-19).add(h);target.set(0,11.4,0).add(h);
      }else if(t.index===3){
        const first=ws.racks.values().next().value;
        const column=Math.min(first?.col??5,16);
        eye.set(colToX(column)+u*4,FLOOR_Y+1.49,AISLE_MID_Z[Math.floor((first?.row??0)/2)]).add(h);
        target.set(3,-.15,.12*Math.sin(u*6)).add(eye);fov=67;
      }else{
        eye.set(-d*(.32+u*.32),d*.24,-d*(.92-u*.16));target.set(0,2,0);
      }
      if(shift)fov=shift.third?(camera.aspect<1?71:57):65;
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
      if(t.roam && t.scan)scanView();

      camera.position.copy(eye);camera.lookAt(target);
      if(shift)animateOperator(dt,held.has("KeyW")||held.has("KeyS")||held.has("KeyA")||held.has("KeyD"));
    }



    const camState = {
      radius: 175, theta: 2.35, phi: 0.96, target: new THREE.Vector3(0, 4, 0),
      goalRadius: 175, goalTheta: 2.35, goalPhi: 0.96, goalTarget: new THREE.Vector3(0, 4, 0),
      tween: null,
    };

    function flyTo(pos, tgt, dur = 0.85) {
      const off = pos.clone().sub(tgt);
      const r = off.length();
      const phi = Math.acos(Math.max(-0.98, Math.min(0.98, off.y / Math.max(0.01, r))));
      const angle = Math.atan2(off.z, off.x)-camState.theta;
      const theta=camState.theta+Math.atan2(Math.sin(angle),Math.cos(angle));
      if(STILL)dur=.001;
      camState.tween = { sr: camState.radius, st: camState.theta, sp: camState.phi, sc: camState.target.clone(), er: r, et: theta, ep: phi, ec: tgt.clone(), t: 0, dur };
    }

    function enterHall(idx, {silent=false}={}) {
      setOrbit(false);
      walking=false;
      if (!state.hallEntries.length) return;
      const prevHall = state.activeHall;
      if (state.activeHall >= 0) state.hallLayouts.set(state.activeHall, serializeWS());
      state.activeHall = Math.max(0, Math.min(idx, state.hallEntries.length - 1));
      selectedHall=state.activeHall;
      panes("hall");
      toolChoice(el('[data-tool="inspect"]'));
      if (state.hallLayouts.has(state.activeHall)) loadSnapshot(state.hallLayouts.get(state.activeHall));
      else seedSampleLayout(f.cooling.value);
      const activeRack=ws.racks.get(ws.selectedRackKey);
      const [column,row]=all(".place input");
      column.value=activeRack?activeRack.col+1:1;
      row.value=activeRack?activeRack.row+1:1;
      syncHallMode();
      const hp = state.hallEntries[state.activeHall].position;
      flyTo(new THREE.Vector3(hp.x - 7.5, hp.y + 9.8, hp.z + 7.5), new THREE.Vector3(hp.x - 1.5, hp.y + 1.2, hp.z - 3.2), 0.9);
      updateReadouts();
      if (!silent && prevHall !== state.activeHall) notifyBridgeChange("hall_switch", { prevHall, activeHall: state.activeHall });
    }



    // ---- Pointer Controls & Raycasting
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const pts = new Map();
    let pinch = 0, moved = 0, panning = false;

    function updateRay(e) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
    }

    stage.addEventListener("contextmenu", (e) => e.preventDefault());
    stage.addEventListener("pointerdown", (e) => {
      if (e.target!==canvas) return;
      setOrbit(false);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved = pts.size>1?100:0; panning = e.button === 2 || e.shiftKey;
      camState.tween = null;
      stage.setPointerCapture(e.pointerId);
    });

    stage.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) {
        if (state.activeHall >= 0 && state.tool!=="inspect" && e.target===canvas) {
          updateRay(e);
          updateHoverPreview();
        }
        return;
      }
      const [px, py] = pts.get(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) camState.goalRadius = Math.max(1.4, Math.min(700, camState.goalRadius * (pinch / d)));
        pinch = d; return;
      }
      const dx = e.clientX - px, dy = e.clientY - py;
      moved += Math.abs(dx) + Math.abs(dy);
      if (panning) {
        const panScale = camState.goalRadius * 0.0014;
        const right = new THREE.Vector3(-Math.sin(camState.theta), 0, Math.cos(camState.theta));
        const fwd = new THREE.Vector3(-Math.cos(camState.theta), 0, -Math.sin(camState.theta));
        camState.goalTarget.addScaledVector(right, -dx * panScale);
        camState.goalTarget.addScaledVector(fwd, dy * panScale);
      } else {
        camState.goalTheta += dx * 0.006;
        camState.goalPhi = Math.max(0.18, Math.min(1.48, camState.goalPhi - dy * 0.005));
      }
    });

    function updateHoverPreview() {
      const hits = ray.intersectObjects([hitPlane, intDyn], true);
      release(ghostGroup);
      if (!hits.length) { ghostGroup.visible = false; return; }
      const hit = hits[0], localPt = interiorRoot.worldToLocal(hit.point.clone()), cell = worldPtToCell(localPt);
      let rk = null, o = hit.object;
      while (o) { if (o.userData && o.userData.rackKey) { rk = o.userData.rackKey; break; } o = o.parent; }
      const tool = state.tool;
      if (tool.startsWith("srv")) {
        const tk = rk || (cell ? cellKey(cell.col, cell.row) : null), rack = tk ? ws.racks.get(tk) : null;
        if (!rack) { ghostGroup.visible = false; return; }
        const sp = SERVER_SPECS[tool], nu = findNextOpenU(rack, sp.uHeight);
        if (nu < 0) { ghostGroup.visible = false; return; }
        const h = sp.uHeight * UNIT_U, pv = new THREE.Mesh(new THREE.BoxGeometry(0.76, h, 1.04), ghostMat);
        pv.position.set(colToX(rack.col), FLOOR_Y + 0.09 + (nu-1) * UNIT_U + h / 2, rowToZ(rack.row) + facingDir(rack.row) * 0.18);
        ghostGroup.add(pv); ghostGroup.visible = true; return;
      }
      if (!cell || tool === "erase") { ghostGroup.visible = false; return; }
      const gx = colToX(cell.col), gz = rowToZ(cell.row);
      let g = null;
      if (tool === "rail") { g = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 1.25), ghostMat); g.position.set(gx, FLOOR_Y + 0.05, gz); }
      else if (tool === "rack42" || tool === "rack48liq") { const rh = tool === "rack48liq" ? 2.45 : 2.15; g = new THREE.Mesh(new THREE.BoxGeometry(0.86, rh, 1.16), ghostMat); g.position.set(gx, FLOOR_Y + 0.08 + rh / 2, gz); }
      else if (tool === "cdu") { g = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.2, 1.2), ghostMat); g.position.set(gx, FLOOR_Y + 1.12, gz); }
      else if (tool === "busway") { g = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.24), ghostMat); g.position.set(gx, FLOOR_Y + 2.88, gz); }
      else if (tool === "tray") { g = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.56), ghostMat); g.position.set(gx, FLOOR_Y + 2.58, gz - facingDir(cell.row) * 0.25); }
      else if (tool === "contain") { g = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 1.6), ghostMat); g.position.set(gx, FLOOR_Y + 2.28, AISLE_MID_Z[cell.podIdx]); }
      if (g) { ghostGroup.add(g); ghostGroup.visible = true; }
    }

    function applyCell(cell,rk) {
        if(rk){
          const [col,row]=rk.split(",").map(Number);
          cell={col,row,podIdx:Math.floor(row/2)};
        }
        if(cell){
          const [c,r]=all(".place input");c.value=cell.col+1;r.value=cell.row+1;
        }
        if(state.tool==="inspect"){
          if(!rk)return explain("Select an occupied rack, or choose a placement tool.");
          ws.selectedRackKey=rk;rebuildWhiteSpaceMeshes();updateReadouts();explain("Rack selected. Choose Rack for a close-up.");return;
        }
        explain("Choose another position or switch tools.");
        const tool = state.tool;
        if (tool === "erase") {
          if (rk && ws.racks.has(rk)) {
            pushUndo(); const r = ws.racks.get(rk);
            if (r.servers.length) r.servers.pop(); else ws.racks.delete(rk);
            rebuildWhiteSpaceMeshes(); updateReadouts(); return;
          }
          if (cell) {
            const k = cellKey(cell.col, cell.row); if(![ws.busways,ws.trays,ws.cdus,ws.rails].some(layer=>layer.has(k)) && !ws.containments.has(cell.col+","+cell.podIdx))return; pushUndo();
            if (ws.busways.delete(k) || ws.trays.delete(k) || ws.cdus.delete(k) || ws.rails.delete(k) || ws.containments.delete(`${cell.col},${cell.podIdx}`)) {
              rebuildWhiteSpaceMeshes(); updateReadouts(); return;
            }
            stack().undo.pop();
          }
          return;
        }
        if (tool.startsWith("srv")) {
          const tk = rk || (cell ? cellKey(cell.col, cell.row) : null);
          if (!tk || !ws.racks.has(tk)) { tip.textContent = "Click on a placed rack to slide a server onto its rails!"; return; }
          const rack = ws.racks.get(tk), sp = SERVER_SPECS[tool], nu = findNextOpenU(rack, sp.uHeight);
          if(sp.liquid && rack.type!=="rack48liq")return explain("This GPU tray requires a 48U liquid rack.");
          if (nu < 0) { tip.textContent = "Rack is out of contiguous U-space!"; return; }
          pushUndo();
          rack.servers.push(Object.assign({ id: Date.now(), type: tool, startU: nu }, sp));
          ws.selectedRackKey = tk;
          rebuildWhiteSpaceMeshes();
          if (!STILL && rack.group && rack.group.userData.lastServerMesh) {
            const sm = rack.group.userData.lastServerMesh, tz = sm.position.z;
            sm.position.z = tz + 0.65;
            ws.anims.push({ mesh: sm, sz: tz + 0.65, ez: tz, t: 0, dur: 0.36 });
          }
          updateReadouts(); return;
        }
        if (!cell) return;
        const k = cellKey(cell.col, cell.row);
        if(["rack42","rack48liq","cdu"].includes(tool) && (ws.racks.has(k)||ws.cdus.has(k)))return explain("Position occupied. Remove the existing equipment first.");
        if (tool === "rail" && !ws.rails.has(k)) { pushUndo(); ws.rails.set(k, true); rebuildWhiteSpaceMeshes(); updateReadouts(); }
        else if (tool === "rack42" || tool === "rack48liq") {
          pushUndo(); ws.rails.set(k, true); ws.cdus.delete(k);
          ws.racks.set(k, { col: cell.col, row: cell.row, type: tool, maxU: tool === "rack48liq" ? 48 : 42, servers: [] });
          ws.selectedRackKey = k; rebuildWhiteSpaceMeshes(); updateReadouts();
        } else if (tool === "cdu") {
          pushUndo(); ws.racks.delete(k); ws.rails.set(k, true); ws.cdus.set(k, true); rebuildWhiteSpaceMeshes(); updateReadouts();
        } else if (tool === "busway" && !ws.busways.has(k)) {
          pushUndo(); ws.busways.set(k, true); rebuildWhiteSpaceMeshes(); updateReadouts();
        } else if (tool === "tray" && !ws.trays.has(k)) {
          pushUndo(); ws.trays.set(k, true); rebuildWhiteSpaceMeshes(); updateReadouts();
        } else if (tool === "contain") {
          const ck = `${cell.col},${cell.podIdx}`;
          if (!ws.containments.has(ck)) { pushUndo(); ws.containments.set(ck, true); rebuildWhiteSpaceMeshes(); updateReadouts(); }
        }
    }

    function handleStageClick(e) {
      updateRay(e);
      if (state.activeHall >= 0) {
        const hits = ray.intersectObjects([hitPlane, intDyn], true);
        if (!hits.length) return;
        const hit = hits[0], localPt = interiorRoot.worldToLocal(hit.point.clone()), cell = worldPtToCell(localPt);
        let rk = null, o = hit.object;
        while (o) { if (o.userData && o.userData.rackKey) { rk = o.userData.rackKey; break; } o = o.parent; }
        applyCell(cell,rk);
      } else {
        const hits = ray.intersectObjects(state.hallEntries, true);
        if (!hits.length) return;
        let o = hits[0].object;
        while (o && o.userData.hallIndex === undefined) o = o.parent;
        if (o && o.userData.hallIndex !== undefined) enterHall(o.userData.hallIndex);
      }
    }

    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; panning = false; };
    stage.addEventListener("pointerup", (e) => { if (pts.has(e.pointerId) && !panning && moved < 6 && pts.size === 1) handleStageClick(e); up(e); });
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("wheel", (e) => {
      if(e.target!==canvas)return;
      setOrbit(false);
      e.preventDefault(); camState.tween = null;
      camState.goalRadius = Math.max(1.4, Math.min(700, camState.goalRadius * Math.exp(e.deltaY * 0.0011)));
    }, { passive: false });
    stage.addEventListener("keydown", (e) => {
      if(e.target!==stage)return;
      setOrbit(false);
      camState.tween=null;
      const k = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
      if (k) { e.preventDefault(); camState.goalTheta += k[0]; camState.goalPhi = Math.max(0.18, Math.min(1.48, camState.goalPhi + k[1])); }
      if (e.key === "+" || e.key === "=") camState.goalRadius = Math.max(1.4, camState.goalRadius * 0.88);
      if (e.key === "-") camState.goalRadius = Math.min(700, camState.goalRadius * 1.12);
    });

    // ---- UI Wiring
    function refresh() {
      if (!f.checkValidity()) {explain("Enter valid design values. The scene shows your last valid settings.");return;}
      remember();
      const prevDesignJson = savedConfig ? JSON.stringify(savedConfig) : null;
      const p=settings();
      if (tip.textContent.startsWith("Enter valid"))explain("Design updated.");
      selectedHall=Math.min(selectedHall,p.halls-1);
      if(state.activeHall>=p.halls){state.activeHall=-1;panes("design");}
      const reposition = !savedConfig || savedConfig.halls!==p.halls;
      const next=computeSpecs(p),old=state.specs;
      const rebuild = !savedConfig || !old || ["halls","cooling","kv"].some(k=>savedConfig[k]!==p[k]) ||
        ["coolingPerHall","gens","xf"].some(k=>old[k]!==next[k]);
      savedConfig=p;
      if(rebuild) buildCampus();
      else { state.specs=next;updateReadouts(); }
      if(reposition && state.activeHall<0) overview();
      if(prevDesignJson !== null && prevDesignJson !== JSON.stringify(p)) {
        notifyBridgeChange("design", { design: { ...p } });
      }
    }
    const quickTool=el(".tool-picker select");
    all("[data-tool]").forEach(b=>quickTool.add(new Option($("strong",b)?.textContent || b.textContent,b.dataset.tool)));
    quickTool.onchange=()=>toolChoice(all("[data-tool]").find(b=>b.dataset.tool===quickTool.value));
    function toolChoice(b) {
      quickTool.value=b.dataset.tool;
      all("[data-tool]").forEach(x=>x.setAttribute("aria-pressed",String(b===x)));
      state.tool=b.dataset.tool;
      ghostGroup.visible=false;
      explain(state.tool==="inspect"?"Select a rack to inspect its equipment.":state.tool==="erase"?"Remove the last device, then the rack, or select a floor item.":"Choose a position in the scene or use Column, Row and Apply tool.");
    }
    function action(act) {
      const h=stack();
      if(act==="undo"||act==="redo") {
        const entry=h[act].pop();
        if(!entry) return false;
        h[act==="undo"?"redo":"undo"].push({ws:serializeWS(), hallMeta:bridgeTxHooks?.capture?bridgeTxHooks.capture():null});
        const snap = entry && entry.ws ? entry.ws : entry;
        loadSnapshot(snap);
        if(bridgeTxHooks?.restore && entry && Object.prototype.hasOwnProperty.call(entry,"hallMeta")) {
          bridgeTxHooks.restore(entry.hallMeta, {action:act});
        }
        updateReadouts();
        storeProject();
        notifyBridgeChange(act);
        return true;
      } else {
        pushUndo();
        if(act==="fill") seedSampleLayout(f.cooling.value);
        if(act==="clear") loadSnapshot({rails:[],racks:[],busways:[],trays:[],cdus:[],containments:[],selectedRackKey:null});
        updateReadouts();
        storeProject();
        return true;
      }
    }
    function applyOverlayUI(ov) {
      if(ov==="thermal" && state.activeHall<0) enterHall(selectedHall);
      applyOverlay(ov);
      if(ov==="thermal") explain("Airflow guide · Blue enters the rack. Warm exhaust rises at the back.");
      else if(ov==="power") explain("Power guide · Follow the lines from the grid to distribution and rack busways.");
      else explain("Drag to orbit · Shift-drag to pan · Pinch or scroll to zoom");
      storeProject();
    }
    function projectFile(data=project(),name="campus-studio.json") {
      const link=document.createElement("a");
      link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
      link.download=name;link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }
    const picker=el('input[type="file"]');
    picker.addEventListener("change",async()=>{
      const file=picker.files[0];picker.value="";
      if(!file) return;
      let data;
      try{
        if(file.size>8000000) throw Error();
        data=checkProject(JSON.parse(await file.text()));
      }catch{return explain("Could not open that project. Choose a valid Campus Studio JSON file under 8 MB.");}
      if(!confirm("Replace this design and its local autosave with the imported project? Export first if you need a copy."))return;
      clearTimeout(pending);
      restore(data);panes("design");savedConfig=null;
      el(".origin").textContent="Imported scenario · illustrative campus layout";
      el(".origin").hidden=false;
      refresh();applyOverlayUI(state.ov);
      explain("Project opened. Choose Hall to inspect the saved layouts.");
    });
    light.onchange=()=>{applyTOD(light.value);storeProject();};
    hallSelect.onchange=()=>enterHall(+hallSelect.value);
    studio.addEventListener("click",e=>{
      const button=e.target.closest("button");
      if(!button) return;
      const d=button.dataset;
      if(d.tab) {
        if(d.tab==="hall") {
          if(state.activeHall<0) enterHall(selectedHall);
          else panes("hall");
        } else {
          if(d.tab==="design" && state.activeHall>=0) visit("overview");
          panes(d.tab);
        }
      }
      if(d.cam) visit(d.cam);
      if(d.tool) toolChoice(button);
      if(d.act) action(d.act);
      if(d.ov) applyOverlayUI(d.ov);
      if(d.remove!==undefined) {
        const r=ws.racks.get(ws.selectedRackKey);
        if(r && r.servers[+d.remove]){pushUndo();r.servers.splice(+d.remove,1);rebuildWhiteSpaceMeshes();updateReadouts();}
      }
      switch(d.do) {
        case "walk":case "back":case "forward":case "turn":walk(d.do);break;
        case "enter": enterHall(selectedHall);break;
        case "leave": visit("overview");break;
        case "place":{
          const inputs=all(".place input");
          if(inputs.some(i=>!i.value||!i.reportValidity()))return explain("Choose a column from 1 to 22 and a row from 1 to 6.");
          const [col,row]=inputs.map(i=>+i.value-1);
          applyCell({col,row,podIdx:Math.floor(row/2)},ws.racks.has(cellKey(col,row))?cellKey(col,row):null);
          break;
        }
        case "save": if(f.reportValidity()) projectFile();break;
        case "open":picker.click();break;
        case "print":if(f.reportValidity())window.print();break;
        case "baseline":baseline={...savedConfig};updateReadouts();explain("Pinned. Change Design settings, then compare.");break;
        case "restore":if(baseline){setFields(baseline);f.preset.value="custom";refresh();}break;
        case "try":{
          const [,,,ov,view]=lessons[lesson];
          if(lesson===2){baseline={...savedConfig};panes("design");}
          visit(view);applyOverlayUI(ov);
          if(lesson===4)toolChoice(el('[data-tool="srv8u"]'));
          break;
        }
        case "next": case "prev":lesson=(lesson+(d.do==="next"?1:5))%6;teach();break;
        case "in":case "out":camState.tween=null;camState.goalRadius=Math.max(1.4,Math.min(700,camState.goalRadius*(d.do==="in"?.78:1.3)));break;
        case "fit":if(state.activeHall>=0)enterHall(state.activeHall);else visit("overview");break;
        case "orbit":{
          if(orbiting)setOrbit(false);
          else{
            visit("overview");setOrbit(true);
            explain("Campus flyover · Drag the scene or press pause to stop.");
          }
          break;
        }
        case "quality":highQuality=!highQuality;qualityState();dirty=true;break;
        case "campaign":openCampaign();break;
        case "engineer":beginShift();break;
        case "show":startShow();break;
        case "markers":{
          const pinsLayer=el(".pins");pinsLayer.hidden=!pinsLayer.hidden;
          button.setAttribute("aria-pressed",String(!pinsLayer.hidden));
          button.textContent=pinsLayer.hidden?"○":"◉";
          break;
        }
        case "full":{
          const on=studio.classList.toggle("expanded");
          button.setAttribute("aria-label",on?"Exit expanded view":"Expand workspace");
          button.title=button.getAttribute("aria-label");
          button.textContent=on?"×":"⛶";
          break;
        }
      }
    });
    studio.addEventListener("keydown",e=>{
      if(tour||campaign)return;
      if(e.key==="Escape" && studio.classList.contains("expanded"))el('[data-do="full"]').click();
      if(state.activeHall>=0 && (e.metaKey||e.ctrlKey) && e.key.toLowerCase()==="z" && !e.target.matches("input,select")){
        e.preventDefault();action(e.shiftKey?"redo":"undo");
      }
    });
    let pending;
    f.addEventListener("input",e=>{
      const field=e.target;
      if(field.name==="preset"){
        const preset=field.value==="campus"?presetSource:PRESETS[field.value];
        if(preset)setFields({basis:"it",...preset});
        el(".origin").hidden=field.value!=="campus";
      }else if(!["temp","load","rate"].includes(field.name))f.preset.value="custom";
      clearTimeout(pending);
      if(field.type==="range" || field.type==="number") {
        el(".v-temp").textContent=f.temp.value+" °F";
        el(".v-load").textContent=f.load.value+"%";
        el(".v-halls").textContent=f.halls.value;
        pending=setTimeout(()=>{pending=null;refresh();},130);
      } else refresh();
    });
    f.addEventListener("change",()=>{clearTimeout(pending);refresh();});
    f.addEventListener("submit",e=>{e.preventDefault();refresh();});
    canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();explain("Rendering paused. Reload to restore the last saved project.");});
    canvas.addEventListener("pointerleave",()=>{ghostGroup.visible=false;dirty=true;});
    window.addEventListener("pagehide",storeProject);
    function pin(label,view,position) {
      const b=document.createElement("button");
      b.textContent=label;b.dataset.cam=view;
      el(".pins").append(b);
      return {b,position};
    }
    const pins=[pin("Grid","substation",state.substationPos),pin("Backup","generators",state.generatorPos),pin("Hall 1","hall",new THREE.Vector3())];
    const screen=new THREE.Vector3();
    function projectPins() {
      const w=stage.clientWidth, h=stage.clientHeight;
      pins[2].position.copy(state.hallEntries[selectedHall].position);
      const rects=[];
      pins.forEach(({b,position},i)=>{
        screen.copy(position);screen.y+=i===2?13:6;screen.project(camera);
        const x=(1+screen.x)*w/2,y=(1-screen.y)*h/2;
        b.hidden=state.activeHall>=0 || camState.radius<90 || screen.z>1 || screen.z< -1 || x<42 || x>w-48 || y<98 || y>h-75 || rects.some(([xx,yy])=>Math.abs(x-xx)<95&&Math.abs(y-yy)<48);
        if(!b.hidden){b.style.transform="translate("+Math.round(x)+"px,"+Math.round(y)+"px) translate(-50%,-100%)";rects.push([x,y]);}
      });
    }


    // ---- Resize, Visibility & Render Loop
    let visible = true, last = performance.now(), elapsed = 0;
    const invalidate=()=>{dirty=true;};
    studio.addEventListener("click",invalidate);
    studio.addEventListener("input",invalidate);
    studio.addEventListener("pointermove",invalidate);
    studio.addEventListener("pointerup",invalidate);
    studio.addEventListener("change",invalidate);
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es.some((x) => x.isIntersecting); }).observe(stage);
    function size() {
      if(campaign){campaign.resize();return;}
      dirty=true;
      const w = stage.clientWidth || 1000, h = stage.clientHeight || 560;
      // Bound the multisampled HDR buffers on high-density displays.
      const ratio=Math.min(compactGPU?1.2:1.6,devicePixelRatio||1,Math.sqrt((compactGPU?1100000:2600000)/(w*h)));
      if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      if(!tour && state.specs && state.activeHall<0 && el('[data-cam="overview"]').classList.contains("is-active"))overview();
    }
    new ResizeObserver(size).observe(stage);

    function frame(now) {
      requestAnimationFrame(frame);
      if(campaign){campaign.frame(now);last=now;return;}
      if(!dirty && !tour && !orbiting && !camState.tween && now-last<25)return;
      const dt = Math.min(0.15, (now - last) / 1000); last = now;
      if (!visible || document.hidden || benchView || (shift&&!cut&&!eg(".eg-shade").hidden&&!dirty)) return;
      const settled=!camState.tween && !ws.anims.length &&
        Math.abs(camState.radius-camState.goalRadius)<.0001 &&
        Math.abs(camState.theta-camState.goalTheta)<.00001 &&
        Math.abs(camState.phi-camState.goalPhi)<.00001 &&
        camState.target.distanceToSquared(camState.goalTarget)<.000001;
      if (!dirty && settled && !orbiting && !(tour && (tour.play||held.size)) && !((shift?.sweep||shift?.third||cut)&&!STILL) && (STILL || (state.activeHall>=0 && state.ov==="pbr")))return;
      dirty=false;
      elapsed += dt;
      if(orbiting && !camState.tween)camState.goalTheta+=dt*.104;

      if (camState.tween) {
        const tw = camState.tween; tw.t += dt;
        const p = Math.min(1, tw.t / tw.dur), ease = 1 - Math.pow(1 - p, 3);
        camState.radius = camState.goalRadius = THREE.MathUtils.lerp(tw.sr, tw.er, ease);
        camState.theta = camState.goalTheta = THREE.MathUtils.lerp(tw.st, tw.et, ease);
        camState.phi = camState.goalPhi = THREE.MathUtils.lerp(tw.sp, tw.ep, ease);
        camState.target.lerpVectors(tw.sc, tw.ec, ease); camState.goalTarget.copy(camState.target);
        if (p >= 1) camState.tween = null;
      } else {
        const damp = 1 - Math.exp(-12 * dt);
        camState.radius = THREE.MathUtils.lerp(camState.radius, camState.goalRadius, damp);
        camState.theta = THREE.MathUtils.lerp(camState.theta, camState.goalTheta, damp);
        camState.phi = THREE.MathUtils.lerp(camState.phi, camState.goalPhi, damp);
        camState.target.lerp(camState.goalTarget, damp);
      }
      camera.position.set(
        camState.target.x + camState.radius * Math.sin(camState.phi) * Math.cos(camState.theta),
        camState.target.y + camState.radius * Math.cos(camState.phi),
        camState.target.z + camState.radius * Math.sin(camState.phi) * Math.sin(camState.theta),
      );
      camera.lookAt(camState.target);
      if(tour)cinematography(dt);
      if(shift?.sweep&&!STILL)shift.sweep.position.y=1.12+.91*Math.sin(elapsed*1.78);
      lid.visible=state.activeHall>=0 && camera.position.y<5.6;
      gridVisual.visible=!lid.visible;

      if (!STILL) {
        for(const v of state.vehicles){
          const {dir,offset}=v.userData;
          v.position.z=dir*((offset+elapsed*13)%720-360);
        }
        const fSpeed = 4.5 + (+f.load.value / 100) * 6;
        state.animatedFans.forEach((fn) => { fn.rotation.y += dt * fSpeed; });
        state.vaporSprites.forEach((sp) => {
          sp.visible=savedConfig.load>=20;
          const u = sp.userData, cy = (elapsed * u.speed * 0.22 + u.phase) % 1;
          sp.position.y = u.baseY + cy * u.maxRise;
          sp.position.x = u.baseX + Math.sin(elapsed * 0.8 + u.phase) * 0.65 + cy * 1.4;
          const sc = 2.8 + cy * 4.8; sp.scale.set(sc, sc, 1);
          sp.material.opacity = Math.sin(cy * Math.PI) * .31 * savedConfig.load / 100;
        });
        if (state.ov === "power") {
          state.powerPulses.forEach((pl) => {
            if (pl.userData.isStaticConduit) return;
            const t = (elapsed * 0.55 + pl.userData.offset) % 1;
            pl.position.copy(pl.userData.curve.getPoint(t));
          });
        }
      }

      if (state.activeHall >= 0) {
        for (let i = ws.anims.length - 1; i >= 0; i--) {
          const a = ws.anims[i]; a.t += dt;
          const p = Math.min(1, a.t / a.dur), ease = 1 - Math.pow(1 - p, 3);
          a.mesh.position.z = THREE.MathUtils.lerp(a.sz, a.ez, ease);
          if (p >= 1) ws.anims.splice(i, 1);
        }
        if (state.ov === "thermal" && !STILL) {
          ws.airflowPts.forEach((p) => {
            const c = (elapsed * 1.4 + p.userData.phase) % 1;
            if (p.userData.kind === "cold") p.position.z = p.userData.baseZ - p.userData.dir * c * 0.55;
            else p.position.y = p.userData.baseY + c * 1.3;
          });
        } else if (state.ov === "power" && !STILL) {
          ws.powerPts.forEach((p) => {
            const sh = ((elapsed * 1.8 + p.userData.phase) % 1) - 0.5;
            p.position.x = p.userData.baseX + sh * COL_STEP;
          });
        }
      }

      camera.updateMatrixWorld();
      projectPins();
      reflectLake();
      expose();
    }

    panes("design");teach();size();
    try {
      const value=localStorage.getItem(saveKey);
      if(value)restore(checkProject(JSON.parse(value)));
    } catch { explain("Stored project unavailable. Starting an example."); }
    refresh();
    camState.tween.t=camState.tween.dur;
    el(".dc-c3-load").remove();
    requestAnimationFrame(frame);
    // DOT-ARCHITECT-CAMPUS-001A: clean client bridge API for Campus & White-Space 3D Builder
    const campusBridgeApi = {
      getRevision: () => bridgeRevision,
      subscribeChange(fn) {
        if (typeof fn !== "function") return () => {};
        bridgeListeners.add(fn);
        return () => bridgeListeners.delete(fn);
      },
      setTransactionHooks(hooks) {
        bridgeTxHooks = hooks || null;
      },
      getState() {
        const h = stack();
        return {
          revision: bridgeRevision,
          activeHall: state.activeHall,
          selectedHall,
          hallCount: state.hallEntries.length,
          overlay: state.ov,
          tod: state.tod,
          design: savedConfig ? { ...savedConfig } : null,
          specs: state.specs ? { ...state.specs } : null,
          whiteSpace: serializeWS(),
          canUndo: h.undo.length > 0,
          canRedo: h.redo.length > 0,
          undoDepth: h.undo.length,
          redoDepth: h.redo.length
        };
      },
      enterHall(idx = selectedHall) {
        const target = Math.max(0, Math.min(Math.max(0, state.hallEntries.length - 1), Number(idx) || 0));
        enterHall(target);
        return this.getState();
      },
      visit(where) {
        visit(where);
        return this.getState();
      },
      setOverlay(ov) {
        if (["pbr", "power", "thermal"].includes(ov)) applyOverlayUI(ov);
        return this.getState();
      },
      setDesign(patch = {}) {
        if (!savedConfig) return this.getState();
        const next = { ...savedConfig };
        if (Number.isFinite(patch.mw)) next.mw = Math.max(1, Math.min(2000, Math.round(patch.mw)));
        if (Number.isInteger(patch.halls)) next.halls = Math.max(1, Math.min(12, patch.halls));
        if (["air", "evap", "liquid"].includes(patch.cooling)) next.cooling = patch.cooling;
        setFields(next);
        f.preset.value = "custom";
        refresh();
        return this.getState();
      },
      apply001BHallScene(hallScene, { expectedRevision = null, afterTrack = null } = {}) {
        // Hard stale-revision guard: reject with ZERO mutation if design or scene changed since preview
        if (Number.isInteger(expectedRevision) && expectedRevision !== bridgeRevision) {
          return { ok: false, stale: true, mutated: false, revision: bridgeRevision, expectedRevision };
        }
        if (state.activeHall < 0) enterHall(selectedHall, { silent: true });
        pushUndo({ silent: true });
        if (typeof afterTrack === "function") afterTrack();
        const snap = { rails: [], racks: [], busways: [], trays: [], cdus: [], containments: [], selectedRackKey: null };
        const seenRails = new Set(), seenBus = new Set(), seenTrays = new Set(), seenCdus = new Set(), seenCont = new Set();
        const mapType = t => (t === "gpu" ? "srv8u" : t === "storage" ? "srv4u" : (t === "server" || t === "pdu" || t === "ups") ? "srv2u" : "srv1u");
        for (const r of (hallScene?.racks || [])) {
          const col = Math.max(0, Math.min(21, (Number(r.bay) || 1) + 2));
          const row = Math.max(0, Math.min(5, (Number(r.row) || 1) - 1));
          const k = cellKey(col, row);
          const hasLiq = r.units === 48 || (r.items || []).some(i => i.type === "gpu" || i.type === "cdu");
          const rackType = hasLiq ? "rack48liq" : "rack42";
          const maxU = rackType === "rack48liq" ? 48 : 42;
          const used = new Uint8Array(maxU + 2);
          const servers = [];
          for (const it of (r.items || []).slice().sort((a, b) => a.u - b.u)) {
            if (it.type === "cdu") {
              const ck = cellKey(Math.max(0, col - 1), row);
              if (!seenCdus.has(ck)) { seenCdus.add(ck); snap.cdus.push(ck); }
              if (!seenRails.has(ck)) { seenRails.add(ck); snap.rails.push(ck); }
              continue;
            }
            const st = mapType(it.type);
            const hU = SERVER_SPECS[st]?.uHeight || 1;
            let startU = Math.max(1, Math.min(maxU - hU + 1, Number(it.u) || 1));
            while (startU <= maxU - hU + 1) {
              let ok = true;
              for (let u = startU; u < startU + hU; u++) if (used[u]) { ok = false; break; }
              if (ok) break;
              startU++;
            }
            if (startU <= maxU - hU + 1) {
              for (let u = startU; u < startU + hU; u++) used[u] = 1;
              servers.push({ type: st, startU });
            }
          }
          if (!seenRails.has(k)) { seenRails.add(k); snap.rails.push(k); }
          if (!seenBus.has(k)) { seenBus.add(k); snap.busways.push(k); }
          if (!seenTrays.has(k)) { seenTrays.add(k); snap.trays.push(k); }
          const contK = `${col},${Math.floor(row / 2) * 2}`;
          if (!seenCont.has(contK)) { seenCont.add(contK); snap.containments.push(contK); }
          snap.racks.push({ key: k, col, row, type: rackType, servers });
          if (!snap.selectedRackKey) snap.selectedRackKey = k;
        }
        loadSnapshot(snap);
        updateReadouts();
        storeProject();
        dirty = true;
        notifyBridgeChange("apply_proposal");
        return { ok: true, stale: false, mutated: true, revision: bridgeRevision, state: this.getState() };
      },
      undo() {
        const ok = Boolean(action("undo"));
        if (ok) dirty = true;
        return ok;
      },
      redo() {
        const ok = Boolean(action("redo"));
        if (ok) dirty = true;
        return ok;
      },
      explain(msg) { explain(String(msg || "")); }
    };
    window.odcCampusStudio = campusBridgeApi;
    if (!location.pathname.includes("arcade.html") && !["#campaign", "#engineer"].includes(location.hash)) {
      import("/static/rack/dot-campus-bridge.js").then(m => {
        if (m && typeof m.mountCampusDotArchitect === "function") {
          window.odcCampusDotArchitect = m.mountCampusDotArchitect({ host: studio, campus: campusBridgeApi });
        }
      }).catch(() => {});
    }
    if(location.hash==="#campaign")openCampaign();else if(location.hash==="#engineer")beginShift();
  }

  function boot() {
    if (/campus-3d/.test(location.pathname)) {
      const main = document.querySelector("main");
      if (main && !main.querySelector(".dc-crumbs")) {
        const anchor = main.querySelector(".dc-kicker") || main.querySelector("h1");
        if (anchor) anchor.insertAdjacentHTML("beforebegin", '<nav class="dc-crumbs"><a href="index.html">Home</a> / <a href="ai.html">AI Campuses</a> / 3D Campus Builder</nav>');
      }
    }
    document.querySelectorAll(".dc-campus3d").forEach(builder);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  document.addEventListener("dc:record", (ev) => {
    const { r, host } = ev.detail; if (!r.ai) return;
    const head = host.querySelector(".dc-head"); if (!head || head.querySelector(".dc-3dlink")) return;
    head.insertAdjacentHTML("beforeend", ' <a class="dc-3dlink" href="campus-3d.html?id=' + encodeURIComponent(r.id) + '">Build it in 3D</a>');
  });
})();
