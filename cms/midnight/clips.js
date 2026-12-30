// The looping clips on the homepage (under the headline numbers and on the four cards): loaded when the visitor gets near
// them, played only while on screen. Each group has a pause button; either one pauses them all.
(() => {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  const motion = window.odcMotion || matchMedia("(prefers-reduced-motion: reduce)");
  const clips = [], buttons = [], near = new Set(), seen = new Set();
  let preference = null, ready = document.readyState === "complete";
  const wantsMotion = () => !motion.matches && (preference ?? !navigator.connection?.saveData);

  // The drawings sit below the opening film. On a phone they enter the viewport one at a time.
  const scenes = [...document.querySelectorAll(".mx-overview .mx-scene")];
  const replay = document.querySelector(".mx-who-replay");
  const arrivals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < .25 || !wantsMotion()) continue;
      entry.target.classList.add("is-drawing");
      arrivals.unobserve(entry.target);
    }
  }, { threshold: .25 });
  function drawOnEntry() {
    arrivals.disconnect();
    scenes.forEach(scene => scene.classList.remove("is-drawing"));
    // A fresh observer notification replays visible drawings and defers the rest until scrolled to.
    if (wantsMotion()) scenes.forEach(scene => arrivals.observe(scene));
  }
  replay?.addEventListener("click", drawOnEntry);
  let drawing;

  function sync() {
    const wants = wantsMotion();
    if (replay && drawing !== wants) {
      drawing = wants;
      replay.hidden = !wants;
      drawOnEntry();
    }
    const label = (wants ? "Pause" : "Play") + " the animations";
    buttons.forEach((b) => { b.classList.toggle("running", wants); b.setAttribute("aria-label", label); b.disabled = motion.matches; b.title = motion.matches ? "Motion is off" : label; });
    clips.forEach((clip) => {
      if (wants && ready && near.has(clip) && !clip.src) { clip.muted = true; clip.src = clip.dataset.src; }
      if (wants && clip.src && seen.has(clip) && !document.hidden) clip.play().catch(() => {});
      else if (!clip.paused) clip.pause();
    });
  }
  const watch = (set, options) => new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) set.add(e.target); else set.delete(e.target); });
    sync();
  }, options);
  const nearing = watch(near, { rootMargin: "500px 0px" }), showing = watch(seen, { threshold: .2 });

  function add(root, place) {
    if (!document.createElement("video").canPlayType("video/mp4")) return;
    const found = [...root.querySelectorAll("video[data-src]")];
    if (!found.length || !place) return;
    found.forEach((clip) => {
      clip.addEventListener("playing", () => clip.classList.add("on"), { once: true });
      clips.push(clip); nearing.observe(clip); showing.observe(clip);
    });
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mx-clips-toggle";
    b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.2v11.6L13.5 8z"/><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>';
    b.addEventListener("click", () => { preference = !wantsMotion(); sync(); });
    buttons.push(b); place.append(b); sync();
  }

  // The numbers are written by the page's data script: when they arrive, each one gets its picture.
  const stats = document.querySelector("main > .hero + .band .dc-stats"), pictures = document.getElementById("mx-numbers");
  function numbers() {
    const cells = [...stats.children];
    if (!pictures || cells.length !== pictures.content.children.length || stats.classList.contains("mx-numbers")) return false;
    cells.forEach((cell, i) => {
      cell.style.setProperty("--i", i);
      cell.append(document.importNode(pictures.content.children[i], true));
    });
    stats.classList.add("mx-numbers");
    add(stats, stats.parentElement);
    return true;
  }
  if (stats && !numbers()) new MutationObserver((_, mo) => { if (numbers()) mo.disconnect(); }).observe(stats, { childList: true });

  const cards = document.querySelector(".mx-cards");
  if (cards) add(cards, document.querySelector(".mx-cards-head"));

  sync();
  motion.addEventListener?.("change", sync);
  navigator.connection?.addEventListener?.("change", () => {
    if (navigator.connection.saveData && preference !== false) preference = null;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  if (!ready) addEventListener("load", () => { ready = true; sync(); }, { once: true });
})();
