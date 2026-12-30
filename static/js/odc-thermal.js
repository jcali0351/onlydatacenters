// The power lab uses its solver at the selected time. The exploded view has no sensors.
(() => {
  'use strict';
  const rack = location.pathname === '/tech/teardown';
  const stops = [[22,39,28,92],[45,149,55,132],[85,244,136,59],[105,255,251,184]];
  const degrees = n => Number.isFinite(n) ? n.toFixed(1)+' °C' : 'Unknown';
  function color(t) {
    if (!Number.isFinite(t)) return 'var(--odc-soft)';
    const c = Math.max(22,Math.min(105,t));
    const i = Math.max(1,stops.findIndex(row=>row[0]>=c));
    const low = stops[i-1], high = stops[i], u = (c-low[0])/(high[0]-low[0]);
    return 'rgb('+low.slice(1).map((v,j)=>Math.round(v+(high[j+1]-v)*u)).join(' ')+')';
  }
  const element = (tag,cls,text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  let mounted = false;
  function init() {
    if (mounted) return;
    const drawing = document.getElementById(rack ? 'machine':'plot');
    if (!drawing) return;
    mounted = true;
    let thermal = false;
    const root = element('section','odc-lens');
    root.setAttribute('aria-label','Temperature view');
    const row = element('div','odc-lens-row');
    const toggle = element('div','odc-lens-tabs');
    toggle.setAttribute('role','group');
    toggle.setAttribute('aria-label','Engineering view');
    const cad = element('button','','CAD'), flir = element('button','','FLIR THERMAL');
    cad.type = flir.type = 'button';
    toggle.append(cad,flir);
    const read = element('output','odc-thermal-read');
    row.append(toggle,read);
    const details = element('div','odc-lens-details');
    const scale = element('div','odc-thermal-scale');
    for (const [t] of stops) {
      const item = element('span','',t+' °C');
      item.style.setProperty('--temperature',color(t));
      scale.append(item);
    }
    const inlet = element('input');
    let mini;
    if (rack) {
      inlet.id = 'odc-inlet';
      inlet.type = 'range';
      inlet.min = '15';
      inlet.max = '60';
      inlet.step = '1';
      inlet.value = '22';
      const label = element('label','','Inlet temperature');
      label.append(inlet);
      details.append(label);
    } else {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = (tag,attrs,parent) => {
        const e = document.createElementNS(ns,tag);
        for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);
        parent?.append(e);
        return e;
      };
      mini = svg('svg',{viewBox:'0 0 600 120',role:'img',class:'odc-thermal-diagram'});
      svg('rect',{x:2,y:2,width:596,height:116,rx:8,fill:'#09182a',stroke:'#3e5366'},mini);
      for (let i=0;i<6;i++) {
        const x = 27+94*i;
        svg('rect',{x,y:24,width:76,height:74,rx:5,fill:'#16374f',stroke:'#96b2c5'},mini);
        svg('path',{d:'M'+(x+12)+' 33V14M'+(x+64)+' 90v17',stroke:'var(--coolant)', 'stroke-width':6},mini);
        svg('rect',{x:x+11,y:35,width:54,height:52,rx:4,stroke:'#b6c7d6',fill:'var(--junction)'},mini);
        for(let j=0;j<4;j++)svg('path',{d:'M'+(x+19+j*12)+' 41v40',stroke:'#09182a','stroke-width':4,opacity:'.43'},mini);
      }
      for (let i=0;i<2;i++) svg('path',{d:'M16 '+(i?106:14)+'H584',stroke:i?'var(--coolant)':'var(--supply)',
        'stroke-width':8,'stroke-linecap':'round'},mini);
      root.append(mini);
    }
    const note = element('p','',rack
      ? 'Illustrative layer temperatures use inlet plus 0.25 °C per kW of assigned heat. This schematic uses study assumptions. No sensor readings are available.'
      : 'The lab model supplies one junction and one coolant temperature for the selected time. The six blocks illustrate that shared value. No infrared measurements are used.');
    details.append(scale,note);
    root.prepend(row);
    root.append(details);
    drawing.before(root);
    const groups = [...drawing.querySelectorAll('g.wb-layer')].sort((a,b)=>a.id.localeCompare(b.id));
    for (const g of groups) g.querySelector('text').dataset.label=g.querySelector('text').textContent;
    function render() {
      const data = drawing.odcThermal;
      const active = thermal && !!data;
      flir.setAttribute('aria-pressed',String(thermal));
      cad.setAttribute('aria-pressed',String(!thermal));
      details.hidden = !thermal;
      drawing.classList.toggle('odc-flir',active);
      if (!data) {
        read.textContent = drawing.getAttribute('aria-busy') === 'true' ? 'Updating…' : 'No thermal result';
        if (mini) mini.hidden = true;
        return;
      }
      if (mini) mini.hidden = false;
      if (rack) {
        const temperatures = data.shares.map(s=>Number.isFinite(s)?+inlet.value+.25*data.kw*s/100:null);
        groups.forEach((g,i)=>{
          const value = temperatures[i];
          const ink = color(value);
          g.style.setProperty('--hot',ink);
          const text = g.querySelector('text');
          text.textContent = text.dataset.label+(active?'  '+degrees(value):'');
        });
        const selected = data.focus;
        read.textContent = data.kw+' kW'+(active?' · inlet '+degrees(+inlet.value)+' · '+data.names[selected]+' '+degrees(temperatures[selected]):' · exploded view');
        drawing.setAttribute('aria-label',active ? data.names.map((n,i)=>n+' '+degrees(temperatures[i])).join(', ') : 'Seven rack components separated vertically');
      } else {
        const {kw,junction,coolant,inlet,seconds} = data;
        mini.style.setProperty('--junction',active?color(junction):'#1a5579');
        mini.style.setProperty('--coolant',active?color(coolant):'#ffbd73');
        mini.style.setProperty('--supply',active?color(inlet):'#5edfff');
        const description = kw+' kW · '+seconds.toFixed(1)+' s · inlet '+degrees(inlet)+
          ' · junction '+degrees(junction)+' · coolant '+degrees(coolant);
        read.textContent = description;
        mini.setAttribute('aria-label',description);
      }
    }
    cad.addEventListener('click',()=>{thermal=false;render();});
    flir.addEventListener('click',()=>{thermal=true;render();});
    inlet.addEventListener('input',render);
    document.addEventListener('odc:thermal',render);
    render();
  }
  document.addEventListener('odc:thermal',init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
