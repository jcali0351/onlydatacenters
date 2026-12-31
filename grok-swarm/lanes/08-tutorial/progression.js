// Lane 8 · Total Demolition · progression data. Mirrors the live rules in gear.js and campaign.js
// (read from the public build at https://odcmatrix.com/studio/, since live/ on the box has only rampage.*).
// Nothing here changes the engine.

// ---- XP curve. Live formula (gear.js): need(l) = Math.round(120 + 40 * l ** 1.25), XP to go from level l to l + 1.
// The live game caps at MAXLEVEL = 100; this table covers levels 1-30 as asked.
export const XP_FORMULA = "need(level) = Math.round(120 + 40 * level ** 1.25)";
export const LIVE_MAX_LEVEL = 100;
export const need = l => Math.round(120 + 40 * l ** 1.25);
export const XP_TABLE = (() => {
  const rows = []; let total = 0;
  for (let level = 1; level <= 30; level++) {
    rows.push({ level, xpToNext: need(level), totalXpToReach: total, pointsEachProfile: level - 1 });
    total += need(level);
  }
  return rows;
})();
// Total XP needed to reach level 30 from level 1.
export const XP_TO_LEVEL_30 = XP_TABLE[29].totalXpToReach;

// XP sources seen in the live code (for pacing estimates).
export const XP_SOURCES = [
  { source: "Unit built", xp: 25 },
  { source: "Fault fixed", xp: 30 },
  { source: "Hall panel rebuilt", xp: 2 },
  { source: "Contract done", xp: "150 + 40 * contract number" },
  { source: "Raid beaten", xp: "100 + 30 * raid number" },
  { source: "Each minute on site", xp: 12 },
  { source: "Kill", xp: "BOUNTY[type][0] * (1 + (level - 1) * 0.06)" }
];

