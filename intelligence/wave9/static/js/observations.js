'use strict';
window.ODCRegional=({$,d,text,html,pair,esc,stats,field,select,fmt,link,click,copy,count})=>{
 let ticket=0,task;
 function update(name,values,render){
   const seq=++ticket;
   clearTimeout(task);text('info','Calculating…');
   task=setTimeout(async()=>{
     try{
       const r=await fetch('/api/v1/twin/study/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});
       if(!r.ok)throw Error();
       const response=await r.json();
       if(seq===ticket){render(response);text('info','')}
     }catch{if(seq===ticket)text('info','Check the values. The previous result remains on screen.')}
   },110)
 }
 function radar(){
   const rows=d.catalog.regions,init=d.values;
   const measure=(id,name,mi,ma,step='any')=>field(id,name,init[id],mi,ma,step);
   html('view',`<div class="orbital">
    <section class="frame">
      <div class="caption"><span id="left"></span><span id="right"></span></div>
      <div id="compare-images">
        <img id="later" alt=""><img id="earlier" alt=""><span id="divider" aria-hidden="true"></span>
      </div>
      <label>Scene divider<output id="splitVal" for="split">50%</output>
      <input type="range" id="split" min="0" max="100" value="50" data-unit="%"></label>
      <button id="palette-switch" aria-pressed="true">Monochrome</button>
      <p>Copernicus Sentinel data · Regional previews. Switch off monochrome for the source colors. The scenes retain their original orientation and have not been aligned at pixel level.</p>
    </section>
    <aside>
      <div class="over">Observation track</div>
      ${select('region','Region',rows.map(r=>[r.key,r.name]))}
      <div id="track"></div>
      <h2>Acquisition dates</h2>
      <div id="passes-list"></div>
      <p>The dates cover a sample of one orbit. Each entry opens the original Copernicus record. Preview brightness alone cannot establish a change in land use.</p>
    </aside>
   </div>
   <div class="over">Separate calculation · example inputs</div>
   <h2>Read a pair of radar measurements</h2>
   <p>Enter calibrated values from the same track. The example numbers below are independent of the displayed scenes.</p>
   <div class="orbital lesson">
     <section id="radar-result"></section>
     <div id="radar-inputs">
       ${pair(measure('vv_db','VV (dB)',-120,120),measure('vh_db','VH (dB)',-120,120))}
       ${pair(measure('base_db','Baseline VV (dB)',-120,120),measure('passes','Aligned passes',1,2000,1))}
       ${pair(measure('ndvi','NDVI',-1,1),measure('d_ndvi','Change in NDVI',-2,2))}
       ${measure('bare_days','Days of bare ground',0,3650,1)}
       <p id="info" role="status"></p>
     </div>
   </div>`);
   const compare=$('compare-images');
   click('palette-switch',()=>{
     $('palette-switch').setAttribute('aria-pressed',!compare.classList.toggle('original'))
   });
   function split(){
     compare.style.setProperty('--edge',$('split').value+'%');text('splitVal',$('split').value+'%')
   }
   $('split').oninput=split;
   function drag(e){
     const box=compare.getBoundingClientRect();
     $('split').value=100*(e.clientX-box.left)/box.width;split()
   }
   compare.onpointerdown=e=>{compare.setPointerCapture(e.pointerId);drag(e)};
   compare.onpointermove=e=>{if(compare.hasPointerCapture(e.pointerId))drag(e)};
   function load(){
     const r=rows.find(v=>v.key===$('region').value);
     for(const k of ['earlier','later']){
       const item=r[k];text(k==='earlier'?'left':'right',item.date.slice(0,10));
       $(k).alt=r.name+' · '+item.mission+' regional scene · '+item.date.slice(0,10);
       $(k).src='/wave9/scenes/'+item.image
     }
     html('track','<h2>Sentinel-1'+esc(r.later.mission.slice(-1))+' · '+esc(r.later.direction)+'</h2>'+stats([['Track',String(r.later.orbit)],['Passes',r.passes.length]])+
       '<p>Dual polarization · VV / VH<br>Catalog checked '+esc(d.catalog.updated.slice(0,10))+'</p>');
     html('passes-list',r.passes.map(x=>link(x.source_url,x.date.slice(0,10)+' · '+x.date.slice(11,16)+' UTC')).join(''));
     $('split').value=50;split()
   }
   const initial=new URLSearchParams(location.search).get('region');
   if(rows.some(r=>r.key===initial))$('region').value=initial;
   $('region').onchange=load;load();
   function recalc(){
     const v={};
     for(const k of Object.keys(init)){
       if(!$(k).checkValidity()){++ticket;clearTimeout(task);text('info','Check '+k);return}
       v[k]=+$(k).value
     }
     update('radar',v,r=>{
       const ratio=100*r.rvi/4;
       html('radar-result',stats([['VV change',r.delta_db,2,' dB'],['VV / VH',r.bdr_db,2,' dB'],['Radar vegetation index',r.rvi,3]])+
        '<h3>Linear intensity share</h3><div class="intensity"><i style="width:'+(100-ratio)+'%"></i></div><p>VV '+fmt(100-ratio,1)+'% · VH '+fmt(ratio,1)+'%</p>'+
        '<p>Vegetation index equals four times the VH share of VV plus VH, after converting both channels from decibels. Treat this as one clue alongside optical imagery and dated records.</p>'+
        '<p class="eng">Illustrative screening rule · '+(['vegetation signal','bare surface pattern','persistent radar increase'][r.stage]||'no matching pattern')+'</p>');
     })
   }
   $('radar-inputs').oninput=recalc;recalc()
 }
 function evidence(){
   const choices=[['unknown','Unknown'],['yes','Supporting'],['no','Contrary']];
   const code=i=>'S'+String(i+1).padStart(2,'0');
   html('view',`<div class="orbital evidence">
    <div class="board">
      <div class="over">Hypothetical case · uncalibrated</div>
      <div id="score" tabindex="-1"></div><div id="net"></div>
      <div class="action"><button id="clear">Clear all</button><button id="example">Example case</button><button id="export">Copy inputs</button></div>
      <p id="info" role="status"></p>
      <p>The model treats each source as independent. If two entries trace to one announcement, use just one. Missing evidence has no effect. Positive evidence fades over time and contrary evidence halves the odds.</p>
      <div id="effects"></div>
    </div>
    <aside id="channels">
      <h2>Test the evidence</h2>
      ${pair(field('prior','Starting estimate (%)',15,1,99),select('claim','Public claim',[['0','None'],['0.5','Proposed'],['1','Committed']]))}
      ${d.names.map((n,i)=>`<section id="s${i}">
       <div class="over">${code(i)} · ${esc(n)}</div>
       ${pair(select('state'+i,'Observation',choices),field('age'+i,'Age (days)',0,0,3650))}
       <span class="eng">Example likelihood ratio ${d.weights[i][0]} · Half-life ${d.weights[i][1]} days</span>
      </section>`).join('')}
      <button id="back" type="button">Review estimate</button>
    </aside></div>`);
   click('back',()=>$('score').focus());
   function args(){
     return {prior:+$('prior').value/100,claim:+$('claim').value,
        signals:d.names.map((_,i)=>$('state'+i).value==='unknown'?null:$('state'+i).value==='no'?-1:+$('age'+i).value)}
   }
   function recalc(){
     d.names.forEach((_,i)=>$('age'+i).disabled=$('state'+i).value!=='yes');
     if($('channels').querySelector(':invalid')){++ticket;clearTimeout(task);text('info','Correct the highlighted values.');return}
     const a=args();
     update('evidence',a,v=>{
       const families=['Records','Grid','Records','Construction','Imagery','Imagery','Imagery','Grid','Operations','Construction','Operations','Operations'];
       const selected=families.filter((_,i)=>a.signals[i]!==null),groupCount=new Set(selected).size;
       html('score',stats([['Clues',selected.length,0,' / 12'],['Families',groupCount,0,' / 5'],['Unknown',12-selected.length]]));
       function drawNetwork(){
       const narrow=$('net').clientWidth<525;
       const cx=narrow?176:290,cy=narrow?232:185;
       const points=d.names.map((name,i)=>{
         const corner=i<6?0:1;
         const y=narrow?29+Math.floor((i%6)/2)*49+corner*307:40+(i%6)*58;
         const x=narrow?8+(i%2)*173:corner?407:9;
         const stroke=a.signals[i]===null?'var(--rule)':v.weights[i]>0?'var(--cool)':'var(--return)';
         const shift=corner?0:163;
         const route=narrow?`M${x+(i%2?0:163)} ${y} L176 ${y} L176 ${cy}`:`M${x+shift} ${y} C290 ${y} 210 185 290 185`;
         return {box:`<g class="node" role="button" aria-label="Edit ${esc(name)}" tabindex="0" data-jump="${i}"><rect fill="var(--panel)" x="${x}" y="${y-20}" width="163" height="40" stroke="${stroke}"/><text x="${x+9}" y="${y-5}" fill="${stroke==='var(--rule)'?'var(--dim)':stroke}" font-size="11">${code(i)} · ${a.signals[i]===null?'—':fmt(v.weights[i],3)}</text><text x="${x+9}" y="${y+10}" fill="var(--fg)" font-size="12">${esc(name)}</text></g>`,
          wire:`<path d="${route}" fill="none" stroke="${stroke}" stroke-width="${1+Math.min(2,Math.abs(v.weights[i])*.6)}"/>`}
       });
       html('net',`<svg viewBox="0 0 ${narrow?'352 464':'580 370'}" role="group" aria-label="Weights of the twelve observations">${points.map(p=>p.wire).join('')}${points.map(p=>p.box).join('')}
          <g transform="translate(${cx-290} ${cy-185})"><circle cx="290" cy="185" r="62" fill="var(--plot)" stroke="var(--rule)" stroke-width="4"/>
          <circle class="weight" cx="290" cy="185" r="62" fill="none" pathLength="100" stroke="var(--accent)" stroke-width="4" stroke-dasharray="${selected.length/12*100} 100" transform="rotate(-90 290 185)"/>
          <text x="290" y="180" font-size="23" text-anchor="middle" fill="var(--fg)">${selected.length} / 12</text><text x="290" y="203" font-size="12" text-anchor="middle" fill="var(--dim)">clues</text></g>
          </svg>`);
       for(const node of document.querySelectorAll('#net [data-jump]')){
         node.onclick=()=>$('state'+node.dataset.jump).focus();
         node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();node.onclick()}}
       }
       }
       drawNetwork();
       window.onresize=drawNetwork;
       html('effects','<h3>Which clues carry weight?</h3><p>Five families group public records, grid, construction, imagery and operations. Multiple clues may share a source. The values below are hypothetical changes in percentage points attributable to each input, holding the others fixed.</p>'+
         (v.effects.map(e=>'<div class="effect"><span>'+esc(d.names[e.index-1])+'</span><span>'+count(100*e.change,2,' pp')+'</span></div>').join('')||'<p>No signals selected.</p>')+
         '<p>Scenario minus public claim · '+fmt(v.divergence*100,1)+' percentage points. This is a teaching example. It does not evaluate a real project.</p>');
     })
   }
   function preset(show){
     d.names.forEach((_,i)=>{
       $('state'+i).value=show&&[0,2,5].includes(i)?'yes':show&&i===7?'no':'unknown';
       $('age'+i).value=show?[90,0,180,0,0,30][i]||0:0
     });
     $('prior').value=15;$('claim').value=show?'0.5':'0';recalc()
   }
   click('clear',()=>preset(false));click('example',()=>preset(true));
   click('export',()=>copy(JSON.stringify(args(),null,2)));$('channels').oninput=recalc;preset(true)
 }
 if(d.page==='/orbital/sentinel')radar();else evidence()
};
