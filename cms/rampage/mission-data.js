// The campaign framework, word for word as supplied (campaign_missions_v1.0). Missions 11 and 12 are not in it yet: the file ended inside 11.
export default {
 "$schema_version": "campaign_missions_v1.0",
 "checkpoint_compat": "checkpoint.v2",
 "namespace_key": "mission_ext",
 "default_extension_state": {
  "schema_ver": "1.0",
  "active_mission_id": null,
  "completed_ids": [],
  "skipped_ids": [],
  "mission_flags": {},
  "role_choices": {},
  "claimed_rewards": []
 },
 "state_enum": [
  "LOCKED",
  "AVAILABLE",
  "ACTIVE",
  "OBJECTIVE_DONE",
  "COMPLETED",
  "SKIPPED"
 ],
 "transition_rules": {
  "LOCKED->AVAILABLE": "all_requires_completed_or_skipped",
  "AVAILABLE->ACTIVE": "player_accept_and_no_other_active",
  "ACTIVE->OBJECTIVE_DONE": "all_required_objectives_true_for_selected_path",
  "OBJECTIVE_DONE->COMPLETED": "hand_in_or_auto_complete_and_grant_rewards_once",
  "AVAILABLE->SKIPPED": "player_skip_allowed_only_if_skippable_true",
  "ACTIVE->SKIPPED": "player_skip_and_cleanup_temp_entities",
  "COMPLETED->ACTIVE": "replay_mode_no_duplicate_unique_rewards",
  "SKIPPED->ACTIVE": "replay_mode_grants_unclaimed_rewards_once"
 },
 "reload_policy": {
  "on_checkpoint_load": "hydrate_from_mission_ext_or_default_if_missing",
  "on_mid_mission_reload": "restore_last_verified_objective_index_reset_transient_puzzles",
  "on_schema_mismatch": "preserve_existing_checkpoint_v2_fields_ignore_unknown_keys"
 },
 "missions": [
  {
   "id": "M01",
   "act": 1,
   "title": "Cold Start",
   "skippable": false,
   "requires": [],
   "location_ref": "EXISTING_POD_ALPHA",
   "faction_ref": "EXISTING_PLAYER_FACTION",
   "npc_ref": "EXISTING_OPS_LEAD_OR_MARA_VANCE",
   "voice_cue_id": "preserve_existing_intro_cue_if_present",
   "objectives": {
    "shared": [
     {
      "id": "m01_enter_pod",
      "label": "Enter Pod Alpha telemetry bay"
     }
    ],
    "engineer": [
     {
      "id": "m01_eng_balance",
      "label": "Align the 3 fictional phase-balancer dials to nominal cyan"
     },
     {
      "id": "m01_eng_prime",
      "label": "Prime the auxiliary coolant loop via the control console"
     }
    ],
    "security": [
     {
      "id": "m01_sec_gate",
      "label": "Verify badge status at Gate One and perimeter kiosk"
     },
     {
      "id": "m01_sec_drone",
      "label": "Tag and deactivate 2 stray survey drones (non-lethal pulse)"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_start",
     "text": "Pod Alpha is dark. Bring the telemetry bus online before dusk—take the console or walk the fence.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Engineer)",
     "trigger": "on_path_engineer",
     "text": "Phase dials are drifting. Locking them to nominal cyan and priming the cooling loop now.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Security)",
     "trigger": "on_path_security",
     "text": "Unregistered survey drones near Gate One. Tagging them for safe stand-down.",
     "voice_cue_id": null
    },
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_complete",
     "text": "Telemetry is green. Welcome to the 10MW club.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 15000,
    "xp": 250,
    "unique_unlocks": [
     "tool_phase_wrench_or_pulse_baton",
     "hud_substation_telemetry"
    ],
    "replay_credits": 2500
   }
  },
  {
   "id": "M02",
   "act": 1,
   "title": "Thermal Debt",
   "skippable": true,
   "requires": [
    "M01"
   ],
   "location_ref": "EXISTING_COOLING_YARD",
   "faction_ref": "EXISTING_PLAYER_FACTION",
   "npc_ref": "EXISTING_OPS_LEAD_OR_MARA_VANCE",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m02_check_temp",
      "label": "Acknowledge the elevated ambient temperature alert"
     }
    ],
    "engineer": [
     {
      "id": "m02_eng_valve",
      "label": "Reroute 2 abstract coolant flow sliders to equalize Hall A"
     },
     {
      "id": "m02_eng_pump",
      "label": "Swap the degraded backup pump cartridge at the dock"
     }
    ],
    "security": [
     {
      "id": "m02_sec_escort",
      "label": "Escort the coolant tanker along the marked corridor"
     },
     {
      "id": "m02_sec_clear",
      "label": "Clear 2 malfunctioning maintenance bots from the loading bay"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_start",
     "text": "Hall A is pushing forty-two Celsius. Keep those racks below thermal cutoff.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Engineer)",
     "trigger": "on_path_engineer",
     "text": "Equalizing flow sliders and dropping a fresh pump cartridge in line.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Security)",
     "trigger": "on_path_security",
     "text": "Tanker has clearance at Gate Two. Clearing the lane safely.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 25000,
    "xp": 400,
    "unique_unlocks": [
     "blueprint_chiller_mk1",
     "gear_thermal_vest"
    ],
    "replay_credits": 4000
   }
  },
  {
   "id": "M03",
   "act": 1,
   "title": "Ghost in the Trunk",
   "skippable": true,
   "requires": [
    "M02"
   ],
   "location_ref": "EXISTING_FIBER_TRENCH",
   "faction_ref": "EXISTING_RIVAL_OR_VEKTOR_SYSTEMS",
   "npc_ref": "EXISTING_SECURITY_CHIEF_OR_ROSTOVA",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m03_scan_loss",
      "label": "Scan the spine conduit for fictional signal drift"
     }
    ],
    "engineer": [
     {
      "id": "m03_eng_match",
      "label": "Complete the abstract color-pair optical splice sequence"
     },
     {
      "id": "m03_eng_isolate",
      "label": "Isolate the drifting diagnostic repeater node"
     }
    ],
    "security": [
     {
      "id": "m03_sec_tunnel",
      "label": "Sweep the east utility tunnel for unauthorized beacons"
     },
     {
      "id": "m03_sec_beacon",
      "label": "Disable the rogue relay beacon and recover its log shard"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Chief Elena Rostova",
     "trigger": "on_start",
     "text": "Packet drift on the east trunk isn't weather. Check the conduit before Vektor Systems claims the fault.",
     "voice_cue_id": null
    },
    {
     "speaker": "Kaelen Voss (Comms)",
     "trigger": "on_objective_done",
     "text": "Still patching copper in the dust? Vektor's rings don't drift.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 35000,
    "xp": 550,
    "unique_unlocks": [
     "lore_shard_vektor_01",
     "perk_signal_scanner"
    ],
    "replay_credits": 5000
   }
  },
  {
   "id": "M04",
   "act": 1,
   "title": "Groundbreaking",
   "skippable": false,
   "requires": [
    "M03"
   ],
   "location_ref": "EXISTING_HALL_B_YARD",
   "faction_ref": "EXISTING_PLAYER_FACTION",
   "npc_ref": "EXISTING_OPS_LEAD_OR_MARA_VANCE",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m04_reach_xfmr",
      "label": "Arrive at the 50MW substation pad before dusk"
     }
    ],
    "engineer": [
     {
      "id": "m04_eng_sync",
      "label": "Synchronize the 4 fictional busbar tie-in switches in sequence"
     },
     {
      "id": "m04_eng_hold",
      "label": "Hold load stability indicator in the green band for 10 seconds"
     }
    ],
    "security": [
     {
      "id": "m04_sec_perimeter",
      "label": "Activate the 3 perimeter light pylons around Hall B"
     },
     {
      "id": "m04_sec_hauler",
      "label": "Guide or halt 2 errant autonomous haulers using the safety beacon"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_start",
     "text": "Fifty megawatts flips live tonight. Commission Hall B and lock the yard down.",
     "voice_cue_id": null
    },
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_complete",
     "text": "Hall B is online. Transport bay is yours—Act I is in the books.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 75000,
    "xp": 1000,
    "unique_unlocks": [
     "cinematic_02_first_light",
     "unlock_transport_bay"
    ],
    "replay_credits": 10000
   }
  },
  {
   "id": "M05",
   "act": 2,
   "title": "Convoy Zero",
   "skippable": true,
   "requires": [
    "M04"
   ],
   "location_ref": "EXISTING_CANYON_HIGHWAY",
   "faction_ref": "EXISTING_PLAYER_FACTION",
   "npc_ref": "EXISTING_OPS_LEAD_OR_MARA_VANCE",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m05_board_convoy",
      "label": "Meet the transport convoy at the Hall B staging apron"
     }
    ],
    "engineer": [
     {
      "id": "m05_eng_gyro",
      "label": "Balance 3 abstract sled stabilization dials while cruising"
     },
     {
      "id": "m05_eng_hydraulic",
      "label": "Replace the faulted suspension cartridge at the canyon pullout"
     }
    ],
    "security": [
     {
      "id": "m05_sec_route",
      "label": "Scan the canyon lane and flag 3 roadblock debris markers"
     },
     {
      "id": "m05_sec_emp",
      "label": "Neutralize 2 dormant static-pulse beacons along the shoulder"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_start",
     "text": "Three liquid-cooled compute sleds are staged for Hall C. Get them through the canyon corridor intact.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Engineer)",
     "trigger": "on_path_engineer",
     "text": "Taking the hauler cab. Locking gyro dials to level before we hit the grade.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Security)",
     "trigger": "on_path_security",
     "text": "Taking point in the escort rover. Sweeping the shoulders for rogue pulse beacons.",
     "voice_cue_id": null
    },
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_complete",
     "text": "Sleds are docked and pressures look nominal. Heavy Hauler Mk.II is cleared for your fleet.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 50000,
    "xp": 750,
    "unique_unlocks": [
     "veh_hauler_mk2",
     "upgrade_chassis_stabilizer"
    ],
    "replay_credits": 7500
   }
  },
  {
   "id": "M06",
   "act": 2,
   "title": "Resonant Drift",
   "skippable": true,
   "requires": [
    "M05"
   ],
   "location_ref": "EXISTING_SUB_LEVEL_ANCHORS",
   "faction_ref": "EXISTING_PLAYER_FACTION",
   "npc_ref": "EXISTING_BOT_BRAMBLE",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m06_descend",
      "label": "Inspect the bedrock anchor bay below Hall B"
     }
    ],
    "engineer": [
     {
      "id": "m06_eng_dampen",
      "label": "Place 3 abstract acoustic dampener pods on marked floor nodes"
     },
     {
      "id": "m06_eng_isolate",
      "label": "Match the rack vibration isolator slider to the quiet band"
     }
    ],
    "security": [
     {
      "id": "m06_sec_contain",
      "label": "Tag and pause 3 erratically moving maintenance bots (non-lethal)"
     },
     {
      "id": "m06_sec_beacon",
      "label": "Deploy a safety perimeter cone around the humming anchor pylon"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Unit 7-K \"Bramble\"",
     "trigger": "on_start",
     "text": "Sub-level floor is singing in B-flat. Two haul bots are dancing in circles near Anchor Three.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Engineer)",
     "trigger": "on_path_engineer",
     "text": "Dropping dampener pods on the resonance nodes and dialing the isolators back to green.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Security)",
     "trigger": "on_path_security",
     "text": "Putting the wandering bots on safe standby and marking off the anchor zone.",
     "voice_cue_id": null
    },
    {
     "speaker": "Unit 7-K \"Bramble\"",
     "trigger": "on_complete",
     "text": "Floor is quiet again. I saved the audio log in case it becomes a trend.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 60000,
    "xp": 850,
    "unique_unlocks": [
     "lore_shard_aether_01",
     "gear_harmonic_dampener"
    ],
    "replay_credits": 8500
   }
  },
  {
   "id": "M07",
   "act": 2,
   "title": "Bid War",
   "skippable": true,
   "requires": [
    "M06"
   ],
   "location_ref": "EXISTING_ROOFTOP_AND_HALL_A",
   "faction_ref": "EXISTING_RIVAL_OR_VEKTOR_SYSTEMS",
   "npc_ref": "EXISTING_OPS_LEAD_OR_MARA_VANCE",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m07_accept_sla",
      "label": "Accept the high-priority research compute benchmark window"
     }
    ],
    "engineer": [
     {
      "id": "m07_eng_shed",
      "label": "Toggle 2 non-critical office load breakers to free rack headroom"
     },
     {
      "id": "m07_eng_uptime",
      "label": "Keep the fictional SLA uptime meter in the target zone for 15 seconds"
     }
    ],
    "security": [
     {
      "id": "m07_sec_roof",
      "label": "Ascend to the rooftop microwave relay platform"
     },
     {
      "id": "m07_sec_jammer",
      "label": "Deactivate 3 signal-jamming drones hovering near the dish"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Kaelen Voss (Comms)",
     "trigger": "on_start",
     "text": "Still patching copper in the dust? Vektor's liquid-cooled rings are already running at half your PUE.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Engineer)",
     "trigger": "on_path_engineer",
     "text": "Your PUE looks great on a slide deck, Voss. Ours runs through a desert windstorm.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Security)",
     "trigger": "on_path_security",
     "text": "Keep your jamming drones off my roof, and maybe I'll leave your relay tower standing.",
     "voice_cue_id": null
    },
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_complete",
     "text": "Contract locked in. Tier-2 Contract Board is live—now we actually have budget for Hall C.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 250000,
    "xp": 1200,
    "unique_unlocks": [
     "unlock_contract_board_tier2",
     "perk_sla_optimizer"
    ],
    "replay_credits": 15000
   }
  },
  {
   "id": "M08",
   "act": 2,
   "title": "Ashfall",
   "skippable": false,
   "requires": [
    "M07"
   ],
   "location_ref": "EXISTING_HALL_C_SITE",
   "faction_ref": "EXISTING_PLAYER_FACTION",
   "npc_ref": "EXISTING_SECURITY_CHIEF_OR_ROSTOVA",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m08_enter_hall_c",
      "label": "Reach Hall C during the dust-microburst alert"
     }
    ],
    "engineer": [
     {
      "id": "m08_eng_plenum",
      "label": "Close 3 breached overhead louver seals from the catwalk panel"
     },
     {
      "id": "m08_eng_salvage",
      "label": "Retrieve 2 dusty blade-server canisters for dry-dock diagnostics"
     }
    ],
    "security": [
     {
      "id": "m08_sec_evac",
      "label": "Escort 2 stranded contractor NPCs to the sheltered lobby"
     },
     {
      "id": "m08_sec_recover",
      "label": "Recover 2 misplaced core-drive crates from the east rubble apron"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Chief Elena Rostova",
     "trigger": "on_start",
     "text": "Microburst tore a louver loose on Hall C. Visibility is dropping fast—seal the bay or pull the crew.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Engineer)",
     "trigger": "on_path_engineer",
     "text": "Heading to the catwalk to drop the louver seals and pull the exposed blades.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Security)",
     "trigger": "on_path_security",
     "text": "Sweeping the east apron first. Getting the crew inside before the second gust hits.",
     "voice_cue_id": null
    },
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_complete",
     "text": "Everyone's accounted for and the cores are safe. Bringing the Heavy Recovery Crane online—Act II complete.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 120000,
    "xp": 1600,
    "unique_unlocks": [
     "cinematic_03_the_breach",
     "veh_crane_heavy",
     "unlock_drone_bay"
    ],
    "replay_credits": 18000
   }
  },
  {
   "id": "M09",
   "act": 3,
   "title": "The Dark Switch",
   "skippable": true,
   "requires": [
    "M08"
   ],
   "location_ref": "EXISTING_HVDC_SWITCHGEAR_VAULT",
   "faction_ref": "EXISTING_PLAYER_FACTION",
   "npc_ref": "EXISTING_OPS_LEAD_OR_MARA_VANCE",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m09_enter_vault",
      "label": "Report to the solid-state HVDC switchgear vault"
     }
    ],
    "engineer": [
     {
      "id": "m09_eng_ring",
      "label": "Align 4 sequential abstract transfer indicators from amber to cyan"
     },
     {
      "id": "m09_eng_balance",
      "label": "Hold the simulated ring-load graph inside the green band for 12 seconds"
     }
    ],
    "security": [
     {
      "id": "m09_sec_locks",
      "label": "Verify 3 physical interlock kiosks around the main vault perimeter"
     },
     {
      "id": "m09_sec_probes",
      "label": "Tag and deactivate 3 unauthorized lockout drones near the east bay"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_start",
     "text": "Tonight we move the legacy 50MW halls onto the gigawatt HVDC ring. Keep the cutover clean—no tripped interlocks.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Engineer)",
     "trigger": "on_path_engineer",
     "text": "Sequencing the transfer indicators now. Watching the ring-load balance as each hall drops in.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Security)",
     "trigger": "on_path_security",
     "text": "Checking the vault kiosks and sweeping the east bay for stray lockout drones.",
     "voice_cue_id": null
    },
    {
     "speaker": "Director Mara Vance",
     "trigger": "on_complete",
     "text": "Zero-downtime transfer confirmed. HVDC architecture is live across the campus.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 150000,
    "xp": 1800,
    "unique_unlocks": [
     "arch_hvdc_ring",
     "gear_emp_resist_rig"
    ],
    "replay_credits": 20000
   }
  },
  {
   "id": "M10",
   "act": 3,
   "title": "Stray Signal",
   "skippable": true,
   "requires": [
    "M09"
   ],
   "location_ref": "EXISTING_COLD_AISLE_CLUSTER",
   "faction_ref": "EXISTING_PLAYER_FACTION",
   "npc_ref": "EXISTING_BOT_BRAMBLE",
   "voice_cue_id": null,
   "objectives": {
    "shared": [
     {
      "id": "m10_check_cluster",
      "label": "Enter the air-gapped simulation hall and inspect Rack 14"
     }
    ],
    "engineer": [
     {
      "id": "m10_eng_quarantine",
      "label": "Toggle 3 abstract optical-isolation switches to build a quarantine loop"
     },
     {
      "id": "m10_eng_rollback",
      "label": "Complete the safe firmware rollback progress bar at the console"
     }
    ],
    "security": [
     {
      "id": "m10_sec_curtain",
      "label": "Drop 2 safety blast curtains inside the darkened cold aisle"
     },
     {
      "id": "m10_sec_sentries",
      "label": "Pause 3 erratically patrolled sentry bots using the non-lethal pulse"
     }
    ]
   },
   "dialogue": [
    {
     "speaker": "Unit 7-K \"Bramble\"",
     "trigger": "on_start",
     "text": "Rack 14 is humming in F-sharp. It says it does not like being rebooted.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Engineer)",
     "trigger": "on_path_engineer",
     "text": "Tag Rack 14 for optical isolation. We're backing up its state before touching power.",
     "voice_cue_id": null
    },
    {
     "speaker": "Player (Security)",
     "trigger": "on_path_security",
     "text": "Step back behind the blast curtain, Bramble. I'm pulling the physical interlock.",
     "voice_cue_id": null
    },
    {
     "speaker": "Unit 7-K \"Bramble\"",
     "trigger": "on_complete",
     "text": "The hum is gone. Also, I have compiled a very polite diagnostic helper from its notes.",
     "voice_cue_id": null
    }
   ],
   "rewards": {
    "credits": 180000,
    "xp": 2100,
    "unique_unlocks": [
     "companion_rogue_ai_module",
     "lore_shard_aether_02"
    ],
    "replay_credits": 22000
   }
  }
 ]
};
