// Text in motion (styles: cms/midnight/motion.css). Everything below the fold waits, unseen, and comes in once as the visitor
// reaches it. Text the page's scripts add later comes in the same way, once; what changes under the visitor's hands does not.
(() => {
  "use strict";
  const main = document.querySelector("main");
  if (!main || window.top !== window.self || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const SKIP = "script,style,template,canvas,video,svg,iframe,input,select,textarea,dialog,[hidden],[contenteditable=true],[data-no-motion],.hero,.dc-tk-run,.dc-stats:empty,.mx-numbers,.dc-asof,.mx-clips-toggle,.leaflet-container,.dc-campus3d,.dc-globe,.cc-mapbox,.dc-mapbox,.maplibregl-map";
  const TEXT = "p,li,dl>div,dt,dd,blockquote,figure,figcaption,summary,table,form,pre,details";
  const OPEN = ".mx-intro .lead";                                 // two columns in one paragraph: each comes in by itself
  const LIMIT = 420, kinds = new WeakMap(), units = new WeakMap(), when = new WeakMap();
  let count = 0, hands = -1e6;

  const words = (e) => { for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) return true; return false; };
  function card(e) {
    if (!/^(DIV|ARTICLE|A|ASIDE|SECTION|BUTTON|FIELDSET|NAV|SPAN)$/.test(e.tagName)) return false;
    const s = getComputedStyle(e);
    if (parseFloat(s.borderTopWidth) + parseFloat(s.borderInlineStartWidth) === 0 && s.backgroundImage === "none" && /, 0\)$|^transparent$/.test(s.backgroundColor)) return false;
    return e.offsetHeight < innerHeight * .9 && e.offsetWidth > 0;
  }
  function visit(e, list) {
    if (count + list.length >= LIMIT || e.matches(SKIP) || kinds.has(e)) return;
    if (e.matches("h1,h2,h3,h4")) list.push([e, "wipe"]);
    else if (!e.matches(OPEN) && (e.matches(TEXT) || words(e) || card(e))) list.push([e, "rise"]);
    else for (const c of e.children) visit(c, list);
  }
  function play(e, kind, delay) {
    const cls = "mx-" + kind;
    const done = (ev) => {
      if (ev.target !== e) return;
      e.classList.remove(cls); e.style.removeProperty("--mx-d"); if (!e.getAttribute("style")) e.removeAttribute("style"); if (!e.className) e.removeAttribute("class");
      e.removeEventListener("animationend", done); e.removeEventListener("animationcancel", done);
    };
    e.addEventListener("animationend", done); e.addEventListener("animationcancel", done);
    e.style.setProperty("--mx-d", delay + "ms");
    e.classList.remove("mx-wait"); e.classList.add(cls);
  }
  const order = (a, b) => a.r.top - b.r.top || a.r.left - b.r.left;
  const watch = (margin) => {
    const io = new IntersectionObserver((entries) => {
      const now = [];
      entries.forEach((x) => {
        const past = x.boundingClientRect.bottom < 0;
        if (!x.isIntersecting && !past) return;
        io.unobserve(x.target);
        if (past) x.target.classList.remove("mx-wait");           // jumped over: just there
        else now.push({ e: x.target, r: x.boundingClientRect });
      });
      now.sort(order).forEach((x, i) => play(x.e, kinds.get(x.e), Math.min(i, 9) * 70));
    }, { rootMargin: margin });
    return io;
  };
  const body = watch("0px 0px -7% 0px"), foot = watch("0px");
  function start(roots, fresh, io) {
    const list = [];
    roots.forEach((r) => visit(r, list));
    const boxes = list.map(([e]) => e.getBoundingClientRect()), now = [];
    list.forEach(([e, kind], i) => {
      const r = boxes[i];
      units.set(e, e.textContent.length);
      if (!r.width && !r.height) return;                          // in a closed tab: leave it alone
      kinds.set(e, kind); count++;
      if (r.top > innerHeight * .93) { e.classList.add("mx-wait"); io.observe(e); }
      else if (fresh && r.bottom > 0 && !e.getAnimations().length) now.push({ e, r, kind });
    });
    now.sort(order).forEach((x, i) => play(x.e, x.kind, Math.min(i, 9) * 70));
  }
  // what is already on screen stays put: it is only animated if the page has not been painted yet
  start([...main.children], !performance.getEntriesByName("first-contentful-paint").length, body);
  const footer = document.querySelector("footer.bottom");
  if (footer) start([...footer.children], false, foot);

  ["input", "change", "click", "submit"].forEach((t) => addEventListener(t, () => { hands = performance.now(); }, true));
  new MutationObserver((changes) => {
    const now = performance.now(), roots = [];
    for (const { target: t, addedNodes } of changes) {
      const added = [...addedNodes].filter((n) => n.nodeType === 1);
      if (!added.length) continue;
      const much = added.reduce((n, x) => n + x.textContent.length, 0) > 60, before = when.get(t);
      if (before !== undefined && now - before > 400) continue;   // drawn again: no second entrance
      if (much && before === undefined) when.set(t, now);
      if (now - hands < 1500 || words(t)) continue;
      let up = t, inside = false;                                 // inside something that has already come in
      while (up && up !== main) { if (units.has(up) && !(up === t && units.get(up) < 60 && much)) { inside = true; break; } up = up.parentElement; }
      if (!inside) added.forEach((n) => { if (n.isConnected && !n.closest(SKIP)) roots.push(n); });
    }
    if (roots.length) start(roots, true, body);
  }).observe(main, { childList: true, subtree: true });
})();
