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
  async function builder(host) {
    const brand = '<svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M16 2 30 9 16 16 2 9Z M2 15l14 7 14-7 M2 21l14 7 14-7"/></svg>';
    host.innerHTML = `
      <div class="studio">
        <div class="studio-head"><div class="studio-name">${brand}<div><b>Campus Studio</b><small class="save-state" role="status">Preparing project</small></div></div>
          <div class="files"><button data-do="engineer" title="Play as a data center engineer">Play engineer</button>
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
    }
    function stack() {
      if (!history.has(state.activeHall)) history.set(state.activeHall,{undo:[],redo:[]});
      return history.get(state.activeHall);
    }
    function pushUndo() {
      const h=stack();
      h.undo.push(serializeWS());
      if(h.undo.length>30) h.undo.shift();
      h.redo.length=0;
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
      const span=Math.max(w,h*width/height)*(thumb?1.047:1.19)*.5;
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
            <div class="lab-model" role="group" aria-label="3D model of ${page[0]}. Drag to turn it, or use the rotation buttons."></div>
            <div class="lab-tools">
              <button data-spin="-1" aria-label="Turn left">↶</button>
              <button data-spin="1" aria-label="Turn right">↷</button>
              <label>Separate parts<input aria-label="Separate parts" type="range" min="0" max="100" value="100"></label>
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
        const size=host.getBoundingClientRect(),d=Math.max(1,Math.min(2,devicePixelRatio||1,1400/size.width));
        if(size.width<1||size.height<1)return;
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
      range.oninput=()=>move(+range.value/100);
      eg(".lab").addEventListener("click",event=>{
        const btn=event.target.closest("button");if(!btn)return;
        if(btn.dataset.spin){v.spin+=+btn.dataset.spin*Math.PI/6;draw();}
        if(btn.dataset.section!==undefined){
          v.part=+btn.dataset.section;
          rig.querySelectorAll("[data-section]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.section===v.part)));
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
      sun.color.setHex(0x9ec6fa);sun.intensity=.38;
      hemi.color.setHex(0x9ad4ff);hemi.groundColor.setHex(0x553621);hemi.intensity=.51;
      hallFill.intensity=1.4;scene.fog.color.setHex(0x09243a);scene.fog.density=.043;
      mats.serverFace.emissiveIntensity=1.37;renderer.toneMappingExposure=.83;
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
      const main=new THREE.PointLight(0xffd7a1,6.2,6,1.9);
      main.position.set(bayX(0)-1.6,3.9,bayZ+2.35);
      const fill=new THREE.PointLight(0x9deaff,8,6.5,1.9);
      fill.position.set(bayX(4),3.51,bayZ+1.65);workZone.add(main,fill);
      const railMat=new THREE.MeshStandardMaterial({color:0x354353,metalness:.71,roughness:.44});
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
      const narrow=camera.aspect<1,back=narrow?2.53:2.32,side=narrow?.402:.826;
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
      for(let j=n-1;j>0;j--){
        const pick=Math.floor(Math.random()*j);
        [order[j],order[pick]]=[order[pick],order[j]];
      }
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
        if(!b||b.disabled||done||e.button!==0)return;
        ignoreClick=false;drag={b,x:e.clientX,y:e.clientY};
        box.setPointerCapture(e.pointerId);
      });
      box.addEventListener("pointermove",e=>{
        if(!drag)return;
        if(!wire&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
        if(!wire){
          if(start)start.setAttribute("aria-pressed","false");
          start=null;select(drag.b);
        }
        wire={x:e.clientX,y:e.clientY};draw();
      });
      box.addEventListener("pointerup",e=>{
        if(!drag)return;
        const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-jack]");
        ignoreClick=true;
        if(!wire)select(drag.b);
        else if(target&&box.contains(target)&&target!==drag.b)select(target);
        wire=drag=null;draw();
      });
      box.addEventListener("pointercancel",()=>{drag=wire=null;draw();});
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
      interiorRoot.remove(operator.root);operator.textures.forEach(tex=>tex.dispose());release(operator.root);operator=null;
      shift=null;endShow();el('[data-do="engineer"]').focus({preventScroll:true});
    }
    function gameAction(action){
      switch(action){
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

    function enterHall(idx) {
      setOrbit(false);
      walking=false;
      if (!state.hallEntries.length) return;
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
        const snap=h[act].pop();
        if(!snap) return;
        h[act==="undo"?"redo":"undo"].push(serializeWS());
        loadSnapshot(snap);
      } else {
        pushUndo();
        if(act==="fill") seedSampleLayout(f.cooling.value);
        if(act==="clear") loadSnapshot({rails:[],racks:[],busways:[],trays:[],cdus:[],containments:[],selectedRackKey:null});
      }
      updateReadouts();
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
      if(tour)return;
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
    if(location.hash==="#engineer")beginShift();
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
