(() => {
  'use strict';
  const $ = id => document.getElementById('cb-'+id);
  const q=$('q'), group=$('group'), employer=$('company'), sort=$('order'), list=$('jobs');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const make=(tag,value='')=>{const node=document.createElement(tag);node.textContent=value;return node};
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const date=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const money=new Intl.NumberFormat('en-US',{maximumFractionDigits:0,style:'currency',currency:'USD'});
  const marks=new Map(Array.from(document.querySelectorAll('.cb-boards a[data-employer]'),
    link=>[link.dataset.employer,link.dataset.logo]));
  function badge(name){
    const initials=name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase();
    const mark=make('span',initials);
    mark.className='cb-badge';
    mark.setAttribute('aria-hidden','true');
    const url=marks.get(name);
    if(url){
      const image=new Image(36,36);
      image.alt='';image.loading='lazy';image.decoding='async';
      image.addEventListener('error',()=>image.remove(),{once:true});
      image.src=url;mark.append(image);
    }
    return mark;
  }
  let jobs=[],filtered=[],limit=0;
  function count(el,n){el.textContent=String(n)}
  function plot(checked){
    const end=Date.parse(checked.slice(0,10));
    const days=Array(42).fill(0);
    for(const j of jobs){
      if(!j.date)continue;
      const i=41-Math.round((end-Date.parse(j.date))/86400000);
      if(i>=0 && i<42)days[i]++;
    }
    const track=document.querySelector('.cb-track'), peak=Math.max(1,...days);
    for(let i=0;i<days.length;i++){
      const el=make('i');
      el.style.height=Math.max(2,100*days[i]/peak)+'%';
      el.style.setProperty('--delay',(i*12)+'ms');
      el.title=date.format(end-(41-i)*86400000)+' · '+days[i]+' posted';
      track.append(el);
    }
    const label=make('div','Daily postings · Last 6 weeks');
    label.className='cb-label';
    track.before(label);
    label.setAttribute('aria-label',days.reduce((a,b)=>a+b,0)+' of these roles were posted in the last six weeks');
  }
  function showMore(move=false){
    const prior=limit;
    for(const j of filtered.slice(limit,limit+20)){
      const a=make('a');
      a.className='cb-row';
      a.href=j.url;a.rel='noopener noreferrer';a.target='_blank';
      const main=make('span'), where=make('span',j.location);
      if(marks.size)main.append(badge(j.employer));
      main.append(make('strong',j.title),make('span',j.employer));
      if(j.usd)main.append(make('span',j.usd.map(x=>money.format(x)).join(' – ')+' USD / year'));
      where.append(make('small',j.group));
      const posted=make('time',j.date?date.format(Date.parse(j.date)):'');
      if(j.date)posted.dateTime=j.date;
      const arrow=make('b','↗');arrow.setAttribute('aria-hidden','true');
      const hint=make('span','Opens on employer site in a new tab');hint.className='cb-sr';
      a.append(main,where,posted,arrow,hint);
      list.append(a);
      limit++;
    }
    $('more').hidden=limit>=filtered.length;
    if(move)list.children[prior]?.focus();
  }
  function apply(){
    if(window.odcReorder)window.odcReorder(list,renderJobs);else renderJobs();
  }
  function renderJobs(){
    const parts=fold(q.value.trim()).split(/\s+/);
    filtered=jobs.filter(j=>(!group.value||j.group===group.value)&&(!employer.value||j.employer===employer.value)&&parts.every(p=>j.search.includes(p)));
    if(sort.value!=='new') filtered.sort((a,b)=>a[sort.value].localeCompare(b[sort.value]));
    $('status').textContent=filtered.length+' '+(filtered.length===1?'position':'positions');
    list.replaceChildren();limit=0;
    if(!filtered.length)list.append(make('p','No matching openings. Clear a filter or try another city.'));
    showMore();
  }
  async function load(){
    let data;
    for(const url of ['/api/v1/jobs','/brand/jobs/openings.json']){
      try {
        const res=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(9000)});
        if(!res.ok)continue;
        const d=await res.json();
        if(!d.jobs?.length || !Number.isFinite(Date.parse(d.checked)))continue;
        data=d;break;
      } catch {}
    }
    if(!data || Date.now()-Date.parse(data.checked)>72*3600000){
      $('fresh').textContent='Waiting for an updated employer feed.';
      $('status').textContent='Listings temporarily unavailable';
      $('filters').hidden=true;sort.hidden=true;
      const a=make('a','Read the career guide ↗');a.href='/careers.html';list.append(a);
      return;
    }
    const hosts=new Set(['jobs.ashbyhq.com','boards.greenhouse.io','job-boards.greenhouse.io','job-boards.eu.greenhouse.io','apply.workable.com','coreweave.com','careers.nebius.com']);
    jobs=data.jobs.filter(j=>{
      try{
        const u=new URL(j.url);
        return u.protocol==='https:'&&hosts.has(u.host)&&!u.username&&!u.password;
      }catch{return false}
    });
    jobs.forEach(j=>j.search=fold([j.title,j.employer,j.location,j.group].join(' ')));
    function choices(el,field){
      const values=[...new Set(jobs.map(j=>j[field]))].sort();
      for(const v of values)el.add(new Option(v,v));
      return values.length;
    }
    choices(group,'group');
    count($('total'),jobs.length);
    count($('employers'),choices(employer,'employer'));
    plot(data.checked);
    $('fresh').textContent='Checked '+date.format(Date.parse(data.checked))+' · '+data.checked.slice(11,16)+' UTC'+(data.unavailable?.length?' · Some feeds delayed':'');
    $('filters').addEventListener('submit',e=>{e.preventDefault();apply()});
    $('filters').addEventListener('reset',()=>{sort.value='new';requestAnimationFrame(apply)});
    q.value=(new URLSearchParams(location.search).get('q')||'').slice(0,150);
    q.addEventListener('input',apply);
    for(const el of [group,employer,sort])el.addEventListener('change',apply);
    $('more').addEventListener('click',()=>showMore(true));
    apply();
  }
  load();
})();
