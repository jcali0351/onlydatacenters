(() => {
  "use strict";
  const hero = document.querySelector("main > .hero");
  const top = document.querySelector("header.top");
  if (!hero) return;
  const movie = hero.querySelector(".mx-film video");
  const controls = hero.querySelector(".mx-tour");
  const toggle = controls.querySelector(".mx-play");
  const scenes = [...controls.querySelectorAll(".mx-track button")];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = matchMedia("(max-aspect-ratio: 4/5)");
  const note = controls.querySelector(".mx-note");
  // The CMS can expand the intro into a full guide. Keep the original nodes,
  // including their translation state, and give that guide room below the film.
  function arrangeCopy() {
    const lead = hero.querySelector(".hero-text .lead");
    if (!lead || lead.isContentEditable || lead.textContent.length < 390) return;
    const intro = document.createElement("section");
    intro.className = "mx-intro";
    const stats = hero.nextElementSibling;
    (stats?.querySelector(".dc-stats") ? stats : hero).after(intro);
    intro.append(lead);
  }
  if (document.readyState === "complete") arrangeCopy();
  else window.addEventListener("load",arrangeCopy,{once:true});
  let current = -1, inside = false, frame = 0, pending = null;
  let wantsPlay = !motion.matches && !navigator.connection?.saveData;
  function resize() {
    hero.style.setProperty("--mx-header", (top?.getBoundingClientRect().height || 0) + "px");
  }
  resize();
  if (top && window.ResizeObserver) new ResizeObserver(resize).observe(top);
  if (!movie.canPlayType("video/mp4")) return;
  movie.muted = true;
  controls.hidden = false;
  function update() {
    const t = pending ?? movie.currentTime;
    const n = Math.min(Math.floor(t / 8), 2);
    if (n !== current) {
      scenes.forEach((item,i) => {
        if (i === n) item.setAttribute("aria-current","step");
        else item.removeAttribute("aria-current");
      });
      note.textContent = scenes[n].dataset.note;
      if (!motion.matches && current >= 0) note.animate?.([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 600, easing: "cubic-bezier(.22,.7,.2,1)" });
      current = n;
    }
    scenes[n].style.setProperty("--mx-time", ((t - n * 8) / 8).toFixed(4));
  }
  function tick() {
    update();
    frame = movie.paused ? 0 : requestAnimationFrame(tick);
  }
  function state() {
    const playing = !movie.paused;
    toggle.classList.toggle("running",playing);
    const label = (playing ? "Pause" : "Play") + " data center tour";
    toggle.setAttribute("aria-label",label);
    toggle.title = label;
    cancelAnimationFrame(frame);
    tick();
  }
  function source() {
    if (movie.hasAttribute("src")) return;
    movie.src = portrait.matches ? "brand/hall-tall.mp4" : "brand/hall-wide.mp4";
  }
  function sync() {
    if (!inside || document.hidden || !wantsPlay) {
      movie.pause();
      return;
    }
    source();
    movie.play().catch(err => {
      if (err.name === "AbortError") return;
      wantsPlay = false;
      state();
    });
  }
  function seek() {
    if (movie.readyState < 1 || pending == null) return;
    movie.currentTime = pending;
    pending = null;
  }
  scenes.forEach((item,i) => {
    item.addEventListener("click",() => {
      pending = 8 * i + .55;
      source();
      seek();
      update();
    });
  });
  toggle.addEventListener("click",() => {
    wantsPlay = movie.paused;
    sync();
  });
  movie.addEventListener("loadedmetadata",seek);
  movie.addEventListener("loadeddata",() => movie.classList.add("visible"));
  movie.addEventListener("seeked",update);
  movie.addEventListener("play",state);
  movie.addEventListener("pause",state);
  movie.addEventListener("error",() => {
    controls.hidden = true;
    movie.classList.remove("visible");
    cancelAnimationFrame(frame);
  });
  motion.addEventListener?.("change",e => {
    if (e.matches) { wantsPlay = false; sync(); }
  });
  document.addEventListener("visibilitychange",sync);
  state();
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inside = entry.isIntersecting;
      sync();
    }).observe(hero);
  } else { inside = true; sync(); }
})();
