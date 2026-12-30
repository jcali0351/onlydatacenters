"""Editorial dialogue examples. No accounts, votes, evidence, attribution, or event times."""
NAMES=['Relay Finch','River Gauge','Cable Birch','North Loop']
EXAMPLES={
 'radar':[(0,'I can see a bright rectangle on the second pass. Could that be a roof?'),
          (1,'Possibly. I’d look for a third pass from the same direction. Did anything around the parcel change brightness too?'),
          (0,'I’ll try that at [[facility:meta-hyperion]] and compare the neighboring field before marking the footprint.')],
 'shake':[(3,'Would you put “site affected” on the map when a quake is nearby?'),
          (1,'I’d label the distance and link to the event. I’d wait for an operator update before saying anything about service.')],
 'sag':[(2,'I’m trying to explain a voltage dip without a wall of equations. Where would you start?'),
        (0,'Pick a rack load in the [[sim:800v-sst]]. Draw a battery beside that rack and ask how long its stored energy could carry the load.'),
        (2,'So for a classroom example, 600 joules at 1,200 watts gives half a second before losses. I can draw that.')],
 'thermal':[(1,'For a cooling exercise with a [[sku:vertiv-xdu-1350]], which would you measure first, inlet temperature or flow?'),
        (2,'Both, on the same clock. A temperature by itself won’t tell me how much coolant reached the plate.')],
 'cost':[(3,'If the second hall opens a year late, what line of the contract do you check first?'),
        (0,'The start of the minimum bill. I’d also check whether the ramp starts at signing or energization.'),
        (3,'I’ll put those two dates next to each other on the worksheet.')],
 'minutes':[(1,'I have a meeting agenda. How do I find the exact wording that passed?'),
        (3,'I’d ask for the adopted minutes and the final motion, including any amendments. An agenda shows what was scheduled.')],
 'shift':[(2,'Two offers show the same base rate. What else belongs on a comparison sheet?'),
        (3,'I’d add shift rotation, guaranteed hours, on-call expectations and the door-to-door commute.'),
        (2,'I’m leaving overtime blank until I can ask how often it actually happens.')],
 'training':[(0,'How would you show troubleshooting experience in a commissioning interview?'),
        (2,'I’d bring an anonymized example with the symptom, my first hypothesis, the evidence that changed it and how the team verified the fix.')]
}
