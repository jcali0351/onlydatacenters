// Lane 8 wave 3-4 - Total Demolition in-game codex. Data only, no engine edits.
// Base commit 975581a (cms/rampage). See MANIFEST.md for sources, placeholders and PROPOSED items.

export const EQUIPMENT = [
  {
    "id": "wall_solid",
    "pieceId": "wall_solid",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Solid wall",
    "category": "Walls",
    "description": "A plain 4 m concrete and steel wall panel, 4 m tall.",
    "stats": {
      "size": "4 x 0.3 m footprint, 4 m tall"
    },
    "placeholder": false,
    "tooltip": "codex.equip.wall_solid"
  },
  {
    "id": "wall_window",
    "pieceId": "wall_window",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Window wall",
    "category": "Walls",
    "description": "A 4 m wall panel with a window.",
    "stats": {
      "size": "4 x 0.3 m footprint, 4 m tall"
    },
    "placeholder": false,
    "tooltip": "codex.equip.wall_window"
  },
  {
    "id": "wall_door",
    "pieceId": "wall_door",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Door wall",
    "category": "Walls",
    "description": "A 4 m wall panel with a door.",
    "stats": {
      "size": "4 x 0.3 m footprint, 4 m tall"
    },
    "placeholder": false,
    "tooltip": "codex.equip.wall_door"
  },
  {
    "id": "roof_panel",
    "pieceId": "roof_panel",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Roof panel",
    "category": "Roofs",
    "description": "A 4 x 4 m roof panel with purlins underneath.",
    "stats": {
      "size": "4 x 4 m"
    },
    "placeholder": false,
    "tooltip": "codex.equip.roof_panel"
  },
  {
    "id": "column",
    "pieceId": "column",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Column",
    "category": "Structure",
    "description": "An H-section steel column on a concrete footing.",
    "stats": {
      "size": "0.7 x 0.7 m, 3.88 m tall"
    },
    "placeholder": false,
    "tooltip": "codex.equip.column"
  },
  {
    "id": "stairs",
    "pieceId": "stairs",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Stairs",
    "category": "Access",
    "description": "Steel stairs with grated treads and handrails, climbing 4 m.",
    "stats": {
      "size": "1.7 x 4 m, rises 4 m"
    },
    "placeholder": false,
    "tooltip": "codex.equip.stairs"
  },
  {
    "id": "catwalk",
    "pieceId": "catwalk",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Catwalk",
    "category": "Access",
    "description": "A grated catwalk section, 4 m long.",
    "stats": {
      "size": "4 x 1.62 m"
    },
    "placeholder": false,
    "tooltip": "codex.equip.catwalk"
  },
  {
    "id": "rail",
    "pieceId": "rail",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Rail",
    "category": "Access",
    "description": "A safety-yellow guard rail, 4 m long.",
    "stats": {
      "size": "4 m long, 1.1 m high"
    },
    "placeholder": false,
    "tooltip": "codex.equip.rail"
  },
  {
    "id": "loading_dock",
    "pieceId": "loading_dock",
    "lane": "01-arch-kit",
    "idSource": "lanes/01-arch-kit/MANIFEST.md",
    "name": "Loading dock",
    "category": "Access",
    "description": "A raised loading dock with a roll-up door bay, side steps and bollards.",
    "stats": {
      "size": "8 x 4 m, platform 1.2 m high"
    },
    "placeholder": false,
    "tooltip": "codex.equip.loading_dock"
  },
  {
    "id": "rack42_open",
    "pieceId": "rack42_open",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Open 42U rack",
    "category": "Racks",
    "description": "A 42U server rack with the door open.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.rack42_open"
  },
  {
    "id": "rack42_closed",
    "pieceId": "rack42_closed",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Closed 42U rack",
    "category": "Racks",
    "description": "A 42U server rack with the door closed.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.rack42_closed"
  },
  {
    "id": "containment_end_door",
    "pieceId": "containment_end_door",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Containment end door",
    "category": "Containment",
    "description": "The door at the end of a hot or cold aisle.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.containment_end_door"
  },
  {
    "id": "containment_roof_panel",
    "pieceId": "containment_roof_panel",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Containment roof panel",
    "category": "Containment",
    "description": "A roof panel that closes the top of an aisle.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.containment_roof_panel"
  },
  {
    "id": "containment_blanking_panel",
    "pieceId": "containment_blanking_panel",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Blanking panel",
    "category": "Containment",
    "description": "A panel that fills an empty rack slot to keep airflow where it should be.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.containment_blanking_panel"
  },
  {
    "id": "cable_tray_straight",
    "pieceId": "cable_tray_straight",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Straight cable tray",
    "category": "Cable trays",
    "description": "A straight run of overhead cable tray.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.cable_tray_straight"
  },
  {
    "id": "cable_tray_corner",
    "pieceId": "cable_tray_corner",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Cable tray corner",
    "category": "Cable trays",
    "description": "A corner piece for overhead cable tray.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.cable_tray_corner"
  },
  {
    "id": "cable_tray_drop",
    "pieceId": "cable_tray_drop",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Cable tray drop",
    "category": "Cable trays",
    "description": "A drop from the overhead tray down to a rack.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.cable_tray_drop"
  },
  {
    "id": "pdu_rack",
    "pieceId": "pdu_rack",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Rack PDU",
    "category": "Power distribution",
    "description": "A power distribution unit mounted in a rack.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.pdu_rack"
  },
  {
    "id": "pdu_floor",
    "pieceId": "pdu_floor",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Floor PDU",
    "category": "Power distribution",
    "description": "A floor-standing power distribution unit.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.pdu_floor"
  },
  {
    "id": "crah",
    "pieceId": "crah",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "CRAH unit",
    "category": "Cooling",
    "description": "A computer room air handler for the server hall.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.crah"
  },
  {
    "id": "floor_tile_solid",
    "pieceId": "floor_tile_solid",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Solid floor tile",
    "category": "Raised floor",
    "description": "A solid raised-floor tile.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.floor_tile_solid"
  },
  {
    "id": "floor_tile_perforated",
    "pieceId": "floor_tile_perforated",
    "lane": "02-server-hall",
    "idSource": "lanes/02-server-hall/server-hall.js ASSET_IDS (no MANIFEST.md in lane)",
    "name": "Perforated floor tile",
    "category": "Raised floor",
    "description": "A perforated raised-floor tile that lets cool air through.",
    "placeholder": true,
    "placeholderReason": "Lane 2 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.floor_tile_perforated"
  },
  {
    "id": "chiller",
    "pieceId": "chiller",
    "lane": "03-cooling-plant",
    "idSource": "lanes/03-cooling-plant/cooling-plant-kit.js ASSETS (no MANIFEST.md in lane)",
    "name": "Chiller",
    "category": "Cooling",
    "description": "Air-cooled V-coil industrial chiller with twin compressors and three top condenser fans.",
    "stats": {
      "size": "5.0 x 2.6 x 2.4 m"
    },
    "placeholder": true,
    "placeholderReason": "Lane 3 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.chiller"
  },
  {
    "id": "cooling_tower",
    "pieceId": "cooling_tower",
    "lane": "03-cooling-plant",
    "idSource": "lanes/03-cooling-plant/cooling-plant-kit.js ASSETS (no MANIFEST.md in lane)",
    "name": "Cooling Tower",
    "category": "Cooling",
    "description": "Counterflow evaporative cooling tower with basin, louvered intakes, riser pipe, and exhaust fan stack.",
    "stats": {
      "size": "4.0 x 6.0 x 4.0 m"
    },
    "placeholder": true,
    "placeholderReason": "Lane 3 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.cooling_tower"
  },
  {
    "id": "generator",
    "pieceId": "generator",
    "lane": "03-cooling-plant",
    "idSource": "lanes/03-cooling-plant/cooling-plant-kit.js ASSETS (no MANIFEST.md in lane)",
    "name": "Diesel Generator Enclosure",
    "category": "Power",
    "description": "2.5 MW acoustic diesel genset container on sub-base fuel tank with roof silencer and exhaust stack.",
    "stats": {
      "size": "6.0 x 3.2 x 2.4 m"
    },
    "placeholder": true,
    "placeholderReason": "Lane 3 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.generator"
  },
  {
    "id": "transformer",
    "pieceId": "transformer",
    "lane": "03-cooling-plant",
    "idSource": "lanes/03-cooling-plant/cooling-plant-kit.js ASSETS (no MANIFEST.md in lane)",
    "name": "Substation Transformer",
    "category": "Power",
    "description": "13.8kV/480V oil-cooled power transformer with radiator fin banks, conservator tank, and HV bushings.",
    "stats": {
      "size": "3.4 x 4.2 x 2.6 m"
    },
    "placeholder": true,
    "placeholderReason": "Lane 3 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.transformer"
  },
  {
    "id": "switchgear",
    "pieceId": "switchgear",
    "lane": "03-cooling-plant",
    "idSource": "lanes/03-cooling-plant/cooling-plant-kit.js ASSETS (no MANIFEST.md in lane)",
    "name": "Medium-Voltage Switchgear",
    "category": "Power",
    "description": "5-bay medium-voltage switchgear lineup on cable plinth with breaker doors and overhead bus hood.",
    "stats": {
      "size": "6.0 x 2.6 x 1.6 m"
    },
    "placeholder": true,
    "placeholderReason": "Lane 3 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.switchgear"
  },
  {
    "id": "substation_fence",
    "pieceId": "substation_fence",
    "lane": "03-cooling-plant",
    "idSource": "lanes/03-cooling-plant/cooling-plant-kit.js ASSETS (no MANIFEST.md in lane)",
    "name": "Substation Fence & Bus Bars",
    "category": "Power",
    "description": "4 m snap-grid security fence section with overhead 3-phase substation bus bar gantry and insulators.",
    "stats": {
      "size": "4.0 x 3.2 x 1.2 m"
    },
    "placeholder": true,
    "placeholderReason": "Lane 3 has no MANIFEST.md yet; id taken from its module and must be confirmed against the manifest when it lands.",
    "tooltip": "codex.equip.substation_fence"
  }
];

