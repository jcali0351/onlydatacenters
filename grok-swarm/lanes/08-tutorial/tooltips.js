// Lane 8 · Total Demolition · tooltip copy. Original text. Keyed by id.
// Referenced by tutorial.js (step.tooltip) and progression.js (node.tooltip, unlock.tooltip).
// {desktop} / {touch} placeholders are filled by the caller with the control for that device.

export const TOOLTIPS = {
  // ---- tutorial
  "tut.welcome": { title: "Your site", body: "Two data halls and two server pods to start, plus $60K. Grow the site, keep it running, and defend it when raiders come." },
  "tut.move": { title: "Moving", body: "Desktop: WASD or the arrow keys. Touch: the stick on the left." },
  "tut.look": { title: "Looking", body: "Desktop: move the mouse. Touch: drag anywhere on the game view." },
  "tut.tablet": { title: "Engineer tablet", body: "The tablet in your hand shows cash, MW served, and bars for load, power and cooling. MW served is the lowest of the three." },
  "tut.tools": { title: "Tools 1-7", body: "Repair torch, Server pod, Cooling unit, Generator, Sentry gun, Barrier, Remove. Desktop: number keys or the mouse wheel. Touch: tap Gun to step to the next tool." },
  "tut.build": { title: "Building", body: "Pick a build tool, aim at open ground inside the site in front of the halls, then {desktop} to place it. New units rise out of the ground before they work." },
  "tut.turn": { title: "Turning a build", body: "Desktop: R turns the ghost a quarter turn. Touch has no turn button." },
  "tut.repair": { title: "Repair torch", body: "Aim at a unit with a fault, or a damaged hall, and hold {desktop}. A fix pays $2K and 30 XP." },
  "tut.contract": { title: "Contracts", body: "The first contract is \"Bring 10 MW online\". It pays $60K and XP when it completes." },
  "tut.flip": { title: "Engineer or Security", body: "Desktop: Q swaps tools and weapons. Touch: tap Engineer or Security on the loadout bar." },
  "tut.shoot": { title: "Shooting", body: "Desktop: click to shoot, right click to aim, R to reload, 1-0 to pick a gun. Touch: hold Fire (drag on it to look), tap Gun to change weapon." },
  "tut.raid": { title: "Raids", body: "A warning comes 20 seconds before a raid. Raiders head for your units and halls. Beat the raid for cash, XP and a supply crate." },
  "tut.character": { title: "Character", body: "Desktop: C, I or Tab opens Gear, Talents, Record and Saved games. Every level gives one Security point and one Engineer point." },
  "tut.drive": { title: "Vehicles", body: "Walk up to the dozer or another vehicle and press V or E (touch: Drive). Press it again to get out." },
  "tut.view": { title: "Camera view", body: "Desktop: T. Touch: View. Switches between first and third person while on foot." },
  "tut.done": { title: "You're running the site", body: "Keep MW served climbing, fix faults fast, and be ready for the next raid." },

  // ---- tools
  "tool.fix": { title: "Repair torch", body: "Hold on a fault or a damaged hall to repair it." },
  "tool.pod": { title: "Server pod", body: "$40K. Adds 2 MW of load to sell." },
  "tool.cool": { title: "Cooling unit", body: "$25K. Cools 4 MW." },
  "tool.power": { title: "Generator", body: "$30K. Powers 4 MW." },
  "tool.sentry": { title: "Sentry gun", body: "$35K. Fires on raiders by itself." },
  "tool.wall": { title: "Barrier", body: "$6K. Stops people and robots." },
  "tool.sell": { title: "Remove", body: "Removes something you built and gives half its price back." },

  // ---- rooms (existing site buildings)
  "room.hallA": { title: "Data hall A", body: "One of the two halls at the back of the site. Each hall adds 2 MW of load; a damaged hall gives less power and cooling." },
  "room.hallB": { title: "Data hall B", body: "The second hall. Keep both halls whole to hold your MW." },
  "room.security": { title: "Security office", body: "The small office on the site. If you go down in Campaign you are patched up here for $5K." },

  // ---- MW tiers (campaign contracts)
  "mw.10": { title: "10 MW", body: "Contract 1: Bring 10 MW online." },
  "mw.16": { title: "16 MW", body: "Contract 5: Bring 16 MW online." },
  "mw.30": { title: "30 MW", body: "Contract 7: Bring 30 MW online." },
  "mw.plus10": { title: "Beyond 30 MW", body: "After the listed contracts, each new contract asks for 10 MW more." },

  // ---- progression
  // ---- talents
  "talent.craft": { title: "Procurement", body: "-2% building cost Per rank, up to 5 ranks." },
  "talent.weld": { title: "Welding", body: "+12% repair speed Per rank, up to 5 ranks." },
  "talent.harden": { title: "Hardening", body: "+8% unit strength Per rank, up to 5 ranks." },
  "talent.reach": { title: "Long lead", body: "+8% tool reach Per rank, up to 5 ranks." },
  "talent.rise": { title: "Prefab", body: "+15% build speed Per rank, up to 5 ranks." },
  "talent.auto": { title: "Self-healing", body: "Faults clear by themselves after 20 seconds Key talent, one rank." },
  "talent.dense": { title: "Dense racks", body: "+4% server pod output Per rank, up to 5 ranks." },
  "talent.plant": { title: "Efficient plant", body: "+4% power and cooling Per rank, up to 5 ranks." },
  "talent.over": { title: "Overclock", body: "Every server pod sells a quarter more Key talent, one rank." },
  "talent.gunnery": { title: "Sentry tuning", body: "+8% sentry damage Per rank, up to 5 ranks." },
  "talent.optics": { title: "Better optics", body: "+4% sentry range Per rank, up to 5 ranks." },
  "talent.servo": { title: "Fast servos", body: "+5% sentry fire rate Per rank, up to 5 ranks." },
  "talent.concrete": { title: "Poured concrete", body: "+20% barrier strength Per rank, up to 5 ranks." },
  "talent.armorer": { title: "Armored mounts", body: "+6% unit strength Per rank, up to 5 ranks." },
  "talent.bulk": { title: "Bulk order", body: "Sentry guns and barriers cost half Key talent, one rank." },
  "talent.tracer": { title: "Tracer rounds", body: "+10% sentry damage Per rank, up to 5 ranks." },
  "talent.warn": { title: "Early warning", body: "+5% time between raids Per rank, up to 5 ranks." },
  "talent.twinb": { title: "Twin barrels", body: "Sentry guns fire two rounds at once Key talent, one rank." },
  "talent.sales": { title: "Sales", body: "+3% cash earned Per rank, up to 5 ranks." },
  "talent.law": { title: "Contract law", body: "+8% contract pay Per rank, up to 5 ranks." },
  "talent.parts": { title: "Spare parts", body: "+10% scrap found Per rank, up to 5 ranks." },
  "talent.smear": { title: "Bad press", body: "Rivals grow 5% slower Per rank, up to 5 ranks." },
  "talent.audit": { title: "Inventory audit", body: "+4% loot luck, +2% experience Per rank, up to 5 ranks." },
  "talent.hack": { title: "Back door", body: "Take over a rival data center in half the time Key talent, one rank." },
  "talent.branch": { title: "Franchise", body: "+10% income from sites you take over Per rank, up to 5 ranks." },
  "talent.margin": { title: "Fat margins", body: "+4% cash earned Per rank, up to 5 ranks." },
  "talent.dividend": { title: "Hostile takeover", body: "Sites you take over send you a supply crate every four minutes Key talent, one rank." },
  "talent.force": { title: "Firepower", body: "+2.5% damage Per rank, up to 5 ranks." },
  "talent.hands": { title: "Fast hands", body: "+4% reload speed Per rank, up to 5 ranks." },
  "talent.drill": { title: "Trigger drill", body: "+1.5% fire rate Per rank, up to 5 ranks." },
  "talent.eye": { title: "Sharp eye", body: "+1.5% critical chance Per rank, up to 5 ranks." },
  "talent.pouch": { title: "Deep pockets", body: "+6% magazine size Per rank, up to 5 ranks." },
  "talent.hunter": { title: "Finisher", body: "+40% damage to anyone below a third of their health Key talent, one rank." },
  "talent.weak": { title: "Weak points", body: "+8% critical damage Per rank, up to 5 ranks." },
  "talent.heavy": { title: "Heavy weapons", body: "+5% damage with the M249, M240, .50 cal and launcher Per rank, up to 5 ranks." },
  "talent.storm": { title: "Hot streak", body: "Each kill adds 4% fire rate for six seconds, up to 40% Key talent, one rank." },
  "talent.grit": { title: "Toughness", body: "+7 health Per rank, up to 5 ranks." },
  "talent.guard": { title: "Plating", body: "+1.2% armor Per rank, up to 5 ranks." },
  "talent.dress": { title: "Field dressing", body: "+15% recovery Per rank, up to 5 ranks." },
  "talent.flak": { title: "Flak lining", body: "-6% damage from explosions Per rank, up to 5 ranks." },
  "talent.adren": { title: "Adrenaline", body: "Each kill gives back 1 health Per rank, up to 5 ranks." },
  "talent.wind": { title: "Second wind", body: "Once a minute, going down puts you back on half health instead Key talent, one rank." },
  "talent.bulk2": { title: "Built like a rack", body: "+10 health Per rank, up to 5 ranks." },
  "talent.plate2": { title: "Layered plates", body: "+1.5% armor Per rank, up to 5 ranks." },
  "talent.stand": { title: "Last stand", body: "Below a third of your health you recover five times faster and take a third less damage Key talent, one rank." },
  "talent.pace": { title: "Footwork", body: "+1.5% move speed Per rank, up to 5 ranks." },
  "talent.nose": { title: "Nose for loot", body: "+5% loot luck Per rank, up to 5 ranks." },
  "talent.study": { title: "Field notes", body: "+3% experience Per rank, up to 5 ranks." },
  "talent.saver": { title: "Ammo saver", body: "+3% chance a shot costs nothing Per rank, up to 5 ranks." },
  "talent.charge": { title: "Bigger charges", body: "+3% blast size Per rank, up to 5 ranks." },
  "talent.magnet": { title: "Magnet", body: "Loot comes to you from far away Key talent, one rank." },
  "talent.bounty": { title: "Bounty hunter", body: "+8% cash from kills Per rank, up to 5 ranks." },
  "talent.raider": { title: "Trespasser", body: "+5% damage at rival data centers Per rank, up to 5 ranks." },
  "talent.chain": { title: "Chain reaction", body: "Enemies you finish with a blast go off too Key talent, one rank." },

  // ---- wave 2: replay sets and contextual tips
  "replay.engineer.intro": { title: "Engineer refresher", body: "A short recap of Engineer play: tools, building, repairs and contracts. You can skip it at any time." },
  "replay.engineer.outro": { title: "Engineer refresher done", body: "Keep MW served climbing, fix faults fast, and build ahead of the next raid." },
  "replay.security.intro": { title: "Security refresher", body: "A short recap of Security play: weapons, raids and site defence. You can skip it at any time." },
  "replay.security.outro": { title: "Security refresher done", body: "Watch the raid countdown, switch to Security in time, and keep the halls standing." },
  "replay.board": { title: "Contract board", body: "The story contract board from the campaign chapter. Desktop: M, or the Contracts stand at the gate. Touch: the Contracts button. Each story contract has an Engineer way and a Security way." },
  "replay.guns": { title: "Guns", body: "Security carries the guns. Desktop: 1-0 or the mouse wheel. Touch: Gun. Controller: next/previous weapon." },
  "replay.defense": { title: "Site defence", body: "Sentry guns ($35K) fire on raiders by themselves. Barriers ($6K) stop people and robots. Both are placed with Engineer tools." },
  "replay.skip": { title: "Skip", body: "Leave the refresher at any step. Skipping changes no rewards." },
  "tip.firstRaid": { title: "First raid", body: "Raids come with a 20 second warning. Switch to Security to fight, and use sentry guns and barriers to protect units and halls. A beaten raid pays cash, XP and a supply crate." },
  "tip.firstFault": { title: "First fault", body: "Faults stop a unit from working, which can lower MW served. Fix them with the Repair torch: a fix pays $2K and 30 XP." },
  "tip.firstContract": { title: "First contract", body: "Bring 10 MW online. MW served is limited by the lowest of load, power and cooling. The contract pays $60K." },

  "prog.xp": { title: "Experience", body: "Earn XP from kills, repairs, builds, contracts, raids and time on site. Fill the bar to level up." },
  "prog.points": { title: "Talent points", body: "Each level gives one point to Security and one to Engineer. Spend them on the Character screen." },
  "prog.tier": { title: "Tiers", body: "A tier opens once you have spent five points per tier in that branch." },
  "tree.engineer": { title: "Engineer", body: "Building, repairing and earning. Branches: Infrastructure, Defense grid, Operations." },
  "tree.security": { title: "Security", body: "Guns, armor and staying alive. Branches: Assault, Bulwark, Operator." }
};

// One tooltip per talent, built from the node text in progression.js at load time is not needed:
// talent tooltips use the node name and effect directly. Lookup helper:
export function tooltip(id) { return TOOLTIPS[id] || null; }
export default TOOLTIPS;
