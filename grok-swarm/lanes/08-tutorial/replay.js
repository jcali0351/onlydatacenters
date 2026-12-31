// Lane 8 · Total Demolition · wave 2 · skippable "replay tutorial" sets, one per career path.
// Same step schema as tutorial.js: id, window, trigger, prompt { desktop, touch, controller }, success, camera, tooltip.
// Extra fields: kind ("intro" | "step" | "outro").
// Checked against github.com/jcali0351/onlydatacenters cms/rampage/ at 975581a.
// GAME-022B missions (Cold Start, Thermal Debt) already teach their own objectives with captions and the
// "X: ..." / "Use: ..." prompt, so these sets do not repeat mission objectives. They recap site play per path.
// Controller prompts name ACTIONS from gamepad.js, not buttons, because buttons can be remapped.

const cam = (shot, target, move, seconds, note) => ({ shot, target, move, seconds, note });
const P = (desktop, touch, controller) => ({ desktop, touch, controller });

export const REPLAY_META = {
  lane: "08-tutorial",
  wave: 2,
  mode: "camp",
  // Assumption until Dot answers: tutorial progress is saved per character.
  savedPer: "character",
  // PROPOSED (needs engine support): a "Replay tutorial" entry (e.g. on the pause menu or Saved games) and a skip control.
  entryPoint: "PROPOSED (needs engine support)",
  cameraHintFormat: "{ shot, target, move, seconds, note }"
};

const skip = path => ({
  action: "skip-replay",
  prompt: P("Press Esc or the Skip button to leave the tutorial.", "Tap Skip to leave the tutorial.", "Press the pause button or Skip to leave the tutorial."),
  condition: "Player chooses skip at any step, or the path's replay was already finished or skipped for this character.",
  result: "End the replay, mark replay." + path + " as skipped for this character, and return control. No rewards change.",
  availableFrom: "intro"
});

