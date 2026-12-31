// Lane 8 · Total Demolition · first-10-minutes tutorial script (Campaign mode). Data module, no engine edits.
// Controls and mechanics referenced here were checked against github.com/jcali0351/onlydatacenters cms/rampage/ at 975581a (incl. GAME-022A controller, GAME-022B campaign).
// prompt.controller names controller ACTIONS (gamepad.js), not fixed buttons, because buttons can be remapped; the game's own #tip bar draws the glyphs.
// Anything the engine does not provide is marked PROPOSED.

export const META = {
  lane: "08-tutorial",
  mode: "camp",
  version: 1,
  // PROPOSED (needs engine support): a tutorial overlay that shows step.prompt and a tutorial save flag.
  overlay: "PROPOSED (needs engine support)",
  // The handoff defines no camera hint format, so this lane uses the shape below.
  cameraHintFormat: { shot: "string", target: "string", move: "string", seconds: "number", note: "string" }
};

const cam = (shot, target, move, seconds, note) => ({ shot, target, move, seconds, note });

export const STEPS = [
  {
    id: "t01-welcome", window: "0:00-0:20",
    trigger: { event: "campaign-start", when: "mode === 'camp' && run && !returning save", source: "start('camp') in rampage.js; fresh site says \"Two halls, two pods. Build it up\"" },
    prompt: { desktop: "Welcome to your site. Two halls, two pods. Let's build it up.", touch: "Welcome to your site. Two halls, two pods. Let's build it up.", controller: "Welcome to your site. Two halls, two pods. Let's build it up." },
    success: { check: "elapsed >= 4 || player moved", detail: "Player has seen the site for a few seconds or started moving." },
    camera: cam("wide", "site: halls A and B, pods, security office", "slow push-in to the player", 4, "Establishing shot of the starting site."),
    tooltip: "tut.welcome"
  },
  {
    id: "t02-move", window: "0:20-0:50",
    trigger: { event: "step-complete", after: "t01-welcome" },
    prompt: { desktop: "Move with WASD or the arrow keys. Walk over to the server pods.", touch: "Drag the stick on the left to move. Walk over to the server pods.", controller: "Move with the left stick. Walk over to the server pods." },
    success: { check: "distance walked >= 8 m", detail: "Compare player position against the position when the step began." },
    camera: cam("follow", "player", "none", 0, "Stay on the normal follow camera."),
    tooltip: "tut.move"
  },
  {
    id: "t03-look", window: "0:50-1:15",
    trigger: { event: "step-complete", after: "t02-move" },
    prompt: { desktop: "Move the mouse to look around.", touch: "Drag on the game view to look around.", controller: "Look around with the right stick." },
    success: { check: "yaw changed >= 90 degrees", detail: "Track man.yaw while the step is active." },
    camera: cam("follow", "player", "none", 0, "No camera change; the player controls the view."),
    tooltip: "tut.look"
  },
  {
    id: "t04-tablet", window: "1:15-1:45",
    trigger: { event: "step-complete", after: "t03-look", when: "camp.state.role === 'engineer'" },
    prompt: { desktop: "Check your tablet: MW served is limited by the lowest of load, power and cooling.", touch: "Check your tablet: MW served is limited by the lowest of load, power and cooling.", controller: "Check your tablet: MW served is limited by the lowest of load, power and cooling." },
    success: { check: "elapsed >= 6", detail: "Reading step; completes after the prompt has been shown." },
    camera: cam("close", "engineer tablet", "slight tilt down", 2, "Frame the tablet in the player's hand."),
    tooltip: "tut.tablet"
  },
  {
    id: "t05-tools", window: "1:45-2:20",
    trigger: { event: "step-complete", after: "t04-tablet" },
    prompt: { desktop: "Press 2 to pick the Server pod, or scroll the mouse wheel through tools 1-7.", touch: "Tap Gun to step through your tools until the Server pod is selected.", controller: "Press the next weapon/tool button to step through tools 1-7 until the Server pod is selected." },
    success: { check: "camp.state.tool changed at least once", detail: "Tool index differs from the one at step start." },
    camera: cam("follow", "player", "none", 0, "Keep the tool rack visible at the screen edge."),
    tooltip: "tut.tools"
  },
  {
    id: "t06-build", window: "2:20-3:30",
    trigger: { event: "step-complete", after: "t05-tools" },
    prompt: { desktop: "Aim at open ground in front of the halls and click to build. You start with $60K.", touch: "Aim at open ground in front of the halls and tap Fire to build. You start with $60K.", controller: "Aim at open ground in front of the halls and press Fire to build. You start with $60K." },
    success: { check: "a unit was added", detail: "camp.state.units.length increased (build gives 25 XP)." },
    camera: cam("focus", "newly placed unit", "short orbit", 3, "Show the unit rising out of the ground."),
    tooltip: "tut.build"
  },
  {
    id: "t07-turn", window: "3:30-3:50",
    trigger: { event: "step-complete", after: "t06-build", when: "a build tool is selected" },
    prompt: { desktop: "Press R to turn what you're about to build.", touch: "On touch, units are placed facing the default way; there is no turn button.", controller: "Press the reload/turn button to turn what you're about to build." },
    success: { check: "desktop: camp.state.spin changed; touch: skip", detail: "Touch has no turn control, so the runner skips this step on touch. Controller players turn with the reload/turn action (gamepad.js ACTIONS.reload)." },
    skipOnTouch: true,
    camera: cam("focus", "build ghost", "none", 0, "Keep the ghost in view."),
    tooltip: "tut.turn"
  },
  {
    id: "t08-repair", window: "3:50-5:00",
    trigger: { event: "fault", when: "any unit has u.fault, or a hall is damaged", source: "campaign.js sets the first fault timer to 28 s, then every 26-48 s" },
    prompt: { desktop: "Something broke. Pick the Repair torch (1), aim at it and hold click to fix it.", touch: "Something broke. Pick the Repair torch, aim at it and hold Fire to fix it.", controller: "Something broke. Pick the Repair torch, aim at it and hold Fire to fix it." },
    success: { check: "a fault cleared by the player", detail: "Unit fault goes from set to null and the fix message appears (+$2K, 30 XP)." },
    fallback: "If no fault appears within 70 s, advance anyway.",
    camera: cam("focus", "faulted unit", "gentle dolly in", 2, "Highlight the sparking unit."),
    tooltip: "tut.repair"
  },
  {
    id: "t09-contract", window: "5:00-6:30",
    trigger: { event: "step-complete", after: "t08-repair" },
    prompt: { desktop: "Contract: bring 10 MW online. Add server pods, and cooling units or generators if power or cooling is the limit.", touch: "Contract: bring 10 MW online. Add server pods, and cooling units or generators if power or cooling is the limit.", controller: "Contract: bring 10 MW online. Add server pods, and cooling units or generators if power or cooling is the limit." },
    success: { check: "camp.state.served >= 9.95 || camp.state.contract >= 1", detail: "First contract \"Bring 10 MW online\"." },
    camera: cam("wide", "site", "slow pull back", 3, "Show the grown site and its MW readout."),
    tooltip: "tut.contract"
  },
  {
    id: "t10-raid-warning", window: "about 2:10 (first raid at ~2:30)",
    trigger: { event: "raid-warning", when: "camp.state.nextRaid <= 20 && !camp.state.raid", source: "campaign.js says \"Raid in 20 seconds. Press Q for Security\"" },
    interrupt: true,
    prompt: { desktop: "Raid in 20 seconds. Press Q for Security.", touch: "Raid in 20 seconds. Tap Security.", controller: "Raid in 20 seconds. Press the Engineer or Security button to switch to Security." },
    success: { check: "camp.state.role === 'security'", detail: "Player switched loadout." },
    camera: cam("wide", "roads at x = -44, 0, 44 leading to the site", "pan toward the approach", 3, "Show where raiders come from."),
    tooltip: "tut.flip"
  },
  {
    id: "t11-defend", window: "about 2:30-4:00",
    trigger: { event: "raid-start", when: "camp.state.raid is set" },
    interrupt: true,
    prompt: { desktop: "Raiders! Click to shoot, right click to aim, R to reload. Protect your units and halls.", touch: "Raiders! Hold Fire to shoot and drag on it to aim. Protect your units and halls.", controller: "Raiders! Press Fire to shoot and Aim to aim, reload with the reload button. Protect your units and halls." },
    success: { check: "camp.state.raids increased", detail: "Raid beaten (+cash, XP, supply crate)." },
    camera: cam("follow", "player", "none", 0, "Combat camera stays with the player; no cuts during the fight."),
    tooltip: "tut.shoot"
  },
  {
    id: "t12-back-to-tools", window: "after the first raid",
    trigger: { event: "raid-end", after: "t11-defend" },
    prompt: { desktop: "Raid beaten. Press Q to go back to Engineer tools.", touch: "Raid beaten. Tap Engineer to go back to tools.", controller: "Raid beaten. Press the Engineer or Security button to go back to Engineer tools." },
    success: { check: "camp.state.role === 'engineer'", detail: "Loadout flipped back." },
    camera: cam("follow", "player", "none", 0, ""),
    tooltip: "tut.raid"
  },
  {
    id: "t13-character", window: "6:30-7:30",
    trigger: { event: "level-up", when: "gear.state.level >= 2, or step order reached", source: "levelUp() toast: Security and Engineer points" },
    prompt: { desktop: "Press C to open Character. Spend talent points on the Talents tab.", touch: "Tap Character to open it. Spend talent points on the Talents tab.", controller: "Press the Character button to open Character. Spend talent points on the Talents tab." },
    success: { check: "character panel opened", detail: "PROPOSED (needs engine support): the panel exposes no open flag on window.__demo; until then, complete on any talent rank > 0 or after 30 s." },
    camera: cam("none", "ui", "none", 0, "UI screen; no camera move."),
    tooltip: "tut.character"
  },
  {
    id: "t14-drive", window: "7:30-8:45",
    trigger: { event: "step-complete", after: "t13-character" },
    prompt: { desktop: "Walk up to the dozer and press V to drive. Press V again to get out.", touch: "Walk up to the dozer and tap Drive. Tap Get out to leave it.", controller: "Walk up to the dozer and press the get in/out button to drive. Press it again to get out." },
    success: { check: "driving became true, then false again", detail: "window.__demo.state.driving." },
    camera: cam("chase", "dozer", "pull back to chase view", 2, "Vehicle camera."),
    tooltip: "tut.drive"
  },
  {
    id: "t15-view", window: "8:45-9:15",
    trigger: { event: "step-complete", after: "t14-drive", when: "!driving" },
    prompt: { desktop: "Press T to switch between first and third person.", touch: "Tap View to switch between first and third person.", controller: "Press the view button to switch between first and third person." },
    success: { check: "view toggled", detail: "hero view changed while on foot." },
    camera: cam("follow", "player", "none", 0, "Let the player's own toggle play out."),
    tooltip: "tut.view"
  },
  {
    id: "t16-done", window: "9:15-10:00",
    trigger: { event: "step-complete", after: "t15-view" },
    prompt: { desktop: "You're running the site. Keep MW climbing, fix faults fast, and get ready for the next raid.", touch: "You're running the site. Keep MW climbing, fix faults fast, and get ready for the next raid.", controller: "You're running the site. Keep MW climbing, fix faults fast, and get ready for the next raid." },
    success: { check: "elapsed >= 5", detail: "Tutorial complete." },
    camera: cam("wide", "site", "slow crane up", 4, "Closing shot."),
    tooltip: "tut.done"
  }
];

