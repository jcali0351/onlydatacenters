'use strict';
window.ODCRegional=({$,d,esc,html,text,stats,count,fmt,click,link,select})=>{
 const groups=d.families,bandNames=['Under $100k','$100k to <$150k','$150k to <$200k','$200k to <$250k','$250k and up'];
 const skills={
   Networks:['Optical links','/sim/scale-across?km=83&spans=2'],
   Power:['Grid response','/sim/grid-cascade?support=0'],
   Commissioning:['Test the buffer','/sim/grid-cascade?storage=400'],
   Construction:['Site planning','/tools/campus-builder'],
   Cooling:['Loss of flow','/sim/800v-sst?flow=0&inlet=45'],
   Operations:['Rack efficiency','/sim/800v-sst?flow=5']
 };
 html('view',`<div class="job-search">
  <label>Role, employer or place<input type="text" id="keywords" maxlength="80" autocomplete="off" placeholder="e.g. electrical, Ashburn"></label>
  ${select('family','Job family',[['','All families'],...groups.map(x=>[x,x])])}
  ${select('employer','Employer',[['','All employers']])}
  ${select('salary','Salary disclosure',[['','All openings'],['paid','Annual USD range'],...bandNames.map((n,i)=>[i,n])])}
  <button id="clear">Reset</button>
 </div>
 <div id="jobnote" role="status"></div>
 <div id="jobs-panel" aria-busy="true">
 <div id="totals"></div>
 <div class="market">
 <section><h2>Openings by family</h2><div id="families"></div><p>Choose a bar to filter the openings. Select it again to restore all families.</p></section>
 <section><h2>Disclosed salary midpoints</h2><div id="salary-bars"></div><p id="basis"></p></section>
 </div>
 <div class="job-heading"><h2 id="list-heading" tabindex="-1">Employer listings</h2><span id="results"></span></div>
 <div id="roles"></div>
 <div id="pager"><button id="prev">← Previous</button><span id="page"></span><button id="next">Next →</button></div>
 <details id="sources"><summary>Sources and coverage</summary><p id="checked"></p>
 <p>Employer boards provide the titles, locations and salary ranges. A title may cover work outside data centers. The counts describe this collection, which covers a selection of employers. They cannot establish labor shortages, compensation at other employers or hiring at a specific site.</p>
 <p>Each midpoint is the mean of an employer’s annual USD salary limits. Options, hourly pay and other currencies are excluded. The exercises are learning suggestions based on the job family. Confirm the requirements and apply with the employer.</p></details></div>`);
 let sequence=0,page=0,timer,abort;
 function chart(id,items,active,handler){
   const max=Math.max(1,...items.map(x=>x[1]));
   html(id,items.map(([name,n],i)=>`<button type="button" data-index="${i}" aria-pressed="${active===i}" ${n?'':'disabled'}>
     <span>${esc(name)}</span><span class="band"><i style="width:${100*n/max}%"></i></span>${count(n)}</button>`).join(''));
   for(const button of $(id).querySelectorAll('button'))button.onclick=()=>handler(+button.dataset.index)
 }
 function render(r,focus){
    const current=$('employer').value;
    html('employer','<option value="">All employers</option>'+r.employers.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join(''));
    $('employer').value=current;
    const coverage=r.total?100*r.paid/r.total:null;
    html('totals',stats([['Openings',r.total],['Employers',r.companies],['Annual USD ranges',r.paid],['Salary coverage',coverage??'—',1,'%']]));
    chart('families',groups.map(k=>[k,r.counts[k]]),groups.indexOf($('family').value),i=>{
       $('family').value=$('family').value===groups[i]?'':groups[i];refresh()
    });
    chart('salary-bars',bandNames.map((k,i)=>[k,r.bands[i]]),$('salary').value===''?-1:+$('salary').value,i=>{
       $('salary').value=$('salary').value===String(i)?'':String(i);refresh()
    });
    text('basis',r.paid?`${fmt(r.paid)} of ${fmt(r.total)} listings in this view include an annual USD range. Each counts once, at its midpoint.`:'No annual USD ranges are available for this selection.');
    text('checked','Public snapshot checked '+r.checked.slice(0,10)+' at '+r.checked.slice(11,16)+' UTC.');
    text('results',r.total?`${fmt(page*12+1)}–${fmt(page*12+r.rows.length)} of ${fmt(r.total)}`:'No matches');
    html('roles',r.rows.map(job=>{
      const [name,url]=skills[job.family];
      const pay=job.low==null?'Annual USD range unavailable':'$'+fmt(job.low)+'–$'+fmt(job.high)+' per year';
      return `<article>
        <div><div class="family">${esc(job.family)}${job.published?' · '+esc(job.published):''}</div>
        <h3>${link(job.url,job.title)}</h3>
        <p>${esc(job.employer)} · ${esc(job.location)}</p></div>
        <div class="range"><div>${esc(pay)}</div><a class="learn" href="${esc(url)}">Try ${esc(name.toLowerCase())} →</a></div>
        </article>`
    }).join('')||'<p>No listings match. Clear one of the filters to widen the search.</p>');
    $('prev').disabled=page===0;$('next').disabled=(page+1)*12>=r.total;
    $('pager').hidden=r.total<=12;
    text('page',r.total?`${page+1} / ${Math.ceil(r.total/12)}`:'');
    text('jobnote','Employer snapshot · '+r.checked.slice(0,10)+' · Times in UTC');
    $('jobs-panel').setAttribute('aria-busy','false');$('jobs-panel').hidden=false;
    if(focus){$('list-heading').focus();$('list-heading').scrollIntoView({block:'start'})}
 }
 function refresh(index=0){
    const seq=++sequence;clearTimeout(timer);abort?.abort();
    const salary=$('salary').value;
    const params=new URLSearchParams({q:$('keywords').value.trim(),family:$('family').value,employer:$('employer').value,page:index});
    if(salary==='paid')params.set('paid','true');else if(salary!=='')params.set('band',salary);
    text('jobnote','Searching employer listings…');$('jobs-panel').setAttribute('aria-busy','true');
    timer=setTimeout(async()=>{
       abort=new AbortController();
       try{
         const response=await fetch('/api/v1/twin/openings?'+params,{signal:abort.signal});
         if(!response.ok)throw Error(String(response.status));
         const data=await response.json();
         if(seq===sequence){
           const focus=index!==page&&index!==0||index<page&&index>=0&&document.activeElement===$('prev');
           page=index;render(data,focus)
         }
       }catch(e){
         if(seq!==sequence)return;
         $('jobs-panel').hidden=true;$('jobs-panel').setAttribute('aria-busy','false');
         text('jobnote',e.message==='422'?'Enter a word, place or employer.':'The latest openings are unavailable. Try the Careers link above.')
       }
    },160)
 }
 $('keywords').oninput=()=>refresh();
 for(const id of ['family','employer','salary'])$(id).onchange=()=>refresh();
 click('clear',()=>{for(const id of ['keywords','family','employer','salary'])$(id).value='';refresh();$('keywords').focus()});
 click('next',()=>refresh(page+1));click('prev',()=>refresh(Math.max(0,page-1)));refresh()
};
