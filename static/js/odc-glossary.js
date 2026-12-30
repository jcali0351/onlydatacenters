/* GLOSSARY-001: static authored SVGs only. No remote requests or user-input HTML. */
(function () {
  "use strict";
  const root = document.querySelector(".odc-glossary");
  if (!root || root.dataset.glossaryReady) return;
  root.dataset.glossaryReady = "true";
  const cards = Array.from(root.querySelectorAll(".odc-glossary-card"));
  const query = root.querySelector("#odc-glossary-query");
  const clear = root.querySelector("#odc-glossary-clear");
  const status = root.querySelector("#odc-glossary-status");
  const motion = root.querySelector("#odc-glossary-motion");
  const empty = root.querySelector(".odc-glossary-empty");
  const controls = root.querySelector(".odc-glossary-controls");
  const filters = Array.from(root.querySelectorAll(".odc-glossary-filter"));
  const art = window.ODCGlossaryArt || {};
  const figures = cards.map(card => ({
    card, figure: card.querySelector(".odc-glossary-figure"),
    term: card.dataset.term,
    label: card.querySelector("dt"),
    definition: card.querySelector(".odc-glossary-definition")
  }));
  let topic = "all";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false;
  const visible = new Set();
  let nearObserver, viewObserver;
  function render(item) {
    if (!item.figure || item.figure.dataset.rendered) return;
    if (!Object.prototype.hasOwnProperty.call(art, item.term) || typeof art[item.term] !== "string") return;
    // The entire dictionary is immutable first-party static SVG artwork. No user data is interpolated.
    item.figure.innerHTML = art[item.term];
    item.figure.dataset.rendered = "true";
    nearObserver?.unobserve(item.figure);
  }
  function siteMotionOff() {
    return window.odcMotion?.matches === true || document.documentElement.dataset.motion === "off";
  }
  function motionAllowed() {
    return !paused && !reduced.matches && !siteMotionOff() && !document.hidden && !!viewObserver;
  }
  function setMotion() {
    const enabled = motionAllowed();
    figures.forEach(({figure, card}) => {
      if (!figure) return;
      figure.classList.toggle("is-active", enabled && !card.hidden && visible.has(figure));
    });
    motion.setAttribute("aria-pressed", String(paused || reduced.matches || siteMotionOff()));
    motion.disabled = reduced.matches || siteMotionOff() || !viewObserver;
    motion.textContent = reduced.matches ? "Reduced motion on" :
      siteMotionOff() ? "Site motion off" :
      !viewObserver ? "Static diagrams" : paused ? "Resume diagrams" : "Pause diagrams";
  }
  // Viewport gating: static diagrams initially, animate only actual visible figures.
  if ("IntersectionObserver" in window) {
    const byFigure = new Map(figures.map(item => [item.figure, item]));
    nearObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) render(byFigure.get(entry.target));
      });
    }, {rootMargin:"280px 0px"});
    viewObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.15) {
          render(byFigure.get(entry.target));
          visible.add(entry.target);
        } else visible.delete(entry.target);
      });
      setMotion();
    }, {threshold:[0, .15]});
    figures.forEach(({figure}) => {if (figure) {nearObserver.observe(figure);viewObserver.observe(figure);}});
  } else figures.forEach(render);
  // A bounded scroll/resize reconciliation covers skipped observer notifications
  // after fast scrolling, anchor jumps, and filtering. Only 48 rectangles are read.
  let scanTimer = 0;
  function scheduleScan() {
    if (scanTimer || !viewObserver) return;
    scanTimer = setTimeout(() => {
      scanTimer = 0;
      const viewport = document.documentElement.clientHeight;
      const measured = figures.map(item => ({
        item, box: item.card.hidden ? null : item.figure.getBoundingClientRect()
      }));
      measured.forEach(({item, box}) => {
        if (box && box.height > 0 && box.bottom >= -280 && box.top <= viewport + 280) render(item);
        if (box && box.height > 0 && Math.max(0, Math.min(box.bottom, viewport) - Math.max(box.top, 0)) / box.height >= .15) {
          visible.add(item.figure);
        } else visible.delete(item.figure);
      });
      setMotion();
    }, 50);
  }
  window.addEventListener("scroll",scheduleScan,{passive:true});
  window.addEventListener("resize",scheduleScan,{passive:true});
  function update() {
    const normalized = query.value.trim().toLocaleLowerCase().replace(/\s+/g," ");
    const words = normalized.split(" ").filter(Boolean);
    let count = 0;
    figures.forEach(item => {
      const text = (item.term + " " + item.label.textContent + " " + item.definition.textContent).toLocaleLowerCase();
      const show = (topic === "all" || item.card.dataset.topic === topic) &&
        words.every(word => text.includes(word));
      item.card.hidden = !show;
      if (!show) visible.delete(item.figure);
      if (show) count++;
    });
    filters.forEach(button => button.setAttribute("aria-pressed",String(button.dataset.topic === topic)));
    status.textContent = count === cards.length ? count + " terms" :
      count + (count === 1 ? " term" : " terms") + " of " + cards.length;
    empty.hidden = count !== 0;
    setMotion();
    scheduleScan();
  }
  query.addEventListener("input",update);
  clear.addEventListener("click",() => {query.value="";topic="all";update();query.focus();});
  filters.forEach(button => button.addEventListener("click",() => {topic=button.dataset.topic;update();}));
  motion.addEventListener("click",() => {paused=!paused;setMotion();});
  reduced.addEventListener?.("change",setMotion);
  document.addEventListener("odc:motion",setMotion);
  document.addEventListener("visibilitychange",setMotion);
  root.querySelectorAll(".ai-gloss-nav a[href^='#g-']").forEach(link => link.addEventListener("click",() => {
    // Preserve original anchor navigation; clear filtering so the target cannot be hidden.
    if (query.value || topic !== "all") {query.value="";topic="all";update();}
  }));
  controls.hidden = false;
  update();
})();