// Small optional runner. It reads a snapshot the host passes in and never writes to the engine.
// snapshot(): { mode, run, touch, driving, role, tool, units, served, contract, raids, raid, nextRaid,
//               faults, level, x, z, yaw, spin, view, panelOpen, talentRanks }
export function createTutorialRunner({ steps = STEPS, snapshot, onStep, onComplete } = {}) {
  let index = 0, started = null, base = null, done = false, interrupted = null;
  const finished = new Set();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const yawDelta = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };

  function enter(s, snap, now) { started = now; base = { ...snap }; onStep && onStep(s, index); }

  function satisfied(step, snap, now) {
    const t = (now - started) / 1000;
    switch (step.id) {
      case "t01-welcome": return t >= 4 || (base && dist(snap, base) > 1);
      case "t02-move": return base && dist(snap, base) >= 8;
      case "t03-look": return base && yawDelta(snap.yaw ?? 0, base.yaw ?? 0) >= Math.PI / 2;
      case "t04-tablet": return t >= 6;
      case "t05-tools": return base && snap.tool !== base.tool;
      case "t06-build": return base && (snap.units ?? 0) > (base.units ?? 0);
      case "t07-turn": return snap.touch || (base && snap.spin !== base.spin);
      case "t08-repair": return (base && (snap.faults ?? 0) < (base.faults ?? 0)) || t >= 70;
      case "t09-contract": return (snap.served ?? 0) >= 9.95 || (snap.contract ?? 0) >= 1;
      case "t10-raid-warning": return snap.role === "security" || !!snap.raid;
      case "t11-defend": return base && (snap.raids ?? 0) > (base.raids ?? 0);
      case "t12-back-to-tools": return snap.role === "engineer";
      case "t13-character": return !!snap.panelOpen || (snap.talentRanks ?? 0) > 0 || t >= 30;
      case "t14-drive": return finished.has("drove") ? !snap.driving : (snap.driving ? (finished.add("drove"), false) : false);
      case "t15-view": return base && snap.view !== base.view;
      case "t16-done": return t >= 5;
      default: return false;
    }
  }

  return {
    get index() { return index; },
    get done() { return done; },
    get current() { return interrupted ?? steps[index] ?? null; },
    // Call from the host's frame loop with a time in ms.
    update(now = 0) {
      if (done || typeof snapshot !== "function") return this.current;
      const snap = snapshot() || {};
      if (snap.mode !== "camp" || !snap.run) return this.current;
      // Interrupts: raid warning and raid take priority over the ordered steps.
      if (!interrupted) {
        const warn = steps.find(s => s.id === "t10-raid-warning");
        const defend = steps.find(s => s.id === "t11-defend");
        if (!finished.has("t11-defend") && snap.raid) { interrupted = defend; enter(defend, snap, now); return interrupted; }
        if (!finished.has("t10-raid-warning") && !snap.raid && snap.nextRaid != null && snap.nextRaid <= 20) { interrupted = warn; enter(warn, snap, now); return interrupted; }
      }
      const step = interrupted ?? steps[index];
      if (!step) { done = true; onComplete && onComplete(); return null; }
      if (started == null) enter(step, snap, now);
      if (step.id === "t08-repair" && !(snap.faults > 0) && base && !(base.faults > 0) && (now - started) / 1000 < 70) {
        // wait for a fault, but the 70 s fallback in satisfied() still applies
      }
      if (step.skipOnTouch && snap.touch) { /* fall through to advance */ }
      else if (!satisfied(step, snap, now)) return step;
      finished.add(step.id);
      if (interrupted) {
        interrupted = null;
        if (step.id === "t11-defend") { const back = steps.find(s => s.id === "t12-back-to-tools"); interrupted = back; enter(back, snap, now); return back; }
        if (step.id === "t12-back-to-tools") { interrupted = null; }
        started = null;
        return steps[index] ?? null;
      }
      index++;
      started = null;
      while (steps[index] && (steps[index].interrupt || steps[index].id === "t12-back-to-tools" || finished.has(steps[index].id))) index++;
      if (index >= steps.length) { done = true; onComplete && onComplete(); return null; }
      return steps[index];
    },
    promptFor(step, device) { if (!step) return ""; const d = device === true ? "touch" : device === false || device == null ? "desktop" : device; return step.prompt[d] ?? step.prompt.desktop; }
  };
}

export default STEPS;
