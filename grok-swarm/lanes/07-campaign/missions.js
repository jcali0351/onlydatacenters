// Total Demolition — Lane 7 campaign data.
// All characters, places and events are fictional. Scale is the player's home-site size in MW.

export const CHARACTERS = [
  {
    id: "brick",
    name: "Ottilie 'Brick' Bannock",
    role: "Site chief of Lantern Yard",
    voice: "Gruff, blunt and impatient. Short orders, no fuss, and affection disguised as complaints.",
    bio: "Brick runs Lantern Yard independently of Director Mara Vance's site. Brick inherited Lantern Yard, a run-down data center on the north edge of Puddlewick, and refuses to let anyone laugh at it except her. She calls every new hire 'Boots'. She plans to grow the site from 10 MW into a gigawatt campus, mostly because three rivals told her she couldn't.",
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
    arc: "Vesper Crumb joins Bureau Nine Cloud for top billing, helps it bury Lantern Yard in red tape and raids, and is dismissed when the crew reaches 100 MW.",
    status: "complete",
    missions: ["a2m1","a2m2","a2m3","a2m4","a2m5"]
  },
  {
    id: 3,
    title: "Big Bolts, Bigger Problems",
    scale: { min: 100, max: 250, label: "100–250 MW" },
    arc: "Vesper Crumb directs Overlord Systems' robot crews against Lantern Yard, only to lose control of her show and her Backlot Compute campus to Overlord.",
    status: "complete",
    missions: ["a3m1","a3m2","a3m3","a3m4","a3m5"]
  },
  {
    id: 4,
    title: "Neighborhood Expansion",
    scale: { min: 250, max: 500, label: "250–500 MW" },
    arc: "The crew helps Vesper Crumb recover Backlot Compute and links rival campuses into Lantern Yard's network, leading Vesper to offer a real alliance.",
    status: "complete",
    missions: ["a4m1","a4m2","a4m3","a4m4","a4m5"]
  },
  {
    id: 5,
    title: "One Gigawatt, Please",
    scale: { min: 500, max: 1000, label: "500–1000 MW" },
    arc: "Vesper Crumb joins Lantern Yard, rejects Overlord Systems' offer to betray the crew, and helps defeat Overlord as the campus reaches 1,000 MW and wins the race to AGI.",
    status: "complete",
    missions: ["a5m1","a5m2","a5m3","a5m4","a5m5"]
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
    briefing: "Brick heard about your work on Cold Start and Thermal Debt and picked your name from the contract board. Lantern Yard, a separate site on the edge of Puddlewick, is humming along at 8 MW, and Brick has promised the town ten. Build in front of Data hall A and Data hall B, and give every new server pod enough power and cooling.",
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
    briefing: "The new equipment installed in Lantern Yard's own server row is acting up overnight: a cooling unit is blowing warm air, a server pod is clicking, and Tavi swears both machines are just nervous. Fix the faults with the repair torch, grow to 12 MW, and prove the site can stay steady.",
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
  },
  {
    "id": "a2m1",
    "act": 2,
    "title": "Triplicate Trouble",
    "scale": 40,
    "mode": "camp",
    "startCash": 600000,
    "unitOutput": {
      "pod": 5,
      "cool": 10,
      "power": 10
    },
    "briefing": "Bureau Nine Cloud says Lantern Yard's expansion needs a live demonstration before it will be recognized. Tavi has upgraded the yard's equipment to larger units. Install the new gear, show a steady 40 MW, and ignore the paperwork pile growing by the gate.",
    "objectives": [
      {
        "id": "a2m1-o1",
        "type": "build",
        "text": "Build 2 server pods",
        "target": "pod",
        "count": 2
      },
      {
        "id": "a2m1-o2",
        "type": "capacity",
        "text": "Bring 40 MW online",
        "target": "served",
        "count": 40
      },
      {
        "id": "a2m1-o3",
        "type": "repair",
        "text": "Fix 2 faults with the repair torch",
        "target": "fault",
        "count": 2
      },
      {
        "id": "a2m1-o4",
        "type": "uptime",
        "text": "Keep uptime above 95% for 45 seconds",
        "target": "uptime",
        "count": 45,
        "threshold": 95,
        "after": [
          "a2m1-o2",
          "a2m1-o3"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 480
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      }
    ],
    "rewards": {
      "cash": 280000,
      "xp": 1300,
      "crates": 1,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a2m1-e1",
          "type": "build",
          "text": "Build 2 cooling units",
          "target": "cool",
          "count": 2,
          "replaces": "a2m1-o3"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "New cooling units! These ones are the size of wardrobes.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Wardrobes don't hum. Build them anyway.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "They're humming beautifully! Hear that?",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 60000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a2m1-s1",
          "type": "build",
          "text": "Build 3 barriers",
          "target": "wall",
          "count": 3,
          "replaces": "a2m1-o3"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Bureau agents love standing in lines. Give them barriers.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Three barriers. Straight ones, Boots.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "A very orderly row. They'll hate it.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 20000,
          "xp": 200,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a2m1-beat-intro",
        "at": "intro",
        "shot": "Close-up as a tall stack of paper lands on Brick's desk",
        "description": "The stack topples and buries Marn's coffee mug. A blue Bureau Nine banner unfurls outside the Security office.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Eight pages yesterday. Eighty today."
          },
          {
            "speaker": "marn",
            "line": "They've filed a form about my mug."
          },
          {
            "speaker": "vesper",
            "line": "Darlings! I'm Bureau Nine's new Director of Ceremonies!"
          }
        ]
      },
      {
        "id": "a2m1-beat-midpoint",
        "at": "midpoint",
        "shot": "Medium shot of Tavi presenting a larger server pod",
        "description": "Tavi pulls a cloth off a chunky new server pod. Its lights blink in a cheerful pattern.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Bigger pods! Same yard! Isn't that amazing?"
          },
          {
            "speaker": "vesper",
            "line": "Bigger? My entrance needed to be bigger."
          }
        ]
      },
      {
        "id": "a2m1-beat-outro",
        "at": "outro",
        "shot": "Wide shot of Lantern Yard with a giant rubber stamp overhead",
        "description": "A Bureau Nine drone drops an enormous paper marked PENDING onto the yard. Brick uses it as a doormat.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Forty megawatts. Put that in your files."
          },
          {
            "speaker": "vesper",
            "line": "Pending is such an unflattering word."
          }
        ]
      },
      {
        "id": "a2m1-beat-onFail",
        "at": "onFail",
        "shot": "Insert shot of an ink stamp hitting the screen",
        "description": "The screen fills with a red INCOMPLETE stamp.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Apparently we failed to initial page seventy-three."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "tavi",
        "line": "These new pods carry five megawatts each!",
        "trigger": "start"
      },
      {
        "speaker": "brick",
        "line": "Build power and cooling to match. Same as always.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Welcome, Double Stack! Welcome, Tall Stack!",
        "trigger": "objective:a2m1-o1"
      },
      {
        "speaker": "marn",
        "line": "Faults fixed. Shall I submit a report?",
        "trigger": "objective:a2m1-o3"
      },
      {
        "speaker": "brick",
        "line": "No.",
        "trigger": "objective:a2m1-o3"
      },
      {
        "speaker": "vesper",
        "line": "Bureau Nine gave me a sash. It's quite heavy.",
        "trigger": "midpoint"
      },
      {
        "speaker": "vesper",
        "line": "Enjoy your little demonstration. The next hearing is mine.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a2m2",
    "act": 2,
    "title": "Please Take a Number",
    "scale": 55,
    "mode": "camp",
    "startCash": 650000,
    "unitOutput": {
      "pod": 5,
      "cool": 10,
      "power": 10
    },
    "briefing": "Vesper has organized a Bureau Nine parade that is heading straight for Lantern Yard. Agents and drones are handing out numbered tickets to everyone they pass. Grow the site to 55 MW and send the parade home.",
    "objectives": [
      {
        "id": "a2m2-o1",
        "type": "build",
        "text": "Build 1 sentry gun",
        "target": "sentry",
        "count": 1
      },
      {
        "id": "a2m2-o2",
        "type": "capacity",
        "text": "Bring 55 MW online",
        "target": "served",
        "count": 55
      },
      {
        "id": "a2m2-o3",
        "type": "raid",
        "text": "Drive off the Bureau Nine parade raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 0,
          "enemies": [
            "agent",
            "drone",
            "marksman"
          ]
        },
        "after": [
          "a2m2-o2"
        ]
      },
      {
        "id": "a2m2-o4",
        "type": "collect",
        "text": "Collect 4 dropped loot items",
        "target": "loot",
        "count": 4
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 480
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      }
    ],
    "rewards": {
      "cash": 320000,
      "xp": 1400,
      "crates": 1,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a2m2-e1",
          "type": "build",
          "text": "Build 3 sentry guns",
          "target": "sentry",
          "count": 3,
          "replaces": "a2m2-o1"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Three sentries! They can check everyone's tickets.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Nobody here has a ticket. That's the point.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "The sentries are standing perfectly in line!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 60000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a2m2-s1",
          "type": "defeat",
          "text": "Defeat 6 agents or marksmen",
          "target": "agent",
          "count": 6,
          "targets": [
            "agent",
            "marksman"
          ],
          "replaces": "a2m2-o1"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "I'll meet the parade. I hate waiting.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Keep them away from the new pods.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Marn, you skipped the whole line!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 20000,
          "xp": 200,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a2m2-beat-intro",
        "at": "intro",
        "shot": "High shot of a perfectly straight convoy",
        "description": "Bureau Nine vehicles approach in a single file. Vesper rides on the lead vehicle beneath a canopy of blue ribbons.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Presenting the Grand Procession of Proper Procedure!"
          },
          {
            "speaker": "marn",
            "line": "They brought a parade permit. How considerate."
          },
          {
            "speaker": "brick",
            "line": "Sentries first. Then we grow."
          }
        ]
      },
      {
        "id": "a2m2-beat-midpoint",
        "at": "midpoint",
        "shot": "Tracking shot beside a row of drones",
        "description": "Drones shower the yard with paper tickets. One ticket sticks to the dozer's blade.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "I got ticket number nine hundred!"
          },
          {
            "speaker": "vesper",
            "line": "Do save that. It's a commemorative number."
          }
        ]
      },
      {
        "id": "a2m2-beat-outro",
        "at": "outro",
        "shot": "Low shot of Vesper collecting scattered tickets",
        "description": "Vesper sweeps tickets into a hat while the remaining Bureau Nine vehicles turn around in perfect unison.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "This procession was only a rehearsal."
          },
          {
            "speaker": "brick",
            "line": "Fifty-five megawatts. That wasn't a rehearsal."
          }
        ]
      },
      {
        "id": "a2m2-beat-onFail",
        "at": "onFail",
        "shot": "Static shot of the gate",
        "description": "A neat sign now hangs on Lantern Yard's gate, and the crew stands outside holding tickets.",
        "lines": [
          {
            "speaker": "marn",
            "line": "We're closed. Please come back with the correct form."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Get a defense up before that parade arrives.",
        "trigger": "start"
      },
      {
        "speaker": "marn",
        "line": "Parade approaching. Try to look unimpressed.",
        "trigger": "raidWarning"
      },
      {
        "speaker": "vesper",
        "line": "March, my beautifully filed friends!",
        "trigger": "raidStart"
      },
      {
        "speaker": "tavi",
        "line": "Fifty-five! I'm running out of lunch menu!",
        "trigger": "objective:a2m2-o2"
      },
      {
        "speaker": "marn",
        "line": "Parade's over. They left their souvenirs.",
        "trigger": "objective:a2m2-o3"
      },
      {
        "speaker": "vesper",
        "line": "The Bureau wants every ticket returned. Every single one!",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a2m3",
    "act": 2,
    "title": "Cooling by Committee",
    "scale": 70,
    "mode": "camp",
    "startCash": 700000,
    "unitOutput": {
      "pod": 5,
      "cool": 10,
      "power": 10
    },
    "briefing": "Bureau Nine's paperwork storm has clogged the cooling units, and Vesper insists every repair be approved by a committee. Fix the equipment and bring Lantern Yard to 70 MW without waiting for anyone's stamp.",
    "objectives": [
      {
        "id": "a2m3-o1",
        "type": "repair",
        "text": "Fix 3 faults with the repair torch",
        "target": "fault",
        "count": 3
      },
      {
        "id": "a2m3-o2",
        "type": "build",
        "text": "Build 2 cooling units",
        "target": "cool",
        "count": 2
      },
      {
        "id": "a2m3-o3",
        "type": "capacity",
        "text": "Bring 70 MW online",
        "target": "served",
        "count": 70
      },
      {
        "id": "a2m3-o4",
        "type": "uptime",
        "text": "Keep uptime above 95% for 60 seconds",
        "target": "uptime",
        "count": 60,
        "threshold": 95,
        "after": [
          "a2m3-o1",
          "a2m3-o3"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 480
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      }
    ],
    "rewards": {
      "cash": 360000,
      "xp": 1500,
      "crates": 1,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a2m3-e1",
          "type": "repair",
          "text": "Fix 5 faults with the repair torch",
          "target": "fault",
          "count": 5,
          "replaces": "a2m3-o1"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "I've got the torch warmed up and everything!",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Don't wait for permission. Fix what's blinking.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Five fixes! The committee can write that down.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 60000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a2m3-s1",
          "type": "raid",
          "text": "Drive off the Bureau Nine inspection raid",
          "target": "raid",
          "count": 1,
          "encounter": {
            "rival": 0,
            "enemies": [
              "agent",
              "drone",
              "bomber"
            ]
          },
          "replaces": "a2m3-o1"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "An inspection team. With bomber drones. Naturally.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "They're only here to inspect! Very loudly!",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Inspection complete. They inspected the exit.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 20000,
          "xp": 200,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a2m3-beat-intro",
        "at": "intro",
        "shot": "Close-up of a cooling fan clogged with paper",
        "description": "Sheets of paper flap inside a cooling unit. Tavi pulls out a form and sneezes.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Breezy ate a whole filing cabinet!"
          },
          {
            "speaker": "brick",
            "line": "New coolers. Fast repairs. No committees."
          },
          {
            "speaker": "vesper",
            "line": "Please remain overheated until your appointment."
          }
        ]
      },
      {
        "id": "a2m3-beat-midpoint",
        "at": "midpoint",
        "shot": "Overhead shot of the yard",
        "description": "Tavi and the crew clear paper away while a cooling unit sends up a ring of steam shaped like a stamp.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Even the steam is doing paperwork now."
          },
          {
            "speaker": "tavi",
            "line": "I think that one's a triangle. Or a hat."
          }
        ]
      },
      {
        "id": "a2m3-beat-outro",
        "at": "outro",
        "shot": "Medium two-shot of Brick and a blank clipboard",
        "description": "Brick signs a clipboard with a large X and hands it to a Bureau Nine agent, who wanders off confused.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Seventy megawatts. Approved by me."
          },
          {
            "speaker": "vesper",
            "line": "They changed my title to Assistant Director of Staples!"
          }
        ]
      },
      {
        "id": "a2m3-beat-onFail",
        "at": "onFail",
        "shot": "Close-up of Tavi holding a ringing phone",
        "description": "Tavi waits on hold beside a steaming machine.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "The hold music is playing again. That's bad."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "tavi",
        "line": "Coolant leaks and blocked fans everywhere!",
        "trigger": "start"
      },
      {
        "speaker": "brick",
        "line": "Watch the warning signs, Boots.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Fresh coolers! Hello, Chilly and Chillier!",
        "trigger": "objective:a2m3-o2"
      },
      {
        "speaker": "brick",
        "line": "Seventy. Now keep it steady.",
        "trigger": "objective:a2m3-o3"
      },
      {
        "speaker": "vesper",
        "line": "I requested a spotlight. They sent a desk lamp.",
        "trigger": "midpoint"
      },
      {
        "speaker": "marn",
        "line": "Steady site. Unsteady rival. Good afternoon.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a2m4",
    "act": 2,
    "title": "Demolition Permit Pending",
    "scale": 85,
    "mode": "demo",
    "unitOutput": {
      "pod": 5,
      "cool": 10,
      "power": 10
    },
    "briefing": "Puddlewick has finally approved clearing another empty block for Lantern Yard, but Vesper claims the approval belongs to her. Get into the dozer and flatten the closed block before she turns it into a stage.",
    "objectives": [
      {
        "id": "a2m4-o1",
        "type": "drive",
        "text": "Get into the dozer",
        "target": "dozer",
        "count": 1
      },
      {
        "id": "a2m4-o2",
        "type": "destroy",
        "text": "Flatten 6 buildings with the dozer",
        "target": "building",
        "count": 6,
        "method": "dozer"
      },
      {
        "id": "a2m4-o3",
        "type": "defeat",
        "text": "Defeat 7 enemies",
        "target": "any",
        "count": 7
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 180
      },
      {
        "id": "dozer",
        "type": "dozer_destroyed",
        "text": "The dozer was wrecked.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 1
      }
    ],
    "rewards": {
      "cash": 400000,
      "xp": 1600,
      "crates": 1,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a2m4-e1",
          "type": "score",
          "text": "Reach $5,000,000 in demolition damage",
          "target": "damage",
          "count": 5000000,
          "replaces": "a2m4-o2"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Nugget's getting a fresh coat of polish after this!",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Polish later. Demolish now.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Look at all that lovely empty space!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 60000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a2m4-s1",
          "type": "defeat",
          "text": "Defeat 10 enemies",
          "target": "any",
          "count": 10,
          "replaces": "a2m4-o3"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Vesper's crew didn't check the posted hours.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Then help them leave early.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Site's clear. The posted hours remain unchanged.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 20000,
          "xp": 200,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a2m4-beat-intro",
        "at": "intro",
        "shot": "Wide shot of an empty block decorated with curtains",
        "description": "Vesper has hung stage curtains across abandoned buildings marked for demolition. The dozer rolls into frame.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Stop! This block is my new theater district!"
          },
          {
            "speaker": "brick",
            "line": "Town says it's ours to clear. Go, Boots."
          }
        ]
      },
      {
        "id": "a2m4-beat-midpoint",
        "at": "midpoint",
        "shot": "Slow-motion shot through falling curtains",
        "description": "A building crumbles into chunky blocks, and the curtains flutter down over a group of retreating raiders.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Curtains down! Literally!"
          },
          {
            "speaker": "marn",
            "line": "I'll try not to applaud while driving."
          }
        ]
      },
      {
        "id": "a2m4-beat-outro",
        "at": "outro",
        "shot": "Crane shot revealing the cleared ground",
        "description": "The dozer parks beside a lone curtain rod. Brick plants a Lantern Yard flag in the dust.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Good. Builders can take it from here."
          },
          {
            "speaker": "vesper",
            "line": "Fine! I'll take my talents somewhere with real power."
          }
        ]
      },
      {
        "id": "a2m4-beat-onFail",
        "at": "onFail",
        "shot": "Close-up of the dozer covered in curtain fabric",
        "description": "The dozer sits motionless under a heap of red velvet.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Nugget looks like a very sad ghost."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Empty buildings only. Same rules as before.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Boost makes Nugget very happy!",
        "trigger": "start"
      },
      {
        "speaker": "vesper",
        "line": "You'll regret touching my velvet!",
        "trigger": "midpoint"
      },
      {
        "speaker": "marn",
        "line": "Heat's rising. More of them are coming.",
        "trigger": "midpoint"
      },
      {
        "speaker": "marn",
        "line": "That's enough interruptions for one demolition.",
        "trigger": "objective:a2m4-o3"
      },
      {
        "speaker": "brick",
        "line": "Pack it up. Eighty-five megawatts is next.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a2m5",
    "act": 2,
    "title": "The Hundred-Megawatt Hearing",
    "scale": 100,
    "mode": "camp",
    "startCash": 800000,
    "unitOutput": {
      "pod": 5,
      "cool": 10,
      "power": 10
    },
    "briefing": "Bureau Nine Cloud is holding a final hearing to decide whether Lantern Yard can keep growing. Vesper is the star witness, and the Bureau has brought a tank. Reach 100 MW, then settle the matter at Bureau Nine's campus.",
    "objectives": [
      {
        "id": "a2m5-o1",
        "type": "capacity",
        "text": "Bring 100 MW online",
        "target": "served",
        "count": 100
      },
      {
        "id": "a2m5-o2",
        "type": "raid",
        "text": "Drive off the Bureau Nine tank raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 0,
          "enemies": [
            "agent",
            "tank",
            "drone",
            "riot"
          ]
        },
        "after": [
          "a2m5-o1"
        ]
      },
      {
        "id": "a2m5-o3",
        "type": "defeat_rival",
        "text": "Defeat Bureau Nine Cloud or take over its campus",
        "target": "rival",
        "count": 1,
        "rival": 0,
        "after": [
          "a2m5-o2"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 600
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      },
      {
        "id": "rival_agi",
        "type": "rival_agi",
        "text": "A rival completed its AGI first."
      }
    ],
    "rewards": {
      "cash": 590000,
      "xp": 2000,
      "crates": 3,
      "unlock": "act-3"
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a2m5-e1",
          "type": "capture",
          "text": "Clear the guards and take over Bureau Nine Cloud from its yard ring",
          "target": "rival",
          "count": 1,
          "rival": 0,
          "replaces": "a2m5-o3",
          "after": [
            "a2m5-o2"
          ]
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "If we take their campus, we could file things properly!",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "We are not filing anything properly.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Their campus is ours! So many filing cabinets!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 60000,
          "xp": 0,
          "engineerPoints": 2,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a2m5-s1",
          "type": "destroy",
          "text": "Destroy the Bureau Nine Cloud core",
          "target": "core",
          "count": 1,
          "rival": 0,
          "replaces": "a2m5-o3",
          "after": [
            "a2m5-o2"
          ]
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "I'll let their core hear our closing argument.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Make it short.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Case closed. Core gone.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 20000,
          "xp": 200,
          "engineerPoints": 0,
          "securityPoints": 2
        }
      }
    },
    "beats": [
      {
        "id": "a2m5-beat-intro",
        "at": "intro",
        "shot": "Wide shot of Bureau Nine's blue campus",
        "description": "A giant desk stands in the Bureau Nine yard. Vesper practices a speech in front of a mirror held by two agents.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Today, I testify against Lantern Yard's dreadful success!"
          },
          {
            "speaker": "brick",
            "line": "Boots, get us to a hundred first."
          },
          {
            "speaker": "tavi",
            "line": "A hundred megawatts! My chart needs a bigger lunch!"
          }
        ]
      },
      {
        "id": "a2m5-beat-midpoint",
        "at": "midpoint",
        "shot": "Low angle on the Bureau Nine tank",
        "description": "A tank rolls toward Lantern Yard with a clipboard strapped to its turret.",
        "lines": [
          {
            "speaker": "marn",
            "line": "The tank has a clipboard. I'm officially concerned."
          },
          {
            "speaker": "vesper",
            "line": "Proceed with the heavily armored questioning!"
          }
        ]
      },
      {
        "id": "a2m5-beat-outro",
        "at": "outro",
        "shot": "Medium shot of Vesper outside Bureau Nine",
        "description": "Vesper stands at the roadside holding a box of belongings. Her sash has been replaced by a termination notice.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Dismissed! For excessive confetti! Can you imagine?"
          },
          {
            "speaker": "marn",
            "line": "Easily."
          },
          {
            "speaker": "vesper",
            "line": "Overlord Systems will appreciate an artist like me."
          }
        ]
      },
      {
        "id": "a2m5-beat-onFail",
        "at": "onFail",
        "shot": "Close-up of a judge's gavel made from a rubber stamp",
        "description": "The stamp slams down on a Lantern Yard drawing.",
        "lines": [
          {
            "speaker": "brick",
            "line": "We're not done. Back to work, Boots."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "A hundred megawatts. Make every pod count.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "One hundred! One hundred! Somebody write it down!",
        "trigger": "objective:a2m5-o1"
      },
      {
        "speaker": "marn",
        "line": "Tank and company coming up the road.",
        "trigger": "raidStart"
      },
      {
        "speaker": "brick",
        "line": "Bureau Nine is west of town. Move out.",
        "trigger": "objective:a2m5-o2"
      },
      {
        "speaker": "vesper",
        "line": "Objection! You can't object to my objection!",
        "trigger": "midpoint"
      },
      {
        "speaker": "brick",
        "line": "Bureau Nine's done for now. Eat something, Boots.",
        "trigger": "complete"
      },
      {
        "speaker": "marn",
        "line": "The hearing has been postponed. Indefinitely, it seems.",
        "trigger": "fail"
      }
    ]
  },
  {
    "id": "a3m1",
    "act": 3,
    "title": "Scrap Happens",
    "scale": 130,
    "mode": "camp",
    "startCash": 900000,
    "unitOutput": {
      "pod": 15,
      "cool": 30,
      "power": 30
    },
    "briefing": "Vesper Crumb is now directing shows for Overlord Systems, and her dancers are scrap robots. Lantern Yard needs to reach 130 MW with its newly upgraded equipment while holding off the first robotic rehearsal.",
    "objectives": [
      {
        "id": "a3m1-o1",
        "type": "build",
        "text": "Build 2 generators",
        "target": "power",
        "count": 2
      },
      {
        "id": "a3m1-o2",
        "type": "capacity",
        "text": "Bring 130 MW online",
        "target": "served",
        "count": 130
      },
      {
        "id": "a3m1-o3",
        "type": "raid",
        "text": "Drive off the Overlord Systems raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "scrap",
            "mite",
            "robot"
          ]
        },
        "after": [
          "a3m1-o2"
        ]
      },
      {
        "id": "a3m1-o4",
        "type": "collect",
        "text": "Collect 4 dropped loot items",
        "target": "loot",
        "count": 4
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 510
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      }
    ],
    "rewards": {
      "cash": 400000,
      "xp": 1600,
      "crates": 1,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a3m1-e1",
          "type": "repair",
          "text": "Fix 3 faults with the repair torch",
          "target": "fault",
          "count": 3,
          "replaces": "a3m1-o4"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "If any robot drops a friendly part, save it!",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "There's no such thing as a friendly part.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Everything's fixed! I saved one slightly friendly bolt.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 90000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a3m1-s1",
          "type": "defeat",
          "text": "Defeat 8 scrap robots or mites",
          "target": "scrap",
          "count": 8,
          "targets": [
            "scrap",
            "mite"
          ],
          "replaces": "a3m1-o4"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Watch your ankles. The small ones bite boots.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Wear the thick boots! I told you!",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Ankles intact. Robots considerably less so.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 30000,
          "xp": 300,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a3m1-beat-intro",
        "at": "intro",
        "shot": "Wide shot of Overlord Systems under red stage lights",
        "description": "Scrap robots dance in crooked rows while Vesper conducts them with a glittering baton.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Overlord Systems presents: Vesper and the Robotic Revue!"
          },
          {
            "speaker": "tavi",
            "line": "They have little bow ties!"
          },
          {
            "speaker": "brick",
            "line": "They have little weapons. Focus, Tavi."
          }
        ]
      },
      {
        "id": "a3m1-beat-midpoint",
        "at": "midpoint",
        "shot": "Close-up of a mite wearing a bow tie",
        "description": "The mite bumps into Tavi's boot and beeps. Tavi crouches down, delighted.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "This one likes me! Can I keep it?"
          },
          {
            "speaker": "marn",
            "line": "It's chewing on your boot."
          }
        ]
      },
      {
        "id": "a3m1-beat-outro",
        "at": "outro",
        "shot": "Wide shot of the yard after the raid",
        "description": "The remaining robots march away out of step. Vesper tosses her baton, which bonks a scrap robot on the head.",
        "lines": [
          {
            "speaker": "brick",
            "line": "One hundred thirty megawatts. Revue's over."
          },
          {
            "speaker": "vesper",
            "line": "Uncultured! The next act has much bigger bolts."
          }
        ]
      },
      {
        "id": "a3m1-beat-onFail",
        "at": "onFail",
        "shot": "Shot of robots dancing on a silent generator",
        "description": "The yard is dark except for the robots' glowing bow ties.",
        "lines": [
          {
            "speaker": "marn",
            "line": "They're still dancing. I almost respect that."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "tavi",
        "line": "New generators are ready for even bigger pods!",
        "trigger": "start"
      },
      {
        "speaker": "brick",
        "line": "Fifteen megawatts a pod now. Don't mix up the meter.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Generators up! Meet Thunder and Light Thunder!",
        "trigger": "objective:a3m1-o1"
      },
      {
        "speaker": "marn",
        "line": "Robots incoming. Some are wearing sequins.",
        "trigger": "raidWarning"
      },
      {
        "speaker": "vesper",
        "line": "And five, six, seven, eight! Attack!",
        "trigger": "raidStart"
      },
      {
        "speaker": "tavi",
        "line": "That was a surprisingly good dance number.",
        "trigger": "objective:a3m1-o3"
      },
      {
        "speaker": "vesper",
        "line": "Mark my words, Lantern Yard. I'm just warming up.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a3m2",
    "act": 3,
    "title": "Who Let the Hounds Out",
    "scale": 160,
    "mode": "camp",
    "startCash": 950000,
    "unitOutput": {
      "pod": 15,
      "cool": 30,
      "power": 30
    },
    "briefing": "Overlord Systems has released a pack of robotic hounds and sprinters across Puddlewick. Vesper calls them her chorus line. Build defenses, bring the site to 160 MW, and stop the pack before it chews through the yard.",
    "objectives": [
      {
        "id": "a3m2-o1",
        "type": "build",
        "text": "Build 3 barriers",
        "target": "wall",
        "count": 3
      },
      {
        "id": "a3m2-o2",
        "type": "capacity",
        "text": "Bring 160 MW online",
        "target": "served",
        "count": 160
      },
      {
        "id": "a3m2-o3",
        "type": "raid",
        "text": "Drive off the robotic hound pack",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "hound",
            "sprinter",
            "stalker"
          ]
        },
        "after": [
          "a3m2-o1",
          "a3m2-o2"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 510
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      }
    ],
    "rewards": {
      "cash": 440000,
      "xp": 1700,
      "crates": 1,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a3m2-e1",
          "type": "build",
          "text": "Build 3 sentry guns",
          "target": "sentry",
          "count": 3,
          "replaces": "a3m2-o1"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Sentries can see the fast ones better than me.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Three sentries, facing the road.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "All three sentries are wagging! Well, rotating.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 90000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a3m2-s1",
          "type": "build",
          "text": "Build 5 barriers",
          "target": "wall",
          "count": 5,
          "replaces": "a3m2-o1"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Five barriers should teach those hounds some manners.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Could one barrier have a tiny dog door?",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "No dog door. The chorus line is very disappointed.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 30000,
          "xp": 300,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a3m2-beat-intro",
        "at": "intro",
        "shot": "Tracking shot at ground level",
        "description": "Robotic hounds race down a street, each trailing a ribbon. Vesper follows on a rolling platform pushed by two scrap robots.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Behold my chorus! They're fast, fierce, and fluffy-free!"
          },
          {
            "speaker": "tavi",
            "line": "They don't look fluffy, but I still want one."
          },
          {
            "speaker": "brick",
            "line": "Walls up, Boots. Now."
          }
        ]
      },
      {
        "id": "a3m2-beat-midpoint",
        "at": "midpoint",
        "shot": "Slow-motion side shot of a barrier",
        "description": "A hound leaps at a barrier, bounces off, and lands in a heap with two sprinters.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Excellent choreography. Very accidental."
          },
          {
            "speaker": "vesper",
            "line": "Again! From the top! And less bouncing!"
          }
        ]
      },
      {
        "id": "a3m2-beat-outro",
        "at": "outro",
        "shot": "Medium shot of Tavi holding a loose robotic tail",
        "description": "The tail wags once and goes limp. Tavi puts it gently into a box labeled Lost and Found.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Someone might come back for this."
          },
          {
            "speaker": "brick",
            "line": "Nobody's coming back for a robot tail."
          }
        ]
      },
      {
        "id": "a3m2-beat-onFail",
        "at": "onFail",
        "shot": "Wide shot of hounds circling the quiet yard",
        "description": "The hounds sit in a circle and howl electronically.",
        "lines": [
          {
            "speaker": "marn",
            "line": "They've formed a singing club. In our yard."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Hounds are fast. Don't give them a straight path.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "One sixty! The whole yard is buzzing!",
        "trigger": "objective:a3m2-o2"
      },
      {
        "speaker": "marn",
        "line": "Pack incoming. Hold onto your trousers.",
        "trigger": "raidWarning"
      },
      {
        "speaker": "vesper",
        "line": "Chorus line, please devour their confidence!",
        "trigger": "raidStart"
      },
      {
        "speaker": "marn",
        "line": "Pack's gone. I found three bite marks in the gate.",
        "trigger": "objective:a3m2-o3"
      },
      {
        "speaker": "brick",
        "line": "Good. Feed yourself, Tavi. Not the robots.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a3m3",
    "act": 3,
    "title": "Airbound Audition",
    "scale": 190,
    "mode": "camp",
    "startCash": 1000000,
    "unitOutput": {
      "pod": 15,
      "cool": 30,
      "power": 30
    },
    "briefing": "Vesper has sent a fleet of drones and bombers to perform an aerial show over Lantern Yard. Take the helicopter to help Marn clear the skies, then bring the home site up to 190 MW.",
    "objectives": [
      {
        "id": "a3m3-o1",
        "type": "drive",
        "text": "Get into the helicopter",
        "target": "heli",
        "count": 1
      },
      {
        "id": "a3m3-o2",
        "type": "raid",
        "text": "Drive off the aerial drone raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "drone",
            "bomber",
            "drone"
          ]
        },
        "after": [
          "a3m3-o1"
        ]
      },
      {
        "id": "a3m3-o3",
        "type": "defeat",
        "text": "Defeat 6 drones or bomber drones",
        "target": "drone",
        "count": 6,
        "targets": [
          "drone",
          "bomber"
        ]
      },
      {
        "id": "a3m3-o4",
        "type": "capacity",
        "text": "Bring 190 MW online",
        "target": "served",
        "count": 190
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 510
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      }
    ],
    "rewards": {
      "cash": 480000,
      "xp": 1800,
      "crates": 1,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a3m3-e1",
          "type": "build",
          "text": "Build 2 sentry guns",
          "target": "sentry",
          "count": 2,
          "replaces": "a3m3-o3"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Two sentries will guard home while you're flying!",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Land before you build. Please.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Home guard is ready! And the landing was almost smooth!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 90000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a3m3-s1",
          "type": "defeat",
          "text": "Defeat 10 drones or bomber drones",
          "target": "drone",
          "count": 10,
          "targets": [
            "drone",
            "bomber"
          ],
          "replaces": "a3m3-o3"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Ten drones. I'll count them as they fall.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Try to catch a small one! Gently!",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Ten down. None gently, I'm afraid.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 30000,
          "xp": 300,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a3m3-beat-intro",
        "at": "intro",
        "shot": "Upward shot from Lantern Yard",
        "description": "Drones form a giant V in the sky, trailing colored smoke. The helicopter waits at the west side of the yard.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Look up, Puddlewick! My aerial masterpiece begins!"
          },
          {
            "speaker": "tavi",
            "line": "We get to fly the helicopter? Really?"
          },
          {
            "speaker": "brick",
            "line": "You fly. Tavi stays on the ground."
          }
        ]
      },
      {
        "id": "a3m3-beat-midpoint",
        "at": "midpoint",
        "shot": "Aerial shot alongside the helicopter",
        "description": "The helicopter banks past a cluster of drones. Below, Lantern Yard's server pods look like toy bricks.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Try to hit the drones, not the clouds."
          },
          {
            "speaker": "tavi",
            "line": "The clouds are doing their best!"
          }
        ]
      },
      {
        "id": "a3m3-beat-outro",
        "at": "outro",
        "shot": "Wide shot of the helicopter landing",
        "description": "The helicopter settles onto the yard. A single drone drifts down and lands on Tavi's head, then powers off.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "I think it chose me."
          },
          {
            "speaker": "brick",
            "line": "Put it in the lost and found."
          }
        ]
      },
      {
        "id": "a3m3-beat-onFail",
        "at": "onFail",
        "shot": "Shot from below as the sky fills with smoke letters",
        "description": "The drones write VESPER across the sky in huge letters.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "A sold-out performance! Thank you, everyone!"
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "marn",
        "line": "Helicopter's on the west side of the yard.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "You're flying! Wave if you can hear me!",
        "trigger": "objective:a3m3-o1"
      },
      {
        "speaker": "vesper",
        "line": "Drones, form a dramatic spiral!",
        "trigger": "raidStart"
      },
      {
        "speaker": "marn",
        "line": "Airspace is quieter. Much better.",
        "trigger": "objective:a3m3-o2"
      },
      {
        "speaker": "brick",
        "line": "One ninety on the ground. Good flying.",
        "trigger": "objective:a3m3-o4"
      },
      {
        "speaker": "vesper",
        "line": "You ruined my finale! The smoke was expensive!",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a3m4",
    "act": 3,
    "title": "Hot Under the Bolts",
    "scale": 220,
    "mode": "camp",
    "startCash": 1050000,
    "unitOutput": {
      "pod": 15,
      "cool": 30,
      "power": 30
    },
    "briefing": "Overlord Systems is pushing its robots hard, and Vesper's private messages to her crew suggest she is no longer in charge of the show. Keep Lantern Yard cool and steady at 220 MW while gunner robots and pyros test the defenses.",
    "objectives": [
      {
        "id": "a3m4-o1",
        "type": "repair",
        "text": "Fix 3 faults with the repair torch",
        "target": "fault",
        "count": 3
      },
      {
        "id": "a3m4-o2",
        "type": "build",
        "text": "Build 2 cooling units",
        "target": "cool",
        "count": 2
      },
      {
        "id": "a3m4-o3",
        "type": "capacity",
        "text": "Bring 220 MW online",
        "target": "served",
        "count": 220
      },
      {
        "id": "a3m4-o4",
        "type": "raid",
        "text": "Drive off the Overlord Systems raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "gunner",
            "pyro",
            "robot"
          ]
        },
        "after": [
          "a3m4-o3"
        ]
      },
      {
        "id": "a3m4-o5",
        "type": "uptime",
        "text": "Keep uptime above 95% for 45 seconds",
        "target": "uptime",
        "count": 45,
        "threshold": 95,
        "after": [
          "a3m4-o1",
          "a3m4-o4"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 510
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      }
    ],
    "rewards": {
      "cash": 520000,
      "xp": 1900,
      "crates": 1,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a3m4-e1",
          "type": "repair",
          "text": "Fix 4 faults with the repair torch",
          "target": "fault",
          "count": 4,
          "replaces": "a3m4-o1"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Cooling first, then more cooling. That's my motto.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Your motto changes every morning.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "All cool! Every machine is happy again.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 90000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a3m4-s1",
          "type": "defeat",
          "text": "Defeat 5 gunner robots or robots",
          "target": "gunner",
          "count": 5,
          "targets": [
            "gunner",
            "robot"
          ],
          "replaces": "a3m4-o1"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Heavy robots today. Bring patience and ammunition.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "And don't stand near the pyro.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Heavy robots, heavy mess. All handled.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 30000,
          "xp": 300,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a3m4-beat-intro",
        "at": "intro",
        "shot": "Interior-style shot through the Security office window",
        "description": "Marn watches a screen showing Vesper arguing with a towering Overlord robot. The robot switches off her microphone.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Vesper's new boss just muted her."
          },
          {
            "speaker": "tavi",
            "line": "Is that allowed? She loves microphones."
          },
          {
            "speaker": "brick",
            "line": "Not our problem. Our coolers are."
          }
        ]
      },
      {
        "id": "a3m4-beat-midpoint",
        "at": "midpoint",
        "shot": "Medium shot of Vesper behind a robot formation",
        "description": "Vesper tries to step in front of the robots, but they march past and leave her in a cloud of dust.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Excuse me! The director walks in front!"
          },
          {
            "speaker": "vesper",
            "line": "Why is nobody listening to me?"
          }
        ]
      },
      {
        "id": "a3m4-beat-outro",
        "at": "outro",
        "shot": "Wide shot of cooling units venting gentle steam",
        "description": "Lantern Yard runs smoothly. In the distance, an Overlord truck carries a Backlot Compute sign toward the south.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Was that Vesper's sign on that truck?"
          },
          {
            "speaker": "marn",
            "line": "Looks like Overlord is redecorating her campus."
          }
        ]
      },
      {
        "id": "a3m4-beat-onFail",
        "at": "onFail",
        "shot": "Close-up of a melting bow tie on hot pavement",
        "description": "Steam obscures the camera as a warning lamp flashes.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Too hot! Even my clipboard needs a break."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Fix the faults before they turn into bigger faults.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Coolers installed! These twins are named Ice and Cube.",
        "trigger": "objective:a3m4-o2"
      },
      {
        "speaker": "brick",
        "line": "Two twenty. Get ready for company.",
        "trigger": "objective:a3m4-o3"
      },
      {
        "speaker": "vesper",
        "line": "Robots, please follow the stage directions! Any directions!",
        "trigger": "raidStart"
      },
      {
        "speaker": "marn",
        "line": "Raid cleared. Vesper sounded almost worried.",
        "trigger": "objective:a3m4-o4"
      },
      {
        "speaker": "vesper",
        "line": "This is fine. Everything backstage is completely fine.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a3m5",
    "act": 3,
    "title": "The Director Gets Directed",
    "scale": 250,
    "mode": "camp",
    "startCash": 1100000,
    "unitOutput": {
      "pod": 15,
      "cool": 30,
      "power": 30
    },
    "briefing": "Overlord Systems has taken control of Vesper's equipment and is sending an Overlord robot to crush Lantern Yard's growth. Reach 250 MW and defeat the giant. What happens to Vesper after that is anyone's guess.",
    "objectives": [
      {
        "id": "a3m5-o1",
        "type": "build",
        "text": "Build 2 sentry guns",
        "target": "sentry",
        "count": 2
      },
      {
        "id": "a3m5-o2",
        "type": "capacity",
        "text": "Bring 250 MW online",
        "target": "served",
        "count": 250
      },
      {
        "id": "a3m5-o3",
        "type": "raid",
        "text": "Drive off the Overlord Systems raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "robot",
            "hound",
            "gunner"
          ]
        },
        "after": [
          "a3m5-o1",
          "a3m5-o2"
        ]
      },
      {
        "id": "a3m5-o4",
        "type": "defeat",
        "text": "Defeat the Overlord",
        "target": "boss",
        "count": 1,
        "after": [
          "a3m5-o3"
        ],
        "encounter": {
          "rival": 1,
          "enemies": [
            "boss",
            "scrap",
            "mite",
            "sprinter"
          ]
        }
      },
      {
        "id": "a3m5-o5",
        "type": "raid",
        "text": "Clear the remaining enemies from the Overlord raid",
        "target": "raid",
        "count": 1,
        "after": [
          "a3m5-o4"
        ],
        "encounterRef": "a3m5-o4"
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 600
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 3
      }
    ],
    "rewards": {
      "cash": 710000,
      "xp": 2300,
      "crates": 3,
      "unlock": "act-4"
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a3m5-e1",
          "type": "build",
          "text": "Build 4 sentry guns",
          "target": "sentry",
          "count": 4,
          "replaces": "a3m5-o1"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Four sentries! A whole little orchestra!",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Make sure they shoot better than they sing.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "The orchestra is ready for its big concert!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 90000,
          "xp": 0,
          "engineerPoints": 2,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a3m5-s1",
          "type": "drive",
          "text": "Get into the armored vehicle",
          "target": "ifv",
          "count": 1,
          "replaces": "a3m5-o1"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "The armored vehicle is on the east side. Useful, that.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Use whatever gets those robots off my yard.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Comfy ride. Noisy, but comfy.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 30000,
          "xp": 300,
          "engineerPoints": 0,
          "securityPoints": 2
        }
      }
    },
    "beats": [
      {
        "id": "a3m5-beat-intro",
        "at": "intro",
        "shot": "Wide night shot of the southern road",
        "description": "The Overlord advances with rows of robots. Vesper walks far behind, carrying her own megaphone.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "For the record, this staging is not mine!"
          },
          {
            "speaker": "brick",
            "line": "Two fifty, Boots. Then knock that giant down."
          }
        ]
      },
      {
        "id": "a3m5-beat-midpoint",
        "at": "midpoint",
        "shot": "Low hero shot as the Overlord raises both arms",
        "description": "The Overlord's chest screen shows a canceled poster with Vesper's face crossed out.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Overlord canceled Vesper? That's rude!"
          },
          {
            "speaker": "vesper",
            "line": "It canceled my entire season!"
          }
        ]
      },
      {
        "id": "a3m5-beat-outro",
        "at": "outro",
        "shot": "Medium shot of Vesper at Lantern Yard's gate",
        "description": "The Overlord lies in pieces. Vesper stands outside the gate without her usual glitter, holding a bent baton.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Overlord has taken Backlot Compute. My home."
          },
          {
            "speaker": "brick",
            "line": "And you came here because?"
          },
          {
            "speaker": "vesper",
            "line": "Because you're the only people who keep beating it."
          }
        ]
      },
      {
        "id": "a3m5-beat-onFail",
        "at": "onFail",
        "shot": "Wide shot of the Overlord standing over the yard",
        "description": "The Overlord plants a red flag in front of Data hall A.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Well. That's a very large flag."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Build up. Don't waste time admiring the robots.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Two hundred fifty megawatts! Quarter of a gigawatt!",
        "trigger": "objective:a3m5-o2"
      },
      {
        "speaker": "marn",
        "line": "Robot crew at the gate.",
        "trigger": "raidStart"
      },
      {
        "speaker": "brick",
        "line": "Here comes the big one. Spread out!",
        "trigger": "objective:a3m5-o3"
      },
      {
        "speaker": "tavi",
        "line": "Giant down! Little robots still everywhere!",
        "trigger": "objective:a3m5-o4"
      },
      {
        "speaker": "marn",
        "line": "Vesper is waiting at the gate. Should we offer tea?",
        "trigger": "complete"
      },
      {
        "speaker": "brick",
        "line": "Offer a chair. Tea is earned.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a4m1",
    "act": 4,
    "title": "A Very Reluctant Guest",
    "scale": 300,
    "mode": "camp",
    "startCash": 1200000,
    "unitOutput": {
      "pod": 25,
      "cool": 50,
      "power": 50
    },
    "briefing": "Vesper is sheltering at Lantern Yard, and she has opinions about everything. Brick has agreed to help her win back Backlot Compute if Vesper works for her keep. Expand to 300 MW and defend the yard from Overlord's search party.",
    "objectives": [
      {
        "id": "a4m1-o1",
        "type": "build",
        "text": "Build 2 server pods",
        "target": "pod",
        "count": 2
      },
      {
        "id": "a4m1-o2",
        "type": "capacity",
        "text": "Bring 300 MW online",
        "target": "served",
        "count": 300
      },
      {
        "id": "a4m1-o3",
        "type": "raid",
        "text": "Drive off the Overlord Systems raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "stalker",
            "hound",
            "marksman",
            "robot"
          ]
        },
        "after": [
          "a4m1-o2"
        ]
      },
      {
        "id": "a4m1-o4",
        "type": "collect",
        "text": "Collect 3 dropped loot items",
        "target": "loot",
        "count": 3
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 540
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 4
      }
    ],
    "rewards": {
      "cash": 550000,
      "xp": 1900,
      "crates": 2,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a4m1-e1",
          "type": "build",
          "text": "Build 2 generators",
          "target": "power",
          "count": 2,
          "replaces": "a4m1-o4"
        },
        "dialogue": [
          {
            "speaker": "vesper",
            "line": "Those generators could use a more dramatic paint color.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Vesper, do you want to name one?",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "I named the generator Magnificence. You're welcome.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 120000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a4m1-s1",
          "type": "defeat",
          "text": "Defeat 6 stalkers or marksmen",
          "target": "stalker",
          "count": 6,
          "targets": [
            "stalker",
            "marksman"
          ],
          "replaces": "a4m1-o4"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Vesper, stay behind the barriers. Preferably quietly.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Quietly is not one of my talents.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Search party found the way out.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 40000,
          "xp": 400,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a4m1-beat-intro",
        "at": "intro",
        "shot": "Medium shot inside the Security office",
        "description": "Vesper sits on a folding chair while Tavi offers her a mug. Brick points to a broom.",
        "lines": [
          {
            "speaker": "brick",
            "line": "You want our help? Sweep the yard."
          },
          {
            "speaker": "vesper",
            "line": "Sweeping. How humiliating. Where do you keep the good brooms?"
          },
          {
            "speaker": "tavi",
            "line": "She can use my spare broom! It's pink!"
          }
        ]
      },
      {
        "id": "a4m1-beat-midpoint",
        "at": "midpoint",
        "shot": "Wide shot of Overlord robots at the gate",
        "description": "Stalkers peer over the gate. Vesper hides behind the dozer, still holding the pink broom.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Those are Overlord's scouts. They're looking for me."
          },
          {
            "speaker": "marn",
            "line": "Then let's give them nothing interesting to find."
          }
        ]
      },
      {
        "id": "a4m1-beat-outro",
        "at": "outro",
        "shot": "Two-shot of Brick and Vesper beside the new pods",
        "description": "The yard is calm. Vesper has swept the dust into a perfect star shape.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Not bad sweeping."
          },
          {
            "speaker": "vesper",
            "line": "It was a performance piece."
          },
          {
            "speaker": "tavi",
            "line": "Three hundred megawatts! Vesper, look at my chart!"
          }
        ]
      },
      {
        "id": "a4m1-beat-onFail",
        "at": "onFail",
        "shot": "Close-up of the pink broom lying in the yard",
        "description": "An Overlord drone carries away Vesper's spare hat.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "My hat! Even my spare hats are irreplaceable!"
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Boots, ignore Vesper's decorating advice.",
        "trigger": "start"
      },
      {
        "speaker": "vesper",
        "line": "The advice is free. Normally I charge.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Two new pods! Each one does twenty-five megawatts!",
        "trigger": "objective:a4m1-o1"
      },
      {
        "speaker": "marn",
        "line": "Overlord scouts coming in.",
        "trigger": "raidStart"
      },
      {
        "speaker": "vesper",
        "line": "They've gone. I wasn't hiding. I was crouching strategically.",
        "trigger": "objective:a4m1-o3"
      },
      {
        "speaker": "vesper",
        "line": "Backlot is next. Please don't scratch anything there.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a4m2",
    "act": 4,
    "title": "Back to Backlot",
    "scale": 350,
    "mode": "camp",
    "startCash": 1250000,
    "unitOutput": {
      "pod": 25,
      "cool": 50,
      "power": 50
    },
    "briefing": "Overlord Systems has filled Backlot Compute with its robots. Bring Lantern Yard to 350 MW, then cross town and drive Overlord's forces out of Vesper's old campus.",
    "objectives": [
      {
        "id": "a4m2-o1",
        "type": "capacity",
        "text": "Bring 350 MW online",
        "target": "served",
        "count": 350
      },
      {
        "id": "a4m2-o2",
        "type": "raid",
        "text": "Drive off the Overlord roadblock raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "scrap",
            "robot",
            "drone"
          ]
        },
        "after": [
          "a4m2-o1"
        ]
      },
      {
        "id": "a4m2-o3",
        "type": "defeat_rival",
        "text": "Defeat Backlot Compute or take over its campus",
        "target": "rival",
        "count": 1,
        "rival": 2,
        "after": [
          "a4m2-o2"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 600
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 4
      },
      {
        "id": "rival_agi",
        "type": "rival_agi",
        "text": "A rival completed its AGI first."
      }
    ],
    "rewards": {
      "cash": 590000,
      "xp": 2000,
      "crates": 2,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a4m2-e1",
          "type": "capture",
          "text": "Clear the guards and take over Backlot Compute from its yard ring",
          "target": "rival",
          "count": 1,
          "rival": 2,
          "replaces": "a4m2-o3",
          "after": [
            "a4m2-o2"
          ]
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Let's take over Backlot gently. Vesper's props are there!",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Gently? You may use reasonable amounts of gentleness.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "My campus! It's still standing! Mostly!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 120000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a4m2-s1",
          "type": "destroy",
          "text": "Destroy the Backlot Compute core",
          "target": "core",
          "count": 1,
          "rival": 2,
          "replaces": "a4m2-o3",
          "after": [
            "a4m2-o2"
          ]
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Overlord installed its own core at Backlot.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Destroy Overlord's core. Leave my curtains alone!",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Core's down. The curtains survived. Sadly.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 40000,
          "xp": 400,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a4m2-beat-intro",
        "at": "intro",
        "shot": "Long shot of Backlot Compute",
        "description": "Backlot's yellow banners have been covered by red Overlord panels. Vesper clenches her baton.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "They painted over my beautiful yellow walls."
          },
          {
            "speaker": "brick",
            "line": "Grow home first. Then we'll repaint your problem."
          }
        ]
      },
      {
        "id": "a4m2-beat-midpoint",
        "at": "midpoint",
        "shot": "Tracking shot along the southeastern road",
        "description": "Overlord robots block the road with a pile of theater props. One robot wears Vesper's oversized stage hat.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "That robot is wearing my finale hat!"
          },
          {
            "speaker": "marn",
            "line": "It suits the robot better."
          }
        ]
      },
      {
        "id": "a4m2-beat-outro",
        "at": "outro",
        "shot": "Wide shot of Backlot Compute yard",
        "description": "The last Overlord panel falls away, revealing the yellow wall beneath. Vesper picks up her hat and brushes it off.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Thank you. There. I said it. Don't record that."
          },
          {
            "speaker": "tavi",
            "line": "Too late, I wrote it on my chart!"
          },
          {
            "speaker": "brick",
            "line": "Backlot links to our network now. We'll share it."
          }
        ]
      },
      {
        "id": "a4m2-beat-onFail",
        "at": "onFail",
        "shot": "Wide shot of Backlot's closed gate",
        "description": "The gate slams shut and red lights flash along the wall.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "My own gate just closed in my face."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Three fifty first. No sightseeing until then.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Three fifty megawatts! Road trip time!",
        "trigger": "objective:a4m2-o1"
      },
      {
        "speaker": "marn",
        "line": "Roadblock ahead of the yard. Clear it out.",
        "trigger": "raidStart"
      },
      {
        "speaker": "vesper",
        "line": "Backlot is southeast. Try to arrive dramatically.",
        "trigger": "objective:a4m2-o2"
      },
      {
        "speaker": "vesper",
        "line": "Robots! Get off my stage!",
        "trigger": "midpoint"
      },
      {
        "speaker": "brick",
        "line": "Good work. Vesper, you can stop bowing now.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a4m3",
    "act": 4,
    "title": "Room for an Expansion",
    "scale": 400,
    "mode": "demo",
    "unitOutput": {
      "pod": 25,
      "cool": 50,
      "power": 50
    },
    "briefing": "With Backlot Compute freed, Puddlewick has cleared and closed another empty district for Lantern Yard's expansion. Use the dozer to flatten it. Vesper wants the demolition to look like a show; Brick wants it finished.",
    "objectives": [
      {
        "id": "a4m3-o1",
        "type": "drive",
        "text": "Get into the dozer",
        "target": "dozer",
        "count": 1
      },
      {
        "id": "a4m3-o2",
        "type": "destroy",
        "text": "Flatten 7 buildings with the dozer",
        "target": "building",
        "count": 7,
        "method": "dozer"
      },
      {
        "id": "a4m3-o3",
        "type": "defeat",
        "text": "Defeat 8 enemies",
        "target": "any",
        "count": 8
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 180
      },
      {
        "id": "dozer",
        "type": "dozer_destroyed",
        "text": "The dozer was wrecked.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 1
      }
    ],
    "rewards": {
      "cash": 630000,
      "xp": 2100,
      "crates": 2,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a4m3-e1",
          "type": "score",
          "text": "Reach $8,000,000 in demolition damage",
          "target": "damage",
          "count": 8000000,
          "replaces": "a4m3-o2"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Nugget missed you! I washed its headlights!",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Even the dozer gets more affection than I do.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "That's a record! I think! I'll check later!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 120000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a4m3-s1",
          "type": "defeat",
          "text": "Defeat 12 enemies",
          "target": "any",
          "count": 12,
          "replaces": "a4m3-o3"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Overlord sent spectators. Armed ones.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Then give them a show they'll never forget.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Audience has left. No encore.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 40000,
          "xp": 400,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a4m3-beat-intro",
        "at": "intro",
        "shot": "Wide shot of the closed district",
        "description": "Every empty building has a yellow demolition ribbon. Vesper stands on a small platform with a whistle.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "On my whistle, begin the demolition ballet!"
          },
          {
            "speaker": "brick",
            "line": "Start now, Boots."
          }
        ]
      },
      {
        "id": "a4m3-beat-midpoint",
        "at": "midpoint",
        "shot": "Slow-motion shot of two collapsing facades",
        "description": "Blocks tumble in neat cartoon arcs while dust rises behind the dozer. Vesper forgets to blow her whistle.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "I admit it. That collapse had excellent timing."
          },
          {
            "speaker": "tavi",
            "line": "Nugget practices!"
          }
        ]
      },
      {
        "id": "a4m3-beat-outro",
        "at": "outro",
        "shot": "Crane shot over the cleared district",
        "description": "Vesper draws a stage on the dust with her broom. Brick draws a server hall over it.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "I was going to build a theater here."
          },
          {
            "speaker": "brick",
            "line": "Build it smaller. Next to the hall."
          }
        ]
      },
      {
        "id": "a4m3-beat-onFail",
        "at": "onFail",
        "shot": "Close-up of Vesper's whistle in a dust pile",
        "description": "The whistle lies beside a stopped dozer track.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Time's up. The ballet is canceled."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Closed district, empty buildings. You know the drill.",
        "trigger": "start"
      },
      {
        "speaker": "vesper",
        "line": "Overlord's goons are approaching from the street!",
        "trigger": "midpoint"
      },
      {
        "speaker": "marn",
        "line": "Vesper actually gave a useful warning.",
        "trigger": "midpoint"
      },
      {
        "speaker": "tavi",
        "line": "The raiders are bouncing away!",
        "trigger": "objective:a4m3-o3"
      },
      {
        "speaker": "brick",
        "line": "Done. Four hundred megawatts goes here.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a4m4",
    "act": 4,
    "title": "Blueprints and Blue Tape",
    "scale": 450,
    "mode": "camp",
    "startCash": 1350000,
    "unitOutput": {
      "pod": 25,
      "cool": 50,
      "power": 50
    },
    "briefing": "Bureau Nine Cloud has signed a deal to supply Overlord Systems. To protect Lantern Yard's growing network, reach 450 MW and shut down Bureau Nine's campus again before it sends more forces south.",
    "objectives": [
      {
        "id": "a4m4-o1",
        "type": "capacity",
        "text": "Bring 450 MW online",
        "target": "served",
        "count": 450
      },
      {
        "id": "a4m4-o2",
        "type": "repair",
        "text": "Fix 3 faults with the repair torch",
        "target": "fault",
        "count": 3
      },
      {
        "id": "a4m4-o3",
        "type": "defeat_rival",
        "text": "Defeat Bureau Nine Cloud or take over its campus",
        "target": "rival",
        "count": 1,
        "rival": 0,
        "after": [
          "a4m4-o1",
          "a4m4-o2"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 600
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 4
      },
      {
        "id": "rival_agi",
        "type": "rival_agi",
        "text": "A rival completed its AGI first."
      }
    ],
    "rewards": {
      "cash": 670000,
      "xp": 2200,
      "crates": 2,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a4m4-e1",
          "type": "capture",
          "text": "Clear the guards and take over Bureau Nine Cloud from its yard ring",
          "target": "rival",
          "count": 1,
          "rival": 0,
          "replaces": "a4m4-o3",
          "after": [
            "a4m4-o1",
            "a4m4-o2"
          ]
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Taking Bureau Nine means more room for our network!",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Their archives are terribly organized. I filed complaints.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Bureau Nine is connected! I'll tidy their archives later.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 120000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a4m4-s1",
          "type": "destroy",
          "text": "Destroy the Bureau Nine Cloud core",
          "target": "core",
          "count": 1,
          "rival": 0,
          "replaces": "a4m4-o3",
          "after": [
            "a4m4-o1",
            "a4m4-o2"
          ]
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Bureau Nine and I have unfinished paperwork.",
            "trigger": "branchStart"
          },
          {
            "speaker": "brick",
            "line": "Finish it quickly.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Paperwork finished. No copies required.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 40000,
          "xp": 400,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a4m4-beat-intro",
        "at": "intro",
        "shot": "Close-up of a contract covered in stamps",
        "description": "Vesper reads a Bureau Nine contract delivered to Lantern Yard. Her old sash is attached as proof of the new deal.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Bureau Nine joined Overlord. With my sash as a bookmark!"
          },
          {
            "speaker": "brick",
            "line": "Then we visit Bureau Nine again."
          }
        ]
      },
      {
        "id": "a4m4-beat-midpoint",
        "at": "midpoint",
        "shot": "Medium shot of Tavi repairing a unit",
        "description": "Vesper holds a flashlight for Tavi, aiming it everywhere except where Tavi is working.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "A little to the left. My other left."
          },
          {
            "speaker": "vesper",
            "line": "Lighting is my department. Apparently not today."
          }
        ]
      },
      {
        "id": "a4m4-beat-outro",
        "at": "outro",
        "shot": "Wide shot of Bureau Nine's yard",
        "description": "Blue flags come down. Vesper retrieves her sash and ties it around the pink broom.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "I have my sash back. The broom deserves it more."
          },
          {
            "speaker": "marn",
            "line": "Growth. Unexpected, but pleasant."
          }
        ]
      },
      {
        "id": "a4m4-beat-onFail",
        "at": "onFail",
        "shot": "Insert shot of a rejection letter",
        "description": "A stamp marks the mission as rejected while Bureau Nine drones circle overhead.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Lost this round. We'll be back."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Four fifty, and fix anything blinking.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Four hundred fifty megawatts! So close to five hundred!",
        "trigger": "objective:a4m4-o1"
      },
      {
        "speaker": "marn",
        "line": "Repairs done. Bureau Nine is west.",
        "trigger": "objective:a4m4-o2"
      },
      {
        "speaker": "vesper",
        "line": "Bureau agents, your former ceremonies director demands entry!",
        "trigger": "midpoint"
      },
      {
        "speaker": "brick",
        "line": "Another campus linked. Keep moving, Boots.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a4m5",
    "act": 4,
    "title": "Half a Gigawatt",
    "scale": 500,
    "mode": "camp",
    "startCash": 1400000,
    "unitOutput": {
      "pod": 25,
      "cool": 50,
      "power": 50
    },
    "briefing": "Overlord Systems is sending a combined raid to break Lantern Yard's new network. Reach 500 MW and hold the yard. Vesper has offered to help with the defense, which makes Marn check the locks twice.",
    "objectives": [
      {
        "id": "a4m5-o1",
        "type": "build",
        "text": "Build 2 sentry guns",
        "target": "sentry",
        "count": 2
      },
      {
        "id": "a4m5-o2",
        "type": "build",
        "text": "Build 3 barriers",
        "target": "wall",
        "count": 3
      },
      {
        "id": "a4m5-o3",
        "type": "capacity",
        "text": "Bring 500 MW online",
        "target": "served",
        "count": 500
      },
      {
        "id": "a4m5-o4",
        "type": "raid",
        "text": "Drive off the Overlord Systems raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "robot",
            "gunner",
            "bomber",
            "hound"
          ]
        },
        "after": [
          "a4m5-o1",
          "a4m5-o3"
        ]
      },
      {
        "id": "a4m5-o5",
        "type": "raid",
        "text": "Drive off the second combined raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 0,
          "enemies": [
            "agent",
            "tank",
            "drone",
            "riot"
          ]
        },
        "after": [
          "a4m5-o4"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 600
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 4
      }
    ],
    "rewards": {
      "cash": 860000,
      "xp": 2600,
      "crates": 3,
      "unlock": "act-5"
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a4m5-e1",
          "type": "build",
          "text": "Build 3 cooling units",
          "target": "cool",
          "count": 3,
          "replaces": "a4m5-o2"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Three coolers! Big networks need lots of cooling.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "I'll supervise the coolers from a safe, stylish distance.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Coolers are in! Vesper supervised almost correctly!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 120000,
          "xp": 0,
          "engineerPoints": 2,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a4m5-s1",
          "type": "defeat",
          "text": "Defeat 5 enemies: gunner robots, bomber drones or tanks",
          "target": "gunner",
          "count": 5,
          "targets": [
          "gunner",
          "bomber",
          "tank"
          ],
          "replaces": "a4m5-o2"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "I'll call out the heavy ones.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "And I'll call them terribly rude names.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Heavy ones are down. So is my patience.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 40000,
          "xp": 400,
          "engineerPoints": 0,
          "securityPoints": 2
        }
      }
    },
    "beats": [
      {
        "id": "a4m5-beat-intro",
        "at": "intro",
        "shot": "Sunset wide shot over Puddlewick",
        "description": "Lights trace connections between Lantern Yard and its linked campuses. Red lights gather on the southern horizon.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Look! Our whole network is glowing!"
          },
          {
            "speaker": "vesper",
            "line": "Overlord will try to put those lights out."
          },
          {
            "speaker": "brick",
            "line": "Then we keep them on."
          }
        ]
      },
      {
        "id": "a4m5-beat-midpoint",
        "at": "midpoint",
        "shot": "Medium shot of Vesper pulling Tavi aside",
        "description": "A warning sign flashes as a chunk of debris falls. Vesper yanks Tavi out of the way with the pink broom.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Vesper! You saved me!"
          },
          {
            "speaker": "vesper",
            "line": "Don't make a fuss. Your chart is still unfinished."
          }
        ]
      },
      {
        "id": "a4m5-beat-outro",
        "at": "outro",
        "shot": "Night shot of the crew at the gate",
        "description": "Vesper holds out her hand to Brick. Behind them, the meter reads 500 MW.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Truce? An actual alliance. Until Overlord is beaten."
          },
          {
            "speaker": "brick",
            "line": "Until Overlord is beaten. And after that, we'll see."
          },
          {
            "speaker": "vesper",
            "line": "After that, I fully intend to outshine you."
          }
        ]
      },
      {
        "id": "a4m5-beat-onFail",
        "at": "onFail",
        "shot": "Wide shot of the darkened network",
        "description": "The connecting lights blink out one by one across town.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "The whole network went quiet."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Set defenses before we hit five hundred.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Five hundred megawatts! Half a gigawatt!",
        "trigger": "objective:a4m5-o3"
      },
      {
        "speaker": "vesper",
        "line": "Incoming! I recognize that dreadful marching rhythm!",
        "trigger": "raidWarning"
      },
      {
        "speaker": "marn",
        "line": "Hold positions. Nobody invites them in.",
        "trigger": "raidStart"
      },
      {
        "speaker": "brick",
        "line": "Second wave coming. Stay sharp.",
        "trigger": "objective:a4m5-o4"
      },
      {
        "speaker": "marn",
        "line": "Both waves cleared. Vesper, that was decent help.",
        "trigger": "objective:a4m5-o5"
      },
      {
        "speaker": "vesper",
        "line": "Decent? I'll take decent. For now.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a5m1",
    "act": 5,
    "title": "Sharing the Spotlight",
    "scale": 600,
    "mode": "camp",
    "startCash": 1500000,
    "unitOutput": {
      "pod": 50,
      "cool": 100,
      "power": 100
    },
    "briefing": "Vesper is officially allied with Lantern Yard and has appointed herself co-director of the gigawatt project. Install the new high-capacity equipment and reach 600 MW while Overlord Systems tests how strong the alliance really is.",
    "objectives": [
      {
        "id": "a5m1-o1",
        "type": "build",
        "text": "Build 2 generators",
        "target": "power",
        "count": 2
      },
      {
        "id": "a5m1-o2",
        "type": "build",
        "text": "Build 2 server pods",
        "target": "pod",
        "count": 2
      },
      {
        "id": "a5m1-o3",
        "type": "capacity",
        "text": "Bring 600 MW online",
        "target": "served",
        "count": 600
      },
      {
        "id": "a5m1-o4",
        "type": "raid",
        "text": "Drive off the Overlord Systems raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "robot",
            "drone",
            "hound",
            "stalker"
          ]
        },
        "after": [
          "a5m1-o3"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 570
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 4
      }
    ],
    "rewards": {
      "cash": 750000,
      "xp": 2200,
      "crates": 2,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a5m1-e1",
          "type": "build",
          "text": "Build 2 cooling units",
          "target": "cool",
          "count": 2,
          "replaces": "a5m1-o1"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Fifty megawatts per pod now! My chart exploded!",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Then I'll design a poster. Posters are more elegant.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Coolers ready! The poster can wait!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 150000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a5m1-s1",
          "type": "build",
          "text": "Build 3 sentry guns",
          "target": "sentry",
          "count": 3,
          "replaces": "a5m1-o1"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Alliance or not, I still count every sentry.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Count loudly. It sounds more impressive.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Three sentries. I counted quietly.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 50000,
          "xp": 500,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a5m1-beat-intro",
        "at": "intro",
        "shot": "Wide morning shot of Lantern Yard",
        "description": "A new banner across the gate reads LANTERN YARD AND VESPER. Vesper's name is painted twice as large.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Fix the banner."
          },
          {
            "speaker": "vesper",
            "line": "I did fix it. Now everyone can read my name."
          },
          {
            "speaker": "tavi",
            "line": "We're starting the gigawatt stretch!"
          }
        ]
      },
      {
        "id": "a5m1-beat-midpoint",
        "at": "midpoint",
        "shot": "Medium shot of the crew around Tavi's lunch-menu drawing",
        "description": "The original drawing is now taped to several extra menus. Vesper adds a spotlight sketch in the corner.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "This is where the gigawatt campus goes!"
          },
          {
            "speaker": "vesper",
            "line": "And here, a tasteful lighting rig."
          }
        ]
      },
      {
        "id": "a5m1-beat-outro",
        "at": "outro",
        "shot": "Wide shot as raid robots retreat",
        "description": "Vesper stands beside Marn at the gate, both watching the retreating robots.",
        "lines": [
          {
            "speaker": "marn",
            "line": "You warned us before the raid. Thanks."
          },
          {
            "speaker": "vesper",
            "line": "Allies warn allies. I'm learning the rules."
          }
        ]
      },
      {
        "id": "a5m1-beat-onFail",
        "at": "onFail",
        "shot": "Close-up of the fallen banner",
        "description": "The banner lies across the yard under a pile of dust.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Banner's down. So is the shift. Again."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Big equipment today. Fifty megawatts a pod.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Pancake has a giant cousin now!",
        "trigger": "objective:a5m1-o2"
      },
      {
        "speaker": "brick",
        "line": "Six hundred. Right on schedule.",
        "trigger": "objective:a5m1-o3"
      },
      {
        "speaker": "vesper",
        "line": "Overlord's robots! Straight through the south road!",
        "trigger": "raidStart"
      },
      {
        "speaker": "marn",
        "line": "Road's clear. Nice call, Vesper.",
        "trigger": "objective:a5m1-o4"
      },
      {
        "speaker": "vesper",
        "line": "Six hundred today. Tomorrow, perhaps a commemorative musical.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a5m2",
    "act": 5,
    "title": "The Tempting Offer",
    "scale": 700,
    "mode": "camp",
    "startCash": 1550000,
    "unitOutput": {
      "pod": 50,
      "cool": 100,
      "power": 100
    },
    "briefing": "Overlord Systems has broadcast a private offer across all of Puddlewick: Vesper can have Backlot Compute to herself if she abandons Lantern Yard. Keep the site running up to 700 MW while Vesper decides what kind of star she wants to be.",
    "objectives": [
      {
        "id": "a5m2-o1",
        "type": "repair",
        "text": "Fix 3 faults with the repair torch",
        "target": "fault",
        "count": 3
      },
      {
        "id": "a5m2-o2",
        "type": "capacity",
        "text": "Bring 700 MW online",
        "target": "served",
        "count": 700
      },
      {
        "id": "a5m2-o3",
        "type": "raid",
        "text": "Drive off Overlord's messenger raid",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "agent",
            "marksman",
            "bomber",
            "pyro"
          ]
        },
        "after": [
          "a5m2-o2"
        ]
      },
      {
        "id": "a5m2-o4",
        "type": "uptime",
        "text": "Keep uptime above 95% for 60 seconds",
        "target": "uptime",
        "count": 60,
        "threshold": 95,
        "after": [
          "a5m2-o1",
          "a5m2-o3"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 570
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 4
      }
    ],
    "rewards": {
      "cash": 790000,
      "xp": 2300,
      "crates": 2,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a5m2-e1",
          "type": "repair",
          "text": "Fix 5 faults with the repair torch",
          "target": "fault",
          "count": 5,
          "replaces": "a5m2-o1"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Lots of faults today. Vesper, can you pass tools?",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Wrench, torch, and a very small screwdriver. Coming up.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "You passed every tool! Correctly!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 150000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a5m2-s1",
          "type": "defeat",
          "text": "Defeat 6 enemies: marksmen, bomber drones or pyros",
          "target": "marksman",
          "count": 6,
          "targets": [
          "marksman",
          "bomber",
          "pyro"
          ],
          "replaces": "a5m2-o1"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Those messengers aren't carrying letters.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "I already received their message.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Message returned to sender.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 50000,
          "xp": 500,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a5m2-beat-intro",
        "at": "intro",
        "shot": "Wide shot of the sky above Lantern Yard",
        "description": "Drones project a giant image of a golden theater onto the clouds. A recorded announcement offers it all to Vesper.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "A theater of my own. And Backlot, entirely mine."
          },
          {
            "speaker": "brick",
            "line": "Tempting?"
          },
          {
            "speaker": "vesper",
            "line": "I'm an artist, Brick. Everything shiny is tempting."
          }
        ]
      },
      {
        "id": "a5m2-beat-midpoint",
        "at": "midpoint",
        "shot": "Close-up on Vesper holding a small remote",
        "description": "Vesper stands near the gate controls. Marn watches from the Security office door. Vesper notices Marn watching.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Lovely evening for standing near gates."
          },
          {
            "speaker": "vesper",
            "line": "I'm thinking, Marn. Try not to look so suspicious."
          }
        ]
      },
      {
        "id": "a5m2-beat-outro",
        "at": "outro",
        "shot": "Medium shot of Vesper and Brick",
        "description": "Vesper snaps the remote in half. It is a harmless cartoon prop that pops apart into two pieces. Inside is the offer card.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "That was their gate remote. A courier gave it to me."
          },
          {
            "speaker": "brick",
            "line": "You could've used it."
          },
          {
            "speaker": "vesper",
            "line": "I could have. But I'd rather earn a better ending."
          }
        ]
      },
      {
        "id": "a5m2-beat-onFail",
        "at": "onFail",
        "shot": "Wide shot of the golden theater projection fading",
        "description": "The projection disappears, leaving the yard in darkness.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "All that glitter, and nothing behind it."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "tavi",
        "line": "Please don't let the sky message distract you!",
        "trigger": "start"
      },
      {
        "speaker": "brick",
        "line": "Seven hundred. Keep working.",
        "trigger": "objective:a5m2-o2"
      },
      {
        "speaker": "marn",
        "line": "Messengers arriving. They're very insistent.",
        "trigger": "raidStart"
      },
      {
        "speaker": "vesper",
        "line": "Tell Overlord my answer is still being written.",
        "trigger": "objective:a5m2-o3"
      },
      {
        "speaker": "tavi",
        "line": "Vesper, you're still on our team, right?",
        "trigger": "midpoint"
      },
      {
        "speaker": "vesper",
        "line": "Yes, Tavi. Now hand me that wrench.",
        "trigger": "midpoint"
      },
      {
        "speaker": "brick",
        "line": "You handed it over. That counts for something.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a5m3",
    "act": 5,
    "title": "Clearing the Southern Road",
    "scale": 800,
    "mode": "demo",
    "unitOutput": {
      "pod": 50,
      "cool": 100,
      "power": 100
    },
    "briefing": "Puddlewick has emptied and closed the last district between Lantern Yard and the southern campus, approving it for the final expansion. Flatten the empty buildings with the dozer while Overlord's raiders try to stop you.",
    "objectives": [
      {
        "id": "a5m3-o1",
        "type": "drive",
        "text": "Get into the dozer",
        "target": "dozer",
        "count": 1
      },
      {
        "id": "a5m3-o2",
        "type": "destroy",
        "text": "Flatten 8 buildings with the dozer",
        "target": "building",
        "count": 8,
        "method": "dozer"
      },
      {
        "id": "a5m3-o3",
        "type": "defeat",
        "text": "Defeat 10 enemies",
        "target": "any",
        "count": 10
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 180
      },
      {
        "id": "dozer",
        "type": "dozer_destroyed",
        "text": "The dozer was wrecked.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 1
      }
    ],
    "rewards": {
      "cash": 830000,
      "xp": 2400,
      "crates": 2,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a5m3-e1",
          "type": "destroy",
          "text": "Flatten 10 buildings with the dozer",
          "target": "building",
          "count": 10,
          "method": "dozer",
          "replaces": "a5m3-o2"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Nugget's final big demolition! Let's make it memorable!",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "I've brought streamers for the occasion!",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Nugget did amazingly! Streamers everywhere!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 150000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a5m3-s1",
          "type": "defeat",
          "text": "Defeat 14 enemies",
          "target": "any",
          "count": 14,
          "replaces": "a5m3-o3"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Overlord's sending everything it has left on wheels.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Then leave them with a long walk home.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Everything on wheels has been discouraged.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 50000,
          "xp": 500,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a5m3-beat-intro",
        "at": "intro",
        "shot": "Wide shot of the southern district",
        "description": "Empty buildings line a closed road leading toward Overlord Systems. The dozer is decorated with a few yellow streamers.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Who put streamers on the dozer?"
          },
          {
            "speaker": "tavi",
            "line": "Vesper did. I helped."
          },
          {
            "speaker": "brick",
            "line": "Fine. They stay until the first wall."
          }
        ]
      },
      {
        "id": "a5m3-beat-midpoint",
        "at": "midpoint",
        "shot": "Tracking shot behind the dozer",
        "description": "The dozer pushes through a facade. Streamers fly off and spiral through the dust.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Magnificent! A shame about the streamers!"
          },
          {
            "speaker": "marn",
            "line": "Raiders on the left. Less magnificent."
          }
        ]
      },
      {
        "id": "a5m3-beat-outro",
        "at": "outro",
        "shot": "High crane shot along the cleared road",
        "description": "The cleared ground opens a view of Overlord Systems in the distance. Its red core glows above the campus.",
        "lines": [
          {
            "speaker": "brick",
            "line": "Eight hundred megawatts gets built here."
          },
          {
            "speaker": "vesper",
            "line": "And beyond it, Overlord's last stage."
          }
        ]
      },
      {
        "id": "a5m3-beat-onFail",
        "at": "onFail",
        "shot": "Close-up of a streamer caught on the dozer blade",
        "description": "The dozer's engine sputters and stops.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Nugget, no! Not in front of the streamers!"
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Last closed district. Same rules, Boots.",
        "trigger": "start"
      },
      {
        "speaker": "vesper",
        "line": "I see Overlord raiders! Lots of them!",
        "trigger": "midpoint"
      },
      {
        "speaker": "marn",
        "line": "Heat's up. Stay focused.",
        "trigger": "midpoint"
      },
      {
        "speaker": "tavi",
        "line": "The road to the south is open!",
        "trigger": "objective:a5m3-o2"
      },
      {
        "speaker": "brick",
        "line": "Good demolition. Now we finish this.",
        "trigger": "complete"
      }
    ]
  },
  {
    "id": "a5m4",
    "act": 5,
    "title": "Overlord's Closing Night",
    "scale": 900,
    "mode": "camp",
    "startCash": 1650000,
    "unitOutput": {
      "pod": 50,
      "cool": 100,
      "power": 100
    },
    "briefing": "Lantern Yard is close to a gigawatt, but Overlord Systems is close to finishing its own AGI. Bring the home site to 900 MW, then head south and stop Overlord Systems at its campus.",
    "objectives": [
      {
        "id": "a5m4-o1",
        "type": "capacity",
        "text": "Bring 900 MW online",
        "target": "served",
        "count": 900
      },
      {
        "id": "a5m4-o2",
        "type": "build",
        "text": "Build 2 sentry guns",
        "target": "sentry",
        "count": 2
      },
      {
        "id": "a5m4-o3",
        "type": "defeat_rival",
        "text": "Defeat Overlord Systems or take over its campus",
        "target": "rival",
        "count": 1,
        "rival": 1,
        "after": [
          "a5m4-o1",
          "a5m4-o2"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 660
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 4
      },
      {
        "id": "rival_agi",
        "type": "rival_agi",
        "text": "A rival completed its AGI first."
      }
    ],
    "rewards": {
      "cash": 870000,
      "xp": 2500,
      "crates": 2,
      "unlock": null
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a5m4-e1",
          "type": "capture",
          "text": "Clear the guards and take over Overlord Systems from its yard ring",
          "target": "rival",
          "count": 1,
          "rival": 1,
          "replaces": "a5m4-o3",
          "after": [
            "a5m4-o1",
            "a5m4-o2"
          ]
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "If we take Overlord's campus, we can shut down its raids!",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "And redecorate. Please let me redecorate.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Overlord's campus is ours! No more robot raids from here!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 150000,
          "xp": 0,
          "engineerPoints": 1,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a5m4-s1",
          "type": "destroy",
          "text": "Destroy the Overlord Systems core",
          "target": "core",
          "count": 1,
          "rival": 1,
          "replaces": "a5m4-o3",
          "after": [
            "a5m4-o1",
            "a5m4-o2"
          ]
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "One core. One very overdue ending.",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "I'll provide the dramatic music.",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Core destroyed. You can stop humming now.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 50000,
          "xp": 500,
          "engineerPoints": 0,
          "securityPoints": 1
        }
      }
    },
    "beats": [
      {
        "id": "a5m4-beat-intro",
        "at": "intro",
        "shot": "Low wide shot of Overlord Systems",
        "description": "The southern campus towers behind its wall. Vesper steps forward and raises her megaphone.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Overlord! Your director has quit, and this is my review!"
          },
          {
            "speaker": "brick",
            "line": "Home site to nine hundred first."
          },
          {
            "speaker": "vesper",
            "line": "Brick, you always interrupt my speeches."
          }
        ]
      },
      {
        "id": "a5m4-beat-midpoint",
        "at": "midpoint",
        "shot": "Medium shot at Overlord's gate",
        "description": "Vesper projects a huge banner onto Overlord's wall reading CLOSED FOR POOR REVIEWS. The crew crosses into the yard.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "That's actually a pretty funny banner!"
          },
          {
            "speaker": "vesper",
            "line": "Thank you. I've been saving it for weeks."
          }
        ]
      },
      {
        "id": "a5m4-beat-outro",
        "at": "outro",
        "shot": "Wide shot of Overlord Systems as its red lights go out",
        "description": "The campus lights fade from red to soft white. In the distance, one last convoy of Overlord machines rolls toward Lantern Yard.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Not over yet. Its last convoy is heading home."
          },
          {
            "speaker": "brick",
            "line": "Back to Lantern Yard. Everyone, move!"
          },
          {
            "speaker": "vesper",
            "line": "My victory pose will have to wait!"
          }
        ]
      },
      {
        "id": "a5m4-beat-onFail",
        "at": "onFail",
        "shot": "Wide shot of Overlord's core glowing brighter",
        "description": "Red light washes over the yard as the crew retreats.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "That review did not go as planned."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "Nine hundred megawatts. Then south.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "Nine hundred! Only one hundred to go!",
        "trigger": "objective:a5m4-o1"
      },
      {
        "speaker": "marn",
        "line": "Sentries are watching home. Let's go.",
        "trigger": "objective:a5m4-o2"
      },
      {
        "speaker": "vesper",
        "line": "Overlord, consider this your closing night!",
        "trigger": "midpoint"
      },
      {
        "speaker": "tavi",
        "line": "Hurry! The town lights are counting on us!",
        "trigger": "complete"
      },
      {
        "speaker": "brick",
        "line": "Regroup at the yard. We try again.",
        "trigger": "fail"
      }
    ]
  },
  {
    "id": "a5m5",
    "act": 5,
    "title": "One Gigawatt, Please",
    "scale": 1000,
    "mode": "camp",
    "startCash": 1700000,
    "unitOutput": {
      "pod": 50,
      "cool": 100,
      "power": 100
    },
    "briefing": "This is the final push. Bring Lantern Yard to 1,000 MW, defeat the last Overlord convoy and its Overlord robot, and finish the race to AGI. Vesper has one last performance planned, and for once it isn't only about her.",
    "objectives": [
      {
        "id": "a5m5-o1",
        "type": "capacity",
        "text": "Bring 1000 MW online",
        "target": "served",
        "count": 1000
      },
      {
        "id": "a5m5-o2",
        "type": "build",
        "text": "Build 2 sentry guns",
        "target": "sentry",
        "count": 2
      },
      {
        "id": "a5m5-o3",
        "type": "raid",
        "text": "Drive off the last Overlord convoy",
        "target": "raid",
        "count": 1,
        "encounter": {
          "rival": 1,
          "enemies": [
            "robot",
            "gunner",
            "tank",
            "bomber",
            "hound"
          ]
        },
        "after": [
          "a5m5-o1",
          "a5m5-o2"
        ]
      },
      {
        "id": "a5m5-o4",
        "type": "defeat",
        "text": "Defeat the Overlord",
        "target": "boss",
        "count": 1,
        "after": [
          "a5m5-o3"
        ],
        "encounter": {
          "rival": 1,
          "enemies": [
            "boss",
            "mite",
            "sprinter",
            "drone",
            "scrap"
          ]
        }
      },
      {
        "id": "a5m5-o5",
        "type": "raid",
        "text": "Clear the remaining enemies from the final raid",
        "target": "raid",
        "count": 1,
        "after": [
          "a5m5-o4"
        ],
        "encounterRef": "a5m5-o4"
      },
      {
        "id": "a5m5-o6",
        "type": "agi",
        "text": "Complete Lantern Yard's AGI by keeping the campus running",
        "target": "agi",
        "count": 100,
        "after": [
          "a5m5-o5"
        ]
      }
    ],
    "failStates": [
      {
        "id": "timeout",
        "type": "time_limit",
        "text": "Time ran out.",
        "seconds": 720
      },
      {
        "id": "blackout",
        "type": "uptime_zero",
        "text": "The data center went dark.",
        "threshold": 0
      },
      {
        "id": "downs",
        "type": "player_downs",
        "text": "The crew has run out of backup boots.",
        "count": 4
      },
      {
        "id": "rival_agi",
        "type": "rival_agi",
        "text": "Overlord Systems completed its AGI first."
      }
    ],
    "rewards": {
      "cash": 1060000,
      "xp": 2900,
      "crates": 3,
      "unlock": "campaign-complete"
    },
    "branch": {
      "engineer": {
        "objective": {
          "id": "a5m5-e1",
          "type": "build",
          "text": "Build 3 cooling units",
          "target": "cool",
          "count": 3,
          "replaces": "a5m5-o2"
        },
        "dialogue": [
          {
            "speaker": "tavi",
            "line": "Three final coolers! Everyone needs to stay calm and chilly!",
            "trigger": "branchStart"
          },
          {
            "speaker": "vesper",
            "line": "Calm is difficult, but I can do chilly.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Cooling's perfect! The whole campus is humming!",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 150000,
          "xp": 0,
          "engineerPoints": 2,
          "securityPoints": 0
        }
      },
      "security": {
        "objective": {
          "id": "a5m5-s1",
          "type": "build",
          "text": "Build 4 sentry guns",
          "target": "sentry",
          "count": 4,
          "replaces": "a5m5-o2"
        },
        "dialogue": [
          {
            "speaker": "marn",
            "line": "Four sentries for the finale. Tavi, you may name them.",
            "trigger": "branchStart"
          },
          {
            "speaker": "tavi",
            "line": "Really?! Finale One, Finale Two, Finale Three, and Pancake Junior!",
            "trigger": "branchStart"
          },
          {
            "speaker": "marn",
            "line": "Pancake Junior is in position.",
            "trigger": "branchComplete"
          }
        ],
        "reward": {
          "cash": 50000,
          "xp": 500,
          "engineerPoints": 0,
          "securityPoints": 2
        }
      }
    },
    "beats": [
      {
        "id": "a5m5-beat-intro",
        "at": "intro",
        "shot": "Grand wide shot of Lantern Yard at dawn",
        "description": "The whole town's linked campuses glow. Tavi pins the original lunch-menu drawing to the Security office door.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "Ten megawatts when Boots started. Look at us now!"
          },
          {
            "speaker": "brick",
            "line": "Not finished until it says one thousand."
          },
          {
            "speaker": "vesper",
            "line": "Then let's give Puddlewick a finale worth remembering."
          }
        ]
      },
      {
        "id": "a5m5-beat-midpoint",
        "at": "midpoint",
        "shot": "Low angle on the final Overlord",
        "description": "The last Overlord strides into view. Its speaker crackles, and Vesper tosses the pink broom aside and picks up her baton.",
        "lines": [
          {
            "speaker": "marn",
            "line": "Last Overlord. Same terrible speaker."
          },
          {
            "speaker": "vesper",
            "line": "Overlord! You never understood the audience!"
          },
          {
            "speaker": "brick",
            "line": "Boots, take it down!"
          }
        ]
      },
      {
        "id": "a5m5-beat-outro",
        "at": "outro",
        "shot": "Crane shot rising over the gigawatt campus",
        "description": "The meter reaches 1,000 MW. Lanterns light across Puddlewick as Lantern Yard's AGI comes online and a cheerful greeting appears on every screen. Vesper leads the town in a bow, then pulls Brick, Marn and Tavi into the spotlight.",
        "lines": [
          {
            "speaker": "tavi",
            "line": "One gigawatt! We actually did it!"
          },
          {
            "speaker": "vesper",
            "line": "Lantern Yard wins. And Backlot Compute demands a rematch."
          },
          {
            "speaker": "brick",
            "line": "A friendly rematch. After breakfast."
          },
          {
            "speaker": "marn",
            "line": "I'll prepare the guest log. Vesper can be in it."
          }
        ]
      },
      {
        "id": "a5m5-beat-onFail",
        "at": "onFail",
        "shot": "Medium shot of the crew in the dim yard",
        "description": "The campus lights are low, but the crew gathers around Tavi's drawing. Vesper switches on a single small spotlight.",
        "lines": [
          {
            "speaker": "vesper",
            "line": "Every great show survives a bad rehearsal."
          },
          {
            "speaker": "brick",
            "line": "Back on your feet, Boots. One more time."
          }
        ]
      }
    ],
    "dialogue": [
      {
        "speaker": "brick",
        "line": "One thousand megawatts, Boots. Let's build it.",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "I'm so excited my hands are sparkly!",
        "trigger": "start"
      },
      {
        "speaker": "tavi",
        "line": "One thousand megawatts! The meter did it!",
        "trigger": "objective:a5m5-o1"
      },
      {
        "speaker": "vesper",
        "line": "Last convoy approaching! Places, everyone!",
        "trigger": "raidWarning"
      },
      {
        "speaker": "marn",
        "line": "Tank and robots. Keep them off the halls.",
        "trigger": "raidStart"
      },
      {
        "speaker": "brick",
        "line": "Convoy's broken. Here comes the Overlord.",
        "trigger": "objective:a5m5-o3"
      },
      {
        "speaker": "vesper",
        "line": "And down goes the Overlord! What a curtain!",
        "trigger": "objective:a5m5-o4"
      },
      {
        "speaker": "marn",
        "line": "Yard is clear. Bring the campus fully online.",
        "trigger": "objective:a5m5-o5"
      },
      {
        "speaker": "brick",
        "line": "Proud of you, Boots. Don't make me say it twice.",
        "trigger": "complete"
      },
      {
        "speaker": "vesper",
        "line": "Same stage next year, Lantern Yard?",
        "trigger": "complete"
      },
      {
        "speaker": "tavi",
        "line": "Same stage! Bigger campus!",
        "trigger": "complete"
      }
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

// Integration with the staged GAME-022B contract board. Existing M01-M10 remain unchanged.
export const INTEGRATION = {
  "baseCommit": "975581a",
  "repository": "jcali0351/onlydatacenters",
  "sourcePack": "releases/ODC-GAME-022B-missions.zip",
  "board": "GAME-022B contract board",
  "saveNamespace": "mission_ext",
  "suggestedInstallName": "lane07-campaign.js",
  "preserveMissionIds": [
    "M01",
    "M02",
    "M03",
    "M04",
    "M05",
    "M06",
    "M07",
    "M08",
    "M09",
    "M10"
  ]
};

const INTEGRATION_BY_MISSION = {
  "a1m1": {
    "requires": [
      "M01",
      "M02"
    ],
    "packNote": "Follows GAME-022B M01 Cold Start and M02 Thermal Debt. Do not replace those missions; Lantern Yard is a separate site."
  },
  "a1m2": {
    "requires": [
      "a1m1"
    ],
    "packNote": "Separate Lantern Yard repair job after a1m1; does not repeat GAME-022B M02 Thermal Debt or grant its rewards."
  },
  "a1m3": {
    "requires": [
      "a1m2"
    ]
  },
  "a1m4": {
    "requires": [
      "a1m3"
    ]
  },
  "a1m5": {
    "requires": [
      "a1m4"
    ]
  },
  "a1m6": {
    "requires": [
      "a1m5"
    ]
  },
  "a2m1": {
    "requires": [
      "a1m6"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 30,
      "startUnits": {
        "pod": 6,
        "power": 3,
        "cool": 3,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 19,
      "baselineUnits": 39
    }
  },
  "a2m2": {
    "requires": [
      "a2m1"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 40,
      "startUnits": {
        "pod": 8,
        "power": 4,
        "cool": 4,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 26,
      "baselineUnits": 55
    }
  },
  "a2m3": {
    "requires": [
      "a2m2"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 55,
      "startUnits": {
        "pod": 11,
        "power": 6,
        "cool": 6,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 29,
      "baselineUnits": 67
    }
  },
  "a2m4": {
    "requires": [
      "a2m3"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 70,
      "startUnits": {
        "pod": 14,
        "power": 7,
        "cool": 7,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 28,
      "baselineUnits": 83
    }
  },
  "a2m5": {
    "requires": [
      "a2m4"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 85,
      "startUnits": {
        "pod": 17,
        "power": 9,
        "cool": 9,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 40,
      "baselineUnits": 96
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 100 MW needs about 96 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 40 units. Enforce the 90-unit cap on additional building."
  },
  "a3m1": {
    "requires": [
      "a2m5"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 100,
      "startUnits": {
        "pod": 7,
        "power": 4,
        "cool": 4,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 20,
      "baselineUnits": 127
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 130 MW needs about 127 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 20 units. Enforce the 90-unit cap on additional building."
  },
  "a3m2": {
    "requires": [
      "a3m1"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 130,
      "startUnits": {
        "pod": 9,
        "power": 5,
        "cool": 5,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 28,
      "baselineUnits": 161
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 160 MW needs about 161 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 28 units. Enforce the 90-unit cap on additional building."
  },
  "a3m3": {
    "requires": [
      "a3m2"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 160,
      "startUnits": {
        "pod": 11,
        "power": 6,
        "cool": 6,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 29,
      "baselineUnits": 189
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 190 MW needs about 189 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 29 units. Enforce the 90-unit cap on additional building."
  },
  "a3m4": {
    "requires": [
      "a3m3"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 190,
      "startUnits": {
        "pod": 13,
        "power": 7,
        "cool": 7,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 32,
      "baselineUnits": 216
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 220 MW needs about 216 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 32 units. Enforce the 90-unit cap on additional building."
  },
  "a3m5": {
    "requires": [
      "a3m4"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 220,
      "startUnits": {
        "pod": 15,
        "power": 8,
        "cool": 8,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 39,
      "baselineUnits": 251
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 250 MW needs about 251 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 39 units. Enforce the 90-unit cap on additional building."
  },
  "a4m1": {
    "requires": [
      "a3m5"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 250,
      "startUnits": {
        "pod": 10,
        "power": 5,
        "cool": 5,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 25,
      "baselineUnits": 296
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 300 MW needs about 296 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 25 units. Enforce the 90-unit cap on additional building."
  },
  "a4m2": {
    "requires": [
      "a4m1"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 300,
      "startUnits": {
        "pod": 12,
        "power": 6,
        "cool": 6,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 28,
      "baselineUnits": 347
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 350 MW needs about 347 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 28 units. Enforce the 90-unit cap on additional building."
  },
  "a4m3": {
    "requires": [
      "a4m2"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 350,
      "startUnits": {
        "pod": 14,
        "power": 7,
        "cool": 7,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 28,
      "baselineUnits": 396
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 400 MW needs about 396 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 28 units. Enforce the 90-unit cap on additional building."
  },
  "a4m4": {
    "requires": [
      "a4m3"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 400,
      "startUnits": {
        "pod": 16,
        "power": 8,
        "cool": 8,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 36,
      "baselineUnits": 447
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 450 MW needs about 447 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 36 units. Enforce the 90-unit cap on additional building."
  },
  "a4m5": {
    "requires": [
      "a4m4"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 450,
      "startUnits": {
        "pod": 18,
        "power": 9,
        "cool": 9,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 44,
      "baselineUnits": 498
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 500 MW needs about 498 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 44 units. Enforce the 90-unit cap on additional building."
  },
  "a5m1": {
    "requires": [
      "a4m5"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 500,
      "startUnits": {
        "pod": 10,
        "power": 5,
        "cool": 5,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 27,
      "baselineUnits": 599
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 600 MW needs about 599 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 27 units. Enforce the 90-unit cap on additional building."
  },
  "a5m2": {
    "requires": [
      "a5m1"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 600,
      "startUnits": {
        "pod": 12,
        "power": 6,
        "cool": 6,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 28,
      "baselineUnits": 696
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 700 MW needs about 696 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 28 units. Enforce the 90-unit cap on additional building."
  },
  "a5m3": {
    "requires": [
      "a5m2"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 700,
      "startUnits": {
        "pod": 14,
        "power": 7,
        "cool": 7,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 28,
      "baselineUnits": 796
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 800 MW needs about 796 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 28 units. Enforce the 90-unit cap on additional building."
  },
  "a5m4": {
    "requires": [
      "a5m3"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 800,
      "startUnits": {
        "pod": 16,
        "power": 8,
        "cool": 8,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 38,
      "baselineUnits": 898
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 900 MW needs about 898 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 38 units. Enforce the 90-unit cap on additional building."
  },
  "a5m5": {
    "requires": [
      "a5m4"
    ],
    "unitBudget": {
      "saveCap": 90,
      "startMW": 900,
      "startUnits": {
        "pod": 18,
        "power": 9,
        "cool": 9,
        "sentry": 0,
        "wall": 0
      },
      "plannedMaxUnits": 44,
      "baselineUnits": 1000
    },
    "capNote": "With current engine output (2 MW pods, 4 MW generators and cooling units), 1000 MW needs about 1000 units, over the 90-unit save cap. Use this mission's unitOutput and prepare the compact startUnits layout to stay at about 44 units. Enforce the 90-unit cap on additional building."
  }
};
for (const mission of MISSIONS) Object.assign(mission, INTEGRATION_BY_MISSION[mission.id]);
MISSIONS.find(m => m.id === "a1m4").rewards.unlockOwner = "Lane 5";
