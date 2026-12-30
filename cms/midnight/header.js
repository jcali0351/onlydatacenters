// The CMS handles menu state, search and translation. Keep its controls and listeners.
(() => {
  function bind() {
    const guide = document.getElementById("quick-start");
    if (guide) {
      function reveal() {
        if (location.hash === "#quick-start") guide.open = true;
      }
      reveal();
      window.addEventListener("hashchange",reveal);
      document.querySelectorAll('[href="campus-3d.html#quick-start"]').forEach(a=>a.addEventListener("click",()=>{ guide.open = true; }));
    }
    const bar = document.querySelector(".top-in:has(.mx-links)");
    if (!bar) return;
    const menu = bar.querySelector("#menu"), toggle = bar.querySelector(".menu-btn");
    if (!menu || !toggle) return;
    const close = () => {
      menu.classList.remove("open");
      toggle.setAttribute("aria-expanded","false");
    };
    // The word beside the glass in the open menu: real text, so it is translated like the rest.
    const find = bar.querySelector(".dc-qsearch-btn");
    if (find) find.insertAdjacentHTML("beforeend",'<span class="mx-find">Search</span>');
    // Keep the tab order identical to the open drawer's visual order.
    for (const box of bar.querySelectorAll(".dc-qsearch,.dc-lang")) bar.insertBefore(box, menu);
    const extra = document.createElement("div");
    extra.className = "mx-mobile-links";
    extra.append(...[...bar.querySelectorAll(".mx-links a:not(.mx-build)")].map(a=>a.cloneNode(true)));
    menu.prepend(extra);
    document.addEventListener("click", e => {
      if (!bar.contains(e.target) || e.target.closest(".mx-links a,#menu a")) close();
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && menu.classList.contains("open") && !e.target.closest(".dd.open")) {
        close(); toggle.focus();
      }
    });
    document.addEventListener("focusin",e=>{ if(!bar.contains(e.target)) close(); });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",bind);
  else bind();
})();