export const siteMachines = [
  {
    "id": "site-maintenance-drone",
    "lane4Id": "maintenance-drone",
    "source": "lane4",
    "lane": "04-robots-vehicles",
    "kind": "robot",
    "role": "Maintenance Drone",
    "name": "ODC-MD04 Spark",
    "description": "A small flying maintenance drone with two tool arms.",
    "placeholder": false,
    "tooltip": "codex.site.maintenance-drone",
    "section": "siteMachines"
  },
  {
    "id": "site-security-sentry",
    "lane4Id": "security-sentry",
    "source": "lane4",
    "lane": "04-robots-vehicles",
    "kind": "robot",
    "role": "Security Sentry (Scanner / Deterrent-Light)",
    "name": "ODC-SS09 Vigil",
    "description": "A tracked patrol sentry with a scanner lens, deterrent strobe and warning dish. It carries no weapons.",
    "placeholder": false,
    "tooltip": "codex.site.security-sentry",
    "section": "siteMachines"
  },
  {
    "id": "site-heavy-loader",
    "lane4Id": "heavy-loader",
    "source": "lane4",
    "lane": "04-robots-vehicles",
    "kind": "robot",
    "role": "Heavy Loader Exosuit",
    "name": "ODC-HL22 Atlas",
    "description": "A two-legged loader exosuit with lift forks.",
    "placeholder": false,
    "tooltip": "codex.site.heavy-loader",
    "section": "siteMachines"
  },
  {
    "id": "site-dozer",
    "lane4Id": "dozer",
    "source": "lane4",
    "lane": "04-robots-vehicles",
    "kind": "vehicle",
    "role": "Demolition Dozer",
    "name": "ODC-DZ80 Breacher",
    "description": "A tracked demolition dozer with a wide front blade.",
    "placeholder": false,
    "tooltip": "codex.site.dozer",
    "section": "siteMachines"
  },
  {
    "id": "site-utility-truck",
    "lane4Id": "utility-truck",
    "source": "lane4",
    "lane": "04-robots-vehicles",
    "kind": "vehicle",
    "role": "Utility Truck with Boom Crane",
    "name": "ODC-UT45 Rigmaster",
    "description": "A six-wheel utility truck with a flatbed and boom crane.",
    "placeholder": false,
    "tooltip": "codex.site.utility-truck",
    "section": "siteMachines"
  },
  {
    "id": "site-hover-carrier",
    "lane4Id": "hover-carrier",
    "source": "lane4",
    "lane": "04-robots-vehicles",
    "kind": "vehicle",
    "role": "Cargo Hover-Carrier",
    "name": "ODC-HC60 Stratos",
    "description": "A flat cargo platform that rides on four thruster pods.",
    "placeholder": false,
    "tooltip": "codex.site.hover-carrier",
    "section": "siteMachines"
  }
];

