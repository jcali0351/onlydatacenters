// Keep the builder shortcuts and the original nodes used by the CMS translator.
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
