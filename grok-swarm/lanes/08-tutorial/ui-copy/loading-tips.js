// Lane 8 wave 4 - Total Demolition loading-screen tips. Base commit 975581a.
// Each tip cites its engine source; paths are relative to cms/rampage/. career is optional ("engineer" | "security").

export const LOADING_TIPS = [
  {"id":"load-01","text":"Move around with WASD or the arrow keys. On touch, use the stick on the left.","category":"controls","source":{"file":"cms/rampage/rampage.js","symbol":"axis()"}},
  {"id":"load-02","text":"In Campaign, press Q to swap between Engineer tools and Security weapons. The boots stay on either way.","category":"controls","source":{"file":"cms/rampage/campaign.js","symbol":"flip(), role()"}},
  {"id":"load-03","text":"Press T on foot to switch between first and third person. The game remembers your choice.","category":"controls","source":{"file":"cms/rampage/hero.js","symbol":"createHero() toggle()"}},
  {"id":"load-04","text":"Whichever control you touched last decides the hints on screen: keyboard and mouse, touch, or controller.","category":"controls","source":{"file":"cms/rampage/gamepad.js","symbol":"hint(); file header"}},
  {"id":"load-05","text":"Controller buttons can be remapped from the Controller button in the menu.","category":"controls","source":{"file":"cms/rampage/gamepad.js","symbol":"ACTIONS, DEFAULTS"}},
  {"id":"load-06","text":"Walk up to a vehicle and press V or E to get in. Press it again to get out.","category":"vehicles","source":{"file":"cms/rampage/rampage.js","symbol":"getOut()"}},
  {"id":"load-07","text":"Every building has doors that open when you walk up and close behind you. Very polite.","category":"world","source":{"file":"cms/rampage/doors.js","symbol":"createDoors()"}},
  {"id":"load-08","text":"When a building loses its support, anything no longer connected to the ground falls.","category":"world","source":{"file":"cms/rampage/rampage.js","symbol":"file header"}},
  {"id":"load-09","text":"Fallen buildings leave real heaps of rubble. You can climb over them, and so can everyone else.","category":"world","source":{"file":"cms/rampage/rubble.js","symbol":"createRubble(); file header"}},
  {"id":"load-10","text":"Walk over dropped gear, cash, scrap and medkits to pick them up. Tavi would still say hello to each one.","category":"loot","source":{"file":"cms/rampage/loot.js","symbol":"createLoot(); file header"}},
  {"id":"load-11","text":"Gear on the ground shines in the color of its rarity, from Common up to Legendary.","category":"loot","career":"security","source":{"file":"cms/rampage/gear.js","symbol":"RARITY; loot.js"}},
  {"id":"load-12","text":"Salvage unwanted gear for scrap, and spend scrap to upgrade items up to five times.","category":"loot","source":{"file":"cms/rampage/gear.js","symbol":"salvage(), upgrade()"}},
  {"id":"load-13","text":"Your bag holds 48 items. Lock the ones you want to keep so they aren't salvaged.","category":"loot","source":{"file":"cms/rampage/gear.js","symbol":"CAP; lock(); take()"}},
  {"id":"load-14","text":"Every level gives you one Engineer point and one Security point. Spend both. Brick won't.","category":"talents","source":{"file":"cms/rampage/gear.js","symbol":"gain(); PROFILES"}},
  {"id":"load-15","text":"Each talent tier opens after you've spent five more points in that branch.","category":"talents","source":{"file":"cms/rampage/gear.js","symbol":"TIER; locked()"}},
  {"id":"load-16","text":"Changed your mind about a talent? Pay scrap to reset that profile and get its points back.","category":"talents","source":{"file":"cms/rampage/gear.js","symbol":"respec(), resetPrice()"}},
  {"id":"load-17","text":"Leveling up while on foot restores your health to full.","category":"talents","source":{"file":"cms/rampage/rampage.js","symbol":"levelUp()"}},
  {"id":"load-18","text":"Open Character with C, I or Tab to see your gear, talents, service record and saved games.","category":"controls","source":{"file":"cms/rampage/rampage.js","symbol":"keydown handler; panel.js TABS"}},
  {"id":"load-19","text":"First time at a new site, you start as an Engineer with $60K, two halls and two server pods.","category":"building","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"startingSite(); createCampaign() begin()"}},
  {"id":"load-20","text":"Build inside the site, in front of the halls. Brick has said this before, and she'll say it again.","category":"building","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"createCampaign() useTool()"}},
  {"id":"load-21","text":"MW served can't be higher than your power or your cooling. Check the tablet before adding another server pod.","category":"building","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"tally()"}},
  {"id":"load-22","text":"A server pod adds 2 MW of load. A generator powers 4 MW, and a cooling unit cools 4 MW.","category":"building","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"TOOLS"}},
  {"id":"load-23","text":"Each megawatt your site serves earns $360 a second. Idle megawatts earn apologies.","category":"economy","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"RATE; operate()"}},
  {"id":"load-24","text":"Use Remove to take out something you built and get half its price back.","category":"building","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"TOOLS sell; useTool()"}},
  {"id":"load-25","text":"Press R while holding a build tool to turn the piece before you place it.","category":"building","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"turn(); rampage.js keydown"}},
  {"id":"load-26","text":"Units rise out of the ground after you build them. They don't work until they're fully up.","category":"building","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"add(); tally()"}},
  {"id":"load-27","text":"Hold the repair torch on a fault to fix it and earn $2K plus 30 XP. Tavi may applaud.","category":"repair","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"useTool()"}},
  {"id":"load-28","text":"Can't see what's wrong? Look for the warning sign above the faulty unit.","category":"repair","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"step() u.sign.visible; useTool() hint"}},
  {"id":"load-29","text":"Rebuild damaged halls with the repair torch. Each hall panel costs $250.","category":"repair","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"useTool() note(\"panels\")"}},
  {"id":"load-30","text":"Damaged halls cost you power and cooling, so patch them up after a raid.","category":"repair","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"tally()"}},
  {"id":"load-31","text":"A unit that drops below half health can pick up a Damaged fault. Repair it before it breaks down completely.","category":"repair","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"harm(); blast()"}},
  {"id":"load-32","text":"Your own explosions hurt your own units too. Point the big guns away from the generators.","category":"defense","career":"security","source":{"file":"cms/rampage/campaign.js","symbol":"blast()"}},
  {"id":"load-33","text":"You get a warning 20 seconds before a raid. That's plenty of time to look surprised and switch to Security.","category":"defense","career":"security","source":{"file":"cms/rampage/campaign.js","symbol":"raid()"}},
  {"id":"load-34","text":"Sentry guns fire at raiders by themselves, but a jammed sentry won't help. Keep them repaired.","category":"defense","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"sentries(); FAULTS"}},
  {"id":"load-35","text":"Barriers cost only $6K and stop people and robots. Great value, according to Marn.","category":"defense","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"TOOLS wall"}},
  {"id":"load-36","text":"Raiders go for your units and halls. Barriers aren't on their list.","category":"defense","career":"security","source":{"file":"cms/rampage/campaign.js","symbol":"targets(); aimFor()"}},
  {"id":"load-37","text":"Beat a raid to earn cash and XP, plus a supply crate.","category":"defense","career":"security","source":{"file":"cms/rampage/campaign.js","symbol":"raid() note(\"raids\")"}},
  {"id":"load-38","text":"Going down in Campaign gets you patched up at the security office. The visit costs $5K.","category":"defense","source":{"file":"cms/rampage/campaign.js","symbol":"hit(); rampage.js hurtMe()"}},
  {"id":"load-39","text":"As Security, right click to aim and press R to reload. Marn suggests reloading before you need to.","category":"controls","career":"security","source":{"file":"cms/rampage/rampage.js","symbol":"tips()"}},
  {"id":"load-40","text":"Three rivals are racing you to AGI. You can wreck a rival site, or walk into its yard and take it over.","category":"rivals","source":{"file":"cms/rampage/rivals.js","symbol":"createRivals(); RIVALS"}},
  {"id":"load-41","text":"Press M in Campaign to open the contract board. Each story contract has an Engineer way and a Security way through.","category":"missions","source":{"file":"cms/rampage/missions.js","symbol":"open(); createLedger() accept()"}},
  {"id":"load-42","text":"During a story contract, press X to use consoles and other mission objects. On touch, tap Use.","category":"missions","source":{"file":"cms/rampage/missions.js","symbol":"setPrompt(); rampage.js using()"}},
  {"id":"load-43","text":"The Cold Start reward helps later: Engineer players get a phase wrench that repairs 20% faster.","category":"missions","career":"engineer","source":{"file":"cms/rampage/campaign.js","symbol":"useTool() perk(\"tool_phase_wrench_or_pulse_baton\")"}},
  {"id":"load-44","text":"Finish a site contract for cash and XP. The current one is shown under the clock between raids.","category":"economy","source":{"file":"cms/rampage/campaign.js","symbol":"CONTRACTS; hud()"}},
  {"id":"load-45","text":"Saved games has three slots. Your site also saves by itself while you play.","category":"saves","source":{"file":"cms/rampage/saves.js","symbol":"SLOTS; CURRENT; campaign.js operate()"}},
];

// Shuffle-bag picker: shows every tip once before repeating. Optionally prefer a career.
export function createTipPicker(tips = LOADING_TIPS, { career = null, random = Math.random } = {}) {
  const pool = career ? tips.filter(t => !t.career || t.career === career) : tips.slice();
  let bag = [], last = null;
  return {
    next() {
      if (!bag.length) {
        bag = pool.slice();
        for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
        if (bag.length > 1 && bag[bag.length - 1].id === last) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
      const t = bag.pop(); last = t ? t.id : null; return t || null;
    }
  };
}

export default LOADING_TIPS;
