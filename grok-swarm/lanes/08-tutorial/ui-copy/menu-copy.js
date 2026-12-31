// Lane 8 wave 4 - Total Demolition: main menu and career select copy. Base commit 975581a.
// Shipping exemplar. Copy uses sentence case, except the game title and proper names.
// Every object with a label is a button; all labels are verbs followed by an object, 4 words or fewer.
// Engineer and Security are two loadouts on one character (campaign.js role/flip, gear.js PROFILES).

export const MAIN_MENU = {
  id: "menu-main",
  title: "Total Demolition",
  subtitle: "Everything in this town breaks. Try to keep your data center standing.",
  modes: [
    { id: "menu-camp", mode: "camp", label: "Play campaign", title: "Campaign", subtitle: "Build, repair and defend your data center to beat three rivals to AGI." },
    { id: "menu-demo", mode: "demo", label: "Play demolition day", title: "Demolition day", subtitle: "Take the dozer out for three minutes and flatten the town while raiders try to stop you." },
    { id: "menu-guard", mode: "guard", label: "Play security", title: "Security", subtitle: "Hold the data center on foot against waves of raiders, drones and robots." },
    { id: "menu-free", mode: "free", label: "Play free roam", title: "Free roam", subtitle: "Drive, get out and wreck things at your own pace. There's no clock." }
  ],
  buttons: [
    { id: "menu-character", target: "#mChar", label: "Open character" },
    { id: "menu-saves", target: "#mSave", label: "Open saved games" },
    { id: "menu-controller", target: "#oPad", label: "Set up controller" },
    { id: "menu-new-site", target: "#newSite", label: "Start new site", confirm: "Clear saved site" },
    { id: "menu-back", target: "#back", label: "View all modes" },
    // PROPOSED (needs engine support): these menu entries and their screens do not exist in the current game.
    { id: "menu-careers", target: null, label: "Choose career", proposed: true },
    { id: "menu-missions", target: null, label: "Open missions", proposed: true },
    { id: "menu-codex", target: null, label: "Open codex", proposed: true }
  ],
  options: {
    title: "Settings",
    blood: "Blood", sound: "Sound", volume: "Volume", shake: "Screen shake", look: "Look speed"
  },
  pause: { id: "menu-pause", title: "Paused", subtitle: "Take a breath. Brick will pretend she didn't notice.", label: "Pause game", resume: { id: "menu-resume", label: "Resume game" } },
  loading: "Loading the town…"
};

// PROPOSED (needs engine support): the current game has no career select screen.
// Today the player chooses a path only when taking a story contract from the contract board.
export const CAREER_SELECT = {
  id: "menu-career-select",
  title: "Choose your career",
  subtitle: "One character, two loadouts. Brick calls every new hire Boots, whichever tools you pick.",
  note: "Switch between Engineer and Security on foot in Campaign: press Q, tap the loadout buttons on touch, or use the controller's Engineer or Security button. Each level gives one Engineer point and one Security point.",
  cards: [
    {
      id: "career-engineer",
      career: "engineer",
      title: "Engineer",
      tagline: "Build the yard. Keep every megawatt earning.",
      bullets: [
        "Build server pods, generators and cooling units to balance load, power and cooling.",
        "Repair faulty units and damaged halls with the repair torch.",
        "Install sentry guns that fire on their own and barriers that block people and robots.",
        "Learn Infrastructure, Defense grid and Operations talents for cheaper builds, stronger defenses and higher earnings."
      ],
      controls: {
        desktop: "1–7: tools · Click: use · R: turn · Q: weapons",
        touch: "Gun: next tool · Fire: use",
        controller: "Next/previous: change tool · Fire: use · Reload: turn"
      },
      cta: { id: "career-engineer-cta", label: "Start as Engineer" }
    },
    {
      id: "career-security",
      career: "security",
      title: "Security",
      tagline: "Hold the gate. Show raiders the exit.",
      bullets: [
        "Carry guns to fight raiders, drones and robots.",
        "Defend your units and data halls when a raid hits.",
        "Earn cash, XP and a supply crate for every raid you beat.",
        "Learn Assault, Bulwark and Operator talents for more damage, better protection and faster scavenging."
      ],
      controls: {
        desktop: "Click: shoot · Right click: aim · R: reload · 1–0: guns · Q: tools",
        touch: "Hold Fire: shoot · Drag on Fire: look · Gun: next weapon",
        controller: "Next/previous: change weapon · Fire: shoot · Aim: zoom in · Reload: reload weapon"
      },
      cta: { id: "career-security-cta", label: "Start as Security" }
    }
  ],
  buttons: [
    { id: "career-back", label: "Return to menu" },
    { id: "career-confirm", label: "Confirm career" }
  ]
};

// All buttons in this module, for validation.
export function menuButtons() {
  const out = [...MAIN_MENU.modes, ...MAIN_MENU.buttons, MAIN_MENU.pause, MAIN_MENU.pause.resume,
    ...CAREER_SELECT.cards.map(c => c.cta), ...CAREER_SELECT.buttons];
  for (const b of MAIN_MENU.buttons) if (b.confirm) out.push({ id: b.id + "-confirm", label: b.confirm });
  return out;
}

export default { MAIN_MENU, CAREER_SELECT };
