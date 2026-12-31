// Lane 8 wave 4 - Total Demolition mission-select copy. Base commit 975581a.
// Keyed to MISSIONS[].id in lanes/07-campaign/missions.js. Reward chips copy values from that file.
// null means the source states no value: hide that chip, never fill it in.

export const MISSION_SELECT_SCREEN = {
  "id": "ms-screen",
  "title": "Missions",
  "subtitle": "Pick a job at Lantern Yard. Every mission has an Engineer way and a Security way.",
  "sections": {
    "briefing": "What's the job?",
    "rewards": "Rewards",
    "branchRewards": "Career bonus",
    "objectives": "Career objective"
  },
  "empty": "No missions here yet.",
  "buttons": [
    {
      "id": "ms-back",
      "label": "Back"
    },
    {
      "id": "ms-prev-act",
      "label": "Previous Act"
    },
    {
      "id": "ms-next-act",
      "label": "Next Act"
    }
  ]
};

export const ACT_BANNERS = {
  "act-1": {
    "id": "banner-act-1",
    "act": 1,
    "kicker": "Act 1",
    "title": "Lights On at Lantern Yard",
    "subtitle": "Brick promised Puddlewick ten megawatts. Time to clock in.",
    "scale": "10–30 MW",
    "locked": "Finish Cold Start and Thermal Debt, or skip Thermal Debt, to open Lantern Yard.",
    "unlocked": "Act 1 is open. Pick a mission, Boots.",
    "completed": "Lights are on. Vesper is not happy about it.",
    "missions": [
      "a1m1",
      "a1m2",
      "a1m3",
      "a1m4",
      "a1m5",
      "a1m6"
    ]
  },
  "act-2": {
    "id": "banner-act-2",
    "act": 2,
    "kicker": "Act 2",
    "title": "Forms in Triplicate",
    "subtitle": "Bureau Nine has forms for everything. Bring a pen, or bring a dozer.",
    "scale": "30–100 MW",
    "locked": "Finish the previous act to open Act 2.",
    "unlocked": "Act 2 is open. Pick a mission, Boots.",
    "completed": "The paperwork is filed. At least, it's no longer our problem.",
    "missions": [
      "a2m1",
      "a2m2",
      "a2m3",
      "a2m4",
      "a2m5"
    ]
  },
  "act-3": {
    "id": "banner-act-3",
    "act": 3,
    "kicker": "Act 3",
    "title": "Big Bolts, Bigger Problems",
    "subtitle": "Vesper's new cast is made of robots. They are terrible at taking notes.",
    "scale": "100–250 MW",
    "locked": "Finish the previous act to open Act 3.",
    "unlocked": "Act 3 is open. Pick a mission, Boots.",
    "completed": "The director has lost the show. Lantern Yard is still humming.",
    "missions": [
      "a3m1",
      "a3m2",
      "a3m3",
      "a3m4",
      "a3m5"
    ]
  },
  "act-4": {
    "id": "banner-act-4",
    "act": 4,
    "kicker": "Act 4",
    "title": "Neighborhood Expansion",
    "subtitle": "An old rival is sleeping on our couch. Let's help her get her own back.",
    "scale": "250–500 MW",
    "locked": "Finish the previous act to open Act 4.",
    "unlocked": "Act 4 is open. Pick a mission, Boots.",
    "completed": "Halfway to a gigawatt. Tavi has already drawn the other half.",
    "missions": [
      "a4m1",
      "a4m2",
      "a4m3",
      "a4m4",
      "a4m5"
    ]
  },
  "act-5": {
    "id": "banner-act-5",
    "act": 5,
    "kicker": "Act 5",
    "title": "One Gigawatt, Please",
    "subtitle": "One gigawatt, one final race, and no more curtain calls without permission.",
    "scale": "500–1000 MW",
    "locked": "Finish the previous act to open Act 5.",
    "unlocked": "Act 5 is open. Pick a mission, Boots.",
    "completed": "A whole gigawatt. Brick says good work. That's basically a parade.",
    "missions": [
      "a5m1",
      "a5m2",
      "a5m3",
      "a5m4",
      "a5m5"
    ]
  }
};

