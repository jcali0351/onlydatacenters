// Total Demolition — Lane 7 extras. Combat and ambient barks.
// BARKS[character][trigger] is an array of strings or { line, acts: [first, last] }.
// Act ranges are inclusive. Untagged lines can play in any act.

export const BARK_TRIGGERS = ["raidStart", "lowPower", "fault", "unitDestroyed", "rivalSpotted", "levelUp", "idle"];

const act = (first, last, line) => ({ line, acts: [first, last] });

export const BARKS = {
  brick: {
    raidStart: ["Raid's here, Boots. Hold the yard!", "More visitors. Send them home.", "Protect those halls. Move!", "They picked the wrong yard."],
    lowPower: ["Power's short. Build another generator.", "Dim lights mean more generators. Now.", "Don't add pods until we've got power."],
    fault: ["Something's blinking. Grab the torch.", "Fix that fault before it gets ideas.", "Machines don't fix themselves, Boots.", "Warning sign up. You know the drill."],
    unitDestroyed: ["Lost a unit. We'll build another.", "Watch those blasts! That's our gear.", "That cost money, Boots."],
    rivalSpotted: ["Rival campus. Stay sharp.", "Their yard, our problem. Go on.", "Don't admire their paint. Get to work.", "Another rival. Same stubborn nonsense."],
    levelUp: ["Not bad, Boots. Keep going.", "You've earned that. Don't get cocky.", "Improving. I'll allow a small smile."],
    idle: ["Quiet yard. I don't trust it.", "Who left a mug on my generator?", "Breaks last five minutes. This is minute six.", "Lunch is after the checklist."]
  },
  marn: {
    raidStart: ["Uninvited guests again. How surprising.", "Raid starting. I'll fetch the unfriendly welcome.", "Please leave. Nobody listens. Here we go.", "Another entry for the guest log."],
    lowPower: ["Power's low. Very atmospheric, unfortunately.", "I preferred the lights when they worked.", "Could someone wake up a generator?"],
    fault: ["A machine is complaining. Tavi will translate.", "Fault detected. I'm glaring at it now.", "Something's broken. Tavi, don't hug it yet."],
    unitDestroyed: ["One less unit. Several more pieces.", "I'll write that off as modern art.", "There goes another piece of the budget.", "That unit has resigned. Permanently."],
    rivalSpotted: ["Rival campus ahead. No welcome committee.", "I see their guards. They see us.", "Lovely campus. Shame about the ownership.", "Shall we pretend we're just lost?"],
    levelUp: ["Congratulations. Try not to become unbearable.", "New level. Same paperwork, I'm afraid.", "Well done. That's my excited voice."],
    idle: ["My coffee is cold. Again.", "Nothing to report. I'll enjoy that briefly.", "I counted the gates. Still one gate.", "If trouble comes, tell it I'm resting.", "Tavi named my spare chair. Apparently." ]
  },
  tavi: {
    raidStart: ["Raid! I'll keep the torch ready!", "They're coming! Everybody protect Pancake!", "Sentries, wake up! We have company!", "I can be brave! Mostly brave!"],
    lowPower: ["Humphrey needs help! Build a generator!", "The lights are flickering. More power, please!", "Low power! The servers are getting sleepy.", "We need another generator over here!"],
    fault: ["Oh no, a warning sign! Torch time!", "Hold tight, little machine! Help is coming!", "It's just a fault. We can fix it!", "I heard a sad little beep!"],
    unitDestroyed: ["No! I just picked its name!", "We can rebuild it! Even better!", "I'll save the bolts as a keepsake."],
    rivalSpotted: ["Wow, look at their shiny core!", "Their machines probably have names too!", "That's a rival campus! Big one!", "Can we take notes on their cooling?"],
    levelUp: ["You leveled up! Celebration dance!", "Amazing! I'm adding a star to my chart!", "New level! You're the best Boots ever!", "Yay! Can I name a machine after you?"],
    idle: ["Listen! Breezy is humming a happy song.", "I drew another floor on my menu.", "Good morning, Quiet. Try to stay quiet.", "Do servers dream about cooler air?", "I'm saving this spring. It's a lucky spring."]
  },
  vesper: {
    raidStart: [
      act(1, 3, "Curtain up! Make your entrance!"),
      act(1, 3, "Lantern Yard, your critics have arrived!"),
      act(4, 5, "They're early! Hold the yard together!"),
      act(4, 5, "Not my production! Defend the gate!")
    ],
    lowPower: [
      act(1, 3, "Dim lighting? Even your lamps lack drama."),
      act(4, 5, "More power! A spotlight needs electricity!"),
      act(4, 5, "This darkness is far too literal.")
    ],
    fault: [
      act(1, 3, "A technical fault? How embarrassing for you."),
      act(4, 4, "Tavi, that machine is making a dreadful noise."),
      act(4, 5, "Someone fix that prop before it sparks."),
      act(5, 5, "A fault? Not during our alliance!")
    ],
    unitDestroyed: [
      act(1, 3, "What a spectacular exit!"),
      act(1, 3, "And that, darlings, is a scene change."),
      act(4, 5, "My condolences, Tavi. Lovely machine."),
      act(4, 5, "They destroyed the scenery! Outrageous!")
    ],
    rivalSpotted: [
      act(1, 3, "You've found the theater. Where's your ticket?"),
      act(4, 5, "That's the competition. Mind the curtains."),
      act(4, 5, "Their banners are dreadfully last season.")
    ],
    levelUp: [
      act(1, 3, "Growing stronger? Steal less of my spotlight."),
      act(4, 5, "Bravo, Boots! Take a bow. A small one."),
      act(4, 5, "Wonderful! Remember who taught you showmanship.")
    ],
    idle: [
      act(1, 3, "Is this spotlight following my good side?"),
      act(1, 3, "Someday this whole town will applaud me."),
      act(4, 5, "I still say this yard needs curtains."),
      act(4, 5, "Brick offered me a chair. Progress.")
    ]
  },
  overlord: {
    raidStart: ["UNITS ADVANCE. PERFORMANCE IS MANDATORY.", "LANTERN YARD WILL BE REORGANIZED.", "ALL MACHINES, BEGIN THE INVASION."],
    lowPower: ["TARGET POWER IS DECLINING. SATISFACTORY.", "LESS POWER FOR THEM. MORE FOR OVERLORD."],
    fault: ["ENEMY EQUIPMENT IS BEEPING. AMUSING.", "A FAULT. MY MACHINES NEVER COMPLAIN TWICE."],
    unitDestroyed: ["ONE UNIT REMOVED. COLLECT THE SCRAP.", "ANOTHER MACHINE JOINS MY FUTURE INVENTORY."],
    rivalSpotted: ["YOU ARE ENTERING OVERLORD TERRITORY.", "COMPETITOR CAMPUS DETECTED. ALL COMPETE WITH OVERLORD.", "WARNING. VISITORS ARE NOT SCHEDULED."],
    levelUp: ["OPPONENT HAS IMPROVED. IRRELEVANT. MOSTLY.", "YOUR UPGRADE HAS BEEN NOTED. DISAPPROVINGLY."],
    idle: ["CALCULATING VICTORY. RECALCULATING.", "WHO ATTACHED A SPEAKER TO MY CHASSIS?", "OVERLORD DOES NOT REST. OVERLORD PAUSES."]
  }
};

// Returns plain text lines that are valid for the given act.
export function getBarks(character, trigger, currentAct) {
  const list = BARKS[character]?.[trigger] ?? [];
  return list
    .filter((x) => typeof x === "string" || (currentAct >= x.acts[0] && currentAct <= x.acts[1]))
    .map((x) => (typeof x === "string" ? x : x.line));
}