export const BESTIARY = [
  {
    "id": "engine-raider",
    "engineType": "raider",
    "source": "engine",
    "kind": "raider",
    "faction": "Backlot Compute",
    "name": "Raider",
    "description": "An armed raider with a rifle.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-raider",
    "section": "bestiary"
  },
  {
    "id": "engine-rioter",
    "engineType": "rioter",
    "source": "engine",
    "kind": "raider",
    "faction": "Backlot Compute",
    "name": "Rioter",
    "description": "A masked rioter in dark clothing.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-rioter",
    "section": "bestiary"
  },
  {
    "id": "engine-rusher",
    "engineType": "rusher",
    "source": "engine",
    "kind": "raider",
    "faction": "Backlot Compute",
    "name": "Rusher",
    "description": "A raider who closes in fast with a shotgun.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-rusher",
    "section": "bestiary"
  },
  {
    "id": "engine-rocketeer",
    "engineType": "rocketeer",
    "source": "engine",
    "kind": "raider",
    "faction": "Backlot Compute",
    "name": "Rocketeer",
    "description": "A raider carrying a launcher.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-rocketeer",
    "section": "bestiary"
  },
  {
    "id": "engine-pyro",
    "engineType": "pyro",
    "source": "engine",
    "kind": "raider",
    "faction": "Backlot Compute",
    "name": "Pyro",
    "description": "A raider with a flamethrower.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-pyro",
    "section": "bestiary"
  },
  {
    "id": "engine-agent",
    "engineType": "agent",
    "source": "engine",
    "kind": "raider",
    "faction": "Bureau Nine Cloud",
    "name": "Agent",
    "description": "An agent in tactical gear.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-agent",
    "section": "bestiary"
  },
  {
    "id": "engine-drone",
    "engineType": "drone",
    "source": "engine",
    "kind": "drone",
    "faction": "Bureau Nine Cloud",
    "name": "Drone",
    "description": "A flying drone.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-drone",
    "section": "bestiary"
  },
  {
    "id": "engine-bomber",
    "engineType": "bomber",
    "source": "engine",
    "kind": "drone",
    "faction": "Bureau Nine Cloud",
    "name": "Bomber",
    "description": "A flying bomber.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-bomber",
    "section": "bestiary"
  },
  {
    "id": "engine-marksman",
    "engineType": "marksman",
    "source": "engine",
    "kind": "robot",
    "faction": "Bureau Nine Cloud",
    "name": "Marksman",
    "description": "A long-range robot marksman.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-marksman",
    "section": "bestiary"
  },
  {
    "id": "engine-riot",
    "engineType": "riot",
    "source": "engine",
    "kind": "robot",
    "faction": "Bureau Nine Cloud",
    "name": "Riot",
    "description": "A heavy riot robot.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-riot",
    "section": "bestiary"
  },
  {
    "id": "engine-robot",
    "engineType": "robot",
    "source": "engine",
    "kind": "robot",
    "faction": "Overlord Systems",
    "name": "Robot",
    "description": "A breaker robot.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-robot",
    "section": "bestiary"
  },
  {
    "id": "engine-gunner",
    "engineType": "gunner",
    "source": "engine",
    "kind": "robot",
    "faction": "Overlord Systems",
    "name": "Gunner",
    "description": "A heavy breaker robot gunner.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-gunner",
    "section": "bestiary"
  },
  {
    "id": "engine-sprinter",
    "engineType": "sprinter",
    "source": "engine",
    "kind": "robot",
    "faction": "Overlord Systems",
    "name": "Sprinter",
    "description": "A fast, small robot.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-sprinter",
    "section": "bestiary"
  },
  {
    "id": "engine-scrap",
    "engineType": "scrap",
    "source": "engine",
    "kind": "robot",
    "faction": "Overlord Systems",
    "name": "Scrap",
    "description": "A robot built from scrap.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-scrap",
    "section": "bestiary"
  },
  {
    "id": "engine-stalker",
    "engineType": "stalker",
    "source": "engine",
    "kind": "robot",
    "faction": "Overlord Systems",
    "name": "Stalker",
    "description": "A small, quick machine.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-stalker",
    "section": "bestiary"
  },
  {
    "id": "engine-hound",
    "engineType": "hound",
    "source": "engine",
    "kind": "robot",
    "faction": "Overlord Systems",
    "name": "Hound",
    "description": "A fast four-legged machine.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-hound",
    "section": "bestiary"
  },
  {
    "id": "engine-mite",
    "engineType": "mite",
    "source": "engine",
    "kind": "robot",
    "faction": "Overlord Systems",
    "name": "Mite",
    "description": "A tiny machine that comes in swarms.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-mite",
    "section": "bestiary"
  },
  {
    "id": "engine-boss",
    "engineType": "boss",
    "source": "engine",
    "kind": "boss",
    "faction": "Overlord Systems",
    "name": "Overlord",
    "description": "The giant Overlord.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-boss",
    "section": "bestiary"
  },
  {
    "id": "engine-tank",
    "engineType": "tank",
    "source": "engine",
    "kind": "boss",
    "faction": null,
    "name": "Tank",
    "description": "A heavy armoured tank.",
    "placeholder": false,
    "tooltip": "codex.beast.engine-tank",
    "section": "bestiary"
  }
];

