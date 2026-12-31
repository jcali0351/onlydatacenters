// Total Demolition — Lane 7 campaign data, wave 1 (Act 1).
// All characters, places and events are fictional. Scale is the player's home-site size in MW.

export const CHARACTERS = [
  {
    id: "brick",
    name: "Ottilie 'Brick' Bannock",
    role: "Site chief of Lantern Yard",
    voice: "Gruff, blunt and impatient. Short orders, no fuss, and affection disguised as complaints.",
    bio: "Brick inherited Lantern Yard, a run-down data center on the north edge of Puddlewick, and refuses to let anyone laugh at it except her. She calls every new hire 'Boots'. She plans to grow the site from 10 MW into a gigawatt campus, mostly because three rivals told her she couldn't.",
    color: "#e8a33d"
  },
  {
    id: "marn",
    name: "Marn Quill",
    role: "Security lead",
    voice: "Dry, deadpan and understated. Treats invasions like rude interruptions to a quiet afternoon.",
    bio: "Marn runs the Security office and keeps a polite log of every raider who has come through the gate. The log is now longer than the town's history book. Marn never raises their voice, including during explosions.",
    color: "#5fb4e6"
  },
  {
    id: "tavi",
    name: "Tavi Nettle",
    role: "Junior engineer",
    voice: "Eager, bubbly and excitable. Names every machine and celebrates small repairs like festivals.",
    bio: "Tavi started at Lantern Yard last week and has already given a name to every server pod, generator and cooling unit. Tavi has drawn a gigawatt campus on the back of a lunch menu and carries it everywhere.",
    color: "#7bd88f"
  },
  {
    id: "vesper",
    name: "Vesper Crumb",
    role: "Director of Backlot Compute, rival",
    voice: "Theatrical, vain and sarcastic. Speaks in stage metaphors and treats every raid as a performance.",
    bio: "Vesper runs Backlot Compute, the southeastern rival in Puddlewick's race to AGI. Vesper thinks Lantern Yard is stealing the town's attention and sends costumed raiders with increasingly elaborate entrances. Other rivals, Bureau Nine Cloud and Overlord Systems, are watching to see who wins Act 1.",
    color: "#f26d5b"
  }
];

export const ACTS = [
  {
    id: 1,
    title: "Lights On at Lantern Yard",
    scale: { min: 10, max: 30, label: "10–30 MW" },
    arc: "The crew brings Brick's run-down site up to strength and spoils Vesper Crumb's show.",
    status: "complete",
    missions: ["a1m1", "a1m2", "a1m3", "a1m4", "a1m5", "a1m6"]
  },
  {
    id: 2,
    title: "Forms in Triplicate",
    scale: { min: 30, max: 100, label: "30–100 MW" },
    arc: "Bureau Nine Cloud tries to bury Lantern Yard in red tape and raids while the crew races past 100 MW.",
    status: "outlined",
    missions: []
  },
  {
    id: 3,
    title: "Big Bolts, Bigger Problems",
    scale: { min: 100, max: 250, label: "100–250 MW" },
    arc: "Overlord Systems rolls out its robot crews, and Tavi is torn between fighting them and adopting one.",
    status: "outlined",
    missions: []
  },
  {
    id: 4,
    title: "Neighborhood Expansion",
    scale: { min: 250, max: 500, label: "250–500 MW" },
    arc: "The crew takes over rival campuses across Puddlewick and links them into one growing network.",
    status: "outlined",
    missions: []
  },
  {
    id: 5,
    title: "One Gigawatt, Please",
    scale: { min: 500, max: 1000, label: "500–1000 MW" },
    arc: "Vesper returns with an unlikely alliance offer as Lantern Yard pushes to a gigawatt and finishes the race to AGI.",
    status: "outlined",
    missions: []
  }
];

const d = (speaker, line, trigger) => ({ speaker, line, trigger });
const beat = (mission, at, shot, description, lines) => ({
  id: mission + "-beat-" + at,
  at,
  shot,
  description,
  lines: lines.map(([speaker, line]) => ({ speaker, line }))
});
const o = (id, type, text, target, count, extra = {}) => ({ id, type, text, ...(target !== undefined ? { target } : {}), ...(count !== undefined ? { count } : {}), ...extra });
const timeout = (seconds) => ({ id: "timeout", type: "time_limit", text: "Time ran out.", seconds });
const blackout = { id: "blackout", type: "uptime_zero", text: "The data center went dark.", threshold: 0 };
const downs = (count) => ({ id: "downs", type: "player_downs", text: "The crew has run out of backup boots.", count });
const reward = (cash, xp, crates = 0, unlock = null) => ({ cash, xp, crates, unlock });

