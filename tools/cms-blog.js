/* Local static preview. Supply a current, unmodified news.html and index.html
 * in the input directory and an empty output directory. No CMS or network writes. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const hash = b => require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,10);
const root = path.resolve(__dirname, '..');
const file = p => fs.readFileSync(path.join(root,p));
const json = p => JSON.parse(file(p));
const origin = 'https://odcmatrix.com';
const [post] = json('data/editorial/posts.json');
const article = '/' + post.slug + '.html';
const blog = '/blog.html';
const summary = json('data/site/summary.json');
const feed = json('data/news/news.json');
const format = n => n.toLocaleString('en-US');
const date = d => new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'});
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link = (href,text,cls='') => `<a class="${cls}" href="${esc(href)}">${esc(text)}</a>`;
const icon = name => {
  const paths = {
    book:'M12 7 3 3v14l9 4 9-4V3l-9 4v14 M6 8l3 1.5M6 12l3 1.5M15 9.5 18 8m-3 5.5 3-1.5',
    pulse:'M1 12h5l3-8 5 16 4-11 2 3h3', arrow:'M3 12h17m-7-7 7 7-7 7',
    out:'M5 19 19 5M6 5h13v13', news:'M5 4h16v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8h3v9M10 8h7m-7 4h7m-7 4h4',
    signal:'M9 9a4 4 0 0 0 0 6m6 0a4 4 0 0 0 0-6M6 6a8 8 0 0 0 0 12m12 0a8 8 0 0 0 0-12M3 3a12 12 0 0 0 0 18m18 0a12 12 0 0 0 0-18M12 11v2',
    cube:'M12 2 2 7v10l10 5 10-5V7L12 2Zm0 20V12L2 7m10 5 10-5M7 4.5l10 5v5',
    rack:'M4 2h16v20H4zM4 9h16M4 16h16M8 5h1m-1 7h1m-1 7h1',
    bolt:'M14 2 4 14h7l-1 8 10-13h-7z', clock:'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6'
  };
  return `<svg class="j-icon" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
};
const nav = '<a href="/blog.html" data-preview-mode="forum-threads" data-population="" data-public="Read the ODC Matrix Journal for analysis of power, land and computing." data-engineer="Check project claims against lease terms, power agreements and operating data."><span>Blog</span><i aria-hidden="true">↗</i></a>';
const foot = '<li><a href="/blog.html">Blog</a></li>';
function once(s,re,fn) {
  assert.equal([...s.matchAll(new RegExp(re.source,'g'))].length,1,re.source);
  return s.replace(re,fn);
}
function links(s) {
  if (s.includes(nav) && s.includes(foot)) {
    const before = unlink(s);
    assert(!before.includes('href="/blog.html"'));
    assert.equal(links(before),s);
    return s;
  }
  assert(!s.includes('href="/blog.html"'));
  const out = once(once(s, /<a href="\/news\.html"[^>]*><span>News<\/span><i[^>]*>↗<\/i><\/a>/, x=>x+nav),
                   /<li><a href="news\.html">News<\/a><\/li>/, x=>x+foot);
  const board=out.indexOf('id="odc-bay-05"'), footer=out.indexOf('class="odc-f-directory"');
  const group=out.indexOf('<div class="odc-bank"><strong>Community &amp; Work</strong>',board);
  const news=out.indexOf('<h2 class="tc-h">AI &amp; Pipeline</h2>',footer);
  assert(board>=0 && group>board && out.indexOf(nav)>group &&
    out.indexOf(nav)<out.indexOf('</div>',group) && out.indexOf(nav)<out.indexOf('<main'));
  assert(footer>=0 && news>footer && out.indexOf(foot)>news &&
    out.indexOf(foot)<out.indexOf('</ul>',news) && out.indexOf(foot)<out.indexOf('</nav>',footer));
  assert.equal(unlink(out),s);
  return out;
}
const unlink = s => s.replace(nav,'').replace(foot,'');
function pageHead(isStory){
  const canonical = origin+(isStory?article:blog);
  const title = isStory?post.seoTitle:'ODC Matrix Journal | Data center analysis and field guides';
  const description = isStory?post.excerpt:'Read the ODC Matrix blog for data center infrastructure reporting, analysis of public records and hands-on engineering tools.';
  const image = origin+post.slides[0][0];
  const crumbs=[['ODC Matrix','/'],['Blog',blog]];
  if(isStory) crumbs.push([post.headline,article]);
  const trail={'@type':'BreadcrumbList','@id':canonical+'#trail',itemListElement:crumbs.map(([name,href],i)=>({'@type':'ListItem',position:i+1,name,item:origin+href}))};
  const story={'@type':'BlogPosting','@id':origin+article+'#story',url:origin+article,headline:post.headline+' — '+post.subtitle,
    articleSection:post.category,description:post.deck,image,author:{'@type':'Organization',name:post.byline},
    citation:post.sources.map(s=>s.url),...(post.published?{datePublished:post.published}:{})};
  const collection={'@type':['CollectionPage','Blog'],'@id':origin+blog+'#journal',url:origin+blog,name:'ODC Matrix Journal',
    isPartOf:{'@type':'WebSite',name:'ODC Matrix',url:origin+'/'},blogPost:{'@id':story['@id']}};
  const schema={'@context':'https://schema.org','@graph':isStory?[{...story,isPartOf:{'@id':collection['@id']}},trail]:
    [{...collection,description,image,blogPost:{'@type':'BlogPosting',headline:story.headline,url:story.url,'@id':story['@id']}},trail]};
  const meta=`<title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:type" content="${isStory?'article':'website'}">
  <meta property="og:site_name" content="ODC Matrix">
  <meta property="og:image" content="${image}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${canonical}">
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`;
  const trailHtml = `<nav class="j-crumb" aria-label="Breadcrumb">${crumbs.map(([t,k],i)=>i===crumbs.length-1?`<span aria-current="page">${esc(t)}</span>`:link(k,t)).join('<i aria-hidden="true">/</i>')}</nav>`;
  return {meta,trailHtml};
}
function mast(isStory,trail){
  return `<header class="j-head">
    <div class="j-meta">${trail}<a href="/news.html">${icon('news')} News feed ${icon('out')}</a></div>
    <div class="j-mast">${isStory?'<a href="/blog.html">':'<h1>'}<span>ODC Matrix</span> Journal${isStory?'</a>':'</h1>'}
      <div class="j-issue"><span>Issue 01</span> December 2026</div></div>
  </header>`;
}
function image(s,high=false) {
  const [src,,alt,width,height]=s;
  return `<img src="${src}" alt="${esc(alt)}" width="${width}" height="${height}" ${high?'fetchpriority="high"':'loading="lazy"'}>`;
}
function feature(){
  return `<article class="j-lead" aria-labelledby="j-feature">
    <figure><div class="j-art">${image(post.slides[0],true)}</div>
      <figcaption><span>Illustrative imagery · <span id="j-caption">Construction</span></span>
        <div class="j-slides" role="group" aria-label="Choose cover image" hidden>${post.slides.map((s,i)=>`<button aria-label="${s[1]}" aria-pressed="${!i}" type="button">${image(s)}</button>`).join('')}</div>
      </figcaption>
    </figure>
    <div class="j-over"><div class="j-type"><span>${esc(post.category)}</span> ${icon('clock')} 3 min read</div>
      <h2 id="j-feature"><a href="${article}">${esc(post.headline)}</a></h2><p>${esc(post.subtitle)}</p>
      <a class="j-go" href="${article}">Read the story ${icon('arrow')}</a>
    </div></article>`;
}
function pulse(){
  const {total,named,countries,updated,us_states}=summary;
  const us=countries.find(([code])=>code==='US')[1],tx=us_states.find(([code])=>code==='TX')[1];
  assert.equal(countries.reduce((n,c)=>n+c[1],0),total);
  const stats=[['Named',named,total,'of mapped sites have names'],['US',us,total,'of mapped sites are in the US'],['Texas',tx,us,'of US sites are in Texas']];
  const ticks=Array.from({length:48},(_,i)=>`<path transform="rotate(${7.5*i} 60 60)" d="M60 3v${i%4?3:6}"/>`).join('');
  return `<section class="j-widget j-pulse"><h2>${icon('pulse')} Infrastructure Pulse</h2>
    <div class="j-label">Catalog snapshot · ${date(updated)}</div>
    <div class="j-stats"><div><strong>${format(total)}</strong>Mapped sites</div><div><strong>${countries.length}</strong>Countries</div></div>
    <div class="j-meter">
      <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true"><g stroke="currentColor" stroke-width="1.4">${ticks}</g>
       <g transform="rotate(-90 60 60)" fill="none" stroke-width="7"><circle cx="60" cy="60" r="44" stroke="var(--jr)"/>
       <circle id="j-arc" cx="60" cy="60" r="44" pathLength="100" stroke="var(--ja)" stroke-dasharray="${100*named/total} 100"/></g>
       <text x="60" y="65" text-anchor="middle" fill="currentColor">${(100*named/total).toFixed(1)}%</text></svg>
      <div><p id="j-ratio" aria-live="polite"><b>${format(named)}</b> ${stats[0][3]}</p>
      <div class="j-choices" role="group" aria-label="Catalog breakdown" hidden>${stats.map(([label,n,d,t],i)=>`<button type="button" data-count="${n}" data-total="${d}" data-label="${t}" aria-pressed="${i===0}">${label}</button>`).join('')}</div></div>
    </div>
    <a class="j-text" href="/directory.html">Explore the directory ${icon('arrow')}</a>
  </section>`;
}
function signal(){
  const stories=post.signals.map(([url,summary])=>{
    const item=feed.items.find(x=>x.url===url);
    const addr=new URL(url);
    assert(item && addr.protocol==='https:' && (addr.hostname===item.source || addr.hostname==='www.'+item.source));
    return `<li><a href="${esc(url)}"><span>${esc(item.source)} ${icon('out')}</span>${esc(summary)}</a></li>`;
  });
  return `<section class="j-widget j-news"><h2>${icon('signal')} Industry Signal</h2>
    <p class="j-label">News snapshot · ${date(feed.updated.slice(0,10))}</p>
    <ul>${stories.join('')}</ul><a class="j-text" href="/news.html">View all news ${icon('arrow')}</a></section>`;
}
function bench(){
  const links=[['cube','Campus Builder','Model site power and cooling','/tools/campus-builder'],['rack','Rack &amp; Pod Lab','Change the load per rack','/tools/rack-lab'],['file','Engineering Brief','Check your assumptions','/engineering.html']];
  return `<section class="j-widget j-bench"><h2>${icon('cube')} Engineering Bench</h2>
    ${links.map(([i,t,d,u])=>`<a href="${u}">${icon(i)}<span><b>${t}</b>${d}</span>${icon('arrow')}</a>`).join('')}</section>`;
}
function calculator(){
  return `<section class="j-model"><div class="j-kicker">${icon('bolt')} Power &amp; energy</div>
    <h2>What does 180 MW look like over a day?</h2>
    <p>At full load for 24 hours, 180 MW of computing equipment would use 4,320 MWh. This example excludes cooling and other building loads.</p>
    <div class="j-dial" hidden>
      <label for="j-load">Average IT load <b id="j-percent">50%</b></label>
      <input type="range" id="j-load" min="0" max="100" step="1" value="50" aria-valuetext="50 percent">
      <div class="j-scale"><span>0%</span><span>100%</span></div>
      <output for="j-load">90 MW × 24 hours = <b>2,160 MWh</b></output>
    </div>
    <a class="j-text" href="${article}#energy">How to read the numbers ${icon('arrow')}</a></section>`;
}
function guides(){
  const cards=[['/learn-power.html',1,'Electricity','How power reaches a server'],['/learn-cooling.html',2,'Cooling','Where the heat goes']];
  return `<section class="j-guides"><h2>Field guides</h2><div>${cards.map(([url,i,tag,name])=>`<a href="${url}">${image(post.slides[i])}<span class="j-kicker">${tag}</span><strong>${name} ${icon('arrow')}</strong></a>`).join('')}</div></section>`;
}
const citation = n => link(post.sources[n].url,['Form 8-K','Exhibit 99.1','IEA outlook'][n],'j-source');
function story(){
  const sections=post.sections.map((section,i)=>{
    const table=i===1?`<table><caption>Phase 1 figures from the December disclosures</caption><thead><tr><th>Measure</th><th>Value</th><th>What it tells us</th></tr></thead><tbody>${post.rows.map(([v,t,d])=>`<tr><th scope="row">${t}</th><td>${v}</td><td>${d}</td></tr>`).join('')}</tbody></table>`:'';
    return `<section id="${section.id}"><h2>${esc(section.title)}</h2>${table}${section.paragraphs.map((p,j)=>`<p>${esc(p)}${j===section.paragraphs.length-1?' '+section.cite.map(citation).join(' '):''}</p>`).join('')}</section>`;
  });
  return `<div class="j-grid j-detail"><article>
    <header><div class="j-kicker">${esc(post.category)} <span>·</span> 3 min read</div>
      <h1>${esc(post.headline)} <span>${esc(post.subtitle)}</span></h1>
      <p>${esc(post.deck)}</p>
      <div class="j-by"><span>${esc(post.byline)} · AI-assisted editorial${post.published ? '' : ' draft'}</span> <span>As of ${date(post.asOf)}</span>${post.published ? ' <time datetime="'+esc(post.published)+'">Published '+date(post.published)+'</time>' : ''}</div>
    </header>
    <figure>${image(post.slides[0],true)}<figcaption>Illustrative construction scene from the ODC Matrix film library. The image does not depict the Texas project.</figcaption></figure>
    <div class="j-body">${sections.join('')}
    <section id="sources"><h2>Source notes</h2><ol>${post.sources.map(x=>`<li>${link(x.url,x.label)}</li>`).join('')}</ol></section>
    <a class="j-text" href="/blog.html">Back to the Journal ${icon('arrow')}</a></div>
    </article>
    <aside><nav class="j-widget j-contents" aria-label="In this article"><h2>${icon('book')} In this story</h2>
      ${[...post.sections,{id:'sources',title:'Source notes'}].map((x,i)=>`<a href="#${x.id}"><span>0${i+1}</span>${esc(x.title)}</a>`).join('')}
    </nav>${bench()}${pulse()}${signal()}</aside></div>`;
}
function render(shell,isStory){
  assert(shell.includes('rel="canonical" href="'+origin+'/news.html"'));
  const {meta,trailHtml}=pageHead(isStory);
  const data=links(shell);
  const start=data.indexOf('<main id="main">'), end=data.indexOf('</main>',start);
  assert(start>0 && end>start && data.includes('odc-premium-footer'));
  const extras=['/static/css/odc-blog.css','/static/js/odc-blog.js','/static/fonts/archivo-variable.woff2'].map(p=>p+'?v='+hash(file(p)));
  let head=data.slice(0,start)
    .replace(/ *<!-- Google Tag Manager[^>]+-->[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/,'')
    .replace(/<meta (?:name="description"|property="og:[^"]+"|name="twitter:card")[^>]*>/g,'')
    .replace(/<link rel="canonical"[^>]+>/,'')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,'')
    .replace(/<title>[^<]+<\/title>/,()=>meta)
    .replace(/<meta name="tc-default-image"[^>]*>/,'')
    .replace(/<a href="\/news.html" aria-current="page"/g,'<a href="/news.html"')
    .replace(nav,nav.replace('<a ',isStory?'<a aria-current="location" ':'<a aria-current="page" '))
    .replace('</head>',`<link rel="preload" as="font" href="${extras[2]}" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${extras[0]}"><script defer src="${extras[1]}"></script></head>`);
  assert(!head.includes('googletagmanager.com'));
  const content=isStory?story():`<div class="j-grid"><div class="j-column">${feature()}${calculator()}${guides()}</div><aside>${pulse()}${signal()}${bench()}</aside></div>`;
  return head+'<main id="main" class="journal">'+mast(isStory,trailHtml)+content+data.slice(end);
}
function build(source,out,{deploy=false}={}){
  assert.equal(deploy,false,'Local preview only');
  assert(!fs.existsSync(out) || !fs.readdirSync(out).length,'Use an empty preview directory');
  const shell=fs.readFileSync(path.join(source,'news.html'),'utf8');
  const homepage=fs.readFileSync(path.join(source,'index.html'),'utf8');
  const pages={'blog.html':render(shell,false),[article.slice(1)]:render(shell,true),'index.html':links(homepage)};
  fs.mkdirSync(out,{recursive:true});
  for (const [k,v] of Object.entries(pages)) fs.writeFileSync(path.join(out,k),v,{flag:'wx'});
}
module.exports={build,links,unlink,article,blog,render};
if(require.main===module)build(process.argv[2],process.argv[3]);
