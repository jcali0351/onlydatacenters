// Victor Wang's three services: the Workbench parts shop, and two investigations.
// This module only draws the tabs and the two case briefings inside Victor's existing street dialog. It never reads or writes
// credits, parts or saves. The shop stays where it is: its own nodes are taken out of the page while another tab is open, so an
// unfinished "Confirm purchase" can never be pressed from there, and its own list is asked for again on the way back.
//
// Both cases are fiction about stopping a crime. Nothing illegal can be bought, sold, made or arranged here.
// Case records use the same id, title and objective shape as mission-data.js, and the same state words.
export const CASES = Object.freeze({
  narcotics: {
    id: "victor_case_cold_manifest", title: "Cold Manifest", kind: "Contraband investigation",
    quote: "Someone is hiding contraband behind my parts shipments. My name is on that paperwork. Help me stop it.",
    objectives: [
      { id: "vcm_compare_manifest", label: "Compare the freight manifest with what really arrived" },
      { id: "vcm_mark_crates", label: "Mark the crates that do not match, and leave them sealed" },
      { id: "vcm_report_security", label: "Give the evidence to site security" },
    ],
    start: "Open the investigation",
  },
  trafficking: {
    id: "victor_case_safe_passage", title: "Safe Passage", kind: "Rescue investigation",
    quote: "A crew boss took his workers’ papers and won’t let them leave. Nobody owns people. Let’s get them out.",
    objectives: [
      { id: "vsp_hear_witness", label: "Listen to the witness who got away" },
      { id: "vsp_find_site", label: "Find where the workers are being held" },
      { id: "vsp_guide_out", label: "Guide everyone out to the support team" },
      { id: "vsp_report_evidence", label: "Hand the evidence to investigators" },
    ],
    start: "Open the rescue case",
  },
});
const TABS = [
  ["technology", "Technology", "Parts shop"],
  ["narcotics", "Narcotics", "Investigate"],
  ["trafficking", "Trafficking", "Rescue"],
];
// The words of mission-data.js state_enum. Anything else, or no quest system at all, means the case is not open yet.
const SAY = {
  LOCKED: "Locked. Finish the earlier work first.",
  AVAILABLE: "Free to take. Victor is not paying or charging for this.",
  ACTIVE: "Case open. Follow your objectives.",
  OBJECTIVE_DONE: "Objectives done. Report back to close the case.",
  COMPLETED: "Case closed. Good work.",
  SKIPPED: "Set aside.",
};

const CSS = `
#victor.vs{display:flex;flex-direction:column;overflow:hidden;width:min(400px,94vw)!important;height:min(552px,84dvh);max-height:none!important;padding:0!important}
#victor .vs-head{padding:12px 16px 8px}#victor .vs-head h2{font-size:22px;line-height:1.15}
#victor .vs-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:0 12px}
#victor .vs-tabs button{--c:#26d6ff;min-width:0;min-height:50px;padding:6px 4px;border:1px solid #33657a;border-bottom:3px solid #33657a;border-radius:10px 10px 4px 4px;background:#0b2533;color:#c4dbe4;font:bold 13px/1.2 system-ui;text-align:center;cursor:pointer;touch-action:manipulation}
#victor .vs-tabs button:nth-child(2){--c:#ffd065}#victor .vs-tabs button:nth-child(3){--c:#47e3b4}
#victor .vs-tabs small{display:block;margin-top:2px;font-weight:500;font-size:12px;color:#9dbdca}
#victor .vs-tabs [aria-selected=true]{background:#174256;border-color:var(--c);color:#fff}#victor .vs-tabs [aria-selected=true] small{color:var(--c)}
#victor .vs-stage{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 16px;touch-action:pan-y}
#victor .vs-foot{padding:4px 16px 8px;border-top:1px solid #24505f}
#victor .vs-case{--c:#ffd065}#victor .vs-case[data-case=trafficking]{--c:#47e3b4}
#victor .vs-case h3{margin:2px 0 8px;font-size:19px;line-height:1.2}#victor .vs-case p{margin:0 0 10px}
#victor .vs-kind{color:var(--c);font-weight:700}
#victor .vs-case ol{margin:0 0 12px;padding:0;list-style:none;counter-reset:n}
#victor .vs-case li{counter-increment:n;display:grid;grid-template-columns:24px 1fr;gap:8px;align-items:start;margin:7px 0}
#victor .vs-case li:before{content:counter(n);display:grid;place-items:center;width:22px;height:22px;border:1px solid var(--c);border-radius:50%;color:var(--c);font:bold 12px system-ui}
#victor .vs-start{display:block;width:100%;min-height:46px;padding:8px 12px;border:1px solid var(--c);border-radius:10px;background:var(--c);color:#04141d;font:bold 14px system-ui;cursor:pointer;touch-action:manipulation}
#victor .vs-start:disabled{background:transparent;color:#b9cfd8;border-color:#4b7080;cursor:default}
#victor.vs button:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media(max-height:480px){#victor.vs{width:min(540px,94vw)!important;height:92dvh}#victor .vs-start{position:sticky;bottom:6px;margin-bottom:6px;box-shadow:0 0 0 7px #071924}#victor .vs-head{display:flex;align-items:baseline;gap:12px;padding:8px 16px 6px}#victor .vs-head h2{order:-1;margin:0!important;font-size:18px}#victor .vs-tabs button{min-height:44px;padding:3px 4px}#victor .vs-tabs small{margin-top:0}#victor .vs-stage{padding:8px 16px 0}#victor .vs-foot{padding:0 16px 2px}}
`;