export const ACHIEVEMENTS = [
  {
    "id": "ach-first-build",
    "name": "Breaking Ground",
    "description": "Build your first unit.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.built >= 1",
      "source": "gear.js RECORD.built (updated by note(\"built\"))"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-first-build",
    "savedPer": "character"
  },
  {
    "id": "ach-builder",
    "name": "Site Builder",
    "description": "Build 25 units.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.built >= 25",
      "source": "gear.js RECORD.built (updated by note(\"built\"))"
    },
    "threshold": 25,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-builder",
    "savedPer": "character"
  },
  {
    "id": "ach-master-builder",
    "name": "Master Builder",
    "description": "Build 100 units.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.built >= 100",
      "source": "gear.js RECORD.built (updated by note(\"built\"))"
    },
    "threshold": 100,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-master-builder",
    "savedPer": "character"
  },
  {
    "id": "ach-first-fix",
    "name": "Back Online",
    "description": "Fix your first fault.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.fixed >= 1",
      "source": "gear.js RECORD.fixed (updated by note(\"fixed\"))"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-first-fix",
    "savedPer": "character"
  },
  {
    "id": "ach-fixer",
    "name": "Fault Finder",
    "description": "Fix 25 faults.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.fixed >= 25",
      "source": "gear.js RECORD.fixed (updated by note(\"fixed\"))"
    },
    "threshold": 25,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-fixer",
    "savedPer": "character"
  },
  {
    "id": "ach-panel",
    "name": "Panel Beater",
    "description": "Rebuild 10 hall panels.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.panels >= 10",
      "source": "gear.js RECORD.panels (updated by note(\"panels\"))"
    },
    "threshold": 10,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-panel",
    "savedPer": "character"
  },
  {
    "id": "ach-first-contract",
    "name": "Signed and Sealed",
    "description": "Finish your first contract.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.jobs >= 1",
      "source": "gear.js RECORD.jobs (updated by note(\"jobs\"))"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-first-contract",
    "savedPer": "character"
  },
  {
    "id": "ach-contracts",
    "name": "Contract Regular",
    "description": "Finish 7 contracts.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.jobs >= 7",
      "source": "gear.js RECORD.jobs (updated by note(\"jobs\"))"
    },
    "threshold": 7,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-contracts",
    "savedPer": "character"
  },
  {
    "id": "ach-mw-10",
    "name": "Ten Megawatts",
    "description": "Reach 10 MW served.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.peak >= 10",
      "source": "gear.js RECORD.peak (updated by note(\"peak\"))"
    },
    "threshold": 10,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-mw-10",
    "savedPer": "character"
  },
  {
    "id": "ach-mw-30",
    "name": "Thirty Megawatts",
    "description": "Reach 30 MW served.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.peak >= 30",
      "source": "gear.js RECORD.peak (updated by note(\"peak\"))"
    },
    "threshold": 30,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-mw-30",
    "savedPer": "character"
  },
  {
    "id": "ach-mw-100",
    "name": "Hundred Megawatts",
    "description": "Reach 100 MW served.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.peak >= 100",
      "source": "gear.js RECORD.peak (updated by note(\"peak\"))"
    },
    "threshold": 100,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-mw-100",
    "savedPer": "character"
  },
  {
    "id": "ach-earned",
    "name": "Good Business",
    "description": "Earn $1,000,000 on site.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.earned >= 1000000",
      "source": "gear.js RECORD.earned (updated by note(\"earned\"))"
    },
    "threshold": 1000000,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-earned",
    "savedPer": "character"
  },
  {
    "id": "ach-time",
    "name": "Long Shift",
    "description": "Spend 60 minutes on site.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.time >= 60",
      "source": "gear.js RECORD.time (updated by note(\"time\"))"
    },
    "threshold": 60,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-time",
    "savedPer": "character"
  },
  {
    "id": "ach-takeover",
    "name": "Under New Management",
    "description": "Take over a rival site.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.taken >= 1",
      "source": "gear.js RECORD.taken (updated by note(\"taken\"))"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-takeover",
    "savedPer": "character"
  },
  {
    "id": "ach-first-raid",
    "name": "Not Today",
    "description": "Beat your first raid.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.raids >= 1",
      "source": "gear.js RECORD.raids (updated by note(\"raids\"))"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-first-raid",
    "savedPer": "character"
  },
  {
    "id": "ach-raids",
    "name": "Raid Veteran",
    "description": "Beat 10 raids.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.raids >= 10",
      "source": "gear.js RECORD.raids (updated by note(\"raids\"))"
    },
    "threshold": 10,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-raids",
    "savedPer": "character"
  },
  {
    "id": "ach-rival-down",
    "name": "Rival Down",
    "description": "Destroy a rival site.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.rivals >= 1",
      "source": "gear.js RECORD.rivals (updated by note(\"rivals\"))"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-rival-down",
    "savedPer": "character"
  },
  {
    "id": "ach-first-kill",
    "name": "First Down",
    "description": "Take down your first enemy.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.kills >= 1",
      "source": "gear.js RECORD.kills (updated by note(\"kills\"))"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-first-kill",
    "savedPer": "character"
  },
  {
    "id": "ach-kills-100",
    "name": "Hundred Down",
    "description": "Take down 100 enemies.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.kills >= 100",
      "source": "gear.js RECORD.kills (updated by note(\"kills\"))"
    },
    "threshold": 100,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-kills-100",
    "savedPer": "character"
  },
  {
    "id": "ach-kills-500",
    "name": "Five Hundred Down",
    "description": "Take down 500 enemies.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.kills >= 500",
      "source": "gear.js RECORD.kills (updated by note(\"kills\"))"
    },
    "threshold": 500,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-kills-500",
    "savedPer": "character"
  },
  {
    "id": "ach-crits",
    "name": "Sharpshooter",
    "description": "Land 100 critical hits.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.crits >= 100",
      "source": "gear.js RECORD.crits (updated by note(\"crits\"))"
    },
    "threshold": 100,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-crits",
    "savedPer": "character"
  },
  {
    "id": "ach-hits",
    "name": "On Target",
    "description": "Land 1,000 shots on target.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.hits >= 1000",
      "source": "gear.js RECORD.hits (updated by note(\"hits\"))"
    },
    "threshold": 1000,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-hits",
    "savedPer": "character"
  },
  {
    "id": "ach-loot",
    "name": "Finder",
    "description": "Find 50 items.",
    "trigger": {
      "event": "record",
      "condition": "gear.state.record.loot >= 50",
      "source": "gear.js RECORD.loot (updated by note(\"loot\"))"
    },
    "threshold": 50,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-loot",
    "savedPer": "character"
  },
  {
    "id": "ach-level-5",
    "name": "Getting the Hang of It",
    "description": "Reach level 5.",
    "trigger": {
      "event": "level-up",
      "condition": "gear.state.level >= 5",
      "source": "gear.js gain() / rampage.js levelUp()"
    },
    "threshold": 5,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-level-5",
    "savedPer": "character"
  },
  {
    "id": "ach-level-10",
    "name": "Seasoned",
    "description": "Reach level 10.",
    "trigger": {
      "event": "level-up",
      "condition": "gear.state.level >= 10",
      "source": "gear.js gain() / rampage.js levelUp()"
    },
    "threshold": 10,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-level-10",
    "savedPer": "character"
  },
  {
    "id": "ach-level-30",
    "name": "Veteran of the Yard",
    "description": "Reach level 30.",
    "trigger": {
      "event": "level-up",
      "condition": "gear.state.level >= 30",
      "source": "gear.js gain() / rampage.js levelUp()"
    },
    "threshold": 30,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-level-30",
    "savedPer": "character"
  },
  {
    "id": "ach-cold-start",
    "name": "Cold Start",
    "description": "Complete the Cold Start story contract.",
    "trigger": {
      "event": "mission-complete",
      "condition": "missions ledger completed_ids includes 'M01'",
      "source": "missions.js createLedger completed_ids"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-cold-start",
    "savedPer": "character"
  },
  {
    "id": "ach-thermal-debt",
    "name": "Thermal Debt",
    "description": "Complete the Thermal Debt story contract.",
    "trigger": {
      "event": "mission-complete",
      "condition": "missions ledger completed_ids includes 'M02'",
      "source": "missions.js createLedger completed_ids"
    },
    "threshold": 1,
    "hidden": false,
    "proposed": false,
    "tooltip": "codex.ach.ach-thermal-debt",
    "savedPer": "character"
  },
  {
    "id": "ach-legendary",
    "name": "Something Shiny",
    "description": "Find a Legendary item.",
    "trigger": {
      "event": "loot-found",
      "condition": "gear.state.found[4] >= 1",
      "source": "gear.js take() increments c.found[it.r]; RARITY[4] is Legendary"
    },
    "threshold": 1,
    "hidden": true,
    "proposed": false,
    "tooltip": "codex.ach.ach-legendary",
    "savedPer": "character"
  },
  {
    "id": "ach-overlord",
    "name": "Overlord Down",
    "description": "Destroy the Overlord.",
    "trigger": {
      "event": "foe-down",
      "condition": "a foe of type 'boss' is destroyed",
      "source": "rampage.js slain()/hurtFoe kill path; say(\"Overlord destroyed\")"
    },
    "threshold": 1,
    "hidden": true,
    "proposed": true,
    "tooltip": "codex.ach.ach-overlord",
    "savedPer": "character"
  },
  {
    "id": "ach-tank",
    "name": "Tank Down",
    "description": "Destroy a tank.",
    "trigger": {
      "event": "foe-down",
      "condition": "a foe of type 'tank' is destroyed",
      "source": "rampage.js kill path; say(\"Tank destroyed\")"
    },
    "threshold": 1,
    "hidden": true,
    "proposed": true,
    "tooltip": "codex.ach.ach-tank",
    "savedPer": "character"
  }
];

