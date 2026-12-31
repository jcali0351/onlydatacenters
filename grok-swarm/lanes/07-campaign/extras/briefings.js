// Total Demolition — Lane 7 extras. Briefing cards derived from mission objective types.
import { MISSIONS } from "../missions.js";

// Derive one icon key for every objective type, including branch objectives.
const types = new Set();
for (const m of MISSIONS) {
  const all = [...m.objectives];
  for (const b of Object.values(m.branch)) all.push(b.objective, ...(b.extraObjectives || []));
  for (const o of all) types.add(o.type);
}
export const OBJECTIVE_ICONS = Object.freeze(
  Object.fromEntries([...types].map((type) => [type, "icon-" + type]))
);
export const ICON_KEYS = Object.freeze(Object.values(OBJECTIVE_ICONS));

const cards = {
  a1m1: ["Brick's run-down yard needs ten megawatts and a new pair of boots.", "engineer"],
  a1m2: ["Lantern Yard's newest machines are overheating, and Tavi is taking it personally.", "engineer"],
  a1m3: ["Vesper Crumb crashes the expansion with a raid full of confetti.", "security"],
  a1m4: ["Take the dozer through Puddlewick's closed demolition blocks.", "engineer"],
  a1m5: ["Cross town and put an end to Vesper's Backlot Compute show.", "security"],
  a1m6: ["Vesper brings in a very large guest star for her Act 1 finale.", "security"],

  a2m1: ["Bureau Nine wants a demonstration, and Vesper has a brand-new sash.", "engineer"],
  a2m2: ["Vesper's Bureau Nine parade is marching straight for Lantern Yard.", "security"],
  a2m3: ["A storm of paperwork has clogged the cooling units.", "engineer"],
  a2m4: ["Flatten the closed block before Vesper turns it into a theater district.", "engineer"],
  a2m5: ["Reach a hundred megawatts and answer Bureau Nine's final hearing.", "security"],

  a3m1: ["Vesper's new Overlord dance troupe has bow ties and bad manners.", "security"],
  a3m2: ["Robotic hounds are loose, and Tavi desperately wants to keep one.", "security"],
  a3m3: ["Fly up and break up Vesper's aerial drone performance.", "security"],
  a3m4: ["Keep the yard cool while Vesper loses control of her robot cast.", "engineer"],
  a3m5: ["Overlord Systems sends its giant back, and Vesper is no longer directing.", "security"],

  a4m1: ["Vesper is hiding at Lantern Yard, and Overlord's scouts are looking for her.", "security"],
  a4m2: ["Drive Overlord's robots out of Vesper's old Backlot Compute campus.", "security"],
  a4m3: ["Clear another closed district while Vesper directs the demolition.", "engineer"],
  a4m4: ["Bureau Nine has signed a deal with Overlord Systems. Cancel it.", "engineer"],
  a4m5: ["Hold the growing network against a combined attack at half a gigawatt.", "security"],

  a5m1: ["Vesper joins the crew as self-appointed co-director of the gigawatt project.", "engineer"],
  a5m2: ["Overlord offers Vesper everything she ever wanted, if she abandons Lantern Yard.", "engineer"],
  a5m3: ["Clear the last closed district on the road to Overlord Systems.", "security"],
  a5m4: ["Head south and stop Overlord Systems before it finishes its AGI.", "security"],
  a5m5: ["Reach one gigawatt and finish the race to AGI.", "engineer"]
};

// Cards show the distinct objective icons of the base mission, in objective order.
export const BRIEFINGS = Object.fromEntries(
  MISSIONS.filter((m) => cards[m.id]).map((m) => {
    const [hook, recommendedCareer] = cards[m.id];
    return [m.id, {
      hook,
      objectives: [...new Set(m.objectives.map((o) => OBJECTIVE_ICONS[o.type]))],
      recommendedCareer
    }];
  })
);

// Keep the authored IDs available so validation can detect extras as well as omissions.
export const BRIEFING_IDS = Object.freeze(Object.keys(cards));
