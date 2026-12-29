/* ===================== ONLY DATA CENTERS: LANGUAGES (styles: cms/i18n.css) =====================
   A language menu in the header, and the page translated in place from our own dictionaries (dc/i18n/<code>.json,
   made by tools/build_i18n.py from i18n/<code>.json). No third party sees the page.
   How: every text node, placeholder, aria-label and title is looked up as it stands in English (spaces collapsed); if that
   fails, with each number replaced by # (so "3,637 shown" finds "# shown" and the numbers go back in order). The widgets
   draw after the page loads, so a MutationObserver translates what they add. Headlines, site and company names are not
   in the dictionaries, so they stay as published. A page that is still mostly English says so in a line at the top.
   Choice: ?lang=xx, then the one saved in this browser; a visitor whose browser asks for one of ours is offered it once. */
(function () {
  "use strict";
  const LANGS = [["en", "English"], ["es", "Español"], ["zh", "中文"], ["hi", "हिन्दी"], ["ar", "العربية"], ["pt", "Português"], ["fr", "Français"], ["ru", "Русский"],
    ["ja", "日本語"], ["de", "Deutsch"], ["ko", "한국어"], ["id", "Bahasa Indonesia"], ["it", "Italiano"], ["nl", "Nederlands"], ["sv", "Svenska"]];
  const NAMES = Object.fromEntries(LANGS);
  const RTL = { ar: 1 };
  const SKIP = "script,style,noscript,textarea,code,pre,.notranslate,[translate=no],.dc-newslist,.dc-tk-run,.cc-newslist,.leaflet-tile-pane,.dc-i18n";
  const store = { get() { try { return localStorage.getItem("dc-lang"); } catch (e) { return null; } }, set(v) { try { localStorage.setItem("dc-lang", v); } catch (e) {} } };
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const NUM = /\d[\d,.]*\d|\d/g;

  let lang = "en", D = null;
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (fromUrl && NAMES[fromUrl]) { lang = fromUrl; store.set(lang); } else if (NAMES[store.get()]) lang = store.get();

  function look(src) {
    const k = norm(src);
    if (!k || !/\p{L}/u.test(k)) return null;
    let v = D[k];
    if (v == null && /\d/.test(k)) {
      const nums = k.match(NUM), pk = k.replace(NUM, "#");
      const pv = D[pk];
      if (pv != null) { let i = 0; v = pv.replace(/#/g, () => (i < nums.length ? nums[i++] : "#")); }
    }
    // "Photo: Jane Doe ·": a known label before a colon, then a name that stays as it is
    if (v == null) { const m = k.match(/^([^:]{2,30}:) (.+)$/); if (m && D[m[1]] != null) v = D[m[1]] + " " + m[2]; }
    if (v == null) return null;
    const lead = src.match(/^\s*/)[0], trail = src.match(/\s*$/)[0];
    return lead + v + trail;
  }
  // a text node keeps its English in __en; what we wrote is __set, so our own writes don't count as new text
  function doText(n) {
    const pe = n.parentElement; if (!pe || pe.closest(SKIP)) return;
    const len = n.nodeValue.trim().length > 3 ? n.nodeValue.length : 0;
    if (n.__set !== undefined && n.nodeValue === n.__set) { if (pe.tagName !== "OPTION") { stats.all += len; stats.done += len; } return; }
    if (n.__set === undefined || n.nodeValue !== n.__set) n.__en = n.nodeValue;
    if (lang === "en") return;
    // country names: the browser knows them in every language (the country menus carry the two-letter code as value)
    if (pe.tagName === "OPTION" && /^[A-Z]{2}$/.test(pe.value) && pe.parentElement && pe.parentElement.name === "cc") {
      const nm = region(pe.value); if (nm) { n.__set = nm; n.nodeValue = nm; } return;
    }
    if (pe.tagName === "OPTION") { const t = look(n.__en); if (t != null) { n.__set = t; n.nodeValue = t; } return; }   // menus of names don't count towards the notice
    const t = look(n.__en); stats.all += n.__en.length > 3 ? n.__en.length : 0;
    if (t != null) { stats.done += n.__en.length > 3 ? n.__en.length : 0; n.__set = t; n.nodeValue = t; } else n.__set = undefined;
  }
  const ATTRS = ["placeholder", "aria-label", "title"];
  function doAttrs(el) {
    if (el.closest(SKIP)) return;
    ATTRS.forEach((a) => {
      if (!el.hasAttribute(a)) return;
      const cur = el.getAttribute(a), key = "__en_" + a, setk = "__set_" + a;
      if (el[setk] !== cur) el[key] = cur;
      if (lang === "en") return;
      const t = look(el[key]); if (t != null) { el[setk] = t; el.setAttribute(a, t); }
    });
  }
  let stats = { all: 0, done: 0 };
  let DN = null, DNl = "";
  function region(cc) { try { if (DNl !== lang) { DN = new Intl.DisplayNames([lang], { type: "region" }); DNl = lang; } return DN.of(cc); } catch (e) { return null; } }
  function walk(rootEl) {
    if (rootEl.nodeType === 3) return doText(rootEl);
    if (rootEl.nodeType !== 1) return;
    if (rootEl.closest && rootEl.closest(SKIP)) return;
    const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (x) => x.nodeType === 1 && x.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n = rootEl; do { if (n.nodeType === 3) doText(n); else doAttrs(n); } while ((n = w.nextNode()));
  }
  function restore() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) {
      if (n.nodeType === 3) { if (n.__en !== undefined && n.__set !== undefined && n.nodeValue === n.__set) { n.nodeValue = n.__en; } n.__set = undefined; }
      else ATTRS.forEach((a) => { if (n["__en_" + a] !== undefined && n.getAttribute(a) === n["__set_" + a]) n.setAttribute(a, n["__en_" + a]); n["__set_" + a] = undefined; });
    }
    if (document.__enTitle) document.title = document.__enTitle;
  }

  // ---------------------------------------------------------------- the observer
  let queue = new Set(), raf = 0, mo = null;
  function flush() { raf = 0; const q = queue; queue = new Set(); q.forEach((n) => n.isConnected && walk(n)); }
  function watch() {
    if (mo) return;
    mo = new MutationObserver((ms) => {
      if (lang === "en") return;
      ms.forEach((m) => { if (m.type === "characterData") queue.add(m.target); else if (m.type === "attributes") queue.add(m.target); else m.addedNodes.forEach((x) => queue.add(x)); });
      if (!raf) raf = requestAnimationFrame(flush);
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  // ---------------------------------------------------------------- applying a language
  const cache = {};
  const dict = (l) => cache[l] || (cache[l] = fetch(root() + "dc/i18n/" + l + ".json").then((r) => { if (!r.ok) throw new Error("i18n " + l + " " + r.status); return r.json(); }));
  function apply(l) {
    const html = document.documentElement;
    if (l === "en") { lang = "en"; restore(); html.lang = "en"; html.dir = "ltr"; note(false); label(); return Promise.resolve(); }
    document.body.classList.add("dc-i18n-busy");
    return dict(l).then((J) => {
      if (lang !== "en" && lang !== l) restore();
      lang = l; D = J.t || {};
      html.lang = l; html.dir = RTL[l] ? "rtl" : "ltr";
      if (!document.__enTitle) document.__enTitle = document.title;
      const tt = look(document.__enTitle); document.title = tt || document.__enTitle;
      stats = { all: 0, done: 0 }; walk(document.body);
      const main = document.querySelector("main"); let mstats = { all: 0, done: 0 };
      if (main) { const s0 = stats; stats = { all: 0, done: 0 }; walk(main); mstats = stats; stats = s0; }
      note(mstats.all > 400 && mstats.done / mstats.all < 0.45);
      watch(); label();
    }).catch((e) => { console.warn(e); lang = "en"; label(); }).then(() => document.body.classList.remove("dc-i18n-busy"));
  }
  function note(show) {
    let n = document.querySelector(".dc-i18n-note");
    if (!show) { if (n) n.remove(); return; }
    if (n) return;
    const main = document.querySelector("main"); if (!main) return;
    n = document.createElement("p"); n.className = "dc-i18n-note dc-i18n";
    n.textContent = (D["Parts of this page are still in English."] || "Parts of this page are still in English.");
    main.insertBefore(n, main.firstChild);
  }

  // ---------------------------------------------------------------- the menu
  let btn = null, list = null;
  function label() { if (btn) { btn.querySelector("b").textContent = lang.toUpperCase(); btn.setAttribute("aria-label", "Language: " + NAMES[lang]); } if (list) list.querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", b.dataset.l === lang ? "true" : "false")); }
  function menu() {
    const host = document.querySelector("header .top-in") || document.querySelector("header");
    const box = document.createElement("div"); box.className = "dc-i18n dc-lang";
    box.innerHTML = '<button type="button" class="dc-lang-btn" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M2.5 12h19M12 2.5c2.8 2.9 4.2 6 4.2 9.5S14.8 18.6 12 21.5M12 2.5C9.2 5.4 7.8 8.5 7.8 12s1.4 6.6 4.2 9.5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg><b>EN</b></button>' +
      '<div class="dc-lang-list" role="menu" hidden>' + LANGS.map(([c, n]) => '<button type="button" role="menuitemradio" lang="' + c + '" data-l="' + c + '">' + n + "</button>").join("") + "</div>";
    if (host) host.appendChild(box); else { box.classList.add("dc-lang-float"); document.body.appendChild(box); }
    btn = box.querySelector(".dc-lang-btn"); list = box.querySelector(".dc-lang-list");
    const open = (v) => {
      if (v) {
        const m = document.getElementById("menu"), mb = document.querySelector(".menu-btn");
        if (m && m.classList.contains("open")) { m.classList.remove("open"); if (mb) mb.setAttribute("aria-expanded", "false"); }
        document.dispatchEvent(new CustomEvent("dc:popover", { detail: "lang" }));
      }
      list.hidden = !v; btn.setAttribute("aria-expanded", v ? "true" : "false");
    };
    btn.addEventListener("click", (e) => { e.stopPropagation(); open(list.hidden); if (!list.hidden) (list.querySelector('[aria-current="true"]') || list.firstChild).focus(); });
    list.addEventListener("click", (e) => { const b = e.target.closest("button[data-l]"); if (!b) return; open(false); store.set(b.dataset.l); apply(b.dataset.l); links(); });
    list.addEventListener("keydown", (e) => {
      const bs = [...list.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); bs[(i + 1) % bs.length].focus(); } else if (e.key === "ArrowUp") { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
      else if (e.key === "Escape") { open(false); btn.focus(); }
    });
    document.addEventListener("click", (e) => { if (!box.contains(e.target)) open(false); });
    document.addEventListener("dc:popover", (e) => { if (e.detail !== "lang") open(false); });
    label();
  }
  // ?lang= on links within the site, so a shared link opens in the language it was shared in
  function links() {
    const u = new URL(location.href);
    if (lang === "en") u.searchParams.delete("lang"); else u.searchParams.set("lang", lang);
    history.replaceState(history.state, "", u.pathname + (u.searchParams.toString() ? "?" + u.searchParams : "") + u.hash);
  }
  // a visitor whose browser prefers one of our languages is offered it, once
  function offer() {
    if (lang !== "en" || store.get()) return;
    const want = (navigator.languages || [navigator.language || ""]).map((x) => String(x).slice(0, 2).toLowerCase()).find((x) => NAMES[x]);
    if (!want || want === "en") return;
    dict(want).then((J) => {
      const t = J.t || {}, bar = document.createElement("div"); bar.className = "dc-lang-offer dc-i18n"; bar.lang = want; bar.dir = RTL[want] ? "rtl" : "ltr";
      bar.innerHTML = "<span>" + (t["Read this site in English or in your language?"] || "Read this site in your language?") + '</span><button type="button" data-l="' + want + '">' + NAMES[want] + '</button><button type="button" data-l="en">English</button>';
      bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; store.set(b.dataset.l); bar.remove(); if (b.dataset.l !== "en") { apply(b.dataset.l); links(); } });
      document.body.appendChild(bar);
    }).catch(() => {});
  }

  window.dcT = (s) => (lang === "en" || !D ? s : look(s) || s);
  document.addEventListener("dc:translate", () => { if (lang !== "en") walk(document.body); });
  function boot() { menu(); if (lang !== "en") { apply(lang); links(); } else offer(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