export const LORE = [
  {
    "id": "lore-yard",
    "title": "Lantern Yard",
    "text": "Brick inherited a run-down data center and a long list of people who said it would never reach ten megawatts. She keeps the list.",
    "links": [
      "wall_solid",
      "loading_dock"
    ],
    "linkSections": {
      "wall_solid": "equipment",
      "loading_dock": "equipment"
    }
  },
  {
    "id": "lore-walls",
    "title": "Walls With Opinions",
    "text": "Tavi says every wall panel has a personality. The window walls are nosy, the door walls are welcoming, and the solid walls just want to be left alone.",
    "links": [
      "wall_solid",
      "wall_window",
      "wall_door"
    ],
    "linkSections": {
      "wall_solid": "equipment",
      "wall_window": "equipment",
      "wall_door": "equipment"
    }
  },
  {
    "id": "lore-high-places",
    "title": "The High Path",
    "text": "Marn patrols the catwalks because, as Marn puts it, trouble rarely looks up. The rail is there for people who do.",
    "links": [
      "stairs",
      "catwalk",
      "rail",
      "roof_panel",
      "column"
    ],
    "linkSections": {
      "stairs": "equipment",
      "catwalk": "equipment",
      "rail": "equipment",
      "roof_panel": "equipment",
      "column": "equipment"
    }
  },
  {
    "id": "lore-racks",
    "title": "Tavi's Roll Call",
    "text": "Tavi has named every rack in the hall. The closed ones are 'shy', and the open ones are 'just happy to see you'.",
    "links": [
      "rack42_open",
      "rack42_closed",
      "containment_blanking_panel"
    ],
    "linkSections": {
      "rack42_open": "equipment",
      "rack42_closed": "equipment",
      "containment_blanking_panel": "equipment"
    }
  },
  {
    "id": "lore-aisles",
    "title": "Hot Side, Cold Side",
    "text": "The aisle doors keep the cold air where the servers like it. Brick's rule: close the door, or explain the electric bill.",
    "links": [
      "containment_end_door",
      "containment_roof_panel",
      "floor_tile_solid",
      "floor_tile_perforated"
    ],
    "linkSections": {
      "containment_end_door": "equipment",
      "containment_roof_panel": "equipment",
      "floor_tile_solid": "equipment",
      "floor_tile_perforated": "equipment"
    }
  },
  {
    "id": "lore-cables",
    "title": "Overhead Weather",
    "text": "The cable trays run above the racks like a tidy sky. Nobody knows where the yellow cable goes, and Tavi insists it is 'load-bearing morale'.",
    "links": [
      "cable_tray_straight",
      "cable_tray_corner",
      "cable_tray_drop",
      "pdu_rack",
      "pdu_floor",
      "crah"
    ],
    "linkSections": {
      "cable_tray_straight": "equipment",
      "cable_tray_corner": "equipment",
      "cable_tray_drop": "equipment",
      "pdu_rack": "equipment",
      "pdu_floor": "equipment",
      "crah": "equipment"
    }
  },
  {
    "id": "lore-cooling",
    "title": "Keeping Cool",
    "text": "The chillers hum, the towers sigh, and on hot days the whole yard sounds like it is thinking very hard.",
    "links": [
      "chiller",
      "cooling_tower"
    ],
    "linkSections": {
      "chiller": "equipment",
      "cooling_tower": "equipment"
    }
  },
  {
    "id": "lore-power",
    "title": "The Loud End of the Yard",
    "text": "Generators, transformers and switchgear live behind the fence. Brick calls it the loud end. Tavi calls it the drum kit.",
    "links": [
      "generator",
      "transformer",
      "switchgear",
      "substation_fence"
    ],
    "linkSections": {
      "generator": "equipment",
      "transformer": "equipment",
      "switchgear": "equipment",
      "substation_fence": "equipment"
    }
  },
  {
    "id": "lore-helpers",
    "title": "Helpful Machines",
    "text": "Spark fixes what it can reach, and Vigil watches the fence with a scanner and a stern light. Neither has ever asked for a day off.",
    "links": [
      "site-maintenance-drone",
      "site-security-sentry",
      "site-heavy-loader"
    ],
    "linkSections": {
      "site-maintenance-drone": "siteMachines",
      "site-security-sentry": "siteMachines",
      "site-heavy-loader": "siteMachines"
    }
  },
  {
    "id": "lore-fleet",
    "title": "Yard Fleet",
    "text": "The Breacher does the heavy pushing, the Rigmaster lifts what needs lifting, and the Stratos floats cargo over puddles as if puddles were a personal insult.",
    "links": [
      "site-dozer",
      "site-utility-truck",
      "site-hover-carrier"
    ],
    "linkSections": {
      "site-dozer": "siteMachines",
      "site-utility-truck": "siteMachines",
      "site-hover-carrier": "siteMachines"
    }
  },
  {
    "id": "lore-backlot",
    "title": "Backlot Compute",
    "text": "Vesper sends costumed raiders with increasingly elaborate entrances. Marn logs each one politely, including the ones who arrived by trampoline.",
    "links": [
      "engine-raider",
      "engine-rioter",
      "engine-rusher",
      "engine-rocketeer",
      "engine-pyro"
    ],
    "linkSections": {
      "engine-raider": "bestiary",
      "engine-rioter": "bestiary",
      "engine-rusher": "bestiary",
      "engine-rocketeer": "bestiary",
      "engine-pyro": "bestiary"
    }
  },
  {
    "id": "lore-bureau",
    "title": "Bureau Nine Cloud",
    "text": "Bureau Nine prefers neat agents, tidy drones and robots that follow a schedule. Marn finds them very organised, and very unwelcome.",
    "links": [
      "engine-agent",
      "engine-drone",
      "engine-bomber",
      "engine-marksman",
      "engine-riot"
    ],
    "linkSections": {
      "engine-agent": "bestiary",
      "engine-drone": "bestiary",
      "engine-bomber": "bestiary",
      "engine-marksman": "bestiary",
      "engine-riot": "bestiary"
    }
  },
  {
    "id": "lore-overlord",
    "title": "Overlord Systems",
    "text": "Overlord Systems builds machines out of whatever is nearby, from tiny mites to the Overlord itself. Brick says the big one is just a tantrum with legs.",
    "links": [
      "engine-robot",
      "engine-gunner",
      "engine-sprinter",
      "engine-scrap",
      "engine-stalker",
      "engine-hound",
      "engine-mite",
      "engine-boss",
      "engine-tank"
    ],
    "linkSections": {
      "engine-robot": "bestiary",
      "engine-gunner": "bestiary",
      "engine-sprinter": "bestiary",
      "engine-scrap": "bestiary",
      "engine-stalker": "bestiary",
      "engine-hound": "bestiary",
      "engine-mite": "bestiary",
      "engine-boss": "bestiary",
      "engine-tank": "bestiary"
    }
  }
];

export default { EQUIPMENT, siteMachines, BESTIARY, ACHIEVEMENTS, LORE };
