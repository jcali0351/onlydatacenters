// The homepage cards' clips: loaded when the visitor gets near them, played only while on screen, one button pauses all four.
(() => {
  "use strict";
  const grid = document.querySelector(".mx-cards");
  if (!grid || !("IntersectionObserver" in window)) return;
  const clips = [...grid.querySelectorAll(".mx-clip video")];
  if (!clips.length || !clips[0].canPlayType("video/mp4")) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let wants = !motion.matches && !navigator.connection?.saveData;
  const near = new Set(), seen = new Set();
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mx-cards-toggle";
  button.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.2v11.6L13.5 8z"/><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>';
  grid.parentElement.querySelector(".mx-cards-head").append(button);
  function sync() {
    button.classList.toggle("running", wants);
    const label = (wants ? "Pause" : "Play") + " the card animations";
    button.setAttribute("aria-label", label);
    button.title = label;
    clips.forEach((clip) => {
      if (wants && near.has(clip) && !clip.src) { clip.muted = true; clip.src = clip.dataset.src; }
      if (wants && seen.has(clip) && !document.hidden) clip.play().catch(() => {});
      else if (!clip.paused) clip.pause();
    });
  }
  const watch = (set, options) => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) set.add(e.target); else set.delete(e.target); });
      sync();
    }, options);
    clips.forEach((clip) => io.observe(clip));
  };
  clips.forEach((clip) => clip.addEventListener("playing", () => clip.classList.add("on"), { once: true }));
  button.addEventListener("click", () => { wants = !wants; sync(); });
  motion.addEventListener?.("change", (e) => { if (e.matches) { wants = false; sync(); } });
  document.addEventListener("visibilitychange", sync);
  watch(near, { rootMargin: "500px 0px" });
  watch(seen, { threshold: .2 });
  sync();
})();
