// Subject illustrations for the Matrix. Only the existing data bars encode
// magnitudes. None of the drawings below are fabricated trends or readings.
(() => {
  'use strict';
  const main = document.querySelector('main #stats[aria-label="Demand and energy"]') || document.querySelector('main');
  if (!main || main.dataset.signals || window.self !== window.top) return;
  main.dataset.signals = 'on';
  const page = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
  const group = (content, action='', delay=0) =>
    `<g class="${action}" style="--d:${delay}ms">${content}</g>`;
  const line = (d, cls='') => `<path class="${cls}" d="${d}"/>`;
  const circle = (x,y,r,cls='') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
  const oval = (x,y,rx,ry,cls='') => `<ellipse class="${cls}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
  const rect = (x,y,w,h,r=1,cls='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"/>`;
  const draw = (d,cls='') => `<path pathLength="100" class="trace ${cls}" d="${d}"/>`;
  const flow = (d,delay=0) => line(d,'wire')+group(`<path pathLength="100" class="pulse" d="${d}"/>`,'',delay);
  const node = (x,y,t=0) => group(circle(x,y,5,'ping')+circle(x,y,2.1,'lit'),'blink',t);
  const pin = (x,y,t=0) => group(line(`M${x} ${y}q-8 -10 -8 -15a8 8 0 1 1 16 0q0 5 -8 15Z`,'solid')+
    circle(x,y-15,3.1,'ink')+oval(x,y+2,6,1.7,'ghost'),'drop',t);
  const floor = line('M9 51l48 20 78-35-48-20zM22 45l49 20M38 38l49 20M54 31l49 20M70 24l49 20M21 56l78-35M33 61l78-35M45 66l78-35','ghost');
  const slab = (x,y,w,d,h) => {
    const front = `M${x} ${y}l${w} ${w*.43}`, right = `l${d} -${d*.43}`;
    return line(front+right+`v${h}l-${d} ${d*.43}l-${w} -${w*.43}z`,'dark')+
      line(front+`v${h}l-${w} -${w*.43}z`,'face')+
      line(front+right+`l-${w} -${w*.43}z`,'top');
  };
  const hall = (x,y,t=0) => group(slab(x,y,22,41,13)+
    repeat(6,i=>line(`M${x+26+i*6} ${y+9-i*2.58}v9`,'wire'))+
    repeat(4,i=>slab(x+12+i*8,y+1-3.44*i,9,5,2))+
    line(`M${x+2} ${y+4}l18 7.7`,'bright')+flow(`M${x+23} ${y+12}l38 -16.4`),'rise',t);
  const sphere = circle(72,39,29,'dark')+oval(72,39,15,29,'wire')+
    line('M43 39h58M72 10v58M48 23q24 9 48 0M48 55q24-9 48 0','wire');
  const crane = line('M39 63V15l4-9 4 9v48M24 22h78l-3-5H26zM25 17L43 6l48 11M39 23l8 8-8 8 8 8-8 8 8 8M22 22h10v6H22z','face')+
    line('M28 20h68M43 9v5','bright')+rect(37,22,12,7,1,'top');
  const panels = {
    // Command Center
    atlas: () => floor+line('M13 45l31-18 29 12 29-16 29 13-29 19-31-10-29 17z','face')+
      line('M44 27l-2 35M73 39l-2 6M102 23v32','wire')+
      flow('M33 49l21-11 22 8 31-12')+pin(33,47,80)+pin(76,45,260)+pin(107,33,470),
    globe: () => sphere+group(oval(72,39,25,29,'wire'),'turn')+
      draw('M45 32l11-12 9 3 2 6-6 4-3 8 8 2 7 7-6 9-2 5M85 15l-8 10 7 3 3 5-8 1-5 8 10 3 1 10 8-12 6-4','aqua')+
      flow('M44 40C-17 89 164 22 106 24L98 26')+node(49,51)+node(96,29,380),
    campus: () => floor+hall(16,35)+hall(44,48,230)+flow('M22 54l33 14 74-32')+node(129,36,510),
    grid: () => line('M10 68h124M58 66L68 8h8l10 58M62 42l21 24M82 42L60 66M64 32l17 10H63l16-10M67 18l10 9M77 18l-11 9','wire')+
      line('M54 20l14-6h8l14 6zM48 33l18-6h12l18 6zM52 65h11v3M80 68v-3h11','top')+
      flow('M7 12Q35 31 54 20M90 20q19 12 47-8')+flow('M8 29Q31 43 48 33M96 33q20 11 40-5',280)+
      group(line('M108 38l-11 16h9l-4 13 16-20h-10l4-9Z','solid'),'blink',420),
    buildout: () => floor+group(slab(64,35,25,32,15)+line('M90 48l30-13','bright'),'rise')+
      group(slab(28,26,26,24,29)+repeat(4,i=>line(`M56 ${41+i*6}l20-9`,'bright')),'rise',260)+
      group(slab(64,15,25,32,20)+line('M90 30l30-13M90 36l30-13','bright'),'lower',490),
    clock: () => circle(72,39,29,'dark')+circle(72,39,25,'wire')+
      repeat(12,i=>`<path d="M72 14v4" transform="rotate(${30*i} 72 39)"/>`)+
      line('M72 39l-10-7','bright')+group(circle(72,39,20,'clear')+line('M72 39l12-14','bright'),'spin')+
      node(72,39)+draw('M72 6a33 33 0 0 1 30 46l-1-7m1 7 6-3','aqua'),
    crane: () => crane+rect(68,55,51,12,1,'face')+line('M62 67h65M74 58v7m8-7v7m8-7v7m8-7v7m8-7v7','wire')+
      group(line('M88 22v10M84 46l4-14 4 14','aqua')+rect(72,46,32,6,1,'solid'),'hoist'),
    // Pipeline
    assembly: () => floor+group(slab(20,41,40,57,7),'rise')+
      line('M20 41V20M60 58V37M117 34V13M77 17V6M20 20l40 17 57-24','guide')+
      group(slab(20,30,40,57,4)+line('M62 50l52-22','aqua'),'lower',250)+
      group(slab(20,18,40,57,4)+repeat(5,i=>line(`M${30+i*10} ${16-4.3*i}l34 14`,'wire')),'lower',460),
    reserve: () => rect(27,22,86,37,6,'dark')+rect(113,32,6,17,2,'top')+
      repeat(7,i=>group(rect(33+i*11,28,8,25,1,i<4?'solid':'top'),'grow',130*i))+
      group(line('M77 10L58 41h12l-6 28 23-35H74z','ink')+draw('M77 10L58 41h12l-6 28 23-35H74z','bright'),'blink',540),
    calendar: () => rect(41,15,62,51,5,'face')+rect(41,15,62,13,4,'top')+
      line('M54 10v10M90 10v10','bright')+repeat(12,i=>group(rect(49+i%4*13,34+Math.floor(i/4)*9,7,4,1,i===11?'solid':'aqua'),'drop',55*i))+
      group(circle(100,57,12,'ink')+draw('M94 57l4 4 8-9','bright'),'rise',680),
    phases: () => line('M24 13v52h102M48 13v52M72 13v52M96 13v52M120 13v52','guide')+
      repeat(4,i=>group(rect(28+i*21,16+i*12,30-i,6,2,i===3?'solid':'top')+circle(30+i*21,19+i*12,1.5,'lit'),'extend',200*i))+
      draw('M27 19h20v12h22v12h21v12h26','aqua')+node(116,55,780),
    // Projects
    county: () => line('M20 18l26-6 16 7 11-5 25 4 20-5 9 19-11 10 3 16-16 7-22-7-19 6-17-5-18 3 3-16-9-10z','face')+
      line('M47 13l-1 16 6 8-7 22M21 36l25-7 18 3 30-4 28 7M62 19l2 13-5 12 3 20M98 18l-4 10 3 18 19-4M30 46l29-2 20 7 2 7','wire')+
      group(line('M64 32l30-4 3 18-18 5-20-7z','top'),'blink')+node(40,23)+node(108,37,260)+pin(78,41,540),
    press: () => group(rect(45,22,67,44,3,'dark'),'drop')+group(rect(35,12,68,48,3,'face')+
      line('M42 20h54M42 24h32','bright')+rect(42,31,19,14,1,'top')+line('M42 45l9-8 4 3 6-5','aqua')+
      draw('M66 31h30M66 36h29M66 41h24M66 46h29M42 52h53','aqua'),'rise',220),
    capital: () => repeat(3,i=> {
      const x=40+i*32, y=56-i*11;
      return group(rect(x-14,y,28,62-y,1,'face')+repeat(2+2*i,k=>oval(x,61-k*5,14,4,'face'))+
        oval(x,y,14,4,'top')+oval(x,y,8,2,'aqua'),'grow',150*i);
    })+group(circle(104,18,11,'top')+line('M108 13h-6a2.5 2.5 0 0 0 0 5h4a2.5 2.5 0 0 1 0 5h-6M104 11v14','bright'),'drop',650),
    hold: () => line('M29 66h86M39 65l6-32h5l-5 32M99 65l-6-32h5l6 32','wire')+
      group(rect(26,32,92,15,2,'face')+repeat(7,i=>line(`M${29+i*12} 45l7-11h5l-7 11z`,'solid')),'gate')+
      group(circle(72,23,14,'dark')+rect(67,17,3,12,0,'lit')+rect(74,17,3,12,0,'lit'),'blink',620),

// Equipment, resources and teaching aids.
    chip: () => repeat(4,i=>`<g transform="rotate(${i*90} 72 39)">`+
      repeat(6,j=>line(`M${57+j*6} 18v-7`,'wire'))+
      flow('M63 18v-5l-8-7M81 18v-5l8-7',120*i)+'</g>')+
      rect(50,17,44,44,3,'face')+rect(56,23,32,32,2,'top')+
      repeat(9,i=>group(rect(60+i%3*9,27+Math.floor(i/3)*9,6,6,1,i===4?'solid':'dark'),'blink',95*i)),
    memory: () => floor+repeat(4,i=>group(slab(35,48-9*i,34,40,5)+
      line(`M71 ${65-9*i}l36-15`,'bright'),'lower',165*i))+
      repeat(3,i=>flow(`M${42+i*8} ${24+i*3.45}v27`,280*i)),
    rack: () => floor+repeat(3,i=>{
      const x=26+i*27,y=19+i*3;
      return group(slab(x,y,16,9,38)+repeat(6,j=>line(`M${x+2} ${y+4+5.6*j}l12 5`,'wire')+
        group(circle(x+4,y+5+5.6*j,1,'lit'),'blink',70*j+140*i)),'rise',i*185);
    })+flow('M34 14l9-4 61 7 10 6v36'),
    fan: () => rect(42,9,60,60,8,'face')+circle(72,39,25,'dark')+
      group(repeat(7,i=>`<path class="top" transform="rotate(${i*360/7} 72 39)" d="M70 34Q54 25 72 17Q70 28 77 34Z"/>`),'spin')+
      circle(72,39,5,'solid')+repeat(4,i=>circle(i%2?96:48,i<2?15:63,1.4,'aqua')),
    water: () => oval(72,58,37,10,'ghost')+group(oval(72,58,26,6,'aqua'),'ripple',430)+
      group(line('M72 8C66 21 54 29 54 40a18 18 0 0 0 36 0C90 29 78 21 72 8z','top')+
        draw('M60 38q-1 11 10 14','bright'),'drop')+flow('M33 22v14q0 6 6 6h6M108 56v-8q0-5 5-5h12'),
    heat: () => line('M66 45V17a6 6 0 1 1 12 0v28a12 12 0 1 1-12 0Z','face')+circle(72,55,7,'solid')+
      group(rect(70,22,4,34,2,'lit'),'grow')+repeat(5,i=>line(`M83 ${17+i*6}h${i%2?5:9}`,'wire'))+
      repeat(2,i=>group(draw(`M${40+i*65} 61c-10-15 10-17 0-33`,'aqua'),'rise',350*i)),
    carbon: () => line('M46 59C35 24 67 26 100 10C103 44 87 69 46 59Z','face')+
      draw('M35 67Q71 44 91 22M58 51v-13M69 43l18-2M76 35v-8','bright')+
      group(circle(109,51,5,'aqua')+circle(119,34,3,'wire')+circle(33,29,6,'wire'),'rise',430),
    plan: () => floor+slab(27,41,36,54,3)+draw('M27 35l36 15 54-23-36-15zM54 23l36 15M45 42l54-23','bright')+
      draw('M19 48l42 18m7 0 58-25M19 44v8M61 63v6M126 37v8','aqua')+node(27,35)+node(117,27,380),
    fibre: () => repeat(5,i=>flow(`M28 ${30+i*5}C58 ${2+i*4} 82 ${60+i*4} 116 ${30+i*5}`,175*i))+
      rect(14,24,14,32,2,'top')+rect(116,24,14,32,2,'top')+node(21,40)+node(123,40,700),
    tank: () => rect(35,21,74,36,16,'face')+oval(92,39,15,18,'dark')+line('M59 21V12h14v9M46 56v7h15v-6m24 0v6h13v-7','wire')+
      group(line('M39 39h35q1 9 8 15H50q-11-2-11-15z','top'),'grow')+circle(92,39,9,'top')+flow('M92 39h31v22h9'),
    network: () => repeat(2,j=>repeat(3,i=>flow(`M${30+42*j} ${21+i*18}L${72+42*j} ${15+(i===0?2:0)*24}M${30+42*j} ${21+i*18}L${72+42*j} 39`,310*j+110*i)))+
      repeat(3,j=>repeat(3,i=>node(30+42*j,(j===0?21:15)+i*(j===0?18:24),210*j+80*i))),
    sound: () => repeat(17,i=>{
      const h=[6,15,27,14,22,46,30,24,38,59,45,19,9,27,19,12,7][i];
      return group(rect(23+6*i,39-h/2,3,h,1.5,i%3?'solid':'top'),'wave',68*i);
    }),
    homes: () => repeat(3,i=>{
      const x=15+i*39,y=i===1?34:43;
      return group(rect(x+3,y,29,22,1,'face')+line(`M${x} ${y}l17-15 18 15Z`,'top')+
        rect(x+8,y+6,7,7,1,'lit')+rect(x+20,y+6,7,16,1,'dark'),'rise',210*i);
    })+draw('M11 69h122','wire'),
    people: () => repeat(3,i=>{
      const x=45+i*27;
      return group(circle(x,29-i%2*9,9,'top')+line(`M${x-12} 60v-10a12 12 0 0 1 24 0v10Z`,i===1?'top':'face'),'rise',i*210);
    }),
    plant: () => line('M22 64V40h18l17-10v10l18-10v10h15V22h10v18h6V14h10v50z','face')+
      repeat(6,i=>group(rect(29+i*10,48,5,8,0,'lit'),'blink',i*120))+
      flow('M123 65H17')+group(draw('M111 11q8-7 16-3M95 18q-9-8-21-4','wire'),'rise',280),
    meter: () => draw('M35 57a37 37 0 0 1 74 0','bright')+repeat(13,i=>`<path transform="rotate(${i*15-90} 72 57)" d="M72 26v5"/>`)+
      group(line('M72 57l18-17','bright'),'sweep')+node(72,57),
    wind: () => draw('M19 30h58a10 10 0 1 0-10-10M30 39h72a8 8 0 1 0-8-8M24 48h62a9 9 0 1 1-9 9','aqua')+
      flow('M12 24h40M7 43h48M96 49h32'),
    orbit: () => group(line('M23 24l24 8-7 17-24-9zM101 29l24 8-7 16-24-8z','top')+
      line('M28 26l-6 16M37 29l-7 16M110 32l-7 16M118 35l-7 16M40 37l61 3','aqua')+
      slab(48,26,28,18,21)+oval(71,19,13,5,'face')+node(71,11),'drop')+
      draw('M54 54q13 9 26 0M49 59q18 13 36 0M44 63q23 17 46 0','wire'),
    document: () => rect(48,10,43,57,3,'face')+draw('M55 20h26M55 27h18M55 34h26M55 41h21M55 48h12','aqua')+
      group(circle(90,47,15,'dark')+line('M101 58l11 11','bright')+draw('M82 47l6 5 10-11','bright'),'drop',435),
    route: () => floor+draw('M28 51l19 10 56-26-20-9-31 14 19 8','bright')+
      pin(28,48)+pin(103,32,580)+node(71,48,950),
    compare: () => group(slab(24,32,31,13,24)+line('M29 40l21 9M29 46l21 9','bright'),'rise')+
      group(slab(78,22,31,13,34)+line('M84 31l20 9M84 37l20 9M84 43l20 9','bright'),'rise',260)+
      draw('M44 17h26l-5-5m5 5-5 5M96 68H69l5-5m-5 5 5 5','aqua'),
  };

// Use explicit slots for stable editorial sets. Other templates can omit
  // fields, so pick an illustration from the visible metric and its units.
  const sets = {
    command: ['atlas','globe','campus','grid','buildout','clock','crane'],
    pipeline: ['assembly','reserve','calendar','phases'],
    projects: ['county','press','capital','hold'],
    ai: ['campus','grid','buildout','chip','capital'],
    models: ['network','chip','phases','memory'],
    chips: ['chip','memory','rack'],
    compute: ['chip','grid'],
    shift: ['meter','capital','grid'],
    buffer: ['reserve','meter','grid'],
    racks: ['rack','plan','compare'],
    rates: ['plant','capital','phases'],
    cooling: ['water','fan','capital'],
    heat: ['heat','meter','capital'],
    budget: ['clock','calendar','meter'],
  };
  const topics = [
    [/moratorium|permit|pause/, 'hold'], [/county|counties|boundary/, 'county'],
    [/from the grid|grid check/, 'grid'],
    [/power bill a year/, 'capital'], [/power bill a month/, 'calendar'],
    [/humidity|water|wet bulb|gallon|litre|l\/min|watershed/, 'water'],
    [/heat|°[cf]|temp|btu/, 'heat'], [/cooling|airflow|chiller|cfm|fan speed/, 'fan'],
    [/homes|residential|households/, 'homes'], [/population|jobs|people|poverty|resident/, 'people'],
    [/study|assumptions|evidence|verify|uncertainty|confidence|method|source/, 'document'],
    [/co₂|carbon|emissions|co2/, 'carbon'], [/wind/, 'wind'],
    [/noise|sound|db\(a\)/, 'sound'], [/battery|runtime|storage|ups\b/, 'reserve'],
    [/fuel|diesel|liters|tank/, 'tank'], [/generator|power plants?|industrial|industry/, 'plant'],
    [/substation|from the grid|electrical|high.voltage/, 'grid'],
    [/footprint|sq ft|square|white space|m²|fields|area|acres/, 'plan'],
    [/capital|income|capex|cost|billion|bill |tariff|invest|price|\$|¢/, 'capital'],
    [/memory|gb\b|hbm/, 'memory'], [/rack|servers?|cabinet/, 'rack'],
    [/gpu|chips?|flop|ai accelerator/, 'chip'], [/ping|latency|glass|fiber|fibre|light| ms\b/, 'fibre'],
    [/compare|difference/, 'compare'], [/name on|location|distance|nearest| km\b|site selection/, 'route'],
    [/national|world|countries|global/, 'globe'], [/on the map|data centers?|sites|facilities/, 'atlas'],
    [/expansion|construct|building work/, 'crane'], [/planned|finished|future/, 'buildout'],
    [/campus|building|business/, 'campus'], [/mwh|gwh|kwh/, 'meter'], [/due|date|quarter|month/, 'calendar'],
    [/duration|time|minutes?|hours?|delay|year/, 'clock'], [/news|headlines/, 'press'],
    [/peak|limit|breach|average|uptime|utilization|efficiency|pue|%/, 'meter'],
    [/watts|power|energy|load|kwh|mw|gw|electric/, 'grid'], [/model|ai\b|training/, 'network'],
  ];
  const general = ['chip','meter','phases','network','plan','clock'];
  const subject = (txt,i) => topics.find(([re])=>re.test(txt.toLowerCase()))?.[1] || general[i%general.length];
  const feature = {
    about:'campus','ai-hub':'network',calculators:'meter',careers:'people',companies:'buildout',
    compare:'compare',contact:'fibre',data:'memory',debate:'people',directory:'atlas',
    'field-guide':'plant',glossary:'document',history:'clock',inside:'rack',
    'learn-data-centers':'campus','learn-answering':'fibre','learn-chips':'chip','learn-cloud':'network',
    'learn-cooling':'fan','learn-energy-per-answer':'meter','learn-power':'grid',
    'learn-siting':'route','learn-training':'memory',map:'globe',methodology:'document',
    near:'route',neighbors:'homes',news:'press',places:'county',privacy:'document',
    remarkable:'campus',satellite:'orbit',sources:'document',terms:'document',
    'what-runs-here':'network','campus-3d':'assembly'
  };
  const palette = {
    mint:'campus assembly calendar globe water carbon fibre network plant wind people',
    amber:'hold heat crane clock tank meter reserve', violet:'press memory phases chip sound orbit compare'
  };
  const hub = {
    'learn-data-centers':'rack','learn-training':'network','learn-answering':'fibre',
    'learn-chips':'chip','learn-power':'grid','learn-cooling':'fan',
    'learn-energy-per-answer':'meter','learn-siting':'route',history:'clock',
    debate:'people',glossary:'document',models:'phases',chips:'memory',
    compute:'buildout',ai:'campus'
  };
  const drawings = new Map();
  function graphic(key) {
    if (!drawings.has(key)) {
      const theme=Object.keys(palette).find(k=>palette[k].split(' ').includes(key)) || 'ice';
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 144 78');
      svg.setAttribute('class','mx-signal '+theme);
      svg.setAttribute('aria-hidden','true');
      svg.setAttribute('focusable','false');
      svg.dataset.scene=key;
      // SVG primitives and paths are constants, never feed text or URL values.
      svg.innerHTML = line('M6 22v-6h6m120 0h6v6M6 55v6h6m120 0h6v-6','ghost')+
        repeat(8,i=>circle(16+i*16,72,.72,'ghost'))+panels[key]();
      drawings.set(key,svg);
    }
    return drawings.get(key).cloneNode(true);
  }

  // Keep literal values in the DOM for copy, print, translation, search and
  // assistive tech. Only the paint overlay changes during the introduction.
  const active = new Map(), formats = new Map();
  let frame=0;
  function update(now) {
    frame=0;
    for (const [el,c] of active) {
      const t=Math.max(0,(now-c.start)/c.duration);
      if (t>=1 || reduce.matches || !el.isConnected) {
        el.removeAttribute('data-frame');
        active.delete(el);
        continue;
      }
      const value=c.format.format(c.target*(1-(1-t)**3));
      if (value!==el.dataset.frame) el.dataset.frame=value;
    }
    if (active.size) frame=requestAnimationFrame(update);
  }
  function count(value,delay) {
    if (!value || value.querySelector('odc-number')) return;
    const text=value.firstChild;
    if (text?.nodeType!==3 || /^\d{1,2}:\d{2}/.test(text.data)) return;
    const match=/^(\s*[~≈<>≤≥+−$£€-]*\s*)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?![\d.,])/.exec(text.data);
    if (!match) return;
    const [,lead,int,fraction='']=match;
    const target=Number(int.replaceAll(',','')+fraction);
    if (!target || target>1e15 || fraction.length>7) return;
    const places=Math.max(0,fraction.length-1), grouped=int.includes(','), key=places+'-'+grouped;
    if (!formats.has(key)) formats.set(key,new Intl.NumberFormat('en-US',{
      minimumFractionDigits:places,maximumFractionDigits:places,useGrouping:grouped
    }));
    const format=formats.get(key);
    const el=document.createElement('odc-number');
    el.textContent=int+fraction;
    el.dataset.frame=format.format(0);
    text.replaceWith(lead,el,text.data.slice(match[0].length));
    active.set(el,{format,target,start:performance.now()+delay,duration:target<10&&!places?690:1220});
    if (!frame) frame=requestAnimationFrame(update);
  }

  const cards = '.cc-kpis>a,.dc-stats>a,.dc-stats>div,.dc-pj-sum>div,.dc-co-cards>div,.fp-tile,.fp-infra>.fp-inf,.fp-cout>div,.dc-prices>div,.dc-af-stats>div,.dc-c-out>div,.tl-metrics>div,.dc-why-grid>article,.dc-pg-grid>.dc-pg-card,.dc-nz-big,.mx-why-stat';
  const charts = '.cc-bars,.dc-bars,.dc-co-bars,.dc-why-bar,.dc-rk-bar';
  const single = '.dc-count,.meters>div>b,#stats>.stat>strong';
  const targets = cards+','+charts+','+single+',.ai-hubgrid>a,.dc-jobs>article,.dc-fig,.ai-chart';
  const seen=new WeakSet(), pending=new WeakMap(), played=new WeakMap();
  const start=(host)=>{
    const item=pending.get(host);
    if (!item || !host.isConnected) return;
    pending.delete(host);
    if (reduce.matches) return;
    if (item.zone) {
      let slots=played.get(item.zone);
      if (!slots) played.set(item.zone,slots=new Set());
      if (slots.has(item.slot)) return;
      slots.add(item.slot);
    }
    host.classList.add('mx-signaling');
    item.values.forEach((v,i)=>count(v, Math.min(200,i*24)));
    setTimeout(()=>host.classList.remove('mx-signaling'),3800);
  };
  const io='IntersectionObserver' in window && new IntersectionObserver(entries=>{
    for (const entry of entries) if (entry.isIntersecting) {
      io.unobserve(entry.target);
      start(entry.target);
    }
  },{threshold:0});
  function watch(host,values=[],zone=null,slot=0) {
    if (reduce.matches || !io) return;
    pending.set(host,{values,zone,slot});
    io.observe(host);
  }
  function enhance(host) {
    if (seen.has(host)) return;
    seen.add(host);
    if (host.matches('.dc-fig')) {
      diagram(host);
      return;
    }
    if (host.matches('.ai-chart')) {
      watch(host);
      return;
    }
    if (host.matches('.ai-hubgrid>a,.dc-jobs>article')) {
      const key=host.href?hub[new URL(host.href).pathname.split('/').pop().split('.')[0]]:null;
      host.classList.add('mx-metric');
      host.prepend(graphic(key || subject(host.textContent,Array.prototype.indexOf.call(host.parentElement.children,host))));
      watch(host);
      return;
    }
    if (host.matches(charts)) {
      host.classList.add('mx-chart');
      watch(host,[...host.querySelectorAll('a>b,.r>b,.bar>b,.v')].slice(0,24));
      return;
    }
    if (host.matches(single)) {
      const container=host.parentElement.parentElement;
      const pos=Array.prototype.indexOf.call(container.children,host.parentElement);
      watch(host,[host],container,pos);
      return;
    }
    const box=host.parentElement, index=Array.prototype.indexOf.call(box.children,host);
    const value=host.querySelector(':scope>b,:scope>h3,:scope>dt>.mx-why-num');
    const info=host.matches('.dc-pg-card');
    if (!value && !info) return;
    const zone=host.closest('.dc-c-res,.fp-cout,.dc-af-stats,.dc-fl-out,.dc-noise,.tl-results,#budget,.dc-projects,.dc-cc,.dc-pipeline');
    const lab=box.matches('.tl-metrics') ? (host.closest('#budget')?'budget':document.querySelector('#labs [aria-pressed="true"]')?.dataset.lab) : '';
    const slot=zone?lab+'-'+index:0;
    if (box.classList.contains('mx-numbers') || host.querySelector('.mx-kpi') ||
        (page==='index' && box.classList.contains('dc-stats'))) {
      // The original countUp() already animates the five film totals.
      return;
    }
    let scene;
    if (box.matches('.cc-kpis')) scene=sets.command[index];
    if (box.matches('.dc-pj-sum')) scene=index===box.children.length-1?'hold':sets.projects[index];
    if (box.matches('.dc-stats')) scene=sets[box.closest('.dc-pipeline')?'pipeline':page]?.[index];
    if (box.matches('.dc-co-cards')) scene=['capital','calendar','meter'][index];
    if (lab) scene=sets[lab]?.[index];
    if (box.matches('.dc-af-stats')) scene=['rack','heat','meter','fan'][index];
    if (box.matches('.mx-why-proof')) scene=['campus','rack','capital'][index];
    if (host.matches('.dc-nz-big')) scene='sound';
    const text=Array.from(host.childNodes,n=>n===value?'':n.textContent).join(' ');
    const key=scene || subject((info?value?.textContent:text)+' '+(value?.textContent||''),index);
    host.classList.add('mx-metric');
    host.prepend(graphic(key));
    watch(host,info?[]:[value],zone,slot);
  }

  // Reuse the real SVG geometry, labels, scale and captions from the CMS.
  // The selected shape and its readable text stay in sync at phone widths.
  const parts='.bx,.ms,.rb,.cc';
  function diagram(host) {
    const svg=host.querySelector(':scope>svg');
    if (!svg || host.querySelector('.mx-open-figure')) return;
    const shapes=[...svg.querySelectorAll(parts)];
    if (!shapes.length) return;
    const label=svg.getAttribute('aria-label') || 'Diagram';
    shapes.forEach((shape,i)=>{
      const time=shape.matches('.ms') ? Math.round(Number(shape.querySelector('circle')?.getAttribute('cx')||0)) : i*145;
      shape.style.setProperty('--delay',Math.min(1100,time)+'ms');
    });
    svg.querySelectorAll('.ar').forEach((path,i)=>path.style.setProperty('--delay',(i*145+100)+'ms'));
    const launch=document.createElement('button');
    launch.type='button';
    launch.className='mx-open-figure';
    launch.textContent='Explore diagram ↗';
    launch.setAttribute('aria-label','Explore diagram. '+label);
    launch.setAttribute('aria-haspopup','dialog');
    host.append(launch);
    launch.addEventListener('click',()=>openDiagram(host,svg,label));
    watch(host);
  }
  function details(shape) {
    const next=shape.nextElementSibling;
    if (shape.matches('.rb')) return [shape.previousElementSibling.textContent,next.textContent];
    if (shape.matches('.cc')) return [next.textContent,next.nextElementSibling.textContent];
    if (shape.matches('.ms')) return [shape.querySelector('text').textContent,shape.querySelector('title').textContent.replace(/^\d+\W+/,'')];
    return [shape.querySelector('.t')?.textContent,shape.querySelector('.s')?.textContent || (next?.matches('foreignObject')?next.textContent:'')];
  }
  function openDiagram(host,svg,label) {
    const modal=document.createElement('dialog');
    modal.className='mx-figure-view';
    modal.setAttribute('aria-label',label);
    modal.innerHTML='<div class="mx-figure-nav"><strong></strong><button type="button" autofocus>Close</button></div>'+
      '<div class="dc-fig" tabindex="0" aria-label="Scrollable diagram"></div>'+
      '<div class="mx-figure-read" role="status"><b></b><span></span></div>'+
      '<div class="mx-figure-nav"><button type="button">← Previous</button><span></span><button type="button">Next →</button></div>';
    const [close,back,forward]=modal.querySelectorAll('button');
    modal.querySelector('strong').textContent=label;
    const frame=modal.querySelector('.dc-fig'), copy=svg.cloneNode(true);
    for (const cls of host.classList) if(cls.startsWith('fig-')) frame.classList.add(cls);
    copy.querySelectorAll('marker').forEach(m=>m.id='mx-diagram-arrow');
    copy.querySelectorAll('[marker-end]').forEach(n=>n.setAttribute('marker-end','url(#mx-diagram-arrow)'));
    frame.append(copy);
    // Outside main so the new view never gains a second launch control.
    document.body.append(modal);
    const nodes=[...copy.querySelectorAll(parts)];
    let at=0;
    function select(i) {
      at=(i+nodes.length)%nodes.length;
      nodes.forEach((n,j)=>n.classList.toggle('mx-highlight',at===j));
      const current=nodes[at], [name,detail]=details(current);
      modal.querySelector('.mx-figure-read b').textContent=name || '';
      modal.querySelector('.mx-figure-read span').textContent=detail || '';
      modal.querySelector('.mx-figure-nav span').textContent=(at+1)+' / '+nodes.length;
      const box=current.getBoundingClientRect(), clip=frame.getBoundingClientRect();
      frame.scrollTo({left:frame.scrollLeft+box.left-clip.left+(box.width-clip.width)/2,
        top:frame.scrollTop+box.top-clip.top+(box.height-clip.height)/2,
        behavior:reduce.matches?'instant':'smooth'});
    }
    copy.addEventListener('click',event=>{
      const el=event.target.closest(parts);
      if (el) select(nodes.indexOf(el));
    });
    back.onclick=()=>select(at-1);
    forward.onclick=()=>select(at+1);
    modal.onkeydown=event=>{
      if (['ArrowLeft','ArrowRight'].includes(event.key)) {
        event.preventDefault();
        select(at+(event.key==='ArrowRight'?1:-1));
      }
    };
    close.onclick=()=>modal.close();
    modal.onclose=()=>modal.remove();
    modal.showModal();
    select(0);
  }

  // Avoid scanning map tiles, 3D scenes, tickers or our own generated SVG.
  // Both studios redraw their initial balances when the 3D scene is ready.
  // Wait for that repaint, then disconnect before gameplay and live edits.
  if (page==='arcade' || page==='engineer') {
    if (reduce.matches) return;
    const arcade=page==='arcade';
    let settle;
    const ready=()=>{
      const hud=arcade?main.querySelector('.ee-west,.ee-stats'):main;
      if (!hud) return;
      const selectors=arcade?'.ee-metric>b,.ee-bid small':'.stat>strong';
      const values=[...hud.querySelectorAll(selectors)];
      if (!values.length) return;
      clearTimeout(settle);
      settle=setTimeout(()=>{
        if (!values[0].isConnected) return;
        stop();
        if (arcade) watch(hud,values);
        else values.forEach(v=>watch(v,[v]));
      },320);
    };
    const boot=new MutationObserver(ready);
    const stop=()=>{
      boot.disconnect();
      clearTimeout(settle);
      clearTimeout(timeout);
      main.removeEventListener('input',stop,true);
    };
    const timeout=setTimeout(stop,12000);
    main.addEventListener('input',stop,true);
    boot.observe(main,{childList:true,subtree:arcade});
    ready();
    return;
  }
  function collect(root) {
    if (root!==main && root.matches(targets)) enhance(root);
    root.querySelectorAll(targets).forEach(enhance);
  }
  if (feature[page]) {
    const title=main.querySelector('h1');
    if (title) {
      const badge=graphic(feature[page]);
      badge.classList.add('mx-emblem');
      title.before(badge);
      watch(badge);
    }
  }
  collect(main);
  const observer = new MutationObserver(records=>{
    const roots=new Set();
    for (const record of records) {
      if (!record.addedNodes.length || record.target.closest('.leaflet-container,.maplibregl-map,.dc-globe,.dc-tk-run,svg')) continue;
      for (const node of record.addedNodes) {
        if (node instanceof SVGSVGElement && record.target.matches('.dc-fig')) diagram(record.target);
        if (node instanceof HTMLElement && node.isConnected && node.localName!=='odc-number' &&
            (node.childElementCount || node.matches(single))) roots.add(node);
      }
    }
    for (const root of roots) {
      let ancestor=root.parentElement;
      while (ancestor && !roots.has(ancestor)) ancestor=ancestor.parentElement;
      if (!ancestor) collect(root);
    }
  });
  observer.observe(main,{childList:true,subtree:true});
})();
