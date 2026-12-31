// Lane 8 · Total Demolition · wave 2 · contextual tips for the first raid, first fault and first contract.
// Triggers use real state from cms/rampage at 975581a: camp.state (raids, raid, nextRaid, units[].fault, contract), gear record.
// Show-once is saved per character (assumption until Dot answers).
// PROPOSED (needs engine support): a per-character store for tutorial flags, and a tip UI that does not cover the game's own #feed / #tip / #job hints.

const cam = (shot, target, move, seconds, note) => ({ shot, target, move, seconds, note });
const P = (desktop, touch, controller) => ({ desktop, touch, controller });

export const TIPS = [
  {
    id: "tip-first-raid",
    title: "First raid",
    trigger: {
      event: "raid-warning",
      when: "mode === 'camp' && camp.state.raids === 0 && !camp.state.raid && camp.state.nextRaid <= 20",
      source: "campaign.js raid(): the warning fires when nextRaid crosses 20 s; camp.state.raids counts beaten raids."
    },
    prompt: P(
      "First raid coming. Switch to Security with Q, and remember sentry guns and barriers help hold the site.",
      "First raid coming. Tap Security, and remember sentry guns and barriers help hold the site.",
      "First raid coming. Switch to Security with the Engineer or Security button; sentry guns and barriers help hold the site."
    ),
    showOnce: { scope: "character", key: "tutorial.tips.firstRaid", rule: "Show only if this character has not seen or dismissed it. Save the flag when it is shown." },
    dismiss: { when: "camp.state.raid is set, OR camp.state.role === 'security', OR 12 s elapsed", detail: "Also dismissed if the player skips it." },
    camera: cam("wide", "roads at x = -44, 0, 44 leading to the site", "pan toward the approach", 3, "Optional; skip if the player is in combat."),
    tooltip: "tip.firstRaid",
    existingCoverage: "campaign.js already says \"Raid in 20 seconds. Press Q for Security\" (touch: \"Switch to Security\"). This tip adds only the defence hint and does not repeat the warning."
  },
  {
    id: "tip-first-fault",
    title: "First fault",
    trigger: {
      event: "fault",
      when: "mode === 'camp' && camp.state.units.some(u => u.fault) && (gear.state.record.fixed ?? 0) === 0",
      source: "campaign.js sets u.fault and says \"<unit>: <fault>\"; record.fixed counts faults fixed (note(\"fixed\"))."
    },
    prompt: P(
      "A unit has a fault. As Engineer, pick the Repair torch (1), aim at the warning sign and hold click to fix it.",
      "A unit has a fault. As Engineer, pick the Repair torch, aim at the warning sign and hold Fire to fix it.",
      "A unit has a fault. As Engineer, pick the Repair torch, aim at the warning sign and hold Fire to fix it."
    ),
    showOnce: { scope: "character", key: "tutorial.tips.firstFault", rule: "Show only if this character has not seen or dismissed it. Save the flag when it is shown." },
    dismiss: { when: "the fault is cleared, OR 15 s elapsed", detail: "Cleared when no unit has u.fault any more." },
    camera: cam("focus", "the faulted unit", "gentle dolly in", 2, "Highlight the warning sign above the unit."),
    tooltip: "tip.firstFault",
    existingCoverage: "campaign.js shows the fault name in #feed and \"Find the warning sign\" / \"Hold to fix\" in the engineer hint (#job). This tip adds the tool choice and hold action."
  },
  {
    id: "tip-first-contract",
    title: "First contract",
    trigger: {
      event: "campaign-start",
      when: "mode === 'camp' && run && camp.state.contract === 0 && elapsed since start >= 20",
      source: "campaign.js CONTRACTS[0] is \"Bring 10 MW online\"; camp.state.contract is the index of the current site contract, shown in the goal text."
    },
    prompt: P(
      "Your first contract: bring 10 MW online. MW served is the lowest of load, power and cooling, so grow all three.",
      "Your first contract: bring 10 MW online. MW served is the lowest of load, power and cooling, so grow all three.",
      "Your first contract: bring 10 MW online. MW served is the lowest of load, power and cooling, so grow all three."
    ),
    showOnce: { scope: "character", key: "tutorial.tips.firstContract", rule: "Show only if this character has not seen or dismissed it. Save the flag when it is shown." },
    dismiss: { when: "camp.state.contract >= 1, OR 12 s elapsed", detail: "Contract done is announced by campaign.js: \"Contract done: +$...\"." },
    camera: cam("none", "hud: goal text and MW clock", "none", 0, "UI only."),
    tooltip: "tip.firstContract",
    existingCoverage: "The goal text under the clock already shows the contract. GAME-022B adds a separate story contract board (M / Contracts); this tip is about the site contract only."
  }
];

// Optional helper. seen is the per-character flag object the host loads and saves.
export function dueTips(snap, seen = {}) {
  if (!snap || snap.mode !== "camp" || !snap.run) return [];
  const c = snap.camp || {};
  const out = [];
  if (!seen["tutorial.tips.firstRaid"] && (c.raids ?? 0) === 0 && !c.raid && c.nextRaid != null && c.nextRaid <= 20) out.push(TIPS[0]);
  if (!seen["tutorial.tips.firstFault"] && (snap.faults ?? 0) > 0 && (snap.fixed ?? 0) === 0) out.push(TIPS[1]);
  if (!seen["tutorial.tips.firstContract"] && (c.contract ?? 0) === 0 && (snap.sinceStart ?? 0) >= 20) out.push(TIPS[2]);
  return out;
}

export default TIPS;