/**
 * Put the tabs into Victor's open dialog.
 * d                  the open <dialog id="victor">, holding heading, status, shop section and its closing buttons
 * status, section    the shop's own two nodes
 * onShop()           show the existing shop list again. Called each time the Technology tab is reopened
 * quests()           returns null, or { status(id) -> state word, start(id) -> true/false, or a promise of it }
 * Returns { tab, select(name), move(-1|1), key(code) -> true when used }
 */
export function mountVictorServices(d, { status, section, onShop, quests = () => null }) {
  if (!document.getElementById("vs-css")) {
    const s = document.createElement("style");
    s.id = "vs-css"; s.textContent = CSS; document.head.append(s);
  }
  const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text) o.textContent = text; return o };
  const head = el("header", "vs-head"), list = el("div", "vs-tabs"), stage = el("div", "vs-stage"), foot = el("footer", "vs-foot");
  const parts = [...d.children], shopAt = parts.indexOf(status);
  head.append(...parts.slice(0, shopAt));
  foot.append(...parts.slice(shopAt).filter(o => o !== status && o !== section));
  stage.append(status, section);
  stage.id = "vs-stage"; stage.setAttribute("role", "tabpanel");
  list.setAttribute("role", "tablist"); list.setAttribute("aria-label", "Victor’s services");
  d.classList.add("vs"); d.append(head, list, stage, foot);

  let tab = "technology", busy = null;
  const buttons = TABS.map(([name, label, sub]) => {
    const b = el("button", "", label);
    b.type = "button"; b.id = "vs-" + name; b.dataset.tab = name;
    b.append(el("small", "", sub));
    b.setAttribute("role", "tab"); b.setAttribute("aria-controls", stage.id);
    b.onclick = () => select(name);
    list.append(b); return b;
  });
  const live = () => d.isConnected && d.open;

  function mark() {
    for (const b of buttons) {
      const on = b.dataset.tab === tab;
      b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1;
    }
    stage.setAttribute("aria-labelledby", "vs-" + tab);
  }
  function select(name) {
    if (!live() || !TABS.some(t => t[0] === name)) return;
    const changed = name !== tab;
    tab = name; mark();
    buttons.find(b => b.dataset.tab === name).focus({ preventScroll: true });
    if (!changed) return;
    stage.scrollTop = 0;
    if (name === "technology") { stage.replaceChildren(status, section); onShop() }
    else brief(name);
  }
  const move = by => { const i = TABS.findIndex(t => t[0] === tab); select(TABS[(i + by + TABS.length) % TABS.length][0]) };

  function state(id) {
    try { const s = quests()?.status(id); return Object.hasOwn(SAY, s) ? s : null } catch { return null }
  }
  function brief(name, problem) {
    const c = CASES[name], box = el("article", "vs-case"), steps = el("ol"), now = state(c.id);
    box.dataset.case = name; box.dataset.quest = c.id;
    for (const o of c.objectives) { const li = el("li"); li.append(el("span", "", o.label)); li.dataset.objective = o.id; steps.append(li) }
    const note = el("p", "", problem || (now ? SAY[now] : "This case is not open yet. Come back later."));
    note.setAttribute("role", "status");
    box.append(el("span", "vs-kind", c.kind), el("h3", "", c.title), el("p", "", "“" + c.quote + "”"), steps, note);
    const go = el("button", "vs-start", now === "AVAILABLE" ? c.start : now === "ACTIVE" || now === "OBJECTIVE_DONE" ? "Case open" : now === "COMPLETED" ? "Case closed" : "Not available yet");
    go.type = "button"; go.disabled = now !== "AVAILABLE" || busy === c.id;
    go.onclick = () => start(name, go);
    box.append(go); stage.replaceChildren(box);
  }
  async function start(name, go) {
    const id = CASES[name].id;
    if (busy || go.disabled || !go.isConnected || !live() || state(id) !== "AVAILABLE") return;
    busy = id; go.disabled = true;
    let ok = false;
    try { ok = await quests().start(id) === true } catch {}
    busy = null;
    if (!live() || tab === "technology") return;
    brief(tab, ok || tab !== name ? "" : "The case could not be opened. Nothing was changed.");
    if (tab === name) buttons.find(b => b.dataset.tab === name).focus({ preventScroll: true });
  }
  // The game swallows keys while the dialog is open, so it passes the ones for the tabs on.
  function key(code) {
    if (!list.contains(document.activeElement)) return false;
    if (code === "ArrowLeft") move(-1); else if (code === "ArrowRight") move(1);
    else if (code === "Home") select(TABS[0][0]); else if (code === "End") select(TABS[TABS.length - 1][0]);
    else return false;
    return true;
  }
  mark(); buttons[0].focus({ preventScroll: true });
  return { get tab() { return tab }, select, move, key };
}
