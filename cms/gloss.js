/* ===================== ONLY DATA CENTERS: GLOSSARY POP-UPS (styles: cms/gloss.css) =====================
   The first mention of each technical term on a page (PUE, HBM, hyperscaler, colocation, interconnection queue...) gets a
   dotted underline; hover, tap or tab to it for the definition from the glossary page (read from glossary.html itself, so
   there is one glossary), with a link to it. Headings, links, buttons, forms and the glossary page are left alone. */
(function () {
  "use strict";
  if (/glossary\.html$/.test(location.pathname)) return;
  const SKIP_TERMS = new Set(["campus", "compute", "data hall", "accelerator", "latency", "cpu", "gigawatt (gw)", "megawatt (mw)", "rack", "redundancy", "precision", "parameters", "training", "server", "backup generator", "bandwidth (memory)", "edge data center"]);
  const SKIP_TAGS = new Set(["A", "BUTTON", "H1", "H2", "H3", "H4", "H5", "H6", "CODE", "PRE", "LABEL", "SELECT", "OPTION", "TEXTAREA", "INPUT", "SCRIPT", "STYLE", "SVG", "CANVAS", "SUMMARY"]);
  const MAX = 24;
  let G = null, pop = null, cur = null;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  function load() {
    return G || (G = fetch(root() + "glossary.html").then((r) => r.text()).then((t) => {
      const d = new DOMParser().parseFromString(t, "text/html"), terms = [];
      d.querySelectorAll("main dt").forEach((dt) => {
        const dd = dt.nextElementSibling; if (!dd || dd.tagName !== "DD") return;
        const full = dt.textContent.trim(); if (SKIP_TERMS.has(full.toLowerCase())) return;
        const m = full.match(/^(.*?)\s*\(([^)]+)\)$/), names = m ? [m[1], m[2]] : [full];
        names.forEach((n) => n.length > 2 && terms.push({ n, full, def: dd.textContent.trim(), caps: /^[A-Z0-9/]+e?$/.test(n) }));
      });
      terms.sort((a, b) => b.n.length - a.n.length);
      return terms;
    }));
  }
  function mark(terms) {
    const main = document.querySelector("main"); if (!main) return;
    const done = new Set([...main.querySelectorAll(".dc-gl")].map((x) => x._gl && x._gl.full.toLowerCase()));
    let count = main.querySelectorAll(".dc-gl").length; if (count >= MAX) return;
    const pat = new RegExp("\\b(" + terms.map((t) => t.n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![\\w-])", "gi");
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, { acceptNode(n) {
      if (!n.nodeValue || n.nodeValue.length < 3) return NodeFilter.FILTER_REJECT;
      for (let p = n.parentElement; p && p !== main; p = p.parentElement) {
        if (SKIP_TAGS.has(p.tagName) || p.classList.contains("dc-gl") || p.closest(".dc-cite, .dc-gl-pop, .leaflet-container, .dc-c3-stage, .ai-chart, .dc-fig, form, .dc-anatomy, .dc-failsim, .dc-flow, [class*='dc-calc-'], .dc-cmp-bar, .dc-airflow, .dc-whatruns, .dc-noise, .dc-cloudwalk, .dc-tvi thead"))return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT; } });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (count >= MAX) break;
      pat.lastIndex = 0; let m, text = node.nodeValue, out = null, last = 0;
      while ((m = pat.exec(text)) && count < MAX) {
        const t = terms.find((x) => x.caps ? x.n === m[1] : x.n.toLowerCase() === m[1].toLowerCase()); if (!t) continue;
        const key = t.full.toLowerCase(); if (done.has(key)) continue;
        done.add(key); count++;
        out = out || document.createDocumentFragment();
        out.appendChild(document.createTextNode(text.slice(last, m.index)));
        const b = document.createElement("button"); b.type = "button"; b.className = "dc-gl"; b.textContent = m[1]; b._gl = t;
        b.setAttribute("aria-label", m[1] + ": show what it means");
        out.appendChild(b); last = m.index + m[1].length;
      }
      if (out) { out.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(out, node); }
    }
  }
  function show(b) {
    if (!pop) { pop = document.createElement("div"); pop.className = "dc-gl-pop"; pop.setAttribute("role", "tooltip"); pop.id = "dc-gl-pop"; document.body.appendChild(pop); }
    const t = b._gl; cur = b;
    pop.innerHTML = "<b>" + esc(t.full) + "</b><p>" + esc(t.def) + '</p><a href="glossary.html">The whole glossary →</a>';
    pop.hidden = false; b.setAttribute("aria-describedby", "dc-gl-pop");
    const r = b.getBoundingClientRect(), w = Math.min(320, innerWidth - 24);
    pop.style.width = w + "px"; pop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + scrollX + "px";
    const below = r.bottom + 10 + pop.offsetHeight < innerHeight;
    pop.style.top = (below ? r.bottom + 10 : r.top - pop.offsetHeight - 10) + scrollY + "px";
  }
  function hide() { if (pop) pop.hidden = true; if (cur) cur.removeAttribute("aria-describedby"); cur = null; }
  document.addEventListener("mouseover", (e) => { const b = e.target.closest(".dc-gl"); if (b) show(b); else if (cur && !e.target.closest(".dc-gl-pop")) hide(); });
  document.addEventListener("focusin", (e) => { const b = e.target.closest(".dc-gl"); if (b) show(b); });
  document.addEventListener("click", (e) => { const b = e.target.closest(".dc-gl"); if (b) { cur === b && pop && !pop.hidden ? hide() : show(b); } else if (!e.target.closest(".dc-gl-pop")) hide(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
  let timer = null;
  const run = () => { clearTimeout(timer); timer = setTimeout(() => load().then(mark).catch(() => {}), 600); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  ["dc:record", "dc:place"].forEach((ev) => document.addEventListener(ev, run));
  window.addEventListener("load", run);
})();
