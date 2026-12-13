/* ===================== ONLY DATA CENTERS: THE BRAND (styles: cms/brand.css) =====================
   The CMS writes the header logo as its 320 px copy. Swap in the sharp one from the template (brand/logo.svg: an 800 px
   image inside an SVG, since the template only holds text files), but only once it has loaded, so a miss never leaves a
   broken image. */
(function () {
  "use strict";
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  function boot() {
    const img = document.querySelector(".top .brand img");
    if (!img) return;
    img.alt = "Only Data Centers";
    const sharp = new Image();
    sharp.onload = () => { img.removeAttribute("srcset"); img.src = sharp.src; };
    sharp.src = root() + "brand/logo.svg";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
