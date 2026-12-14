/* ===================== ONLY DATA CENTERS: AIRFLOW SIMULATOR (styles: cms/airflow.css) =====================
   .dc-airflow: a top-down data hall on a grid, solved live in the browser. Racks draw air in at the front and blow it out
   of the back 14.6 °C hotter; floor tiles supply cold air; return vents take warm air back to the cooling units; walls
   (blanking and containment) block it. The air moves as potential flow (a pressure field solved each frame), the heat is
   carried along it, and every rack's intake temperature is checked against the ASHRAE recommended limit of 27 °C.
   It is a teaching model, not engineering CFD: no buoyancy, no height, no momentum. */
(function () {
  "use strict";
  const W = 80, H = 48, N = W * H;
  const EMPTY = 0, WALL = 1, RACKE = 2, RACKW = 3, TILE = 4, RET = 5;
  const DT_RACK = 14.6, CFM_PER_KW = 120, LIMIT = 27;
  const fmt = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const id = (x, y) => y * W + x;
  function layout(kind) {
    const g = new Uint8Array(N);
    for (let x = 0; x < W; x++) { g[id(x, 0)] = WALL; g[id(x, H - 1)] = WALL; }
    for (let y = 0; y < H; y++) { g[id(0, y)] = WALL; g[id(W - 1, y)] = WALL; }
    const rows = kind === "oneway" ? [[26, RACKE], [30, RACKE], [50, RACKE], [54, RACKE]] : [[26, RACKE], [30, RACKW], [50, RACKE], [54, RACKW]];
    for (const [x, t] of rows) for (let y = 12; y <= 35; y++) g[id(x, y)] = t;
    for (const x of [22, 40, 58]) for (let y = 12; y <= 35; y += 2) g[id(x, y)] = TILE;
    if (kind === "contained") {
      for (const x0 of [27, 51]) for (let x = x0; x <= x0 + 2; x++) { g[id(x, 11)] = WALL; g[id(x, 36)] = WALL; }
      for (const x of [28, 52]) for (let y = 13; y <= 34; y += 3) g[id(x, y)] = RET;
    } else {
      for (let y = 6; y <= 42; y += 4) { g[id(2, y)] = RET; g[id(W - 3, y)] = RET; }
    }
    return g;
  }
  function airflow(host) {
    host.innerHTML =
      '<div class="dc-af-bar">' +
        '<div class="dc-af-tools" role="group" aria-label="Paint tool">' +
          [["rack", "Rack"], ["tile", "Cold tile"], ["ret", "Return vent"], ["wall", "Wall / containment"], ["erase", "Erase"]]
            .map(([k, l], i) => '<button type="button" data-t="' + k + '" aria-pressed="' + (i === 0) + '"><i class="sw sw-' + k + '"></i>' + l + "</button>").join("") +
        "</div>" +
        '<div class="dc-af-presets"><span>Start from</span>' +
          [["aisles", "Hot and cold aisles"], ["oneway", "All racks facing one way"], ["contained", "Contained hot aisles"]]
            .map(([k, l]) => '<button type="button" data-p="' + k + '">' + l + "</button>").join("") +
        "</div>" +
      "</div>" +
      '<div class="dc-af-stage"><canvas width="800" height="480" aria-label="Top-down view of the data hall, coloured by air temperature"></canvas>' +
        '<div class="dc-af-scale"><span>15 °C</span><i></i><span>45 °C</span></div></div>' +
      '<div class="dc-af-ctl">' +
        '<label>Load per rack <b data-o="kw"></b><input type="range" data-i="kw" min="4" max="40" step="1" value="10"></label>' +
        '<label>Cold air from the tiles <b data-o="sup"></b><input type="range" data-i="sup" min="30" max="160" step="5" value="110"></label>' +
        '<label>Supply temperature <b data-o="st"></b><input type="range" data-i="st" min="14" max="26" step="1" value="18"></label>' +
      "</div>" +
      '<div class="dc-af-stats" aria-live="polite"></div>' +
      '<p class="dc-af-help">Drag on the hall to paint with the tool. Click a rack with the Rack tool to turn it around. Racks breathe in on the side marked with a dot and blow out the other side; their dots turn amber and red when the air they breathe in is too warm.</p>' +
      '<p class="dc-af-note">A teaching model, not engineering CFD: a flat grid with no height, buoyancy or momentum, solved as potential flow. It gets the big lessons right (aisles, containment, enough cold air) but not the exact numbers.</p>';
    const cv = host.querySelector("canvas"), cx = cv.getContext("2d");
    const S = { tool: "rack", kw: 10, sup: 110, st: 18 };
    let g = layout("aisles");
    const reg = new Int32Array(N), K = new Float32Array(N), T = new Float32Array(N), T2 = new Float32Array(N), P = new Float32Array(N), src = new Float32Array(N), U = new Float32Array(N), V = new Float32Array(N);
    const reset = () => { T.fill(S.st + 6); P.fill(0); };
    reset();
    const img = cx.createImageData(W, H), off = document.createElement("canvas"); off.width = W; off.height = H; const ox = off.getContext("2d");
    const parts = Array.from({ length: 700 }, () => ({ x: Math.random() * W, y: Math.random() * H, a: Math.random() * 60 }));
    let racks = [], inlets = [], stats = null;
    const solid = (c) => g[c] === WALL || g[c] === RACKE || g[c] === RACKW;
    function rebuild() {
      racks = []; src.fill(0);
      for (let c = 0; c < N; c++) if (g[c] === RACKE || g[c] === RACKW) {
        const x = c % W, d = g[c] === RACKE ? 1 : -1, inl = c - d, out = c + d;
        if (x - d < 0 || x + d >= W || solid(inl) || solid(out)) { racks.push({ c, inl: -1, out: -1 }); continue; }
        racks.push({ c, inl, out });
      }
      const flow = S.kw * CFM_PER_KW, ok = racks.filter((r) => r.inl >= 0);
      for (const r of ok) { src[r.inl] -= flow; src[r.out] += flow; }
      const tiles = [], rets = [];
      for (let c = 0; c < N; c++) { if (g[c] === TILE) tiles.push(c); else if (g[c] === RET) rets.push(c); }
      const total = ok.length * flow * S.sup / 100;
      tiles.forEach((c) => (src[c] += total / tiles.length));
      rets.forEach((c) => (src[c] -= total / rets.length));
      // balance each sealed-off region on its own (a closed hot aisle can't push more air out than its vents take).
      // A region that pulls in more than it is given (racks starved of cold air) draws warm air back through the gaps:
      // modelled as faster mixing with the warm ceiling layer, in proportion to the shortfall.
      reg.fill(-1); K.fill(0.004);
      for (let c0 = 0; c0 < N; c0++) if (reg[c0] < 0 && !solid(c0)) {
        const cells = [c0], intake = { v: 0 }; reg[c0] = c0; let sum = 0;
        for (let k = 0; k < cells.length; k++) {
          const c = cells[k]; sum += src[c];
          for (const o of [-1, 1, -W, W]) { const q = c + o; if (q >= 0 && q < N && reg[q] < 0 && !solid(q)) { reg[q] = c0; cells.push(q); } }
        }
        for (const r of ok) if (reg[r.inl] === c0) intake.v += flow;
        const mean = sum / cells.length, short = intake.v ? Math.max(0, -sum) / intake.v : 0;
        for (const c of cells) { src[c] -= mean; K[c] = 0.004 + 0.08 * short; }
      }
      for (let c = 0; c < N; c++) if (solid(c)) src[c] = 0;
      S.ceil = tiles.length && rets.length ? S.st + DT_RACK * 100 / Math.max(S.sup, 30) : S.st + 30;
      S.flow = flow; S.racks = ok.length; S.tiles = tiles.length; S.rets = rets.length; S.total = total;
    }
    rebuild();
    const scaleS = 1 / 1200;
    function solve(iter) {
      for (let k = 0; k < iter; k++) for (let y = 1; y < H - 1; y++) for (let x = 1 + ((y + k) & 1); x < W - 1; x += 2) {
        const c = id(x, y); if (solid(c)) continue;
        let s = 0, n = 0;
        if (!solid(c - 1)) { s += P[c - 1]; n++; } if (!solid(c + 1)) { s += P[c + 1]; n++; }
        if (!solid(c - W)) { s += P[c - W]; n++; } if (!solid(c + W)) { s += P[c + W]; n++; }
        if (n) P[c] += 1.85 * ((s + src[c] * scaleS) / n - P[c]);
      }
      let vmax = 0;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const c = id(x, y); if (solid(c)) { U[c] = V[c] = 0; continue; }
        const l = solid(c - 1) ? P[c] : P[c - 1], r = solid(c + 1) ? P[c] : P[c + 1], u = solid(c - W) ? P[c] : P[c - W], d = solid(c + W) ? P[c] : P[c + W];
        U[c] = (l - r) / 2; V[c] = (u - d) / 2;
        vmax = Math.max(vmax, Math.abs(U[c]), Math.abs(V[c]));
      }
      return vmax;
    }
    const sample = (A, x, y) => {
      x = Math.max(0.5, Math.min(W - 1.5, x)); y = Math.max(0.5, Math.min(H - 1.5, y));
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, c = id(i, j);
      return (A[c] * (1 - fx) + A[c + 1] * fx) * (1 - fy) + (A[c + W] * (1 - fx) + A[c + W + 1] * fx) * fy;
    };
    function heat(vmax) {
      const dt = Math.min(1.2, 0.9 / Math.max(vmax, 1e-4));
      for (let c = 0; c < N; c++) T2[c] = T[c];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const c = id(x, y); if (solid(c)) continue;
        T2[c] = sample(T, x - U[c] * dt, y - V[c] * dt);
      }
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const c = id(x, y); if (solid(c)) { T[c] = T2[c]; continue; }
        let s = 0, n = 0; for (const o of [-1, 1, -W, W]) if (!solid(c + o)) { s += T2[c + o]; n++; }
        T[c] = n ? T2[c] + 0.12 * (s / n - T2[c]) : T2[c];
        // the missing third dimension: air warmer than the ceiling layer rises into it, and the ceiling layer slowly
        // mixes back down. The ceiling sits at the mixed return temperature (supply + rack rise scaled by the airflow).
        T[c] += (T[c] > S.ceil ? -0.035 : -K[c]) * (T[c] - S.ceil);
      }
      for (let c = 0; c < N; c++) if (g[c] === TILE) T[c] = S.st;
      for (const r of racks) if (r.inl >= 0) { T[r.c] = T[r.inl]; T[r.out] = T[r.inl] + DT_RACK; }
      return dt;
    }
    function color(t) {
      const k = Math.max(0, Math.min(1, (t - 15) / 30));
      const stops = [[0, [0, 64, 200]], [0.3, [0, 160, 230]], [0.5, [240, 240, 235]], [0.7, [250, 170, 40]], [1, [210, 30, 30]]];
      for (let i = 1; i < stops.length; i++) if (k <= stops[i][0]) {
        const [a, ca] = stops[i - 1], [b, cb] = stops[i], f = (k - a) / (b - a);
        return [ca[0] + (cb[0] - ca[0]) * f, ca[1] + (cb[1] - ca[1]) * f, ca[2] + (cb[2] - ca[2]) * f];
      }
      return stops[stops.length - 1][1];
    }
    function draw(dt) {
      const d = img.data;
      for (let c = 0; c < N; c++) {
        let rgb;
        if (g[c] === WALL) rgb = [30, 41, 59];
        else if (g[c] === RACKE || g[c] === RACKW) rgb = [13, 27, 42];
        else { rgb = color(T[c]); if (g[c] === TILE) rgb = rgb.map((v) => v * 0.8 + 255 * 0.2); }
        d[c * 4] = rgb[0]; d[c * 4 + 1] = rgb[1]; d[c * 4 + 2] = rgb[2]; d[c * 4 + 3] = 255;
      }
      ox.putImageData(img, 0, 0);
      const cw = cv.width / W, ch = cv.height / H;
      cx.imageSmoothingEnabled = true; cx.drawImage(off, 0, 0, cv.width, cv.height);
      cx.strokeStyle = "rgba(255,255,255,.18)"; cx.lineWidth = 1;
      for (let c = 0; c < N; c++) {
        const x = (c % W) * cw, y = Math.floor(c / W) * ch;
        if (g[c] === TILE) { cx.strokeRect(x + 1.5, y + 1.5, cw - 3, ch - 3); }
        else if (g[c] === RET) { cx.fillStyle = "rgba(13,27,42,.55)"; cx.fillRect(x + 2, y + 2, cw - 4, ch - 4); cx.strokeStyle = "rgba(255,255,255,.7)"; cx.beginPath(); for (let k = 3; k < cw - 2; k += 3) { cx.moveTo(x + k, y + 2); cx.lineTo(x + k, y + ch - 2); } cx.stroke(); cx.strokeStyle = "rgba(255,255,255,.18)"; }
      }
      for (const r of racks) {
        const x = (r.c % W) * cw, y = Math.floor(r.c / W) * ch, t = r.inl >= 0 ? T[r.inl] : null;
        cx.fillStyle = "#24364D"; cx.fillRect(x + 1, y + 0.5, cw - 2, ch - 1);
        if (t != null) {
          const front = g[r.c] === RACKE ? x + 2.5 : x + cw - 2.5;
          cx.fillStyle = t > 32 ? "#EF4444" : t > LIMIT ? "#F59E0B" : "#22C55E";
          cx.beginPath(); cx.arc(front, y + ch / 2, Math.min(cw, ch) * 0.22, 0, 7); cx.fill();
        } else { cx.fillStyle = "#64748B"; cx.fillRect(x + cw / 2 - 1, y + 2, 2, ch - 4); }
      }
      cx.fillStyle = "rgba(255,255,255,.75)";
      for (const p of parts) {
        const c = id(Math.floor(p.x), Math.floor(p.y));
        if (p.a-- < 0 || solid(c) || g[c] === RET) { do { p.x = 1 + Math.random() * (W - 2); p.y = 1 + Math.random() * (H - 2); } while (solid(id(Math.floor(p.x), Math.floor(p.y)))); p.a = 40 + Math.random() * 60; continue; }
        p.x += sample(U, p.x, p.y) * dt * 0.6; p.y += sample(V, p.x, p.y) * dt * 0.6;
        cx.fillRect(p.x * cw - 1, p.y * ch - 1, 2, 2);
      }
    }
    function readout() {
      inlets = racks.filter((r) => r.inl >= 0).map((r) => T[r.inl]);
      const hot = inlets.filter((t) => t > LIMIT).length, max = inlets.length ? Math.max(...inlets) : 0;
      const rets = []; for (let c = 0; c < N; c++) if (g[c] === RET) rets.push(T[c]);
      const ret = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : null;
      const it = S.racks * S.kw;
      const verdict = !S.racks ? "Paint some racks to start." :
        !S.tiles ? "No cold tiles: nothing is cooling the hall." :
        !S.rets ? "No return vents: the warm air has nowhere to go back to the cooling units." :
        hot === 0 ? "Every rack is breathing air inside the recommended range." :
        S.sup < 100 ? "The tiles deliver less air than the racks pull, so the racks drink their own exhaust." :
        "Some racks are pulling in hot exhaust that loops round the row ends or over the top: walls (containment) or turning racks to face each other fixes it.";
      host.querySelector(".dc-af-stats").innerHTML =
        "<div><b>" + fmt(it) + " kW</b><span>IT load, " + S.racks + " racks</span></div>" +
        "<div><b>" + fmt(max, 1) + " °C</b><span>hottest rack intake</span></div>" +
        '<div class="' + (hot ? "bad" : "good") + '"><b>' + hot + "</b><span>racks above " + LIMIT + " °C</span></div>" +
        "<div><b>" + (ret == null ? "–" : fmt(ret, 1) + " °C") + "</b><span>air back to the coolers" + (ret == null ? "" : " (warmer is more efficient)") + "</span></div>" +
        '<p class="v">' + verdict + "</p>";
    }
    let raf = 0, frames = 0, visible = true, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tick() {
      raf = 0; if (!visible) return;
      const vmax = solve(12), dt = heat(vmax);
      draw(still ? 0 : dt);
      if (++frames % 15 === 0) readout();
      raf = requestAnimationFrame(tick);
    }
    const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible) start(); }).observe(cv);
    const warm = () => { for (let i = 0; i < 60; i++) solve(10); };
    warm(); start();
    // editing
    host.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { S.tool = b.dataset.t; host.querySelectorAll("[data-t]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
    host.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { g = layout(b.dataset.p); rebuild(); reset(); warm(); readout(); }));
    const outs = () => {
      host.querySelector('[data-o="kw"]').textContent = S.kw + " kW";
      host.querySelector('[data-o="sup"]').textContent = S.sup + "% of what the racks pull";
      host.querySelector('[data-o="st"]').textContent = S.st + " °C";
    };
    host.querySelectorAll("[data-i]").forEach((i) => i.addEventListener("input", () => { S[i.dataset.i] = +i.value; outs(); rebuild(); }));
    outs();
    let down = false, last = -1, moved = false, startCell = -1;
    const cell = (e) => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H); return x > 0 && y > 0 && x < W - 1 && y < H - 1 ? id(x, y) : -1; };
    const paint = (c) => {
      if (c < 0 || c === last) return; last = c;
      const t = { rack: RACKE, tile: TILE, ret: RET, wall: WALL, erase: EMPTY }[S.tool];
      if (S.tool === "rack" && (g[c] === RACKE || g[c] === RACKW)) return;
      g[c] = t; if (t === EMPTY || t === TILE || t === RET) { T[c] = S.st + 6; P[c] = 0; }
      rebuild();
    };
    cv.addEventListener("pointerdown", (e) => { down = true; moved = false; last = -1; startCell = cell(e); cv.setPointerCapture(e.pointerId); if (!(S.tool === "rack" && (g[startCell] === RACKE || g[startCell] === RACKW))) paint(startCell); });
    cv.addEventListener("pointermove", (e) => { if (!down) return; const c = cell(e); if (c !== startCell) moved = true; paint(c); });
    cv.addEventListener("pointerup", (e) => {
      if (down && !moved && S.tool === "rack" && startCell >= 0 && (g[startCell] === RACKE || g[startCell] === RACKW)) { g[startCell] = g[startCell] === RACKE ? RACKW : RACKE; rebuild(); }
      down = false;
    });
    readout();
  }
  function boot() { document.querySelectorAll(".dc-airflow").forEach((h) => { if (!h.dataset.ready) { h.dataset.ready = 1; airflow(h); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