export const REPLAY = {
  engineer: {
    path: "engineer",
    title: "Engineer refresher",
    skip: skip("engineer"),
    startWhen: "Replay chosen for the Engineer path, or camp.state.role === 'engineer' when a replay is requested.",
    steps: [
      { id: "re-intro", kind: "intro", window: "0:00-0:10",
        trigger: { event: "replay-start", when: "replay requested for engineer" },
        prompt: P("Engineer refresher: tools, building, repairs and contracts. Skip any time.", "Engineer refresher: tools, building, repairs and contracts. Skip any time.", "Engineer refresher: tools, building, repairs and contracts. Skip any time."),
        success: { check: "elapsed >= 3", detail: "Intro shown." },
        camera: cam("wide", "site", "slow push-in", 3, "Site overview."), tooltip: "replay.engineer.intro" },
      { id: "re-role", kind: "step", window: "0:10-0:30",
        trigger: { event: "step-complete", after: "re-intro" },
        prompt: P("Make sure Engineer tools are out. Press Q to swap if you are on Security.", "Make sure Engineer tools are out. Tap Engineer if you are on Security.", "Make sure Engineer tools are out. Press the Engineer or Security button if you are on Security."),
        success: { check: "camp.state.role === 'engineer'", detail: "camp.flip() / camp.role()." },
        camera: cam("follow", "player", "none", 0, ""), tooltip: "tut.flip" },
      { id: "re-tablet", kind: "step", window: "0:30-0:50",
        trigger: { event: "step-complete", after: "re-role" },
        prompt: P("Your tablet shows MW served, the lowest of load, power and cooling.", "Your tablet shows MW served, the lowest of load, power and cooling.", "Your tablet shows MW served, the lowest of load, power and cooling."),
        success: { check: "elapsed >= 5", detail: "Reading step." },
        camera: cam("close", "engineer tablet", "slight tilt down", 2, ""), tooltip: "tut.tablet" },
      { id: "re-build", kind: "step", window: "0:50-1:30",
        trigger: { event: "step-complete", after: "re-tablet" },
        prompt: P("Pick a build tool with 2-6, aim at open ground in front of the halls and click to build. R turns it.", "Pick a build tool with Gun, aim at open ground in front of the halls and tap Fire to build.", "Pick a build tool with the next/previous tool buttons, aim at open ground and press Fire to build. The reload/turn button turns it."),
        success: { check: "a unit was added OR elapsed >= 45", detail: "Refreshers don't force spending; camp.state.units.length or timeout." },
        camera: cam("focus", "build ghost", "none", 0, ""), tooltip: "tut.build" },
      { id: "re-repair", kind: "step", window: "1:30-2:10",
        trigger: { event: "step-complete", after: "re-build" },
        prompt: P("Repair torch (1): aim at a fault or damaged hall and hold click. Hall panels cost $250 to rebuild.", "Repair torch: aim at a fault or damaged hall and hold Fire. Hall panels cost $250 to rebuild.", "Repair torch: aim at a fault or damaged hall and hold Fire. Hall panels cost $250 to rebuild."),
        success: { check: "a fault cleared OR elapsed >= 40", detail: "campaign.js fix: +$2K, 30 XP." },
        camera: cam("focus", "faulted unit or hall", "gentle dolly in", 2, ""), tooltip: "tut.repair" },
      { id: "re-contract", kind: "step", window: "2:10-2:40",
        trigger: { event: "step-complete", after: "re-repair" },
        prompt: P("Your current contract is shown under the clock. Finish it for cash and XP.", "Your current contract is shown under the clock. Finish it for cash and XP.", "Your current contract is shown under the clock. Finish it for cash and XP."),
        success: { check: "elapsed >= 5", detail: "Reading step. Site contracts are campaign.js CONTRACTS." },
        camera: cam("none", "hud: goal text", "none", 0, "UI only."), tooltip: "tut.contract" },
      { id: "re-board", kind: "step", window: "2:40-3:10",
        trigger: { event: "step-complete", after: "re-contract" },
        prompt: P("Press M, or use the Contracts stand at the gate, to open the contract board and pick a story contract.", "Tap Contracts to open the contract board and pick a story contract.", "Open the contract board from the Contracts stand at the gate and pick a story contract."),
        success: { check: "contract board opened OR elapsed >= 20", detail: "GAME-022B missions.js open(); M in Campaign. Board opening is not exposed on window.__demo, so the timeout applies." },
        camera: cam("focus", "Contracts stand at the gate", "none", 0, "Only if the stand is in view."), tooltip: "replay.board" },
      { id: "re-outro", kind: "outro", window: "3:10-3:20",
        trigger: { event: "step-complete", after: "re-board" },
        prompt: P("That's the Engineer refresher. Keep MW served climbing and fix faults fast.", "That's the Engineer refresher. Keep MW served climbing and fix faults fast.", "That's the Engineer refresher. Keep MW served climbing and fix faults fast."),
        success: { check: "elapsed >= 3", detail: "Replay complete; mark replay.engineer done for this character." },
        camera: cam("wide", "site", "slow crane up", 3, ""), tooltip: "replay.engineer.outro" }
    ]
  },
  security: {
    path: "security",
    title: "Security refresher",
    skip: skip("security"),
    startWhen: "Replay chosen for the Security path, or camp.state.role === 'security' when a replay is requested.",
    steps: [
      { id: "rs-intro", kind: "intro", window: "0:00-0:10",
        trigger: { event: "replay-start", when: "replay requested for security" },
        prompt: P("Security refresher: weapons, raids and staying alive. Skip any time.", "Security refresher: weapons, raids and staying alive. Skip any time.", "Security refresher: weapons, raids and staying alive. Skip any time."),
        success: { check: "elapsed >= 3", detail: "Intro shown." },
        camera: cam("wide", "site and the roads at x = -44, 0, 44", "slow push-in", 3, ""), tooltip: "replay.security.intro" },
      { id: "rs-role", kind: "step", window: "0:10-0:30",
        trigger: { event: "step-complete", after: "rs-intro" },
        prompt: P("Switch to Security with Q so your weapons are out.", "Tap Security so your weapons are out.", "Press the Engineer or Security button so your weapons are out."),
        success: { check: "camp.state.role === 'security'", detail: "camp.flip() / camp.role()." },
        camera: cam("follow", "player", "none", 0, ""), tooltip: "tut.flip" },
      { id: "rs-guns", kind: "step", window: "0:30-1:00",
        trigger: { event: "step-complete", after: "rs-role" },
        prompt: P("Pick a gun with 1-0 or the mouse wheel.", "Tap Gun to change weapon.", "Use the next/previous weapon buttons to change weapon."),
        success: { check: "gun changed OR elapsed >= 20", detail: "swapGun()." },
        camera: cam("follow", "player", "none", 0, ""), tooltip: "replay.guns" },
      { id: "rs-shoot", kind: "step", window: "1:00-1:40",
        trigger: { event: "step-complete", after: "rs-guns" },
        prompt: P("Click to shoot, right click to aim, R to reload.", "Hold Fire to shoot and drag on it to aim.", "Press Fire to shoot, Aim to aim, and the reload button to reload."),
        success: { check: "a shot fired OR elapsed >= 30", detail: "fire()." },
        camera: cam("follow", "player", "none", 0, "No cuts in combat."), tooltip: "tut.shoot" },
      { id: "rs-raid", kind: "step", window: "1:40-2:20",
        trigger: { event: "step-complete", after: "rs-shoot" },
        prompt: P("Before a raid the clock counts down and you get a 20 second warning. Raiders go for your units and halls.", "Before a raid the clock counts down and you get a 20 second warning. Raiders go for your units and halls.", "Before a raid the clock counts down and you get a 20 second warning. Raiders go for your units and halls."),
        success: { check: "elapsed >= 6", detail: "Reading step; does not wait for a raid." },
        camera: cam("wide", "roads leading to the site", "pan toward the approach", 3, ""), tooltip: "tut.raid" },
      { id: "rs-defense", kind: "step", window: "2:20-2:50",
        trigger: { event: "step-complete", after: "rs-raid" },
        prompt: P("Sentry guns fire on raiders by themselves, and barriers stop people and robots. Place them as Engineer.", "Sentry guns fire on raiders by themselves, and barriers stop people and robots. Place them as Engineer.", "Sentry guns fire on raiders by themselves, and barriers stop people and robots. Place them as Engineer."),
        success: { check: "elapsed >= 5", detail: "Reading step." },
        camera: cam("focus", "a sentry gun or barrier, if built", "short orbit", 3, "Fall back to the site if none exist."), tooltip: "replay.defense" },
      { id: "rs-character", kind: "step", window: "2:50-3:20",
        trigger: { event: "step-complete", after: "rs-defense" },
        prompt: P("Press C for Character. Security talent points go on the Talents tab.", "Tap Character. Security talent points go on the Talents tab.", "Press the Character button. Security talent points go on the Talents tab."),
        success: { check: "character opened OR elapsed >= 20", detail: "PROPOSED (needs engine support): panel open state is not exposed." },
        camera: cam("none", "ui", "none", 0, ""), tooltip: "tut.character" },
      { id: "rs-outro", kind: "outro", window: "3:20-3:30",
        trigger: { event: "step-complete", after: "rs-character" },
        prompt: P("That's the Security refresher. Watch the raid countdown and keep the halls standing.", "That's the Security refresher. Watch the raid countdown and keep the halls standing.", "That's the Security refresher. Watch the raid countdown and keep the halls standing."),
        success: { check: "elapsed >= 3", detail: "Replay complete; mark replay.security done for this character." },
        camera: cam("wide", "site", "slow crane up", 3, ""), tooltip: "replay.security.outro" }
    ]
  }
};