// ---- Skill trees. Copied from gear.js TALENTS. Each level gives 1 point to each profile.
export const TIER_POINTS = 5; // points in a branch needed per further tier
export const SKILL_TREES = {
  "engineer": {
    "name": "Engineer",
    "note": "Building, repairing and earning",
    "branches": [
      {
        "id": "engineer.b0",
        "name": "Infrastructure",
        "note": "Bigger, sturdier, cheaper"
      },
      {
        "id": "engineer.b1",
        "name": "Defense grid",
        "note": "Sentries and barriers"
      },
      {
        "id": "engineer.b2",
        "name": "Operations",
        "note": "Money, scrap and takeovers"
      }
    ],
    "nodes": [
      {
        "id": "craft",
        "name": "Procurement",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 0,
        "column": 1,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [],
        "tierRequiresBranchPoints": 0,
        "effect": "-2% building cost",
        "perRank": {
          "build": 2
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.craft"
      },
      {
        "id": "weld",
        "name": "Welding",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 1,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "craft"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+12% repair speed",
        "perRank": {
          "repair": 12
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.weld"
      },
      {
        "id": "harden",
        "name": "Hardening",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 1,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "craft"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+8% unit strength",
        "perRank": {
          "unit": 8
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.harden"
      },
      {
        "id": "reach",
        "name": "Long lead",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 2,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "weld"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+8% tool reach",
        "perRank": {
          "reach": 8
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.reach"
      },
      {
        "id": "rise",
        "name": "Prefab",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 2,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "harden"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+15% build speed",
        "perRank": {
          "rise": 15
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.rise"
      },
      {
        "id": "auto",
        "name": "Self-healing",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 3,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "reach",
          "rise"
        ],
        "tierRequiresBranchPoints": 15,
        "effect": "Faults clear by themselves after 20 seconds",
        "perRank": null,
        "special": "auto",
        "keyTalent": true,
        "tooltip": "talent.auto"
      },
      {
        "id": "dense",
        "name": "Dense racks",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 4,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "auto"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+4% server pod output",
        "perRank": {
          "dense": 4
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.dense"
      },
      {
        "id": "plant",
        "name": "Efficient plant",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 4,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "auto"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+4% power and cooling",
        "perRank": {
          "plant": 4
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.plant"
      },
      {
        "id": "over",
        "name": "Overclock",
        "branch": 0,
        "branchName": "Infrastructure",
        "tier": 5,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "dense",
          "plant"
        ],
        "tierRequiresBranchPoints": 25,
        "effect": "Every server pod sells a quarter more",
        "perRank": null,
        "special": "over",
        "keyTalent": true,
        "tooltip": "talent.over"
      },
      {
        "id": "gunnery",
        "name": "Sentry tuning",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 0,
        "column": 1,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [],
        "tierRequiresBranchPoints": 0,
        "effect": "+8% sentry damage",
        "perRank": {
          "sentry": 8
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.gunnery"
      },
      {
        "id": "optics",
        "name": "Better optics",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 1,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "gunnery"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+4% sentry range",
        "perRank": {
          "srange": 4
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.optics"
      },
      {
        "id": "servo",
        "name": "Fast servos",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 1,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "gunnery"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+5% sentry fire rate",
        "perRank": {
          "srate": 5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.servo"
      },
      {
        "id": "concrete",
        "name": "Poured concrete",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 2,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "optics"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+20% barrier strength",
        "perRank": {
          "wall": 20
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.concrete"
      },
      {
        "id": "armorer",
        "name": "Armored mounts",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 2,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "servo"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+6% unit strength",
        "perRank": {
          "unit": 6
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.armorer"
      },
      {
        "id": "bulk",
        "name": "Bulk order",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 3,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "concrete",
          "armorer"
        ],
        "tierRequiresBranchPoints": 15,
        "effect": "Sentry guns and barriers cost half",
        "perRank": null,
        "special": "bulk",
        "keyTalent": true,
        "tooltip": "talent.bulk"
      },
      {
        "id": "tracer",
        "name": "Tracer rounds",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 4,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "bulk"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+10% sentry damage",
        "perRank": {
          "sentry": 10
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.tracer"
      },
      {
        "id": "warn",
        "name": "Early warning",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 4,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "bulk"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+5% time between raids",
        "perRank": {
          "warn": 5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.warn"
      },
      {
        "id": "twinb",
        "name": "Twin barrels",
        "branch": 1,
        "branchName": "Defense grid",
        "tier": 5,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "tracer",
          "warn"
        ],
        "tierRequiresBranchPoints": 25,
        "effect": "Sentry guns fire two rounds at once",
        "perRank": null,
        "special": "twinb",
        "keyTalent": true,
        "tooltip": "talent.twinb"
      },
      {
        "id": "sales",
        "name": "Sales",
        "branch": 2,
        "branchName": "Operations",
        "tier": 0,
        "column": 1,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [],
        "tierRequiresBranchPoints": 0,
        "effect": "+3% cash earned",
        "perRank": {
          "cash": 3
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.sales"
      },
      {
        "id": "law",
        "name": "Contract law",
        "branch": 2,
        "branchName": "Operations",
        "tier": 1,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "sales"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+8% contract pay",
        "perRank": {
          "pay": 8
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.law"
      },
      {
        "id": "parts",
        "name": "Spare parts",
        "branch": 2,
        "branchName": "Operations",
        "tier": 1,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "sales"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+10% scrap found",
        "perRank": {
          "parts": 10
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.parts"
      },
      {
        "id": "smear",
        "name": "Bad press",
        "branch": 2,
        "branchName": "Operations",
        "tier": 2,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "law"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "Rivals grow 5% slower",
        "perRank": {
          "slow": 5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.smear"
      },
      {
        "id": "audit",
        "name": "Inventory audit",
        "branch": 2,
        "branchName": "Operations",
        "tier": 2,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "parts"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+4% loot luck, +2% experience",
        "perRank": {
          "luck": 4,
          "xp": 2
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.audit"
      },
      {
        "id": "hack",
        "name": "Back door",
        "branch": 2,
        "branchName": "Operations",
        "tier": 3,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "smear",
          "audit"
        ],
        "tierRequiresBranchPoints": 15,
        "effect": "Take over a rival data center in half the time",
        "perRank": null,
        "special": "hack",
        "keyTalent": true,
        "tooltip": "talent.hack"
      },
      {
        "id": "branch",
        "name": "Franchise",
        "branch": 2,
        "branchName": "Operations",
        "tier": 4,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "hack"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+10% income from sites you take over",
        "perRank": {
          "branch": 10
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.branch"
      },
      {
        "id": "margin",
        "name": "Fat margins",
        "branch": 2,
        "branchName": "Operations",
        "tier": 4,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "hack"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+4% cash earned",
        "perRank": {
          "cash": 4
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.margin"
      },
      {
        "id": "dividend",
        "name": "Hostile takeover",
        "branch": 2,
        "branchName": "Operations",
        "tier": 5,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "branch",
          "margin"
        ],
        "tierRequiresBranchPoints": 25,
        "effect": "Sites you take over send you a supply crate every four minutes",
        "perRank": null,
        "special": "crates",
        "keyTalent": true,
        "tooltip": "talent.dividend"
      }
    ]
  },
  "security": {
    "name": "Security",
    "note": "Guns, armor and staying alive",
    "branches": [
      {
        "id": "security.b0",
        "name": "Assault",
        "note": "Hit harder and faster"
      },
      {
        "id": "security.b1",
        "name": "Bulwark",
        "note": "Take more, recover sooner"
      },
      {
        "id": "security.b2",
        "name": "Operator",
        "note": "Move, scavenge, demolish"
      }
    ],
    "nodes": [
      {
        "id": "force",
        "name": "Firepower",
        "branch": 0,
        "branchName": "Assault",
        "tier": 0,
        "column": 1,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [],
        "tierRequiresBranchPoints": 0,
        "effect": "+2.5% damage",
        "perRank": {
          "dmg": 2.5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.force"
      },
      {
        "id": "hands",
        "name": "Fast hands",
        "branch": 0,
        "branchName": "Assault",
        "tier": 1,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "force"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+4% reload speed",
        "perRank": {
          "reload": 4
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.hands"
      },
      {
        "id": "drill",
        "name": "Trigger drill",
        "branch": 0,
        "branchName": "Assault",
        "tier": 1,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "force"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+1.5% fire rate",
        "perRank": {
          "rate": 1.5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.drill"
      },
      {
        "id": "eye",
        "name": "Sharp eye",
        "branch": 0,
        "branchName": "Assault",
        "tier": 2,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "hands"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+1.5% critical chance",
        "perRank": {
          "crit": 1.5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.eye"
      },
      {
        "id": "pouch",
        "name": "Deep pockets",
        "branch": 0,
        "branchName": "Assault",
        "tier": 2,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "drill"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+6% magazine size",
        "perRank": {
          "mag": 6
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.pouch"
      },
      {
        "id": "hunter",
        "name": "Finisher",
        "branch": 0,
        "branchName": "Assault",
        "tier": 3,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "eye",
          "pouch"
        ],
        "tierRequiresBranchPoints": 15,
        "effect": "+40% damage to anyone below a third of their health",
        "perRank": null,
        "special": "hunter",
        "keyTalent": true,
        "tooltip": "talent.hunter"
      },
      {
        "id": "weak",
        "name": "Weak points",
        "branch": 0,
        "branchName": "Assault",
        "tier": 4,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "hunter"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+8% critical damage",
        "perRank": {
          "critd": 8
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.weak"
      },
      {
        "id": "heavy",
        "name": "Heavy weapons",
        "branch": 0,
        "branchName": "Assault",
        "tier": 4,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "hunter"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+5% damage with the M249, M240, .50 cal and launcher",
        "perRank": {
          "heavy": 5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.heavy"
      },
      {
        "id": "storm",
        "name": "Hot streak",
        "branch": 0,
        "branchName": "Assault",
        "tier": 5,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "weak",
          "heavy"
        ],
        "tierRequiresBranchPoints": 25,
        "effect": "Each kill adds 4% fire rate for six seconds, up to 40%",
        "perRank": null,
        "special": "storm",
        "keyTalent": true,
        "tooltip": "talent.storm"
      },
      {
        "id": "grit",
        "name": "Toughness",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 0,
        "column": 1,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [],
        "tierRequiresBranchPoints": 0,
        "effect": "+7 health",
        "perRank": {
          "hp": 7
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.grit"
      },
      {
        "id": "guard",
        "name": "Plating",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 1,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "grit"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+1.2% armor",
        "perRank": {
          "armor": 1.2
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.guard"
      },
      {
        "id": "dress",
        "name": "Field dressing",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 1,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "grit"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+15% recovery",
        "perRank": {
          "regen": 15
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.dress"
      },
      {
        "id": "flak",
        "name": "Flak lining",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 2,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "guard"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "-6% damage from explosions",
        "perRank": {
          "flak": 6
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.flak"
      },
      {
        "id": "adren",
        "name": "Adrenaline",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 2,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "dress"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "Each kill gives back 1 health",
        "perRank": {
          "heal": 1
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.adren"
      },
      {
        "id": "wind",
        "name": "Second wind",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 3,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "flak",
          "adren"
        ],
        "tierRequiresBranchPoints": 15,
        "effect": "Once a minute, going down puts you back on half health instead",
        "perRank": null,
        "special": "wind",
        "keyTalent": true,
        "tooltip": "talent.wind"
      },
      {
        "id": "bulk2",
        "name": "Built like a rack",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 4,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "wind"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+10 health",
        "perRank": {
          "hp": 10
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.bulk2"
      },
      {
        "id": "plate2",
        "name": "Layered plates",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 4,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "wind"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+1.5% armor",
        "perRank": {
          "armor": 1.5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.plate2"
      },
      {
        "id": "stand",
        "name": "Last stand",
        "branch": 1,
        "branchName": "Bulwark",
        "tier": 5,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "bulk2",
          "plate2"
        ],
        "tierRequiresBranchPoints": 25,
        "effect": "Below a third of your health you recover five times faster and take a third less damage",
        "perRank": null,
        "special": "laststand",
        "keyTalent": true,
        "tooltip": "talent.stand"
      },
      {
        "id": "pace",
        "name": "Footwork",
        "branch": 2,
        "branchName": "Operator",
        "tier": 0,
        "column": 1,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [],
        "tierRequiresBranchPoints": 0,
        "effect": "+1.5% move speed",
        "perRank": {
          "speed": 1.5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.pace"
      },
      {
        "id": "nose",
        "name": "Nose for loot",
        "branch": 2,
        "branchName": "Operator",
        "tier": 1,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "pace"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+5% loot luck",
        "perRank": {
          "luck": 5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.nose"
      },
      {
        "id": "study",
        "name": "Field notes",
        "branch": 2,
        "branchName": "Operator",
        "tier": 1,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "pace"
        ],
        "tierRequiresBranchPoints": 5,
        "effect": "+3% experience",
        "perRank": {
          "xp": 3
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.study"
      },
      {
        "id": "saver",
        "name": "Ammo saver",
        "branch": 2,
        "branchName": "Operator",
        "tier": 2,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "nose"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+3% chance a shot costs nothing",
        "perRank": {
          "ammo": 3
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.saver"
      },
      {
        "id": "charge",
        "name": "Bigger charges",
        "branch": 2,
        "branchName": "Operator",
        "tier": 2,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "study"
        ],
        "tierRequiresBranchPoints": 10,
        "effect": "+3% blast size",
        "perRank": {
          "boom": 3
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.charge"
      },
      {
        "id": "magnet",
        "name": "Magnet",
        "branch": 2,
        "branchName": "Operator",
        "tier": 3,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "saver",
          "charge"
        ],
        "tierRequiresBranchPoints": 15,
        "effect": "Loot comes to you from far away",
        "perRank": null,
        "special": "magnet",
        "keyTalent": true,
        "tooltip": "talent.magnet"
      },
      {
        "id": "bounty",
        "name": "Bounty hunter",
        "branch": 2,
        "branchName": "Operator",
        "tier": 4,
        "column": 0,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "magnet"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+8% cash from kills",
        "perRank": {
          "bounty": 8
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.bounty"
      },
      {
        "id": "raider",
        "name": "Trespasser",
        "branch": 2,
        "branchName": "Operator",
        "tier": 4,
        "column": 2,
        "maxRanks": 5,
        "costPerRank": 1,
        "maxCost": 5,
        "requires": [
          "magnet"
        ],
        "tierRequiresBranchPoints": 20,
        "effect": "+5% damage at rival data centers",
        "perRank": {
          "raider": 5
        },
        "special": null,
        "keyTalent": false,
        "tooltip": "talent.raider"
      },
      {
        "id": "chain",
        "name": "Chain reaction",
        "branch": 2,
        "branchName": "Operator",
        "tier": 5,
        "column": 1,
        "maxRanks": 1,
        "costPerRank": 1,
        "maxCost": 1,
        "requires": [
          "bounty",
          "raider"
        ],
        "tierRequiresBranchPoints": 25,
        "effect": "Enemies you finish with a blast go off too",
        "perRank": null,
        "special": "chain",
        "keyTalent": true,
        "tooltip": "talent.chain"
      }
    ]
  }
};

// ---- Unlocks. The live game has no level gates for tools, rooms or MW; everything below is available
// from level 1 unless marked PROPOSED.
export const UNLOCKS = {
  tools: [
    { id: "fix", name: "Repair torch", key: "1", cost: 0, level: 1, status: "existing", tooltip: "tool.fix" },
    { id: "pod", name: "Server pod", key: "2", cost: 40000, level: 1, status: "existing", tooltip: "tool.pod" },
    { id: "cool", name: "Cooling unit", key: "3", cost: 25000, level: 1, status: "existing", tooltip: "tool.cool" },
    { id: "power", name: "Generator", key: "4", cost: 30000, level: 1, status: "existing", tooltip: "tool.power" },
    { id: "sentry", name: "Sentry gun", key: "5", cost: 35000, level: 1, status: "existing", tooltip: "tool.sentry" },
    { id: "wall", name: "Barrier", key: "6", cost: 6000, level: 1, status: "existing", tooltip: "tool.wall" },
    { id: "sell", name: "Remove", key: "7", cost: 0, level: 1, status: "existing", tooltip: "tool.sell" }
  ],
  rooms: [
    { id: "hallA", name: "Data hall A", level: 1, status: "existing", note: "Present from the start of Campaign.", tooltip: "room.hallA" },
    { id: "hallB", name: "Data hall B", level: 1, status: "existing", note: "Present from the start of Campaign.", tooltip: "room.hallB" },
    { id: "security", name: "Security office", level: 1, status: "existing", note: "Present from the start; respawn point in Campaign.", tooltip: "room.security" }
    // PROPOSED (needs engine support): no room-building or room-unlock system exists in the live game.
  ],
  mwTiers: [
    { id: "mw10", name: "10 MW", mw: 10, contract: 1, level: 1, status: "existing", gate: "contract progress, not player level", tooltip: "mw.10" },
    { id: "mw16", name: "16 MW", mw: 16, contract: 5, level: 1, status: "existing", gate: "contract progress, not player level", tooltip: "mw.16" },
    { id: "mw30", name: "30 MW", mw: 30, contract: 7, level: 1, status: "existing", gate: "contract progress, not player level", tooltip: "mw.30" },
    { id: "mwPlus10", name: "30 + 10 MW per contract", mw: null, contract: "8+", level: 1, status: "existing", gate: "contract progress, not player level", tooltip: "mw.plus10" }
  ]
};

export default { XP_FORMULA, XP_TABLE, SKILL_TREES, UNLOCKS };