export const MISSIONS = [
  {
    id: "a1m1",
    act: 1,
    title: "Welcome to the Yard",
    scale: 10,
    mode: "camp",
    startCash: 200000,
    briefing: "Lantern Yard is humming along at 8 MW, and Brick has promised Puddlewick ten. Build in front of Data hall A and Data hall B, and give every new server pod enough power and cooling.",
    objectives: [
      o("a1m1-o1", "build", "Build a generator", "power", 1),
      o("a1m1-o2", "build", "Build a cooling unit", "cool", 1),
      o("a1m1-o3", "build", "Build a server pod", "pod", 1),
      o("a1m1-o4", "capacity", "Bring 10 MW online", "served", 10)
    ],
    failStates: [timeout(300), { id: "halls", type: "halls_down", text: "Both data halls collapsed.", count: 2 }],
    rewards: reward(60000, 300, 1),
    branch: {
      engineer: {
        objective: o("a1m1-e1", "build", "Build 2 server pods for extra headroom", "pod", 2, { replaces: "a1m1-o3" }),
        dialogue: [
          d("tavi", "Two server pods! I'll name one Pancake.", "branchStart"),
          d("brick", "Name the other one Quiet. Build it.", "branchStart"),
          d("tavi", "Pancake and Quiet are friends now!", "branchComplete")
        ],
        reward: { cash: 20000, xp: 0, engineerPoints: 1, securityPoints: 0 }
      },
      security: {
        objective: o("a1m1-s1", "build", "Build 2 barriers in addition to the other equipment", "wall", 2),
        dialogue: [
          d("marn", "Welcome mat's out. Let's put up barriers instead.", "branchStart"),
          d("brick", "Fine. Keep them off my server pads.", "branchStart"),
          d("marn", "Lovely. Nothing has climbed over anything. Yet.", "branchComplete")
        ],
        reward: { cash: 0, xp: 100, engineerPoints: 0, securityPoints: 1 }
      }
    },
    beats: [
      beat("a1m1", "intro", "Wide establishing shot descending toward Lantern Yard", "A morning flyover of Puddlewick ends on two data halls, where a lone cooling fan sputters and then coughs out a puff of steam.", [
        ["brick", "You're hired, Boots. Don't make me regret it."],
        ["tavi", "Hi! I made you a welcome chart!"],
        ["marn", "It's upside down, Tavi."],
        ["tavi", "It's a ceiling chart!"]
      ]),
      beat("a1m1", "midpoint", "Close-up on a newly built cooling unit", "Blue steam billows from the new cooling unit while Tavi sticks a hand-painted name tag on its side.", [
        ["tavi", "This one's Breezy. Isn't Breezy wonderful?"],
        ["brick", "Breezy gets a raise if it stays running."]
      ]),
      beat("a1m1", "outro", "Low angle on the MW meter, then a distant rooftop", "The meter hits 10 MW. Across town, a yellow spotlight snaps on over the Backlot Compute campus.", [
        ["brick", "Ten megawatts. Acceptable."],
        ["vesper", "Who turned on that amateur little night-light?"]
      ]),
      beat("a1m1", "onFail", "Medium shot of Brick holding a smoking wrench", "The yard lights flicker off, and Brick holds up a wrench that has somehow bent into a pretzel.", [
        ["brick", "That's it. We're starting this shift over."]
      ])
    ],
    dialogue: [
      d("brick", "Build in front of the halls. Nowhere else.", "start"),
      d("tavi", "Every generator and cooling unit handles four megawatts!", "start"),
      d("tavi", "Generator's up! Hello, Humphrey!", "objective:a1m1-o1"),
      d("marn", "Please don't introduce me to the plumbing.", "objective:a1m1-o2"),
      d("tavi", "The server pod is blinking at me!", "objective:a1m1-o3"),
      d("brick", "Check the meter. Are we at ten?", "objective:a1m1-o3"),
      d("brick", "Good work, Boots. Now keep your boots clean.", "complete")
    ]
  },
  {
    id: "a1m2",
    act: 1,
    title: "Something Smells Toasty",
    scale: 12,
    mode: "camp",
    startCash: 180000,
    briefing: "A cooling unit is blowing warm air, a server pod is clicking, and Tavi swears both machines are just nervous. Fix the faults with the repair torch, grow to 12 MW, and prove the site can stay steady.",
    objectives: [
      o("a1m2-o1", "repair", "Fix 3 faults with the repair torch", "fault", 3),
      o("a1m2-o2", "capacity", "Bring 12 MW online", "served", 12),
      o("a1m2-o3", "uptime", "Keep uptime above 95% for 45 seconds", "uptime", 45, { threshold: 95, after: ["a1m2-o1", "a1m2-o2"] })
    ],
    failStates: [timeout(360), blackout, downs(3)],
    rewards: reward(70000, 400, 1),
    branch: {
      engineer: {
        objective: o("a1m2-e1", "repair", "Fix 4 faults with the repair torch", "fault", 4, { replaces: "a1m2-o1" }),
        dialogue: [
          d("tavi", "I'll mark every warning sign for you!", "branchStart"),
          d("brick", "Use the torch. Don't hug the machines.", "branchStart"),
          d("tavi", "All fixed! Can I hug just one?", "branchComplete")
        ],
        reward: { cash: 25000, xp: 0, engineerPoints: 1, securityPoints: 0 }
      },
      security: {
        objective: o("a1m2-s1", "uptime", "Keep uptime above 95% for 60 seconds", "uptime", 60, { threshold: 95, replaces: "a1m2-o3", after: ["a1m2-o1", "a1m2-o2"] }),
        dialogue: [
          d("marn", "I'll stand here and look stern at the gauges.", "branchStart"),
          d("tavi", "I think the gauges are scared of you.", "branchStart"),
          d("marn", "Steady as a bored rock. My kind of minute.", "branchComplete")
        ],
        reward: { cash: 10000, xp: 50, engineerPoints: 0, securityPoints: 1 }
      }
    },
    beats: [
      beat("a1m2", "intro", "Tracking shot along a row of server pods", "Warning signs pop up one after another. A puff of steam lifts Tavi's paper chart into the air.", [
        ["tavi", "Pancake is overheating! Quiet is making noises!"],
        ["brick", "Quiet never made it through the morning."],
        ["vesper", "Need a hand, neighbors? I brought confetti."]
      ]),
      beat("a1m2", "midpoint", "Over-the-shoulder shot behind the repair torch", "The torch showers sparks. In the background, Marn holds an umbrella against a harmless spray of coolant.", [
        ["marn", "Lovely weather inside today."],
        ["tavi", "That's just coolant! It's basically water's cousin."]
      ]),
      beat("a1m2", "outro", "Static wide shot of the calm yard", "Every warning lamp turns green. Tavi gently tiptoes past the machines as if they were sleeping.", [
        ["brick", "Twelve megawatts, and nothing's on fire."],
        ["tavi", "Shh. They're napping."]
      ]),
      beat("a1m2", "onFail", "Close-up on Tavi fanning a server pod with a clipboard", "Tavi fans the rack furiously. The clipboard flies apart into loose pages.", [
        ["tavi", "Okay, manual cooling isn't working!"]
      ])
    ],
    dialogue: [
      d("brick", "Find the warning signs. Hold the torch steady.", "start"),
      d("tavi", "Pump stopped, fan failed, breaker tripped. Busy day!", "start"),
      d("brick", "Add power and cooling before you add more pods.", "start"),
      d("tavi", "All better! Everyone say thank you to the torch.", "objective:a1m2-o1"),
      d("marn", "Thank you, torch.", "objective:a1m2-o1"),
      d("vesper", "Enjoy your quiet moment. Quiet moments never get encores.", "midpoint"),
      d("brick", "Hold it steady. Nobody touch anything.", "objective:a1m2-o2"),
      d("brick", "Back to the yard, Boots. Do it again.", "fail")
    ]
  },
  {
    id: "a1m3",
    act: 1,
    title: "Unauthorized Encore",
    scale: 16,
    mode: "camp",
    startCash: 350000,
    briefing: "Vesper Crumb is sending Backlot Compute raiders up the road to crash Lantern Yard's expansion. Defend the site, pick up whatever the raiders drop, and build toward 16 MW.",
    objectives: [
      o("a1m3-o1", "build", "Build a barrier", "wall", 1),
      o("a1m3-o2", "raid", "Drive off the Backlot Compute raid", "raid", 1, { after: ["a1m3-o1"], encounter: { rival: 2, enemies: ["raider", "rioter", "drone", "mite"] } }),
      o("a1m3-o3", "collect", "Collect 3 dropped loot items", "loot", 3),
      o("a1m3-o4", "capacity", "Bring 16 MW online", "served", 16)
    ],
    failStates: [timeout(420), blackout, downs(3)],
    rewards: reward(100000, 550, 1),
    branch: {
      engineer: {
        objective: o("a1m3-e1", "build", "Build 2 sentry guns", "sentry", 2, { replaces: "a1m3-o1" }),
        dialogue: [
          d("tavi", "Sentries! I'll call them Peek and Boo!", "branchStart"),
          d("brick", "Build the sentries before the raid starts.", "branchStart"),
          d("tavi", "Peek and Boo are ready for visitors!", "branchComplete")
        ],
        reward: { cash: 30000, xp: 0, engineerPoints: 1, securityPoints: 0 }
      },
      security: {
        objective: o("a1m3-s1", "defeat", "Defeat 4 raiders or rioters", "raider", 4, { targets: ["raider", "rioter"] }),
        dialogue: [
          d("marn", "Security loadout. Try to look inhospitable.", "branchStart"),
          d("vesper", "Places, everyone! The audience is here!", "branchStart"),
          d("marn", "I'll add them to the guest log. Under never.", "branchComplete")
        ],
        reward: { cash: 0, xp: 150, engineerPoints: 0, securityPoints: 1 }
      }
    },
    beats: [
      beat("a1m3", "intro", "Side tracking shot of a colorful raid convoy", "A Backlot Compute van rolls up the road with balloons tied to its roof. Confetti bursts from the windows.", [
        ["marn", "Incoming visitors. None of them RSVP'd."],
        ["vesper", "Act one! The humble little yard surrenders!"],
        ["brick", "Boots, switch to Security when they show up."]
      ]),
      beat("a1m3", "midpoint", "Low shot tracking tiny mites", "A pack of tiny mites scuttles into a barrier and piles up on each other like tumbling toys.", [
        ["tavi", "The little ones are kind of cute!"],
        ["marn", "The little ones are eating the barrier."]
      ]),
      beat("a1m3", "outro", "Overhead shot pulling back from Lantern Yard", "The last van retreats, trailing one sad balloon. Tavi sweeps confetti into a neat pile.", [
        ["vesper", "This is merely an intermission!"],
        ["brick", "Sixteen megawatts. Someone sweep up that confetti."]
      ]),
      beat("a1m3", "onFail", "Shot from inside the Security office", "Marn sits in the dark office and writes a final note by flashlight.", [
        ["marn", "For the log: they were very persistent."]
      ])
    ],
    dialogue: [
      d("tavi", "Barriers stop people and robots! Sentries do the shooting!", "start"),
      d("marn", "Raid warning. Garment change recommended.", "raidWarning"),
      d("vesper", "Drone choir, take the sky!", "raidStart"),
      d("brick", "Your blasts hit our own gear too. Watch it!", "raidStart"),
      d("marn", "That's the last of them. Yard's clear.", "objective:a1m3-o2"),
      d("tavi", "Ooh, free gear! Walk over it, it's yours!", "objective:a1m3-o2"),
      d("tavi", "Sixteen megawatts! I'm updating my chart!", "objective:a1m3-o4")
    ]
  },
  {
    id: "a1m4",
    act: 1,
    title: "Clearance Sale",
    scale: 20,
    mode: "demo",
    briefing: "Puddlewick has closed and emptied a few old buildings so Lantern Yard can expand to 20 MW. Drive the dozer through them before the clock runs out, while Vesper's raiders try to stop the demolition.",
    objectives: [
      o("a1m4-o1", "drive", "Get into the dozer", "dozer", 1),
      o("a1m4-o2", "destroy", "Flatten 5 buildings with the dozer", "building", 5, { method: "dozer" }),
      o("a1m4-o3", "defeat", "Defeat 5 raiders", "any", 5)
    ],
    failStates: [
      timeout(180),
      { id: "dozer", type: "dozer_destroyed", text: "The dozer was wrecked.", threshold: 0 },
      downs(1)
    ],
    rewards: reward(140000, 650, 1, "dozer-decals-lantern"),
    branch: {
      engineer: {
        objective: o("a1m4-e1", "destroy", "Flatten 3 buildings with the dozer", "building", 3, { method: "dozer", replaces: "a1m4-o2" }),
        extraObjectives: [
          o("a1m4-e2", "score", "Reach $3,000,000 in demolition damage", "damage", 3000000)
        ],
        dialogue: [
          d("tavi", "Think of it as rearrangement! Very fast rearrangement!", "branchStart"),
          d("brick", "Count the damage. I want a proper score.", "branchStart"),
          d("tavi", "So much room for new server pods!", "branchComplete")
        ],
        reward: { cash: 35000, xp: 0, engineerPoints: 1, securityPoints: 0 }
      },
      security: {
        objective: o("a1m4-s1", "defeat", "Defeat 8 raiders", "any", 8, { replaces: "a1m4-o3" }),
        dialogue: [
          d("marn", "Keep the raiders busy. I'll admire your driving.", "branchStart"),
          d("vesper", "Stop that dozer! It's ruining my scenery!", "branchStart"),
          d("marn", "Complaints department is now closed.", "branchComplete")
        ],
        reward: { cash: 5000, xp: 150, engineerPoints: 0, securityPoints: 1 }
      }
    },
    beats: [
      beat("a1m4", "intro", "Hero shot of the dozer rolling forward", "The dozer's blade rises in front of a row of empty buildings marked with big cartoon demolition crosses.", [
        ["brick", "Buildings are empty. Town closed the block."],
        ["tavi", "Can I name the dozer? I've picked Nugget."],
        ["brick", "No."]
      ]),
      beat("a1m4", "midpoint", "Slow-motion wide shot of a collapsing building", "A building folds into bouncing chunks, and a cloud of dust rolls past Marn, who calmly brushes off a shoulder.", [
        ["marn", "Very tidy. In a loose sense of the word."],
        ["vesper", "My backdrop! That was my favorite skyline!"]
      ]),
      beat("a1m4", "outro", "Crane shot over the cleared blocks", "The dust clears to reveal open ground. Tavi holds up the lunch-menu drawing of a much bigger campus.", [
        ["tavi", "Twenty megawatts next! Look, I drew an arrow!"],
        ["brick", "Nice driving. Leave Nugget's keys in the office."]
      ]),
      beat("a1m4", "onFail", "Close-up of the dozer with a deflating horn", "The dozer coughs out a ring of smoke, and its horn lets out a weak squeak.", [
        ["brick", "Nugget needs a nap. Try again, Boots."]
      ])
    ],
    dialogue: [
      d("brick", "Drive straight through. Use boost if you're feeling bold.", "start"),
      d("tavi", "There's a cannon too! On the dozer!", "start"),
      d("marn", "If a neighbor bounces, they'll get back up.", "start"),
      d("vesper", "Crew, interrupt this unlicensed performance!", "midpoint"),
      d("brick", "Heat's climbing. More raiders are coming.", "midpoint"),
      d("marn", "That building used to be several floors taller.", "objective:a1m4-o2"),
      d("brick", "Shift's done. Park it before something else falls.", "complete")
    ]
  },
  {
    id: "a1m5",
    act: 1,
    title: "Uninvited Critics",
    scale: 24,
    mode: "camp",
    startCash: 450000,
    briefing: "Vesper is pulling ahead in the race to AGI, and Brick has had enough of the noise. Bring the home site to 24 MW, then cross Puddlewick to Backlot Compute and shut down its show.",
    objectives: [
      o("a1m5-o1", "capacity", "Bring 24 MW online", "served", 24),
      o("a1m5-o2", "defeat_rival", "Beat Backlot Compute by destroying its core, flattening its halls, or taking over its yard", "rival", 1, { rival: 2, after: ["a1m5-o1"] })
    ],
    failStates: [
      timeout(480),
      blackout,
      downs(3),
      { id: "rival_agi", type: "rival_agi", text: "A rival completed its AGI first." }
    ],
    rewards: reward(160000, 800, 2),
    branch: {
      engineer: {
        objective: o("a1m5-e1", "capture", "Clear the guards and stand in the yard ring to take over Backlot Compute", "rival", 1, { rival: 2, replaces: "a1m5-o2", after: ["a1m5-o1"] }),
        dialogue: [
          d("tavi", "Let's keep their campus! Imagine all those servers!", "branchStart"),
          d("marn", "Clear the guards first. Then stand in the ring.", "branchStart"),
          d("tavi", "New campus! So many machines to name!", "branchComplete")
        ],
        reward: { cash: 20000, xp: 100, engineerPoints: 1, securityPoints: 0 }
      },
      security: {
        objective: o("a1m5-s1", "destroy", "Destroy the Backlot Compute core", "core", 1, { rival: 2, replaces: "a1m5-o2", after: ["a1m5-o1"] }),
        dialogue: [
          d("marn", "I'll skip the tour and visit their core.", "branchStart"),
          d("brick", "The dozer or a car will get you there.", "branchStart"),
          d("marn", "Their core has left the building. Mostly upward.", "branchComplete")
        ],
        reward: { cash: 40000, xp: 0, engineerPoints: 0, securityPoints: 1 }
      }
    },
    beats: [
      beat("a1m5", "intro", "Long lens shot across town toward Backlot Compute", "Spotlights sweep the sky above Backlot Compute. Vesper's shadow poses dramatically on a giant wall.", [
        ["vesper", "Tonight, Puddlewick witnesses my triumph!"],
        ["brick", "Tonight, Puddlewick gets twenty-four megawatts."],
        ["tavi", "Can we bring a car? Or the helicopter?"]
      ]),
      beat("a1m5", "midpoint", "Tracking shot through the rival campus gate", "The crew reaches the Backlot Compute yard, where the tall core flashes and a row of guards turns around in unison.", [
        ["marn", "We're here. Nobody seems happy to see us."],
        ["vesper", "Guards! Remove these critics from my theater!"]
      ]),
      beat("a1m5", "outro", "Close-up on a fallen stage hat", "A glittery stage hat lands in the dust. Far away, a red light turns on at the southern Overlord Systems campus.", [
        ["vesper", "Fine! I'll ask someone bigger to help."],
        ["marn", "I don't love the sound of bigger."]
      ]),
      beat("a1m5", "onFail", "Medium shot of Vesper taking a bow", "Vesper bows to an audience of Backlot Compute raiders, who applaud with great enthusiasm.", [
        ["vesper", "Thank you, thank you! Do come back again."]
      ])
    ],
    dialogue: [
      d("brick", "Build at home first. Then we visit Vesper.", "start"),
      d("tavi", "Twenty-four megawatts! Time for a field trip!", "objective:a1m5-o1"),
      d("marn", "Backlot Compute is southeast. Follow the spotlights.", "objective:a1m5-o1"),
      d("vesper", "You can't just walk in! There's a ticket booth!", "midpoint"),
      d("brick", "Remember, destroyed rivals rebuild. Don't get comfortable.", "midpoint"),
      d("tavi", "We did it! Can we take a group picture?", "complete"),
      d("marn", "Only if I can stand behind the dozer.", "complete")
    ]
  },
  {
    id: "a1m6",
    act: 1,
    title: "The Overlord's Curtain Call",
    scale: 30,
    mode: "camp",
    startCash: 500000,
    briefing: "Vesper has talked Overlord Systems into sending its biggest robot, and Lantern Yard is the target. Push the site to 30 MW, set up a defense, and send the Overlord packing in pieces.",
    objectives: [
      o("a1m6-o1", "capacity", "Bring 30 MW online", "served", 30),
      o("a1m6-o2", "build", "Build a sentry gun", "sentry", 1),
      o("a1m6-o3", "raid", "Drive off the first robot raid", "raid", 1, { after: ["a1m6-o1", "a1m6-o2"], encounter: { rival: 1, enemies: ["robot", "sprinter", "hound", "scrap"] } }),
      o("a1m6-o4", "defeat", "Defeat the Overlord", "boss", 1, { after: ["a1m6-o3"], encounter: { rival: 1, enemies: ["boss", "mite", "drone"] } }),
      o("a1m6-o5", "raid", "Clear the remaining final-raid enemies", "raid", 1, { after: ["a1m6-o4"], encounterRef: "a1m6-o4" })
    ],
    failStates: [
      timeout(600),
      blackout,
      downs(3),
      { id: "halls", type: "halls_down", text: "Both data halls collapsed.", count: 2 }
    ],
    rewards: reward(250000, 1200, 2, "act-2"),
    branch: {
      engineer: {
        objective: o("a1m6-e1", "build", "Build 3 sentry guns", "sentry", 3, { replaces: "a1m6-o2" }),
        dialogue: [
          d("tavi", "Three sentries! Left, Right, and Middle!", "branchStart"),
          d("brick", "Those are terrible names.", "branchStart"),
          d("tavi", "Middle did a great job, though!", "branchComplete")
        ],
        reward: { cash: 40000, xp: 0, engineerPoints: 2, securityPoints: 0 }
      },
      security: {
        objective: o("a1m6-s1", "defeat", "Defeat 4 Overlord robots", "robot", 4, { targets: ["robot", "sprinter", "hound", "scrap"] }),
        dialogue: [
          d("marn", "I'll handle the robots. Someone keep score.", "branchStart"),
          d("tavi", "Scorekeeping! My second-favorite job!", "branchStart"),
          d("marn", "What's my score?", "branchComplete"),
          d("tavi", "Amazing! I lost count!", "branchComplete")
        ],
        reward: { cash: 10000, xp: 200, engineerPoints: 0, securityPoints: 2 }
      }
    },
    beats: [
      beat("a1m6", "intro", "Low angle as the Overlord strides over the horizon", "At dusk, the Overlord marches toward Lantern Yard. Vesper's voice booms from a speaker strapped to the robot.", [
        ["vesper", "For my finale, a very large guest star!"],
        ["brick", "Thirty megawatts. Then we deal with that."],
        ["marn", "It's wearing a speaker. Of course it is."]
      ]),
      beat("a1m6", "midpoint", "Dutch-angle shot from behind a barrier", "The Overlord steps through a cloud of dust. Its huge foot leaves a track, and a tiny mite hops out of the footprint.", [
        ["tavi", "The Overlord is here! It's even taller up close!"],
        ["brick", "Hold the site, Boots!"]
      ]),
      beat("a1m6", "outro", "Crane shot rising over lantern-lit Lantern Yard", "The Overlord bursts into cartoon bolts and springs. Lanterns glow across the yard while Tavi adds a new floor to the lunch-menu drawing.", [
        ["vesper", "This performance will resume after a brief pause!"],
        ["brick", "Not bad, Boots. Not bad at all."],
        ["tavi", "Next stop, one hundred megawatts!"]
      ]),
      beat("a1m6", "onFail", "Static shot of the dark security office door", "The Overlord's shadow covers the yard. Marn hangs a small handwritten sign on the door.", [
        ["marn", "Closed for repairs. Reopening shortly. Very shortly."]
      ])
    ],
    dialogue: [
      d("brick", "Get those pods, generators and coolers in place.", "start"),
      d("tavi", "Thirty megawatts! That's triple our first day!", "objective:a1m6-o1"),
      d("marn", "Robots on the road. They walk like filing cabinets.", "raidStart"),
      d("brick", "Keep your blasts away from the halls.", "raidStart"),
      d("marn", "First wave's scrap. Save some energy.", "objective:a1m6-o3"),
      d("vesper", "Overlord, darling, you're blocking my light!", "objective:a1m6-o3"),
      d("tavi", "The Overlord is a pile of bolts!", "objective:a1m6-o4"),
      d("marn", "A few stragglers left. Let's finish the paperwork.", "objective:a1m6-o4"),
      d("brick", "Bureau Nine sent us a letter. Eight pages.", "complete"),
      d("marn", "Thrilling. I can hardly wait to read it.", "complete")
    ]
  }
];

// Resolve a mission for the branch chosen before play starts.
export function resolveMission(mission, path) {
  if (path !== "engineer" && path !== "security") throw new Error("Unknown branch: " + path);
  const b = mission.branch[path];
  const chosen = b.objective;
  const replacements = new Map([[chosen.replaces, chosen.id]]);
  const remap = (obj) => {
    if (!obj.after) return { ...obj };
    return { ...obj, after: obj.after.map((id) => replacements.get(id) || id) };
  };
  const objectives = mission.objectives.some((x) => x.id === chosen.replaces)
    ? mission.objectives.map((x) => (x.id === chosen.replaces ? chosen : x))
    : [...mission.objectives, chosen];
  objectives.push(...(b.extraObjectives || []));
  const dialogue = mission.dialogue.map((l) => {
    if (!l.trigger.startsWith("objective:")) return { ...l };
    const id = l.trigger.slice(10);
    return { ...l, trigger: "objective:" + (replacements.get(id) || id) };
  }).concat(b.dialogue.map((l) => ({ ...l })));
  return { ...mission, objectives: objectives.map(remap), dialogue };
}
