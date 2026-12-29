/* ===================== ONLY DATA CENTERS: THE 3D CAMPUS & WHITE-SPACE BUILDER (styles: cms/campus3d.css) =====================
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
    const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy() || 8);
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
    padCtx.fillStyle = "#aeb5bc"; padCtx.fillRect(0, 0, 512, 512);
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
    const padTex = fin(padC, 16, 16, true);

    // Meadow terrain
    const [grC, grCtx] = makeCanvas(512, 512);
    grCtx.fillStyle = "#536842"; grCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) {
      const x = rand() * 512, y = rand() * 512, r = 16 + rand() * 52, p = rand();
      const col = p < 0.35 ? "rgba(72,92,54,0.14)" : p < 0.7 ? "rgba(98,114,68,0.12)" : "rgba(116,110,76,0.08)";
      const g = grCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, "rgba(83,104,66,0)");
      grCtx.fillStyle = g; grCtx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const grassTex = fin(grC, 28, 28, true);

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
    const roadTex = fin(rdC, 1, 18, true);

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
    const floorTex = fin(flC, 6, 4, true);

    // Server bezel & emissive LEDs
    const [svC, svCtx] = makeCanvas(256, 128);
    const [svEC, svECtx] = makeCanvas(256, 128);
    svCtx.fillStyle = "#1b222c"; svCtx.fillRect(0, 0, 256, 128);
    svECtx.fillStyle = "#000000"; svECtx.fillRect(0, 0, 256, 128);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 8; col++) {
        const bx = 18 + col * 26, by = 14 + row * 26;
        svCtx.fillStyle = "#0f141a"; svCtx.fillRect(bx, by, 22, 20);
        svCtx.fillStyle = "#334155"; svCtx.fillRect(bx + 2, by + 2, 18, 4);
        const led = (row + col) % 5 === 0 ? "#38bdf8" : "#22c55e";
        svCtx.fillStyle = led; svCtx.fillRect(bx + 15, by + 13, 4, 3);
        svECtx.fillStyle = led; svECtx.fillRect(bx + 15, by + 13, 4, 3);
      }
    }
    svCtx.fillStyle = "#64748b"; svCtx.fillRect(0, 0, 10, 128); svCtx.fillRect(246, 0, 10, 128);
    const serverFaceTex = fin(svC, 1, 1, true);
    const serverEmissiveTex = fin(svEC, 1, 1, true);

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

    return {
      concretePad: new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.88, metalness: 0.04 }),
      meadow: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0 }),
      asphalt: new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85, metalness: 0.05 }),
      roadPlain: new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.86, metalness: 0.05 }),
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
      raisedFloor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.58, metalness: 0.12 }),
      rackFrame: new THREE.MeshStandardMaterial({ color: 0x1a222d, roughness: 0.42, metalness: 0.65 }),
      rackRail: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.82 }),
      serverFace: new THREE.MeshStandardMaterial({ map: serverFaceTex, emissiveMap: serverEmissiveTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.8, roughness: 0.35, metalness: 0.65 }),
      chilledPipe: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.62 }),
      warmPipe: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.62 }),
      buswayHousing: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.55 }),
      puffTex,
    };
  }

  function makeSkyTexture(THREE, tod) {
    const [c, ctx] = makeCanvas(64, 512);
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    if (tod === "golden") {
      g.addColorStop(0, "#3b6ba5");
      g.addColorStop(0.42, "#8db4d8");
      g.addColorStop(0.56, "#f4d2a8");
      g.addColorStop(0.66, "#c4ccd6");
      g.addColorStop(1, "#5c6854");
    } else if (tod === "noon") {
      g.addColorStop(0, "#2f6cb8");
      g.addColorStop(0.45, "#8ec2ee");
      g.addColorStop(0.62, "#d8e6f2");
      g.addColorStop(1, "#627358");
    } else {
      g.addColorStop(0, "#050a14");
      g.addColorStop(0.48, "#0c182c");
      g.addColorStop(0.62, "#132238");
      g.addColorStop(1, "#0a1118");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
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


  async function builder(host) {
    const brand = '<svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M16 2 30 9 16 16 2 9Z M2 15l14 7 14-7 M2 21l14 7 14-7"/></svg>';
    host.innerHTML = `
      <div class="studio">
        <div class="studio-head"><div class="studio-name">${brand}<div><b>Campus Studio</b><small class="save-state" role="status">Preparing project</small></div></div>
          <div class="files"><button data-do="open">Open</button><input type="file" accept=".json,application/json" hidden>
          <button data-do="save">Export project</button><button data-do="print">Report</button></div>
        </div>
        <div class="workspace">
          <div class="viewer">
            <div class="dc-c3-stage" tabindex="0" aria-label="3D campus. Arrow keys orbit, plus and minus zoom. Use the Hall tab for keyboard editing.">
              <canvas aria-label="Interactive perspective view of your campus"></canvas>
              <div class="views">
                <select aria-label="Time of day" class="light"><option value="golden">Golden hour</option><option value="noon">Daylight</option><option value="night">Night</option></select>
                <div class="seg"><button data-ov="pbr" class="is-active">Realistic</button><button data-ov="thermal">Airflow</button><button data-ov="power">Power</button></div>
              </div>
              <div class="pins"></div>
              <div class="zoom"><button data-do="full" title="Expand workspace" aria-label="Expand workspace">⛶</button><button data-do="in" aria-label="Zoom in">+</button><button data-do="out" aria-label="Zoom out">−</button><button data-do="fit" aria-label="Recenter view" title="Recenter view">◎</button></div>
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


    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xc4ccd6, 0.00062);
    const camera = new THREE.PerspectiveCamera(45, 2, 0.15, 3200);

    const skyTex = {
      golden: makeSkyTexture(THREE, "golden"),
      noon: makeSkyTexture(THREE, "noon"),
      night: makeSkyTexture(THREE, "night"),
    };
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex.golden, side: THREE.BackSide, fog: false, depthWrite: false });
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

    const sun = new THREE.DirectionalLight(0xffd29d, 1.85);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 520;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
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

    let dirty=true;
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

      const postGeo = new THREE.BoxGeometry(0.055, totalH, 0.055);
      const upGeo = new THREE.BoxGeometry(0.03, totalH - 0.18, 0.045);
      [[-w / 2 + 0.03, -d / 2 + 0.03], [w / 2 - 0.03, -d / 2 + 0.03], [-w / 2 + 0.03, d / 2 - 0.03], [w / 2 - 0.03, d / 2 - 0.03]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(postGeo, mats.rackFrame); p.position.set(px, totalH / 2, pz); p.castShadow = true; g.add(p);
      });
      [-0.36, 0.36].forEach((ux) => {
        const rf = new THREE.Mesh(upGeo, mats.rackRail); rf.position.set(ux, totalH / 2, d / 2 - 0.09);
        const rb = new THREE.Mesh(upGeo, mats.rackRail); rb.position.set(ux, totalH / 2, -d / 2 + 0.09);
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
        if(o.material && o.material!==ghostMat && !Object.values(mats).includes(o.material))materials.add(o.material);
      });
      shapes.forEach(g=>g.dispose());
      materials.forEach(m=>m.dispose());
      group.clear();
    }
    function rebuildWhiteSpaceMeshes() {
      renderer.shadowMap.needsUpdate=true;
      release(intDyn);release(intOv);release(ghostGroup);ws.anims.length=0;
      while (intDyn.children.length) intDyn.remove(intDyn.children[0]);
      while (intOv.children.length) intOv.remove(intOv.children[0]);
      ws.airflowPts.length = 0; ws.powerPts.length = 0;

      ws.rails.forEach((_, k) => {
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
        const [c, r] = k.split(",").map(Number);
        const g = new THREE.Group();
        const body = box(0.95, 2.15, 1.18, mats.roofMembrane); body.position.y = 1.1;
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.04), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); scr.position.set(0, 1.55, 0.6);
        const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), mats.chilledPipe); bp.position.set(-0.22, 2.4, -0.2);
        const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), mats.warmPipe); rp.position.set(0.22, 2.4, -0.2);
        g.add(body, scr, bp, rp);
        g.position.set(colToX(c), FLOOR_Y, rowToZ(r));
        g.rotation.y = facingDir(r) === 1 ? 0 : Math.PI;
        intDyn.add(g);
      });

      ws.racks.forEach((rd, k) => {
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

    // ---- Build Parametric PBR Campus
    function buildCampus() {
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

      const meadow = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), mats.meadow);
      meadow.rotation.x = -Math.PI / 2; meadow.position.y = -0.06; meadow.receiveShadow = true;
      state.siteGroup.add(meadow);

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
      const hwy = box(11, 0.08, 950, mats.asphalt, false, true); hwy.position.set(roadW, 0.01, 0); state.siteGroup.add(hwy);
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

      // Gatehouse
      const gGrp = new THREE.Group(); gGrp.position.set(roadW + 16, 0, entryZ);
      const gb = box(4.2, 3.2, 3.4, mats.precastWall); gb.position.set(0, 1.6, -5.8);
      const grf = box(5.2, 0.35, 4.4, mats.darkTrim); grf.position.set(0, 3.35, -5.8);
      const gg = box(3.4, 1.3, 3.55, mats.glassLobby, false, false); gg.position.set(0, 2.0, -5.8);
      const arm = box(0.12, 0.14, 5.2, new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }), false, false); arm.position.set(0, 0.95, -0.8);
      gGrp.add(gb, grf, gg, arm); state.siteGroup.add(gGrp);

      // Employee parking lot
      const pLot = box(28, 0.06, 18, mats.roadPlain, false, true); pLot.position.set(rLX - 18, 0.015, entryZ - 8); state.siteGroup.add(pLot);
      const carColors = [0xdbe3eb, 0x3b4958, 0x1e293b, 0x64748b, 0x991b1b, 0x0284c7];
      for (let c = 0; c < 8; c++) {
        const car = new THREE.Group();
        const b = box(1.85, 0.65, 4.1, new THREE.MeshStandardMaterial({ color: carColors[c % 6], roughness: 0.25, metalness: 0.65 })); b.position.y = 0.45;
        const cb = box(1.6, 0.52, 2.1, mats.glassLobby); cb.position.set(0, 0.95, -0.15);
        car.add(b, cb);
        car.position.set(rLX - 25 + (c % 4) * 3.8, 0.04, entryZ - 13 + Math.floor(c / 4) * 9.2);
        state.siteGroup.add(car);
      }

      // Retention Pond (positioned cleanly west of perimeter highway)
      const pRim = box(22, 0.25, 18, mats.gravel, false, true); pRim.position.set(-padW / 2 - 36, 0.02, -padD / 2 + 12);
      const pWat = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), mats.waterPond); pWat.rotation.x = -Math.PI / 2; pWat.position.set(-padW / 2 - 36, 0.16, -padD / 2 + 12);
      state.siteGroup.add(pRim, pWat);

      // Yard Light Poles
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.4, roughness: 0.2 });
      state.nightLights.push(bulbMat);
      for (let x = -padW / 2 + 10; x <= padW / 2 - 10; x += 32) {
        [-padD / 2 + 2, padD / 2 - 2].forEach((lz) => {
          const pole = box(0.24, 9.5, 0.24, mats.darkTrim, false, false); pole.position.set(x, 4.75, lz);
          const head = box(0.9, 0.22, 0.55, bulbMat, false, false); head.position.set(x, 9.5, lz);
          state.siteGroup.add(pole, head);
        });
      }

      // Data Halls
      const startX = -clusterW / 2 + hallW / 2, startZ = -clusterD / 2 + hallD / 2;
      const shroudGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.45, 14);
      const bladeGeo = new THREE.BoxGeometry(1.65, 0.06, 0.22);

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
        const trim = new THREE.MeshStandardMaterial({color:0x0068e8,metalness:.28,roughness:.42,emissive:0x002870,emissiveIntensity:.65});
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
          const cab = box(2.45, 2.9, 3.2, mats.darkTrim); cab.position.set(8, 1.9, -hallD / 2 - 14.3);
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
        for (let u = 0; u < units; u++) {
          const row = u < uCols ? 0 : 1, col = u % uCols;
          const ux = uCols === 1 ? 0 : -(hallW - 8) / 2 + col * uSpan, uz = row === 0 ? -6.2 : 6.2;
          if (p.cooling === "evap") {
            const bx = box(2.6, 1.9, 2.8, mats.galvanizedSteel); bx.position.set(ux, hallH + 1.8, uz);
            const sh = new THREE.Mesh(shroudGeo, mats.darkTrim); sh.position.set(ux, hallH + 2.9, uz);
            const fg = new THREE.Group(); fg.position.set(ux, hallH + 2.88, uz);
            const b1 = new THREE.Mesh(bladeGeo, mats.rackRail); const b2 = b1.clone(); b2.rotation.y = Math.PI / 2;
            fg.add(b1, b2); state.animatedFans.push(fg);
            roofGroup.add(bx, sh, fg);
            if (p.load >= 20 && u % 2 === 0) {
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
        hg.add(roofGroup); hg.userData.roofGroup = roofGroup;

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
      const bInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 2.5, 5.4), mats.roofMembrane, sp.gens);
      const blInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.55, 0.55, 5.6), mats.darkTrim, sp.gens);
      const stInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.18, 2.4, 8), mats.galvanizedSteel, sp.gens * 2);
      bInst.castShadow = bInst.receiveShadow = true;
      const dmy = new THREE.Object3D();
      for (let i = 0; i < sp.gens; i++) {
        const rr = Math.floor(i / perRow), cc = i % perRow;
        const gx = -((perRow - 1) * gSpX) / 2 + cc * gSpX, gz = -6.6 + rr * 6.85;
        dmy.position.set(gx, 1.8, gz); dmy.updateMatrix(); bInst.setMatrixAt(i, dmy.matrix);
        dmy.position.set(gx, 0.3, gz); dmy.updateMatrix(); blInst.setMatrixAt(i, dmy.matrix);
        dmy.position.set(gx - 0.45, 4.1, gz - 1.5); dmy.updateMatrix(); stInst.setMatrixAt(i * 2, dmy.matrix);
        dmy.position.set(gx + 0.45, 4.1, gz - 1.5); dmy.updateMatrix(); stInst.setMatrixAt(i * 2 + 1, dmy.matrix);
      }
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
        xf.add(bas, tnk, rl, rrRad, cons);
        for (let b = -1; b <= 1; b++) {
          const bh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, bushH, 10), mats.porcelain);
          bh.position.set(b * 0.85, 3.65 + bushH / 2, 0.35); bh.rotation.x = 0.18; xf.add(bh);
        }
        sub.add(xf);
      }

      const gX = yW / 2 - 4, gH = p.kv >= 345 ? 12.5 : 9.5;
      const cArm = box(0.65, 0.65, yD - 4, mats.galvanizedSteel); cArm.position.set(gX, gH, 0); sub.add(cArm);
      [-1, 0, 1].forEach((pp) => { const cp = box(0.65, gH, 0.65, mats.galvanizedSteel); cp.position.set(gX, gH / 2, pp * (yD / 2 - 3)); sub.add(cp); });

      const tXs = [gX + 42, gX + 108];
      tXs.forEach((tx) => {
        const tw = new THREE.Group(); tw.position.set(tx, 0, 0);
        const bd = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.6, 24, 4), mats.galvanizedSteel); bd.rotation.y = Math.PI / 4; bd.position.y = 12; bd.castShadow = true;
        const a1 = box(1.1, 0.6, 13, mats.galvanizedSteel); a1.position.y = 21;
        const a2 = box(0.9, 0.5, 9.5, mats.galvanizedSteel); a2.position.y = 16.5;
        tw.add(bd, a1, a2); sub.add(tw);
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
      // Landscaped frontage, access lanes and planted buffers.
      const tPos = [], seed=seededRand(167), lawn=new THREE.MeshStandardMaterial({color:0x5f894d,roughness:1});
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
      for(let i=0;i<210;i++){
        const side=i%2?1:-1;
        const x=(seed()-.5)*(padW+200),z=side*(padD/2+12+seed()*68);
        if(x>roadW+7 || x<roadW-7)tPos.push([x,z,.75+seed()*1.16]);
      }
      for(let i=0;i<140;i++){
        const x=(i%2?1:-1)*(padW/2+26+seed()*65),z=(seed()-.5)*padD;
        if(Math.abs(z)>20 && !(x<0 && z< -padD/2+29))tPos.push([x,z,.6+seed()*1.3]);
      }
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2, tx = Math.cos(a) * (padW / 2 + 24 + (i % 3) * 14), tz = Math.sin(a) * (padD / 2 + 20 + ((i + 1) % 3) * 14);
        if (tx < -padW / 2 - 6 && tx > -padW / 2 - 24) continue;
        tPos.push([tx, tz, 0.85 + (i % 4) * 0.25]);
      }
      const trInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x4b3b2f, roughness: 0.9 }), tPos.length);
      const crInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.45, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), tPos.length);
      crInst.castShadow = true;
      tPos.forEach(([x, z, s], i) => {
        dmy.position.set(x, 1.6 * s, z); dmy.scale.set(s, s, s); dmy.updateMatrix(); trInst.setMatrixAt(i, dmy.matrix);
        dmy.scale.set(s,s*(1+seed()*.64),s);dmy.rotation.y=seed()*6;crInst.setColorAt(i,new THREE.Color().setHSL(.21+seed()*.12,.24+seed()*.31,.066+seed()*.117));
        dmy.position.set(x, 4.4 * s, z); dmy.scale.set(s, s, s); dmy.updateMatrix(); crInst.setMatrixAt(i, dmy.matrix);
      });
      state.siteGroup.add(trInst, crInst);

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
        sun.color.setHex(0xffd29d); sun.intensity = 1.85; sun.position.set(-115, 78, 92);
        hemi.color.setHex(0xa8ccf4); hemi.groundColor.setHex(0x4b5342); hemi.intensity = 0.55;
        scene.fog.color.setHex(0xc4ccd6); state.fogTarget = 0.00062;
        scene.environmentIntensity = 0.45; renderer.toneMappingExposure = 0.98; mats.serverFace.emissiveIntensity = 2.4;
      } else if (tod === "noon") {
        sun.color.setHex(0xfffaf0); sun.intensity = 1.95; sun.position.set(-85, 145, 75);
        hemi.color.setHex(0xd4e8ff); hemi.groundColor.setHex(0x556648); hemi.intensity = 0.65;
        scene.fog.color.setHex(0xd2e1ee); state.fogTarget = 0.0005;
        scene.environmentIntensity = 0.52; renderer.toneMappingExposure = 0.94; mats.serverFace.emissiveIntensity = 1.9;
      } else {
        sun.color.setHex(0x4f74b8); sun.intensity = 0.32; sun.position.set(-100, 50, 90);
        hemi.color.setHex(0x1b2d4a); hemi.groundColor.setHex(0x0c131d); hemi.intensity = 0.38;
        scene.fog.color.setHex(0x080f1a); state.fogTarget = 0.0011;
        scene.environmentIntensity = 0.24; renderer.toneMappingExposure = 1.05; mats.serverFace.emissiveIntensity = 3.2;
      }
      scene.fog.density = state.activeHall >= 0 ? 0 : state.fogTarget;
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
        scene.fog.density = 0;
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
      if (restoring || !savedConfig) return;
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
      const d=state.distance/Math.min(1,Math.max(.54,camera.aspect/1.42));
      flyTo(new THREE.Vector3(-d*.49,d*.69,-d*.54),new THREE.Vector3(0,1,0));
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
        [...state.hallLayouts].filter(([i])=>i<p.halls).map(([i,h])=>'<p>Hall '+(i+1)+' · '+h.racks.length+' racks · '+fmt(h.racks.reduce((sum,r)=>sum+r.servers.reduce((a,s)=>a+SERVER_SPECS[s.type].kw,0),0),1)+' kW installed</p>').join("")+'<p>Only Data Centers · Illustrative model. Edited hall layouts are independent of the campus load estimate.</p>';
    }


    // ---- Damped Orbit + Pan + Smooth Fly-To Camera Controller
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
      e.preventDefault(); camState.tween = null;
      camState.goalRadius = Math.max(1.4, Math.min(700, camState.goalRadius * Math.exp(e.deltaY * 0.0011)));
    }, { passive: false });
    stage.addEventListener("keydown", (e) => {
      if(e.target!==stage)return;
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
    function projectFile() {
      const link=document.createElement("a");
      link.href=URL.createObjectURL(new Blob([JSON.stringify(project(),null,2)],{type:"application/json"}));
      link.download="campus-studio.json";link.click();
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
        pending=setTimeout(refresh,130);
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
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      if(state.specs && state.activeHall<0 && el('[data-cam="overview"]').classList.contains("is-active"))overview();
    }
    new ResizeObserver(size).observe(stage);

    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.15, (now - last) / 1000); last = now;
      if (!visible || document.hidden) return;
      const settled=!camState.tween && !ws.anims.length &&
        Math.abs(camState.radius-camState.goalRadius)<.0001 &&
        Math.abs(camState.theta-camState.goalTheta)<.00001 &&
        Math.abs(camState.phi-camState.goalPhi)<.00001 &&
        camState.target.distanceToSquared(camState.goalTarget)<.000001;
      if (!dirty && settled && (STILL || (state.activeHall>=0 && state.ov==="pbr")))return;
      dirty=false;
      elapsed += dt;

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

      if (!STILL) {
        const fSpeed = 4.5 + (+f.load.value / 100) * 6;
        state.animatedFans.forEach((fn) => { fn.rotation.y += dt * fSpeed; });
        state.vaporSprites.forEach((sp) => {
          const u = sp.userData, cy = (elapsed * u.speed * 0.22 + u.phase) % 1;
          sp.position.y = u.baseY + cy * u.maxRise;
          sp.position.x = u.baseX + Math.sin(elapsed * 0.8 + u.phase) * 0.65 + cy * 1.4;
          const sc = 2.8 + cy * 4.8; sp.scale.set(sc, sc, 1);
          sp.material.opacity = Math.sin(cy * Math.PI) * 0.42;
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

      projectPins();
      renderer.render(scene, camera);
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
  }

  function boot() { document.querySelectorAll(".dc-campus3d").forEach(builder); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  document.addEventListener("dc:record", (ev) => {
    const { r, host } = ev.detail; if (!r.ai) return;
    const head = host.querySelector(".dc-head"); if (!head || head.querySelector(".dc-3dlink")) return;
    head.insertAdjacentHTML("beforeend", ' <a class="dc-3dlink" href="campus-3d.html?id=' + encodeURIComponent(r.id) + '">Build it in 3D</a>');
  });
})();