export const MISSION_SELECT = {
  "a1m1": {
    "id": "ms-a1m1",
    "missionId": "a1m1",
    "act": 1,
    "title": "Welcome to the Yard",
    "summary": "Brick heard about your work on Cold Start. Bring Lantern Yard up to the ten megawatts she promised.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 10,
    "scaleLabel": "10 MW",
    "requires": [
      "M01",
      "M02"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Cold Start and Thermal Debt to unlock this mission. Thermal Debt can be skipped.",
        "button": {
          "id": "ms-a1m1-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a1m1-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a1m1-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a1m1-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a1m1-cash",
        "type": "cash",
        "value": 60000,
        "label": "$60K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].rewards.cash"
      },
      {
        "id": "chip-a1m1-xp",
        "type": "xp",
        "value": 300,
        "label": "300 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].rewards.xp"
      },
      {
        "id": "chip-a1m1-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].rewards.crates"
      },
      {
        "id": "chip-a1m1-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 2 server pods for extra headroom",
        "cta": {
          "id": "ms-a1m1-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a1m1-engineer-cash",
            "type": "cash",
            "value": 20000,
            "label": "$20K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a1m1-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a1m1-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a1m1-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Build 2 barriers in addition to the other equipment",
        "cta": {
          "id": "ms-a1m1-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a1m1-security-cash",
            "type": "cash",
            "value": 0,
            "label": "$0",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].branch.security.reward.cash"
          },
          {
            "id": "chip-a1m1-security-xp",
            "type": "xp",
            "value": 100,
            "label": "100 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].branch.security.reward.xp"
          },
          {
            "id": "chip-a1m1-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a1m1-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m1].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a1m2": {
    "id": "ms-a1m2",
    "missionId": "a1m2",
    "act": 1,
    "title": "Something Smells Toasty",
    "summary": "The new equipment is acting up overnight. Fix the faults, grow the site and keep it steady.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 12,
    "scaleLabel": "12 MW",
    "requires": [
      "a1m1"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Welcome to the Yard to unlock this mission.",
        "button": {
          "id": "ms-a1m2-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a1m2-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a1m2-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a1m2-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a1m2-cash",
        "type": "cash",
        "value": 70000,
        "label": "$70K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].rewards.cash"
      },
      {
        "id": "chip-a1m2-xp",
        "type": "xp",
        "value": 400,
        "label": "400 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].rewards.xp"
      },
      {
        "id": "chip-a1m2-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].rewards.crates"
      },
      {
        "id": "chip-a1m2-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Fix 4 faults with the repair torch",
        "cta": {
          "id": "ms-a1m2-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a1m2-engineer-cash",
            "type": "cash",
            "value": 25000,
            "label": "$25K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a1m2-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a1m2-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a1m2-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Keep uptime above 95% for 60 seconds",
        "cta": {
          "id": "ms-a1m2-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a1m2-security-cash",
            "type": "cash",
            "value": 10000,
            "label": "$10K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].branch.security.reward.cash"
          },
          {
            "id": "chip-a1m2-security-xp",
            "type": "xp",
            "value": 50,
            "label": "50 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].branch.security.reward.xp"
          },
          {
            "id": "chip-a1m2-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a1m2-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m2].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a1m3": {
    "id": "ms-a1m3",
    "missionId": "a1m3",
    "act": 1,
    "title": "Unauthorized Encore",
    "summary": "Vesper's raiders are coming up the road to crash your expansion. Defend the yard and grab their drops.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 16,
    "scaleLabel": "16 MW",
    "requires": [
      "a1m2"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Something Smells Toasty to unlock this mission.",
        "button": {
          "id": "ms-a1m3-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a1m3-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a1m3-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a1m3-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a1m3-cash",
        "type": "cash",
        "value": 100000,
        "label": "$100K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].rewards.cash"
      },
      {
        "id": "chip-a1m3-xp",
        "type": "xp",
        "value": 550,
        "label": "550 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].rewards.xp"
      },
      {
        "id": "chip-a1m3-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].rewards.crates"
      },
      {
        "id": "chip-a1m3-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 2 sentry guns",
        "cta": {
          "id": "ms-a1m3-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a1m3-engineer-cash",
            "type": "cash",
            "value": 30000,
            "label": "$30K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a1m3-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a1m3-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a1m3-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 4 raiders or rioters",
        "cta": {
          "id": "ms-a1m3-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a1m3-security-cash",
            "type": "cash",
            "value": 0,
            "label": "$0",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].branch.security.reward.cash"
          },
          {
            "id": "chip-a1m3-security-xp",
            "type": "xp",
            "value": 150,
            "label": "150 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].branch.security.reward.xp"
          },
          {
            "id": "chip-a1m3-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a1m3-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m3].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a1m4": {
    "id": "ms-a1m4",
    "missionId": "a1m4",
    "act": 1,
    "title": "Clearance Sale",
    "summary": "Take the dozer through a row of empty buildings before the clock runs out.",
    "mode": "demo",
    "modeLabel": "Demolition Day",
    "scale": 20,
    "scaleLabel": "20 MW",
    "requires": [
      "a1m3"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Unauthorized Encore to unlock this mission.",
        "button": {
          "id": "ms-a1m4-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a1m4-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a1m4-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a1m4-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a1m4-cash",
        "type": "cash",
        "value": 140000,
        "label": "$140K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].rewards.cash"
      },
      {
        "id": "chip-a1m4-xp",
        "type": "xp",
        "value": 650,
        "label": "650 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].rewards.xp"
      },
      {
        "id": "chip-a1m4-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].rewards.crates"
      },
      {
        "id": "chip-a1m4-unlock",
        "type": "unlock",
        "value": "dozer-decals-lantern",
        "label": "Lantern Yard dozer decals",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Flatten 3 buildings with the dozer",
        "cta": {
          "id": "ms-a1m4-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a1m4-engineer-cash",
            "type": "cash",
            "value": 35000,
            "label": "$35K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a1m4-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a1m4-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a1m4-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 8 raiders",
        "cta": {
          "id": "ms-a1m4-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a1m4-security-cash",
            "type": "cash",
            "value": 5000,
            "label": "$5K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].branch.security.reward.cash"
          },
          {
            "id": "chip-a1m4-security-xp",
            "type": "xp",
            "value": 150,
            "label": "150 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].branch.security.reward.xp"
          },
          {
            "id": "chip-a1m4-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a1m4-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m4].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a1m5": {
    "id": "ms-a1m5",
    "missionId": "a1m5",
    "act": 1,
    "title": "Uninvited Critics",
    "summary": "Grow the home site, then cross Puddlewick to shut down Vesper's show at Backlot Compute.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 24,
    "scaleLabel": "24 MW",
    "requires": [
      "a1m4"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Clearance Sale to unlock this mission.",
        "button": {
          "id": "ms-a1m5-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a1m5-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a1m5-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a1m5-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a1m5-cash",
        "type": "cash",
        "value": 160000,
        "label": "$160K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].rewards.cash"
      },
      {
        "id": "chip-a1m5-xp",
        "type": "xp",
        "value": 800,
        "label": "800 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].rewards.xp"
      },
      {
        "id": "chip-a1m5-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].rewards.crates"
      },
      {
        "id": "chip-a1m5-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Clear the guards and stand in the yard ring to take over Backlot Compute",
        "cta": {
          "id": "ms-a1m5-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a1m5-engineer-cash",
            "type": "cash",
            "value": 20000,
            "label": "$20K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a1m5-engineer-xp",
            "type": "xp",
            "value": 100,
            "label": "100 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a1m5-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a1m5-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Destroy the Backlot Compute core",
        "cta": {
          "id": "ms-a1m5-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a1m5-security-cash",
            "type": "cash",
            "value": 40000,
            "label": "$40K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].branch.security.reward.cash"
          },
          {
            "id": "chip-a1m5-security-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].branch.security.reward.xp"
          },
          {
            "id": "chip-a1m5-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a1m5-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m5].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a1m6": {
    "id": "ms-a1m6",
    "missionId": "a1m6",
    "act": 1,
    "title": "The Overlord's Curtain Call",
    "summary": "Vesper talked Overlord Systems into sending its biggest robot. Set up a defense and send it home.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 30,
    "scaleLabel": "30 MW",
    "requires": [
      "a1m5"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Uninvited Critics to unlock this mission.",
        "button": {
          "id": "ms-a1m6-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a1m6-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a1m6-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a1m6-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a1m6-cash",
        "type": "cash",
        "value": 250000,
        "label": "$250K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].rewards.cash"
      },
      {
        "id": "chip-a1m6-xp",
        "type": "xp",
        "value": 1200,
        "label": "1200 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].rewards.xp"
      },
      {
        "id": "chip-a1m6-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].rewards.crates"
      },
      {
        "id": "chip-a1m6-unlock",
        "type": "unlock",
        "value": "act-2",
        "label": "Act 2 unlocked",
        "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 3 sentry guns",
        "cta": {
          "id": "ms-a1m6-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a1m6-engineer-cash",
            "type": "cash",
            "value": 40000,
            "label": "$40K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a1m6-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a1m6-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 2,
            "label": "2 Engineer points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a1m6-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 4 Overlord robots",
        "cta": {
          "id": "ms-a1m6-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a1m6-security-cash",
            "type": "cash",
            "value": 10000,
            "label": "$10K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].branch.security.reward.cash"
          },
          {
            "id": "chip-a1m6-security-xp",
            "type": "xp",
            "value": 200,
            "label": "200 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].branch.security.reward.xp"
          },
          {
            "id": "chip-a1m6-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a1m6-security-securityPoints",
            "type": "securityPoints",
            "value": 2,
            "label": "2 Security points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a1m6].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a2m1": {
    "id": "ms-a2m1",
    "missionId": "a2m1",
    "act": 2,
    "title": "Triplicate Trouble",
    "summary": "Install Tavi's upgraded equipment and show Bureau Nine a steady yard. Ignore the paperwork pile.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 40,
    "scaleLabel": "40 MW",
    "requires": [
      "a1m6"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish The Overlord's Curtain Call to unlock this mission.",
        "button": {
          "id": "ms-a2m1-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a2m1-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a2m1-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a2m1-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a2m1-cash",
        "type": "cash",
        "value": 280000,
        "label": "$280K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].rewards.cash"
      },
      {
        "id": "chip-a2m1-xp",
        "type": "xp",
        "value": 1300,
        "label": "1300 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].rewards.xp"
      },
      {
        "id": "chip-a2m1-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].rewards.crates"
      },
      {
        "id": "chip-a2m1-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 2 cooling units",
        "cta": {
          "id": "ms-a2m1-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a2m1-engineer-cash",
            "type": "cash",
            "value": 60000,
            "label": "$60K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a2m1-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a2m1-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a2m1-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Build 3 barriers",
        "cta": {
          "id": "ms-a2m1-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a2m1-security-cash",
            "type": "cash",
            "value": 20000,
            "label": "$20K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].branch.security.reward.cash"
          },
          {
            "id": "chip-a2m1-security-xp",
            "type": "xp",
            "value": 200,
            "label": "200 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].branch.security.reward.xp"
          },
          {
            "id": "chip-a2m1-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a2m1-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m1].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a2m2": {
    "id": "ms-a2m2",
    "missionId": "a2m2",
    "act": 2,
    "title": "Please Take a Number",
    "summary": "Vesper organized a Bureau Nine parade, complete with numbered tickets. Send the parade home.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 55,
    "scaleLabel": "55 MW",
    "requires": [
      "a2m1"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Triplicate Trouble to unlock this mission.",
        "button": {
          "id": "ms-a2m2-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a2m2-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a2m2-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a2m2-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a2m2-cash",
        "type": "cash",
        "value": 320000,
        "label": "$320K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].rewards.cash"
      },
      {
        "id": "chip-a2m2-xp",
        "type": "xp",
        "value": 1400,
        "label": "1400 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].rewards.xp"
      },
      {
        "id": "chip-a2m2-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].rewards.crates"
      },
      {
        "id": "chip-a2m2-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 3 sentry guns",
        "cta": {
          "id": "ms-a2m2-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a2m2-engineer-cash",
            "type": "cash",
            "value": 60000,
            "label": "$60K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a2m2-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a2m2-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a2m2-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 6 agents or marksmen",
        "cta": {
          "id": "ms-a2m2-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a2m2-security-cash",
            "type": "cash",
            "value": 20000,
            "label": "$20K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].branch.security.reward.cash"
          },
          {
            "id": "chip-a2m2-security-xp",
            "type": "xp",
            "value": 200,
            "label": "200 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].branch.security.reward.xp"
          },
          {
            "id": "chip-a2m2-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a2m2-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m2].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a2m3": {
    "id": "ms-a2m3",
    "missionId": "a2m3",
    "act": 2,
    "title": "Cooling by Committee",
    "summary": "Paperwork has clogged the cooling units. Fix them without waiting for a committee.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 70,
    "scaleLabel": "70 MW",
    "requires": [
      "a2m2"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Please Take a Number to unlock this mission.",
        "button": {
          "id": "ms-a2m3-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a2m3-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a2m3-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a2m3-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a2m3-cash",
        "type": "cash",
        "value": 360000,
        "label": "$360K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].rewards.cash"
      },
      {
        "id": "chip-a2m3-xp",
        "type": "xp",
        "value": 1500,
        "label": "1500 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].rewards.xp"
      },
      {
        "id": "chip-a2m3-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].rewards.crates"
      },
      {
        "id": "chip-a2m3-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Fix 5 faults with the repair torch",
        "cta": {
          "id": "ms-a2m3-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a2m3-engineer-cash",
            "type": "cash",
            "value": 60000,
            "label": "$60K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a2m3-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a2m3-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a2m3-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Drive off the Bureau Nine inspection raid",
        "cta": {
          "id": "ms-a2m3-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a2m3-security-cash",
            "type": "cash",
            "value": 20000,
            "label": "$20K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].branch.security.reward.cash"
          },
          {
            "id": "chip-a2m3-security-xp",
            "type": "xp",
            "value": 200,
            "label": "200 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].branch.security.reward.xp"
          },
          {
            "id": "chip-a2m3-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a2m3-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m3].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a2m4": {
    "id": "ms-a2m4",
    "missionId": "a2m4",
    "act": 2,
    "title": "Demolition Permit Pending",
    "summary": "Vesper claims the demolition permit is hers. Flatten the empty block before it becomes her stage.",
    "mode": "demo",
    "modeLabel": "Demolition Day",
    "scale": 85,
    "scaleLabel": "85 MW",
    "requires": [
      "a2m3"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Cooling by Committee to unlock this mission.",
        "button": {
          "id": "ms-a2m4-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a2m4-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a2m4-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a2m4-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a2m4-cash",
        "type": "cash",
        "value": 400000,
        "label": "$400K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].rewards.cash"
      },
      {
        "id": "chip-a2m4-xp",
        "type": "xp",
        "value": 1600,
        "label": "1600 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].rewards.xp"
      },
      {
        "id": "chip-a2m4-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].rewards.crates"
      },
      {
        "id": "chip-a2m4-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Reach $5,000,000 in demolition damage",
        "cta": {
          "id": "ms-a2m4-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a2m4-engineer-cash",
            "type": "cash",
            "value": 60000,
            "label": "$60K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a2m4-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a2m4-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a2m4-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 10 enemies",
        "cta": {
          "id": "ms-a2m4-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a2m4-security-cash",
            "type": "cash",
            "value": 20000,
            "label": "$20K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].branch.security.reward.cash"
          },
          {
            "id": "chip-a2m4-security-xp",
            "type": "xp",
            "value": 200,
            "label": "200 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].branch.security.reward.xp"
          },
          {
            "id": "chip-a2m4-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a2m4-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m4].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a2m5": {
    "id": "ms-a2m5",
    "missionId": "a2m5",
    "act": 2,
    "title": "The Hundred-Megawatt Hearing",
    "summary": "Bureau Nine is holding a final hearing, and it brought a tank. Settle the matter at its campus.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 100,
    "scaleLabel": "100 MW",
    "requires": [
      "a2m4"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Demolition Permit Pending to unlock this mission.",
        "button": {
          "id": "ms-a2m5-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a2m5-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a2m5-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a2m5-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a2m5-cash",
        "type": "cash",
        "value": 590000,
        "label": "$590K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].rewards.cash"
      },
      {
        "id": "chip-a2m5-xp",
        "type": "xp",
        "value": 2000,
        "label": "2000 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].rewards.xp"
      },
      {
        "id": "chip-a2m5-crates",
        "type": "crates",
        "value": 3,
        "label": "3 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].rewards.crates"
      },
      {
        "id": "chip-a2m5-unlock",
        "type": "unlock",
        "value": "act-3",
        "label": "Act 3 unlocked",
        "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Clear the guards and take over Bureau Nine Cloud from its yard ring",
        "cta": {
          "id": "ms-a2m5-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a2m5-engineer-cash",
            "type": "cash",
            "value": 60000,
            "label": "$60K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a2m5-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a2m5-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 2,
            "label": "2 Engineer points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a2m5-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Destroy the Bureau Nine Cloud core",
        "cta": {
          "id": "ms-a2m5-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a2m5-security-cash",
            "type": "cash",
            "value": 20000,
            "label": "$20K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].branch.security.reward.cash"
          },
          {
            "id": "chip-a2m5-security-xp",
            "type": "xp",
            "value": 200,
            "label": "200 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].branch.security.reward.xp"
          },
          {
            "id": "chip-a2m5-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a2m5-security-securityPoints",
            "type": "securityPoints",
            "value": 2,
            "label": "2 Security points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a2m5].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a3m1": {
    "id": "ms-a3m1",
    "missionId": "a3m1",
    "act": 3,
    "title": "Scrap Happens",
    "summary": "Vesper's dancers are scrap robots now. Hold off their first rehearsal while the yard grows.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 130,
    "scaleLabel": "130 MW",
    "requires": [
      "a2m5"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish The Hundred-Megawatt Hearing to unlock this mission.",
        "button": {
          "id": "ms-a3m1-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a3m1-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a3m1-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a3m1-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a3m1-cash",
        "type": "cash",
        "value": 400000,
        "label": "$400K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].rewards.cash"
      },
      {
        "id": "chip-a3m1-xp",
        "type": "xp",
        "value": 1600,
        "label": "1600 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].rewards.xp"
      },
      {
        "id": "chip-a3m1-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].rewards.crates"
      },
      {
        "id": "chip-a3m1-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Fix 3 faults with the repair torch",
        "cta": {
          "id": "ms-a3m1-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a3m1-engineer-cash",
            "type": "cash",
            "value": 90000,
            "label": "$90K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a3m1-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a3m1-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a3m1-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 8 scrap robots or mites",
        "cta": {
          "id": "ms-a3m1-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a3m1-security-cash",
            "type": "cash",
            "value": 30000,
            "label": "$30K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].branch.security.reward.cash"
          },
          {
            "id": "chip-a3m1-security-xp",
            "type": "xp",
            "value": 300,
            "label": "300 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].branch.security.reward.xp"
          },
          {
            "id": "chip-a3m1-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a3m1-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m1].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a3m2": {
    "id": "ms-a3m2",
    "missionId": "a3m2",
    "act": 3,
    "title": "Who Let the Hounds Out",
    "summary": "Robotic hounds and sprinters are loose in Puddlewick. Stop Vesper's chorus line.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 160,
    "scaleLabel": "160 MW",
    "requires": [
      "a3m1"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Scrap Happens to unlock this mission.",
        "button": {
          "id": "ms-a3m2-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a3m2-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a3m2-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a3m2-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a3m2-cash",
        "type": "cash",
        "value": 440000,
        "label": "$440K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].rewards.cash"
      },
      {
        "id": "chip-a3m2-xp",
        "type": "xp",
        "value": 1700,
        "label": "1700 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].rewards.xp"
      },
      {
        "id": "chip-a3m2-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].rewards.crates"
      },
      {
        "id": "chip-a3m2-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 3 sentry guns",
        "cta": {
          "id": "ms-a3m2-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a3m2-engineer-cash",
            "type": "cash",
            "value": 90000,
            "label": "$90K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a3m2-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a3m2-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a3m2-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Build 5 barriers",
        "cta": {
          "id": "ms-a3m2-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a3m2-security-cash",
            "type": "cash",
            "value": 30000,
            "label": "$30K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].branch.security.reward.cash"
          },
          {
            "id": "chip-a3m2-security-xp",
            "type": "xp",
            "value": 300,
            "label": "300 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].branch.security.reward.xp"
          },
          {
            "id": "chip-a3m2-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a3m2-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m2].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a3m3": {
    "id": "ms-a3m3",
    "missionId": "a3m3",
    "act": 3,
    "title": "Airbound Audition",
    "summary": "Drones and bombers are putting on an aerial show. Take the helicopter and help Marn clear the sky.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 190,
    "scaleLabel": "190 MW",
    "requires": [
      "a3m2"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Who Let the Hounds Out to unlock this mission.",
        "button": {
          "id": "ms-a3m3-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a3m3-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a3m3-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a3m3-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a3m3-cash",
        "type": "cash",
        "value": 480000,
        "label": "$480K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].rewards.cash"
      },
      {
        "id": "chip-a3m3-xp",
        "type": "xp",
        "value": 1800,
        "label": "1800 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].rewards.xp"
      },
      {
        "id": "chip-a3m3-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].rewards.crates"
      },
      {
        "id": "chip-a3m3-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 2 sentry guns",
        "cta": {
          "id": "ms-a3m3-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a3m3-engineer-cash",
            "type": "cash",
            "value": 90000,
            "label": "$90K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a3m3-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a3m3-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a3m3-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 10 drones or bomber drones",
        "cta": {
          "id": "ms-a3m3-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a3m3-security-cash",
            "type": "cash",
            "value": 30000,
            "label": "$30K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].branch.security.reward.cash"
          },
          {
            "id": "chip-a3m3-security-xp",
            "type": "xp",
            "value": 300,
            "label": "300 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].branch.security.reward.xp"
          },
          {
            "id": "chip-a3m3-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a3m3-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m3].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a3m4": {
    "id": "ms-a3m4",
    "missionId": "a3m4",
    "act": 3,
    "title": "Hot Under the Bolts",
    "summary": "Gunner robots and pyros are testing the yard. Keep Lantern Yard cool and steady.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 220,
    "scaleLabel": "220 MW",
    "requires": [
      "a3m3"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Airbound Audition to unlock this mission.",
        "button": {
          "id": "ms-a3m4-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a3m4-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a3m4-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a3m4-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a3m4-cash",
        "type": "cash",
        "value": 520000,
        "label": "$520K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].rewards.cash"
      },
      {
        "id": "chip-a3m4-xp",
        "type": "xp",
        "value": 1900,
        "label": "1900 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].rewards.xp"
      },
      {
        "id": "chip-a3m4-crates",
        "type": "crates",
        "value": 1,
        "label": "1 supply crate",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].rewards.crates"
      },
      {
        "id": "chip-a3m4-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Fix 4 faults with the repair torch",
        "cta": {
          "id": "ms-a3m4-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a3m4-engineer-cash",
            "type": "cash",
            "value": 90000,
            "label": "$90K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a3m4-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a3m4-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a3m4-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 5 gunner robots or robots",
        "cta": {
          "id": "ms-a3m4-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a3m4-security-cash",
            "type": "cash",
            "value": 30000,
            "label": "$30K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].branch.security.reward.cash"
          },
          {
            "id": "chip-a3m4-security-xp",
            "type": "xp",
            "value": 300,
            "label": "300 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].branch.security.reward.xp"
          },
          {
            "id": "chip-a3m4-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a3m4-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m4].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a3m5": {
    "id": "ms-a3m5",
    "missionId": "a3m5",
    "act": 3,
    "title": "The Director Gets Directed",
    "summary": "Overlord Systems has taken over Vesper's equipment and sent a giant. Defeat it.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 250,
    "scaleLabel": "250 MW",
    "requires": [
      "a3m4"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Hot Under the Bolts to unlock this mission.",
        "button": {
          "id": "ms-a3m5-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a3m5-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a3m5-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a3m5-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a3m5-cash",
        "type": "cash",
        "value": 710000,
        "label": "$710K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].rewards.cash"
      },
      {
        "id": "chip-a3m5-xp",
        "type": "xp",
        "value": 2300,
        "label": "2300 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].rewards.xp"
      },
      {
        "id": "chip-a3m5-crates",
        "type": "crates",
        "value": 3,
        "label": "3 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].rewards.crates"
      },
      {
        "id": "chip-a3m5-unlock",
        "type": "unlock",
        "value": "act-4",
        "label": "Act 4 unlocked",
        "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 4 sentry guns",
        "cta": {
          "id": "ms-a3m5-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a3m5-engineer-cash",
            "type": "cash",
            "value": 90000,
            "label": "$90K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a3m5-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a3m5-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 2,
            "label": "2 Engineer points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a3m5-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Get into the armored vehicle",
        "cta": {
          "id": "ms-a3m5-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a3m5-security-cash",
            "type": "cash",
            "value": 30000,
            "label": "$30K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].branch.security.reward.cash"
          },
          {
            "id": "chip-a3m5-security-xp",
            "type": "xp",
            "value": 300,
            "label": "300 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].branch.security.reward.xp"
          },
          {
            "id": "chip-a3m5-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a3m5-security-securityPoints",
            "type": "securityPoints",
            "value": 2,
            "label": "2 Security points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a3m5].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a4m1": {
    "id": "ms-a4m1",
    "missionId": "a4m1",
    "act": 4,
    "title": "A Very Reluctant Guest",
    "summary": "Vesper is sheltering at Lantern Yard and has opinions. Defend the yard, and try to be polite.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 300,
    "scaleLabel": "300 MW",
    "requires": [
      "a3m5"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish The Director Gets Directed to unlock this mission.",
        "button": {
          "id": "ms-a4m1-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a4m1-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a4m1-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a4m1-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a4m1-cash",
        "type": "cash",
        "value": 550000,
        "label": "$550K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].rewards.cash"
      },
      {
        "id": "chip-a4m1-xp",
        "type": "xp",
        "value": 1900,
        "label": "1900 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].rewards.xp"
      },
      {
        "id": "chip-a4m1-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].rewards.crates"
      },
      {
        "id": "chip-a4m1-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 2 generators",
        "cta": {
          "id": "ms-a4m1-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a4m1-engineer-cash",
            "type": "cash",
            "value": 120000,
            "label": "$120K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a4m1-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a4m1-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a4m1-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 6 stalkers or marksmen",
        "cta": {
          "id": "ms-a4m1-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a4m1-security-cash",
            "type": "cash",
            "value": 40000,
            "label": "$40K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].branch.security.reward.cash"
          },
          {
            "id": "chip-a4m1-security-xp",
            "type": "xp",
            "value": 400,
            "label": "400 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].branch.security.reward.xp"
          },
          {
            "id": "chip-a4m1-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a4m1-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m1].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a4m2": {
    "id": "ms-a4m2",
    "missionId": "a4m2",
    "act": 4,
    "title": "Back to Backlot",
    "summary": "Cross town and drive Overlord's robots out of Vesper's old campus.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 350,
    "scaleLabel": "350 MW",
    "requires": [
      "a4m1"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish A Very Reluctant Guest to unlock this mission.",
        "button": {
          "id": "ms-a4m2-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a4m2-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a4m2-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a4m2-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a4m2-cash",
        "type": "cash",
        "value": 590000,
        "label": "$590K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].rewards.cash"
      },
      {
        "id": "chip-a4m2-xp",
        "type": "xp",
        "value": 2000,
        "label": "2000 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].rewards.xp"
      },
      {
        "id": "chip-a4m2-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].rewards.crates"
      },
      {
        "id": "chip-a4m2-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Clear the guards and take over Backlot Compute from its yard ring",
        "cta": {
          "id": "ms-a4m2-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a4m2-engineer-cash",
            "type": "cash",
            "value": 120000,
            "label": "$120K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a4m2-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a4m2-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a4m2-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Destroy the Backlot Compute core",
        "cta": {
          "id": "ms-a4m2-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a4m2-security-cash",
            "type": "cash",
            "value": 40000,
            "label": "$40K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].branch.security.reward.cash"
          },
          {
            "id": "chip-a4m2-security-xp",
            "type": "xp",
            "value": 400,
            "label": "400 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].branch.security.reward.xp"
          },
          {
            "id": "chip-a4m2-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a4m2-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m2].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a4m3": {
    "id": "ms-a4m3",
    "missionId": "a4m3",
    "act": 4,
    "title": "Room for an Expansion",
    "summary": "Another empty district is ready for the dozer. Vesper wants a show; Brick wants it finished.",
    "mode": "demo",
    "modeLabel": "Demolition Day",
    "scale": 400,
    "scaleLabel": "400 MW",
    "requires": [
      "a4m2"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Back to Backlot to unlock this mission.",
        "button": {
          "id": "ms-a4m3-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a4m3-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a4m3-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a4m3-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a4m3-cash",
        "type": "cash",
        "value": 630000,
        "label": "$630K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].rewards.cash"
      },
      {
        "id": "chip-a4m3-xp",
        "type": "xp",
        "value": 2100,
        "label": "2100 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].rewards.xp"
      },
      {
        "id": "chip-a4m3-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].rewards.crates"
      },
      {
        "id": "chip-a4m3-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Reach $8,000,000 in demolition damage",
        "cta": {
          "id": "ms-a4m3-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a4m3-engineer-cash",
            "type": "cash",
            "value": 120000,
            "label": "$120K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a4m3-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a4m3-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a4m3-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 12 enemies",
        "cta": {
          "id": "ms-a4m3-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a4m3-security-cash",
            "type": "cash",
            "value": 40000,
            "label": "$40K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].branch.security.reward.cash"
          },
          {
            "id": "chip-a4m3-security-xp",
            "type": "xp",
            "value": 400,
            "label": "400 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].branch.security.reward.xp"
          },
          {
            "id": "chip-a4m3-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a4m3-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m3].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a4m4": {
    "id": "ms-a4m4",
    "missionId": "a4m4",
    "act": 4,
    "title": "Blueprints and Blue Tape",
    "summary": "Bureau Nine is supplying Overlord Systems. Shut down its campus again.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 450,
    "scaleLabel": "450 MW",
    "requires": [
      "a4m3"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Room for an Expansion to unlock this mission.",
        "button": {
          "id": "ms-a4m4-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a4m4-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a4m4-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a4m4-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a4m4-cash",
        "type": "cash",
        "value": 670000,
        "label": "$670K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].rewards.cash"
      },
      {
        "id": "chip-a4m4-xp",
        "type": "xp",
        "value": 2200,
        "label": "2200 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].rewards.xp"
      },
      {
        "id": "chip-a4m4-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].rewards.crates"
      },
      {
        "id": "chip-a4m4-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Clear the guards and take over Bureau Nine Cloud from its yard ring",
        "cta": {
          "id": "ms-a4m4-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a4m4-engineer-cash",
            "type": "cash",
            "value": 120000,
            "label": "$120K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a4m4-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a4m4-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a4m4-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Destroy the Bureau Nine Cloud core",
        "cta": {
          "id": "ms-a4m4-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a4m4-security-cash",
            "type": "cash",
            "value": 40000,
            "label": "$40K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].branch.security.reward.cash"
          },
          {
            "id": "chip-a4m4-security-xp",
            "type": "xp",
            "value": 400,
            "label": "400 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].branch.security.reward.xp"
          },
          {
            "id": "chip-a4m4-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a4m4-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m4].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a4m5": {
    "id": "ms-a4m5",
    "missionId": "a4m5",
    "act": 4,
    "title": "Half a Gigawatt",
    "summary": "Hold the yard against a combined raid. Vesper offered to help, so Marn checked the locks twice.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 500,
    "scaleLabel": "500 MW",
    "requires": [
      "a4m4"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Blueprints and Blue Tape to unlock this mission.",
        "button": {
          "id": "ms-a4m5-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a4m5-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a4m5-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a4m5-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a4m5-cash",
        "type": "cash",
        "value": 860000,
        "label": "$860K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].rewards.cash"
      },
      {
        "id": "chip-a4m5-xp",
        "type": "xp",
        "value": 2600,
        "label": "2600 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].rewards.xp"
      },
      {
        "id": "chip-a4m5-crates",
        "type": "crates",
        "value": 3,
        "label": "3 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].rewards.crates"
      },
      {
        "id": "chip-a4m5-unlock",
        "type": "unlock",
        "value": "act-5",
        "label": "Act 5 unlocked",
        "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 3 cooling units",
        "cta": {
          "id": "ms-a4m5-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a4m5-engineer-cash",
            "type": "cash",
            "value": 120000,
            "label": "$120K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a4m5-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a4m5-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 2,
            "label": "2 Engineer points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a4m5-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 5 enemies: gunner robots, bomber drones or tanks",
        "cta": {
          "id": "ms-a4m5-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a4m5-security-cash",
            "type": "cash",
            "value": 40000,
            "label": "$40K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].branch.security.reward.cash"
          },
          {
            "id": "chip-a4m5-security-xp",
            "type": "xp",
            "value": 400,
            "label": "400 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].branch.security.reward.xp"
          },
          {
            "id": "chip-a4m5-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a4m5-security-securityPoints",
            "type": "securityPoints",
            "value": 2,
            "label": "2 Security points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a4m5].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a5m1": {
    "id": "ms-a5m1",
    "missionId": "a5m1",
    "act": 5,
    "title": "Sharing the Spotlight",
    "summary": "Vesper is now your ally and self-appointed co-director. Install the high-capacity equipment.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 600,
    "scaleLabel": "600 MW",
    "requires": [
      "a4m5"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Half a Gigawatt to unlock this mission.",
        "button": {
          "id": "ms-a5m1-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a5m1-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a5m1-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a5m1-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a5m1-cash",
        "type": "cash",
        "value": 750000,
        "label": "$750K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].rewards.cash"
      },
      {
        "id": "chip-a5m1-xp",
        "type": "xp",
        "value": 2200,
        "label": "2200 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].rewards.xp"
      },
      {
        "id": "chip-a5m1-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].rewards.crates"
      },
      {
        "id": "chip-a5m1-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 2 cooling units",
        "cta": {
          "id": "ms-a5m1-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a5m1-engineer-cash",
            "type": "cash",
            "value": 150000,
            "label": "$150K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a5m1-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a5m1-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a5m1-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Build 3 sentry guns",
        "cta": {
          "id": "ms-a5m1-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a5m1-security-cash",
            "type": "cash",
            "value": 50000,
            "label": "$50K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].branch.security.reward.cash"
          },
          {
            "id": "chip-a5m1-security-xp",
            "type": "xp",
            "value": 500,
            "label": "500 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].branch.security.reward.xp"
          },
          {
            "id": "chip-a5m1-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a5m1-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m1].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a5m2": {
    "id": "ms-a5m2",
    "missionId": "a5m2",
    "act": 5,
    "title": "The Tempting Offer",
    "summary": "Overlord Systems made Vesper a private offer. Keep the site running while she decides.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 700,
    "scaleLabel": "700 MW",
    "requires": [
      "a5m1"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Sharing the Spotlight to unlock this mission.",
        "button": {
          "id": "ms-a5m2-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a5m2-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a5m2-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a5m2-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a5m2-cash",
        "type": "cash",
        "value": 790000,
        "label": "$790K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].rewards.cash"
      },
      {
        "id": "chip-a5m2-xp",
        "type": "xp",
        "value": 2300,
        "label": "2300 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].rewards.xp"
      },
      {
        "id": "chip-a5m2-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].rewards.crates"
      },
      {
        "id": "chip-a5m2-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Fix 5 faults with the repair torch",
        "cta": {
          "id": "ms-a5m2-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a5m2-engineer-cash",
            "type": "cash",
            "value": 150000,
            "label": "$150K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a5m2-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a5m2-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a5m2-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 6 enemies: marksmen, bomber drones or pyros",
        "cta": {
          "id": "ms-a5m2-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a5m2-security-cash",
            "type": "cash",
            "value": 50000,
            "label": "$50K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].branch.security.reward.cash"
          },
          {
            "id": "chip-a5m2-security-xp",
            "type": "xp",
            "value": 500,
            "label": "500 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].branch.security.reward.xp"
          },
          {
            "id": "chip-a5m2-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a5m2-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m2].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a5m3": {
    "id": "ms-a5m3",
    "missionId": "a5m3",
    "act": 5,
    "title": "Clearing the Southern Road",
    "summary": "Flatten the last empty district on the way south while Overlord's raiders try to stop you.",
    "mode": "demo",
    "modeLabel": "Demolition Day",
    "scale": 800,
    "scaleLabel": "800 MW",
    "requires": [
      "a5m2"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish The Tempting Offer to unlock this mission.",
        "button": {
          "id": "ms-a5m3-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a5m3-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a5m3-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a5m3-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a5m3-cash",
        "type": "cash",
        "value": 830000,
        "label": "$830K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].rewards.cash"
      },
      {
        "id": "chip-a5m3-xp",
        "type": "xp",
        "value": 2400,
        "label": "2400 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].rewards.xp"
      },
      {
        "id": "chip-a5m3-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].rewards.crates"
      },
      {
        "id": "chip-a5m3-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Flatten 10 buildings with the dozer",
        "cta": {
          "id": "ms-a5m3-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a5m3-engineer-cash",
            "type": "cash",
            "value": 150000,
            "label": "$150K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a5m3-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a5m3-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a5m3-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Defeat 14 enemies",
        "cta": {
          "id": "ms-a5m3-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a5m3-security-cash",
            "type": "cash",
            "value": 50000,
            "label": "$50K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].branch.security.reward.cash"
          },
          {
            "id": "chip-a5m3-security-xp",
            "type": "xp",
            "value": 500,
            "label": "500 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].branch.security.reward.xp"
          },
          {
            "id": "chip-a5m3-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a5m3-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m3].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a5m4": {
    "id": "ms-a5m4",
    "missionId": "a5m4",
    "act": 5,
    "title": "Overlord's Closing Night",
    "summary": "Overlord Systems is close to finishing its own AGI. Head south and stop it at its campus.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 900,
    "scaleLabel": "900 MW",
    "requires": [
      "a5m3"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Clearing the Southern Road to unlock this mission.",
        "button": {
          "id": "ms-a5m4-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a5m4-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a5m4-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a5m4-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a5m4-cash",
        "type": "cash",
        "value": 870000,
        "label": "$870K",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].rewards.cash"
      },
      {
        "id": "chip-a5m4-xp",
        "type": "xp",
        "value": 2500,
        "label": "2500 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].rewards.xp"
      },
      {
        "id": "chip-a5m4-crates",
        "type": "crates",
        "value": 2,
        "label": "2 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].rewards.crates"
      },
      {
        "id": "chip-a5m4-unlock",
        "type": "unlock",
        "value": null,
        "label": null,
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Clear the guards and take over Overlord Systems from its yard ring",
        "cta": {
          "id": "ms-a5m4-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a5m4-engineer-cash",
            "type": "cash",
            "value": 150000,
            "label": "$150K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a5m4-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a5m4-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 1,
            "label": "1 Engineer point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a5m4-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Destroy the Overlord Systems core",
        "cta": {
          "id": "ms-a5m4-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a5m4-security-cash",
            "type": "cash",
            "value": 50000,
            "label": "$50K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].branch.security.reward.cash"
          },
          {
            "id": "chip-a5m4-security-xp",
            "type": "xp",
            "value": 500,
            "label": "500 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].branch.security.reward.xp"
          },
          {
            "id": "chip-a5m4-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a5m4-security-securityPoints",
            "type": "securityPoints",
            "value": 1,
            "label": "1 Security point",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m4].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  },
  "a5m5": {
    "id": "ms-a5m5",
    "missionId": "a5m5",
    "act": 5,
    "title": "One Gigawatt, Please",
    "summary": "Bring Lantern Yard to a full gigawatt, beat the last convoy and win the race to AGI.",
    "mode": "camp",
    "modeLabel": "Campaign",
    "scale": 1000,
    "scaleLabel": "1000 MW",
    "requires": [
      "a5m4"
    ],
    "states": {
      "locked": {
        "label": "Locked",
        "text": "Finish Overlord's Closing Night to unlock this mission.",
        "button": {
          "id": "ms-a5m5-locked",
          "label": "Locked"
        }
      },
      "unlocked": {
        "label": "Ready",
        "text": "Brick is waiting. Choose Engineer or Security and get to work.",
        "button": {
          "id": "ms-a5m5-start",
          "label": "View Mission"
        }
      },
      "active": {
        "label": "In progress",
        "text": "You're already on this job. Carry on where you left off.",
        "button": {
          "id": "ms-a5m5-continue",
          "label": "Carry On"
        }
      },
      "completed": {
        "label": "Completed",
        "text": "Done and dusted. Brick checked it off without a single complaint.",
        "button": {
          "id": "ms-a5m5-done",
          "label": "View Mission"
        }
      }
    },
    "rewards": [
      {
        "id": "chip-a5m5-cash",
        "type": "cash",
        "value": 1060000,
        "label": "$1.06M",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].rewards.cash"
      },
      {
        "id": "chip-a5m5-xp",
        "type": "xp",
        "value": 2900,
        "label": "2900 XP",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].rewards.xp"
      },
      {
        "id": "chip-a5m5-crates",
        "type": "crates",
        "value": 3,
        "label": "3 supply crates",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].rewards.crates"
      },
      {
        "id": "chip-a5m5-unlock",
        "type": "unlock",
        "value": "campaign-complete",
        "label": "Campaign complete",
        "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].rewards.unlock"
      }
    ],
    "branches": {
      "engineer": {
        "objective": "Build 3 cooling units",
        "cta": {
          "id": "ms-a5m5-engineer",
          "label": "Start as Engineer"
        },
        "rewards": [
          {
            "id": "chip-a5m5-engineer-cash",
            "type": "cash",
            "value": 150000,
            "label": "$150K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].branch.engineer.reward.cash"
          },
          {
            "id": "chip-a5m5-engineer-xp",
            "type": "xp",
            "value": 0,
            "label": "0 XP",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].branch.engineer.reward.xp"
          },
          {
            "id": "chip-a5m5-engineer-engineerPoints",
            "type": "engineerPoints",
            "value": 2,
            "label": "2 Engineer points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].branch.engineer.reward.engineerPoints"
          },
          {
            "id": "chip-a5m5-engineer-securityPoints",
            "type": "securityPoints",
            "value": 0,
            "label": "0 Security points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].branch.engineer.reward.securityPoints"
          }
        ]
      },
      "security": {
        "objective": "Build 4 sentry guns",
        "cta": {
          "id": "ms-a5m5-security",
          "label": "Start as Security"
        },
        "rewards": [
          {
            "id": "chip-a5m5-security-cash",
            "type": "cash",
            "value": 50000,
            "label": "$50K",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].branch.security.reward.cash"
          },
          {
            "id": "chip-a5m5-security-xp",
            "type": "xp",
            "value": 500,
            "label": "500 XP",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].branch.security.reward.xp"
          },
          {
            "id": "chip-a5m5-security-engineerPoints",
            "type": "engineerPoints",
            "value": 0,
            "label": "0 Engineer points",
            "show": false,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].branch.security.reward.engineerPoints"
          },
          {
            "id": "chip-a5m5-security-securityPoints",
            "type": "securityPoints",
            "value": 2,
            "label": "2 Security points",
            "show": true,
            "source": "lanes/07-campaign/missions.js MISSIONS[a5m5].branch.security.reward.securityPoints"
          }
        ]
      }
    },
    "replayRewards": null
  }
};

export function visibleRewards(chips) { return (chips || []).filter(c => c.value != null && c.label != null && c.show !== false); }

export default { MISSION_SELECT_SCREEN, ACT_BANNERS, MISSION_SELECT };
