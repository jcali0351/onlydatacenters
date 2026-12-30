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
    // The CMS reconstructs the drawer on load. Restore the board after that pass.
    if (!menu.querySelector('a[href="/jobs/"]')) {
      const careers = document.createElement('a');
      careers.href = '/jobs/';
      careers.textContent = 'Careers';
      if (location.pathname === '/jobs/') careers.setAttribute('aria-current','page');
      menu.prepend(careers);
    }
    if (!menu.querySelector('a[href="/forum"]')) {
      const forum = document.createElement("a");
      forum.href = "/forum";
      forum.textContent = "Forum";
      const careers = menu.querySelector('a[href="/jobs/"]');
      (careers.closest(".dd") || careers).after(forum);
    }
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
    extra.append(...[...bar.querySelectorAll('.mx-links a:not(.mx-build):not([href="/forum"])')].map(a=>a.cloneNode(true)));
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
// The homepage intro in other languages (intro.i18n.json). Each paragraph is one text with numbered places for its links and
// bold words, so a translation can put them in its own order. mxIntro(texts) shows a translation, mxIntro(null) the English.
window.mxIntro = texts => {
  // a glossary button cuts its text in two, and the pieces are in no dictionary: make them plain words again
  if (texts) for (const b of document.querySelectorAll(".mx-intro .dc-gl,.mx-why .dc-gl")) {
    const box = b.parentNode;
    b.replaceWith(b.textContent);
    box.normalize();
  }
  document.querySelectorAll(".mx-intro .dc-hero-what > p").forEach((p,i) => {
    if (!p.mxEnglish) {
      if (!texts) return;
      p.mxEnglish = [...p.childNodes].map(n => [n,n.textContent]);
    }
    const english = p.mxEnglish, own = english.filter(([n]) => n.nodeType === 1);
    // __en and __set tell the translator (cms/i18n.js) that this text is done
    const text = t => { const n = document.createTextNode(t); n.__en = n.__set = t; return n; };
    if (texts?.[i]) {
      p.replaceChildren(...[...texts[i].matchAll(/<(\d+)>(.*?)<\/\1>|[^<]+/g)].map(m => {
        if (!m[1]) return text(m[0]);
        const piece = own[m[1] - 1][0];
        piece.replaceChildren(text(m[2]));
        return piece;
      }));
    } else {
      own.forEach(([n,t]) => { n.textContent = t; });
      p.replaceChildren(...english.map(([n]) => n));
    }
  });
};
