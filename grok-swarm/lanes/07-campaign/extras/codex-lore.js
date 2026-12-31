// Total Demolition — Lane 7 extras. Matches LORE in lanes/08-tutorial/codex/codex.js.
// Append these entries to Lane 8's LORE array; all ids are distinct.

export const LORE = [
  {
    "id": "lore-campaign-first-lantern",
    "title": "Why It's Called Lantern Yard",
    "text": "On Brick's first night in charge, every light in the yard went out. She hung a row of lanterns along the gate, and Puddlewick named the place by morning.",
    "links": ["wall_solid", "loading_dock", "generator"],
    "linkSections": {"wall_solid":"equipment","loading_dock":"equipment","generator":"equipment"}
  },
  {
    "id": "lore-campaign-lunch-menu",
    "title": "The Gigawatt Menu",
    "text": "Tavi drew the plan for a gigawatt campus on the back of a diner menu during lunch. Brick kept the drawing and told everyone it was a fire-exit diagram.",
    "links": ["rack42_open", "floor_tile_perforated"],
    "linkSections": {"rack42_open":"equipment","floor_tile_perforated":"equipment"}
  },
  {
    "id": "lore-campaign-lost-and-found",
    "title": "Tavi's Lost and Found",
    "text": "Tavi keeps a box of bolts, bow ties and one robotic tail behind the Security office. Marn has added a second box, labeled 'Still lost'.",
    "links": ["engine-mite", "engine-hound", "engine-scrap"],
    "linkSections": {"engine-mite":"bestiary","engine-hound":"bestiary","engine-scrap":"bestiary"}
  },
  {
    "id": "lore-campaign-overlord-rehearsals",
    "title": "Overlord's Rehearsal Hall",
    "text": "Overlord Systems once tried to make its robots introduce themselves politely. Every one of them announced that it was Overlord, and the program was declared a success.",
    "links": ["engine-boss", "engine-robot", "engine-gunner"],
    "linkSections": {"engine-boss":"bestiary","engine-robot":"bestiary","engine-gunner":"bestiary"}
  },
  {
    "id": "lore-campaign-overlord-scrap",
    "title": "Nothing Goes to Waste",
    "text": "Overlord Systems collects every stray bolt in the southern district. Vesper once lost an earring there and later found it marching past on a very small robot.",
    "links": ["engine-scrap", "engine-mite", "engine-sprinter", "transformer"],
    "linkSections": {"engine-scrap":"bestiary","engine-mite":"bestiary","engine-sprinter":"bestiary","transformer":"equipment"}
  },
  {
    "id": "lore-campaign-overlord-speaker",
    "title": "The Overlord's Extra Speaker",
    "text": "The speaker on the Overlord was meant to play marching music. It now plays whatever Vesper says into her megaphone, which neither of them knows how to change.",
    "links": ["engine-boss", "engine-tank", "switchgear"],
    "linkSections": {"engine-boss":"bestiary","engine-tank":"bestiary","switchgear":"equipment"}
  },
  {
    "id": "lore-campaign-backlot-origins",
    "title": "Backlot Before Compute",
    "text": "Backlot Compute stands on the old Puddlewick summer fairgrounds. Vesper kept the stage curtains, the ticket booth and a remarkably stubborn belief that every repair deserves applause.",
    "links": ["wall_window", "roof_panel", "cooling_tower"],
    "linkSections": {"wall_window":"equipment","roof_panel":"equipment","cooling_tower":"equipment"}
  },
  {
    "id": "lore-campaign-backlot-costumes",
    "title": "The Backlot Costume Room",
    "text": "Every Backlot raider borrows a costume before a raid and signs for it afterward. The sign-out sheet is the only paperwork Vesper has ever completed on time.",
    "links": ["engine-raider", "engine-rioter", "engine-rusher"],
    "linkSections": {"engine-raider":"bestiary","engine-rioter":"bestiary","engine-rusher":"bestiary"}
  },
  {
    "id": "lore-campaign-bureau-stamps",
    "title": "Bureau Nine's Stamp Museum",
    "text": "Bureau Nine Cloud keeps a museum of retired rubber stamps. Visitors need a stamped form to enter, and the form is kept inside the museum.",
    "links": ["engine-agent", "engine-drone", "catwalk"],
    "linkSections": {"engine-agent":"bestiary","engine-drone":"bestiary","catwalk":"equipment"}
  },
  {
    "id": "lore-campaign-bureau-letter",
    "title": "Eight Pages to Lantern Yard",
    "text": "Bureau Nine's first letter to Brick ran eight pages. The first seven explained how to read the letter, and the eighth asked her to write back in triplicate.",
    "links": ["engine-agent", "engine-marksman", "pdu_rack"],
    "linkSections": {"engine-agent":"bestiary","engine-marksman":"bestiary","pdu_rack":"equipment"}
  }
];

export default { LORE };
