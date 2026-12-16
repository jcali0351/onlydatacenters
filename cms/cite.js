/* ===================== ONLY DATA CENTERS: CITE THIS RECORD (styles: cms/cite.css) =====================
   Under the sources on every site page: the record as an APA-style reference, BibTeX, a Markdown link and the plain address,
   each with a copy button, so reporters, students and researchers can cite the page they used. */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  document.addEventListener("dc:record", (ev) => {
    const { r, host, catalogUpdated } = ev.detail;
    if (host.querySelector(".dc-cite")) return;
    const url = (document.querySelector('link[rel="canonical"]') || {}).href || location.href.split("#")[0];
    const now = new Date(), day = now.toISOString().slice(0, 10), long = now.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const asof = /^\d{4}-\d{2}-\d{2}$/.test(catalogUpdated || "") ? catalogUpdated : "";
    const title = r.name + (r.ai ? " (AI data center campus)" : " (data center)");
    const key = "odc_" + (r.id || "site").replace(/[^a-z0-9]+/gi, "_").slice(0, 40);
    const note = (asof ? "Catalogue data as of " + asof + ". " : "") + "Accessed " + day + ". Record id " + (r.id || "");
    const forms = [
      ["APA", "Only Data Centers. (" + now.getFullYear() + "). " + title + "." + (asof ? " Catalogue data as of " + asof + "." : "") + " Retrieved " + long + ", from " + url],
      ["BibTeX", "@misc{" + key + ",\n  title = {" + title + "},\n  author = {{Only Data Centers}},\n  year = {" + now.getFullYear() + "},\n  howpublished = {\\url{" + url + "}},\n  note = {" + note + "}\n}"],
      ["Markdown", "[" + r.name + " · Only Data Centers](" + url + ")" + (asof ? " (catalogue data as of " + asof + ")" : "")],
      ["Link", url]];
    const box = document.createElement("details");
    box.className = "dc-cite";
    box.innerHTML = "<summary>Cite this record</summary>" + forms.map(([k, v], i) => '<div class="dc-cite-f"><span>' + k + '</span><pre tabindex="0">' + esc(v) + '</pre><button type="button" data-i="' + i + '">Copy</button></div>').join("") +
      '<p class="dc-small">The retrieval date is the day this citation is copied. ' + (asof ? "The catalogue date is when the data files were built (" + esc(asof) + "). " : "") +
      "Please also credit the underlying sources listed above (OpenStreetMap contributors, Epoch AI).</p>";
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]"); if (!b) return;
      const text = forms[+b.getAttribute("data-i")][1];
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { b.textContent = "Copied"; }, () => {
        const pre = b.previousElementSibling, range = document.createRange(); range.selectNodeContents(pre); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); b.textContent = "Selected: copy it";
      });
      setTimeout(() => (b.textContent = "Copy"), 1800);
    });
    const src = host.querySelector(".dc-sources");
    if (src) src.after(box); else host.appendChild(box);
  });
})();
