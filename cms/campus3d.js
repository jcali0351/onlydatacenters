/* ===================== ONLY DATA CENTERS: THE 3D CAMPUS BUILDER (styles: cms/campus3d.css) =====================
   .dc-campus3d: a whole data center campus generated from numbers alone (no 3D model files): capacity, halls, cooling,
   substation voltage, outside temperature and load become concrete halls, rooftop cooling (evaporative towers with steam
   plumes from a custom shader, or dry coolers), an N+1 generator yard behind an acoustic wall, a step-down substation,
   fencing and roads. Click a hall and its roof dissolves (shader) to show rack rows, containment, A/B busways and, with
   liquid cooling, the coolant manifolds. Drag to orbit, wheel or pinch to zoom. The HUD is hidden until asked for.
   Three.js r160 (MIT) is loaded from the template's vendor/ folder only when the builder is on the page.
   ?id=<campus> starts from that AI campus's planned power and mapped building count. Illustrative, not a site plan. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d });
  const STILL = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PRESETS = { enterprise: { mw: 20, halls: 1, cooling: "air", kv: 138 }, hyper: { mw: 250, halls: 4, cooling: "evap", kv: 345 }, ai: { mw: 1000, halls: 8, cooling: "liquid", kv: 500 } };

  // the campus layout, from the numbers (metres)
  function plan(p) {
    const halls = Math.max(1, Math.min(12, Math.round(p.halls))), perHall = p.mw / halls;
    const HW = 64, HD = Math.min(220, 90 + perHall * 0.9), HH = 16, gap = 34, cols = halls <= 2 ? halls : 2, rows = Math.ceil(halls / cols);
    const units = Math.max(4, Math.min(48, Math.round(perHall / (p.cooling === "evap" ? 3 : 2.2))));   // rooftop units per hall
    const gens = Math.min(240, Math.ceil(p.mw / 2.75 * 1.15));                                          // ~2.75 MW each, N+1-ish
    return { halls, perHall, HW, HD, HH, gap, cols, rows, units, gens, W: cols * HW + (cols - 1) * gap, D: rows * HD + (rows - 1) * gap };
  }

  async function builder(host) {
    host.innerHTML = '<div class="dc-c3-ui"><form class="dc-c3-form">' +
      '<label><span>Start from</span><select name="preset"><option value="hyper">Hyperscale, 250 MW</option><option value="enterprise">Enterprise, 20 MW</option><option value="ai">AI gigawatt campus, 1,000 MW</option><option value="custom">My own numbers</option></select></label>' +
      '<label><span>Capacity <b class="v-mw"></b></span><input type="range" name="mw" min="10" max="2500" step="10" value="250"></label>' +
      '<label><span>Halls <b class="v-halls"></b></span><input type="range" name="halls" min="1" max="12" step="1" value="4"></label>' +
      '<label><span>Cooling</span><select name="cooling"><option value="evap">Evaporative towers</option><option value="air">Air-cooled dry coolers</option><option value="liquid">Direct-to-chip liquid + dry coolers</option></select></label>' +
      '<label><span>Substation</span><select name="kv"><option>138</option><option>230</option><option selected>345</option><option>500</option></select></label>' +
      '<label><span>Outside <b class="v-temp"></b></span><input type="range" name="temp" min="-10" max="110" step="1" value="45"></label>' +
      '<label><span>IT load <b class="v-load"></b></span><input type="range" name="load" min="10" max="100" step="5" value="80"></label></form></div>' +
      '<div class="dc-c3-stage" tabindex="0" aria-label="3D view of the generated campus. Drag to turn, scroll to zoom, click a hall to see inside."><canvas></canvas>' +
      '<button type="button" class="dc-c3-hudbtn" aria-expanded="false">Show stats</button><div class="dc-c3-hud" hidden></div>' +
      '<p class="dc-c3-tip">Drag to turn · scroll or pinch to zoom · click a hall to see inside</p><div class="dc-c3-load">Building the campus…</div></div>';
    const f = $("form", host), stage = $(".dc-c3-stage", host), canvas = $("canvas", host), hud = $(".dc-c3-hud", host);
    let THREE;
    try { THREE = await import(root() + "vendor/three.module.min.js"); }
    catch (e) { $(".dc-c3-load", host).textContent = "The 3D view needs WebGL and a modern browser."; return; }
    $(".dc-c3-load", host).remove();
    const camp = new URLSearchParams(location.search).get("id");
    if (camp) {
      try {
        const [ai, pts] = await Promise.all([fetch(root() + "dc/ai.json").then((r) => r.json()), fetch(root() + "dc/points.json").then((r) => r.json())]);
        const e = ai.find((x) => x.slug === camp);
        if (e) {
          f.preset.insertAdjacentHTML("afterbegin", '<option value="campus">' + esc(e.name) + "</option>"); f.preset.value = "campus";
          f.mw.value = Math.max(10, Math.min(2500, Math.round(e.power_mw_planned || e.power_mw || 250)));
          f.halls.value = Math.max(1, Math.min(12, Math.round((e.power_mw_planned || 250) / 150)));
          f.cooling.value = (e.power_mw_planned || 0) >= 300 ? "liquid" : "evap";
        }
      } catch (err) {}
    }

    // ---- three.js scene
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xbfd3e6); scene.fog = new THREE.Fog(0xbfd3e6, 2200, 7000);
    const camera = new THREE.PerspectiveCamera(42, 2, 1, 6000);
    scene.add(new THREE.HemisphereLight(0xeaf3ff, 0x5b6b4a, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-400, 600, 300); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -700, right: 700, top: 700, bottom: -700, far: 2000 }); sun.shadow.camera.updateProjectionMatrix(); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x8ea16a })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    let site = new THREE.Group(); scene.add(site);
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, metalness: 0.05 }, o || {}));
    const MAT = { pad: M(0xb9b4aa), road: M(0x4a4d52), wall: M(0xd9d4c8), roof: M(0xe9e7e2), rack: M(0x1c2430, { roughness: 0.5 }), pod: M(0x7fb2ff, { transparent: true, opacity: 0.18, depthWrite: false }),
      busA: M(0xe11d48, { emissive: 0x5a0a1c }), busB: M(0x0068e8, { emissive: 0x00224d }), pipe: M(0x22d3ee, { emissive: 0x08414a }), tower: M(0xcfd6dd), fan: M(0x343a42), gen: M(0xe7e9eb), genTop: M(0x9aa3ad),
      xf: M(0x6b7c69), steel: M(0x9aa5b1, { metalness: 0.6, roughness: 0.4 }), wallAc: M(0xa7a29a), tank: M(0xf2f2f0) };

    // roof dissolve: a noise threshold in the fragment shader, driven per hall by uDissolve (0 solid .. 1 gone)
    function roofMaterial() {
      const m = MAT.roof.clone(); m.transparent = true; m.userData.u = { uDissolve: { value: 0 } };
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uDissolve = m.userData.u.uDissolve;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform float uDissolve;\nfloat h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }")
          .replace("#include <dithering_fragment>", "#include <dithering_fragment>\nfloat n = vn(vWp.xz * 0.06) * 0.7 + vn(vWp.xz * 0.21) * 0.3;\nif (n < uDissolve * 1.05) discard;\nfloat edge = smoothstep(uDissolve * 1.05, uDissolve * 1.05 + 0.04, n);\ngl_FragColor.rgb = mix(vec3(0.0, 0.55, 1.0), gl_FragColor.rgb, uDissolve > 0.001 ? edge : 1.0);");
      };
      return m;
    }
    // steam plumes: points rising and spreading, fading with height; density and opacity from temperature and load
    const steamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uAmount: { value: 0.5 }, uScale: { value: 300 } },
      vertexShader: "attribute float aSeed; uniform float uTime, uAmount, uScale; varying float vA;\n" +
        "void main(){ float life = fract(aSeed * 7.13 + uTime * (0.08 + 0.05 * fract(aSeed * 3.1)));\n" +
        " vec3 p = position + vec3(sin(aSeed * 40.0 + uTime) * 3.0 * life + life * 9.0, life * (22.0 + 30.0 * uAmount), cos(aSeed * 23.0) * 3.0 * life);\n" +
        " vA = (1.0 - life) * smoothstep(0.0, 0.12, life) * uAmount * step(fract(aSeed * 13.7), uAmount + 0.15);\n" +
        " vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (6.0 + life * 18.0) * uScale / -mv.z; }",
      fragmentShader: "varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vec3(0.97), vA * 0.55 * (1.0 - d * 2.0)); }" });

    let halls = [], steam = null, stats = {};
    function box(w, h, d, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; (parent || site).add(m); return m; }
    function instanced(geo, mat, list, parent) {
      const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
      list.forEach(([x, y, z, ry], i) => { o.position.set(x, y, z); o.rotation.set(0, ry || 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.castShadow = im.receiveShadow = true; (parent || site).add(im); return im;
    }
    function build() {
      scene.remove(site); site.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); site = new THREE.Group(); scene.add(site); halls = [];
      const p = { mw: +f.mw.value, halls: +f.halls.value, cooling: f.cooling.value, kv: +f.kv.value, temp: +f.temp.value, load: +f.load.value / 100 };
      const L = plan(p), x0 = -L.W / 2, z0 = -L.D / 2;
      const yardW = Math.max(60, Math.ceil(L.gens / Math.ceil(L.D / 16)) * 18), subW = 70 + p.kv / 5;
      // pad, roads, fence
      const padW = L.W + yardW + subW + 140, padD = L.D + 120, padX = (yardW - subW) / 2 + 10;
      box(padW, 0.4, padD, MAT.pad, padX, 0, 0);
      box(padW + 200, 0.5, 14, MAT.road, padX, 0, padD / 2 + 30);
      box(14, 0.5, padD / 2 + 30, MAT.road, padX - padW / 4, 0, padD / 4 + 15);
      const fence = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(padX + a * padW / 2, 2.5, b * padD / 2))), new THREE.LineBasicMaterial({ color: 0x5b6470 }));
      site.add(fence);
      // halls: walls, a dissolving roof, the inside (racks, containment, busways, manifolds) and rooftop cooling
      const towerGeo = new THREE.BoxGeometry(9, 6, 9), fanGeo = new THREE.CylinderGeometry(3.6, 3.6, 1.4, 20), dryGeo = new THREE.BoxGeometry(5, 3, 18);
      const towers = [], fans = [], dries = [], steamPts = [];
      for (let i = 0; i < L.halls; i++) {
        const cx = x0 + (i % L.cols) * (L.HW + L.gap) + L.HW / 2, cz = z0 + Math.floor(i / L.cols) * (L.HD + L.gap) + L.HD / 2;
        const g = new THREE.Group(); g.position.set(cx, 0, cz); site.add(g);
        const walls = new THREE.Mesh(new THREE.BoxGeometry(L.HW, L.HH, L.HD), [MAT.wall, MAT.wall, M(0x000000, { visible: false }), MAT.wall, MAT.wall, MAT.wall]);
        walls.position.y = L.HH / 2; walls.castShadow = walls.receiveShadow = true; g.add(walls);
        const roofM = roofMaterial(), roof = new THREE.Mesh(new THREE.BoxGeometry(L.HW + 1, 1, L.HD + 1), roofM); roof.position.y = L.HH + 0.5; roof.castShadow = true; g.add(roof);
        const inside = new THREE.Group(); inside.visible = false; g.add(inside);
        const rows = Math.max(4, Math.floor((L.HW - 10) / 7)), per = Math.floor((L.HD - 20) / 1.3), racks = [];
        for (let r = 0; r < rows; r++) for (let k = 0; k < per; k += 1) racks.push([-L.HW / 2 + 6 + r * 7 + (r % 2 ? 1.1 : 0), 1.2, -L.HD / 2 + 10 + k * 1.3, 0]);
        instanced(new THREE.BoxGeometry(1.1, 2.4, 1.2), MAT.rack, racks, inside);
        for (let r = 0; r + 1 < rows; r += 2) {
          const x = -L.HW / 2 + 6 + r * 7 + 3.5;
          box(5.2, 3.0, L.HD - 18, MAT.pod, x, 0, 0, inside);                                     // hot-aisle containment pod
          box(0.5, 0.5, L.HD - 18, MAT.busA, x - 1.6, 4.0, 0, inside); box(0.5, 0.5, L.HD - 18, MAT.busB, x + 1.6, 4.0, 0, inside);   // A/B busways
          if (p.cooling === "liquid") { box(0.35, 0.35, L.HD - 18, MAT.pipe, x - 0.6, 0.3, 0, inside); box(0.35, 0.35, L.HD - 18, MAT.pipe, x + 0.6, 0.3, 0, inside); }
        }
        halls.push({ g, roof, roofM, inside, open: false, t: 0 });
        // rooftop cooling, in rows
        const n = L.units, per2 = Math.ceil(n / 2);
        for (let k = 0; k < n; k++) {
          const ux = cx + (k < per2 ? -L.HW / 4 : L.HW / 4), uz = cz - L.HD / 2 + 14 + (k % per2) * ((L.HD - 28) / Math.max(1, per2 - 1));
          if (p.cooling === "evap") { towers.push([ux, L.HH + 4, uz]); fans.push([ux, L.HH + 7.7, uz]); for (let s = 0; s < 26; s++) steamPts.push(ux + (Math.random() - 0.5) * 6, L.HH + 8, uz + (Math.random() - 0.5) * 6, Math.random()); }
          else { dries.push([ux, L.HH + 2.5, uz]); }
        }
      }
      if (towers.length) { instanced(towerGeo, MAT.tower, towers); instanced(fanGeo, MAT.fan, fans); }
      if (dries.length) instanced(dryGeo, MAT.tower, dries);
      if (steamPts.length) {
        const gsteam = new THREE.BufferGeometry(), pos = [], seed = [];
        for (let i = 0; i < steamPts.length; i += 4) { pos.push(steamPts[i], steamPts[i + 1], steamPts[i + 2]); seed.push(steamPts[i + 3]); }
        gsteam.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gsteam.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
        steam = new THREE.Points(gsteam, steamMat); site.add(steam);
      } else steam = null;
      // visible plume: more in cold, humid-looking air and at high load (evaporative only)
      steamMat.uniforms.uAmount.value = Math.max(0.05, Math.min(1, (70 - p.temp) / 80 + 0.25) * (0.35 + 0.65 * p.load));
      // generator yard behind an acoustic wall, with fuel tanks
      const gx0 = x0 + L.W + 40, perCol = Math.ceil(L.D / 16), gl = [];
      for (let i = 0; i < L.gens; i++) gl.push([gx0 + Math.floor(i / perCol) * 18, 2.2, z0 + 6 + (i % perCol) * 16]);
      instanced(new THREE.BoxGeometry(13, 4.4, 4.2), MAT.gen, gl);
      instanced(new THREE.BoxGeometry(3, 1.6, 3), MAT.genTop, gl.map(([x, y, z]) => [x + 3, y + 3, z]));
      box(2, 9, L.D + 10, MAT.wallAc, gx0 - 12, 0, 0);
      const tanks = [], nt = Math.max(1, Math.ceil(p.mw / 150));
      for (let i = 0; i < nt; i++) tanks.push([gx0 + Math.ceil(L.gens / perCol) * 18 + 16, 6, z0 + 20 + i * 26]);
      instanced(new THREE.CylinderGeometry(9, 9, 12, 24), MAT.tank, tanks);
      // substation: transformers, a steel gantry, and the high-voltage line in (taller and wider for higher voltage)
      const sx = x0 - 60 - subW / 2, nx = Math.max(2, Math.min(10, Math.ceil(p.mw / 120))), xs = [], gh = 10 + p.kv / 25;
      for (let i = 0; i < nx; i++) xs.push([sx - subW / 2 + 14 + (i % 2) * (subW - 28), 4, z0 + 18 + Math.floor(i / 2) * 26]);
      instanced(new THREE.BoxGeometry(10, 8, 7), MAT.xf, xs);
      for (let i = 0; i < 4; i++) { box(1, gh, 1, MAT.steel, sx - subW / 2 + 6 + i * (subW - 12) / 3, 0, z0 - 4); }
      box(subW, 1, 1, MAT.steel, sx, gh - 1, z0 - 4);
      const tower2 = (x, z) => { box(1.4, gh * 2.2, 1.4, MAT.steel, x, 0, z); box(14, 1, 1, MAT.steel, x, gh * 2.2 - 2, z); };
      [-260, -520, -780].forEach((dz) => tower2(sx, z0 - 4 + dz));
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx - 6, gh - 1, z0 - 4), new THREE.Vector3(sx - 6, gh * 2.2 - 2, z0 - 264), new THREE.Vector3(sx - 6, gh * 2.2 - 2, z0 - 524), new THREE.Vector3(sx - 6, gh * 2.2 - 2, z0 - 784)]), new THREE.LineBasicMaterial({ color: 0x30363d }));
      site.add(line);
      // numbers for the HUD
      const pue = p.cooling === "evap" ? (p.temp < 60 ? 1.15 : 1.25) : p.cooling === "liquid" ? 1.12 : (p.temp < 60 ? 1.2 : 1.4);
      const itMw = p.mw * p.load, wue = p.cooling === "evap" ? (p.temp < 50 ? 0.4 : p.temp < 80 ? 1.4 : 2.2) : 0.05;
      stats = { halls: L.halls, perHall: L.perHall, units: L.units * L.halls, gens: L.gens, xf: nx, pue, it: itMw, grid: itMw * pue, water: itMw * 1000 * wue * 24 / 3.78541, cooling: f.cooling.selectedOptions[0].textContent, kv: p.kv };
      hud.innerHTML = "<dl><div><dt>Halls</dt><dd>" + stats.halls + " × " + fmt(stats.perHall, 0) + " MW</dd></div><div><dt>Rooftop cooling units</dt><dd>" + fmt(stats.units) + "</dd></div>" +
        "<div><dt>Backup generators</dt><dd>" + fmt(stats.gens) + " (~2.75 MW each)</dd></div><div><dt>Transformers</dt><dd>" + stats.xf + " at " + stats.kv + " kV</dd></div>" +
        "<div><dt>IT load now</dt><dd>" + fmt(stats.it, 0) + " MW</dd></div><div><dt>Drawn from the grid</dt><dd>" + fmt(stats.grid, 0) + " MW (PUE " + stats.pue + ")</dd></div>" +
        "<div><dt>On-site water</dt><dd>" + (stats.water > 1000 ? fmt(Math.round(stats.water / 1000) * 1000) + " gal/day" : "almost none") + "</dd></div></dl><p>Illustrative layout and typical figures, not a site plan.</p>";
      // frame it
      radius = Math.max(L.W + yardW + subW, L.D) * 1.15 + 120; target.set(padX - 40, 0, 0); place();
      f.querySelector(".v-mw").textContent = fmt(p.mw) + " MW"; f.querySelector(".v-halls").textContent = L.halls; f.querySelector(".v-temp").textContent = p.temp + " °F"; f.querySelector(".v-load").textContent = Math.round(p.load * 100) + "%";
      dirty = true;
    }

    // ---- orbit: drag to turn, wheel or pinch to zoom
    let radius = 900, theta = -0.9, phi = 1.0, dirty = true; const target = new THREE.Vector3();
    const place = () => { phi = Math.max(0.25, Math.min(1.45, phi)); radius = Math.max(120, Math.min(4000, radius));
      camera.position.set(target.x + radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), target.z + radius * Math.sin(phi) * Math.sin(theta)); camera.lookAt(target); dirty = true; };
    const pts = new Map(); let pinch = 0, moved = 0;
    stage.addEventListener("pointerdown", (e) => { if (e.target.closest("button, .dc-c3-hud")) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      const [px, py] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) radius *= pinch / d; pinch = d; place(); return; }
      moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py); theta += (e.clientX - px) * 0.006; phi -= (e.clientY - py) * 0.005; place();
    });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
    // with pointer capture the release is reported on the stage, not the canvas: a short tap that isn't on a button is a pick
    stage.addEventListener("pointerup", (e) => { if (moved < 6 && pts.size === 1 && !e.target.closest("button")) pick(e); up(e); });
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("wheel", (e) => { e.preventDefault(); radius *= Math.exp(e.deltaY * 0.0012); place(); }, { passive: false });
    stage.addEventListener("keydown", (e) => { const k = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[e.key]; if (k) { e.preventDefault(); theta += k[0]; phi += k[1]; place(); } if (e.key === "+" || e.key === "=") { radius *= 0.9; place(); } if (e.key === "-") { radius *= 1.1; place(); } });
    // click a hall: its roof dissolves and the inside shows (click again to close)
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    function pick(e) {
      const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(halls.map((h) => h.g), true)[0]; if (!hit) return;
      const h = halls.find((x) => hit.object.parent === x.g || hit.object.parent === x.inside); if (!h) return;
      h.open = !h.open; if (h.open) h.inside.visible = true; dirty = true;
    }
    $(".dc-c3-hudbtn", host).addEventListener("click", (e) => { hud.hidden = !hud.hidden; e.target.textContent = hud.hidden ? "Show stats" : "Hide stats"; e.target.setAttribute("aria-expanded", String(!hud.hidden)); });

    // ---- render: only while visible; steam animates unless motion is reduced
    let visible = true, last = performance.now();
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es.some((x) => x.isIntersecting); if (visible) dirty = true; }).observe(stage);
    function size() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); steamMat.uniforms.uScale.value = h * 0.9; dirty = true; }
    new ResizeObserver(size).observe(stage);
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!visible) return;
      let anim = false;
      halls.forEach((h) => { const goal = h.open ? 1 : 0; if (Math.abs(h.t - goal) > 0.001) { h.t += Math.sign(goal - h.t) * Math.min(Math.abs(goal - h.t), dt * (STILL ? 99 : 1.4)); anim = true; }
        h.roofM.userData.u.uDissolve.value = h.t; if (!h.open && h.t < 0.002) h.inside.visible = false; });
      if (steam && !STILL) { steamMat.uniforms.uTime.value = now / 1000; anim = true; }
      if (anim || dirty) { renderer.render(scene, camera); dirty = false; }
    }
    f.addEventListener("input", (e) => {
      if (e.target.name === "preset" && PRESETS[f.preset.value]) { const P = PRESETS[f.preset.value]; f.mw.value = P.mw; f.halls.value = P.halls; f.cooling.value = P.cooling; f.kv.value = P.kv; }
      else if (e.target.name !== "temp" && e.target.name !== "load" && e.target.name !== "preset") f.preset.value = f.preset.querySelector('option[value="custom"]') ? "custom" : f.preset.value;
      build();
    });
    f.addEventListener("submit", (e) => e.preventDefault());
    size(); build(); requestAnimationFrame(frame);
  }
  function boot() { document.querySelectorAll(".dc-campus3d").forEach(builder); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  // a "Build it in 3D" link on every AI campus page
  document.addEventListener("dc:record", (ev) => {
    const { r, host } = ev.detail; if (!r.ai) return;
    const head = host.querySelector(".dc-head"); if (!head || head.querySelector(".dc-3dlink")) return;
    head.insertAdjacentHTML("beforeend", ' <a class="dc-3dlink" href="campus-3d.html?id=' + encodeURIComponent(r.id) + '">Build it in 3D</a>');
  });
})();
