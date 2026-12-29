/* ===================== ONLY DATA CENTERS: OPEN DATA AND EMBEDS (styles: cms/data.css) =====================
   .dc-embedder on the Data page: choose what the map shows (the world, a country, a U.S. state or county, a company, AI
   campuses only), see it live, and copy the code. The map itself is the template file embed/map.html, which the CMS lets
   other https sites frame. */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  function root() { const sj = [...document.scripts].filter((s) => /site\.js(\?|$)/.test(s.src))[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const SITE = (typeof location !== "undefined" && /^https?:/.test(location.origin) ? location.origin : "https://onlydatacenters.tenshisystems.com") + "/";
  function embedder(host) {
    host.innerHTML = '<div class="dc-loading">Loading…</div>';
    Promise.all([fetch(root() + "dc/points.json").then((r) => r.json()), fetch(root() + "dc/summary.json").then((r) => r.json())]).then(([pts, summ]) => {
      const c = {}; pts.cols.forEach((k, i) => (c[k] = i));
      const count = (f) => { const m = {}; pts.rows.forEach((r) => { const k = f(r); if (k) m[k] = (m[k] || 0) + 1; }); return m; };
      const ccs = count((r) => r[c.cc]), sts = count((r) => (r[c.cc] === "US" ? r[c.state] : "")), ops = count((r) => r[c.operator]);
      const cn = summ.country_names || {};
      const opt = (m, label) => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => '<option value="' + esc(k) + '">' + esc(label ? label(k) : k) + " (" + n + ")</option>").join("");
      host.innerHTML = '<form class="dc-filters dc-emb-f">' +
        '<label><span>Show</span><select name="kind"><option value="world">The whole world</option><option value="cc">A country</option><option value="st">A U.S. state</option><option value="county">A U.S. county</option><option value="op">A company</option></select></label>' +
        '<label class="k-cc"><span>Country</span><select name="cc">' + opt(ccs, (k) => cn[k] || k) + "</select></label>" +
        '<label class="k-st k-county"><span>State</span><select name="st">' + opt(sts) + "</select></label>" +
        '<label class="k-county"><span>County</span><select name="county"></select></label>' +
        '<label class="k-op"><span>Company</span><select name="op">' + opt(Object.fromEntries(Object.entries(ops).filter(([, n]) => n >= 2))) + "</select></label>" +
        '<label class="dc-emb-ai"><input type="checkbox" name="ai"> AI campuses only</label>' +
        '<label><span>Height</span><select name="h"><option>420</option><option selected>500</option><option>640</option></select></label></form>' +
        '<div class="dc-emb-prev"><iframe title="Preview of the embedded map" loading="lazy"></iframe></div>' +
        '<label class="dc-emb-code"><span>Copy this into your page</span><textarea readonly rows="3"></textarea></label>' +
        '<p><button type="button" class="dc-emb-copy">Copy the code</button> <a class="dc-emb-open" target="_blank" rel="noopener">Open the map on its own</a></p>';
      const f = $("form", host), ifr = $("iframe", host), ta = $("textarea", host);
      f.cc.value = "US"; f.st.value = "VA";
      function counties() {
        const m = count((r) => (r[c.cc] === "US" && r[c.state] === f.st.value ? r[c.county] : ""));
        const keep = f.county.value;
        f.county.innerHTML = opt(m);
        if (m[keep]) f.county.value = keep;
      }
      function url() {
        const k = f.kind.value, p = new URLSearchParams();
        if (k === "cc") p.set("cc", f.cc.value);
        if (k === "st" || k === "county") { p.set("cc", "US"); p.set("st", f.st.value); }
        if (k === "county") p.set("county", f.county.value);
        if (k === "op") p.set("op", f.op.value);
        if (f.ai.checked) p.set("ai", "1");
        const q = p.toString();
        return SITE + "embed/map.html" + (q ? "?" + q : "");
      }
      function draw() {
        const k = f.kind.value;
        host.querySelectorAll(".dc-emb-f > label[class^='k-'], .dc-emb-f > label[class*=' k-']").forEach((l) => (l.hidden = !l.classList.contains("k-" + k)));
        const u = url(), h = f.h.value;
        ifr.src = u.replace(SITE, root()); ifr.style.height = h + "px";
        ta.value = '<iframe src="' + u + '" width="100%" height="' + h + '" style="border:1px solid #DCE3EA;border-radius:8px" loading="lazy" title="Data center map by Only Data Centers"></iframe>';
        $(".dc-emb-open", host).href = u;
      }
      f.st.addEventListener("change", counties);
      f.addEventListener("change", draw); f.addEventListener("submit", (e) => e.preventDefault());
      $(".dc-emb-copy", host).addEventListener("click", (e) => {
        ta.select();
        (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).catch(() => document.execCommand("copy"));
        e.target.textContent = "Copied"; setTimeout(() => (e.target.textContent = "Copy the code"), 1600);
      });
      counties(); f.county.value = "Loudoun County"; f.kind.value = "county"; draw();
    }).catch(() => { host.innerHTML = '<p class="dc-small">The embed builder could not be loaded just now.</p>'; });
  }
  function boot() { document.querySelectorAll(".dc-embedder").forEach(embedder); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