// Optional runner. Reads a snapshot, never writes to the engine. Host supplies:
// snapshot(): { role, tool, gun, units, faults, spin, driving, shotFired, boardOpen, panelOpen, skipPressed }
// check(step, snap, base, elapsedSec) decides success; defaults below cover the replay ids.
export function createReplayRunner(path, { snapshot, onStep, onEnd, check } = {}) {
  const set = REPLAY[path];
  if (!set) throw new Error("unknown path " + path);
  const steps = set.steps;
  let i = 0, started = null, base = null, ended = null;
  const enter = (snap, now) => { started = now; base = { ...snap }; onStep && onStep(steps[i], i); };
  const end = (how) => { ended = how; onEnd && onEnd({ path, how, step: steps[i]?.id ?? null }); };
  const defaults = (s, snap, b, t) => {
    switch (s.id) {
      case "re-role": return snap.role === "engineer";
      case "rs-role": return snap.role === "security";
      case "re-build": return (b && (snap.units ?? 0) > (b.units ?? 0)) || t >= 45;
      case "re-repair": return (b && (snap.faults ?? 0) < (b.faults ?? 0)) || t >= 40;
      case "re-board": return !!snap.boardOpen || t >= 20;
      case "rs-guns": return (b && snap.gun !== b.gun) || t >= 20;
      case "rs-shoot": return !!snap.shotFired || t >= 30;
      case "rs-character": return !!snap.panelOpen || t >= 20;
      case "re-tablet": case "re-contract": case "rs-defense": return t >= 5;
      case "rs-raid": return t >= 6;
      default: return s.kind !== "step" ? t >= 3 : false;
    }
  };
  return {
    get current() { return ended ? null : steps[i]; },
    get ended() { return ended; },
    skip() { if (!ended) end("skipped"); return null; },
    update(now = 0) {
      if (ended || typeof snapshot !== "function") return this.current;
      const snap = snapshot() || {};
      if (snap.skipPressed) return this.skip();
      if (started == null) enter(snap, now);
      const t = (now - started) / 1000;
      const ok = check ? check(steps[i], snap, base, t) : defaults(steps[i], snap, base, t);
      if (!ok) return steps[i];
      i++; started = null;
      if (i >= steps.length) { end("completed"); return null; }
      return steps[i];
    },
    promptFor(step, device = "desktop") { return step ? step.prompt[device] ?? step.prompt.desktop : ""; }
  };
}

export default REPLAY;
