/* Journal HTML renderer. Reads structured editorial data and existing catalog/news files.
 * No CMS writes. Used by tools/cms-blog.js and tools/preview-journal.js. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const hash = b => require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,10);
const root = path.resolve(__dirname, '..');
const file = p => fs.readFileSync(path.join(root,p));
const json = p => JSON.parse(file(p));
const origin = 'https://odcmatrix.com';
const journal = json('data/editorial/journal.json');
let posts = json('data/editorial/posts.json');
const summary = json('data/site/summary.json');
const feed = json('data/news/news.json');
const blog = '/blog.html';
const pageSize = journal.pageSize || 12;
const latestCount = journal.latestCount || 6;
const fallbackSlide = ['/static/media/directory/fieldwork.webp','Illustration','Illustration from the ODC Matrix film library',1280,720];
const slidesOf = post => (post.slides && post.slides.length) ? post.slides : [fallbackSlide];
const format = n => Number(n).toLocaleString('en-US');
const date = d => new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'});
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link = (href,text,cls='') => `<a class="${cls}" href="${esc(href)}">${esc(text)}</a>`;
function rich(text){
  let s = esc(text);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^\*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return s;
}
function renderBlocks(blocks){
  return (blocks||[]).map(block => {
    if (!block || typeof block === 'string') return `<p>${rich(block||'')}</p>`;
    if (block.type === 'figure') {
      return `<figure class="j-figure"><img src="${esc(block.src)}" alt="${esc(block.alt||'')}" width="${esc(block.width||'')}" height="${esc(block.height||'')}" loading="lazy"><figcaption>${rich(block.caption||block.alt||'')}</figcaption></figure>`;
    }
    if (block.type === 'list') {
      const tag = block.ordered ? 'ol' : 'ul';
      return `<${tag}>${(block.items||[]).map(item=>`<li>${rich(item)}</li>`).join('')}</${tag}>`;
    }
    if (block.type === 'table') {
      const head = (block.headers||[]).map(h=>`<th>${rich(h)}</th>`).join('');
      const body = (block.rows||[]).map(row=>`<tr>${row.map((cell,i)=> i===0?`<th scope="row">${rich(cell)}</th>`:`<td>${rich(cell)}</td>`).join('')}</tr>`).join('');
      return `<table class="j-data">${block.caption?`<caption>${rich(block.caption)}</caption>`:''}<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
    }
    if (block.type === 'quote') return `<blockquote><p>${rich(block.text||'')}</p></blockquote>`;
    return `<p>${rich(block.text||'')}</p>`;
  }).join('');
}
const blockText = block => {
  if (!block) return '';
  if (typeof block === 'string') return block;
  if (block.text) return block.text;
  if (block.caption) return block.caption;
  if (block.items) return block.items.join(' ');
  if (block.rows) return block.rows.flat().join(' ');
  return '';
};
const words = post => {
  const chunks = [...(post.lead||[]), ...(post.sections||[]).flatMap(s => [s.title, ...(s.blocks||[]), ...(s.paragraphs||[])])];
  return chunks.map(blockText).join(' ').trim().split(/\s+/).filter(Boolean).length;
};
const minutes = post => Math.max(1, Math.round(words(post) / 200) || 1);
const slugify = s => String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'item';
const postFile = post => {
  const slug = String(post.slug||'').replace(/\.html$/,'');
  return (slug.startsWith('blog-') ? slug : 'blog-' + slug) + '.html';
};
const postUrl = post => '/' + postFile(post);
const monthKey = post => String(post.published || post.asOf || '').slice(0,7);
const monthLabel = key => key ? new Date(key+'-01T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'}) : 'Undated';
const byNewest = (a,b) => String(b.published||b.asOf||'').localeCompare(String(a.published||a.asOf||'')) || String(a.headline||'').localeCompare(String(b.headline||''));
let published = [];
let featured = null;
let article = '';
function usePosts(list){
  posts = list;
  published = posts.filter(p => p.status === 'published' && /^\d{4}-\d{2}-\d{2}$/.test(p.published||'') && p.published <= new Date().toISOString().slice(0,10)).slice().sort(byNewest);
  featured = published.find(p => p.slug === journal.featured) || published[0];
  assert(featured, 'Journal needs a published featured post');
  article = postUrl(featured);
}
usePosts(posts);
const icon = name => {
  const paths = {
    book:'M12 7 3 3v14l9 4 9-4V3l-9 4v14 M6 8l3 1.5M6 12l3 1.5M15 9.5 18 8m-3 5.5 3-1.5',
    pulse:'M1 12h5l3-8 5 16 4-11 2 3h3', arrow:'M3 12h17m-7-7 7 7-7 7',
    out:'M5 19 19 5M6 5h13v13', news:'M5 4h16v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8h3v9M10 8h7m-7 4h7m-7 4h4',
    signal:'M9 9a4 4 0 0 0 0 6m6 0a4 4 0 0 0 0-6M6 6a8 8 0 0 0 0 12m12 0a8 8 0 0 0 0-12M3 3a12 12 0 0 0 0 18m18 0a12 12 0 0 0 0-18M12 11v2',
    cube:'M12 2 2 7v10l10 5 10-5V7L12 2Zm0 20V12L2 7m10 5 10-5M7 4.5l10 5v5',
    rack:'M4 2h16v20H4zM4 9h16M4 16h16M8 5h1m-1 7h1m-1 7h1',
    bolt:'M14 2 4 14h7l-1 8 10-13h-7z', clock:'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6', search:'M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10 2-4.3-4.3',
    share:'M4 12v7h16v-7M12 16V4m0 0 4 4m-4-4-4 4', copy:'M8 8h11v11H8zM5 16H4V4h12v1',
    rss:'M5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16'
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
    assert.equal(links(before),s);
    return s;
  }
  let out = s;
  if (!out.includes(nav)) {
    out = once(out, /<a href="\/news\.html"[^>]*><span>News<\/span><i[^>]*>↗<\/i><\/a>/, x=>x+nav);
  }
  if (!out.includes(foot)) {
    out = once(out, /<li><a href="news\.html">News<\/a><\/li>/, x=>x+foot);
  }
  const board=out.indexOf('id="odc-bay-05"'), footer=out.indexOf('class="odc-f-directory"');
  const group=out.indexOf('<div class="odc-bank"><strong>Community &amp; Work</strong>',board);
  const news=out.indexOf('<h2 class="tc-h">AI &amp; Pipeline</h2>',footer);
  if (!s.includes(nav)) {
    assert(board>=0 && group>board && out.indexOf(nav)>group &&
      out.indexOf(nav)<out.indexOf('</div>',group) && out.indexOf(nav)<out.indexOf('<main'));
  }
  if (!s.includes(foot)) {
    assert(footer>=0 && news>footer && out.indexOf(foot)>news &&
      out.indexOf(foot)<out.indexOf('</ul>',news) && out.indexOf(foot)<out.indexOf('</nav>',footer));
  }
  return out;
}
const unlink = s => s.replace(nav,'').replace(foot,'');
function image(s,high=false) {
  const [src,,alt,width,height]=s;
  return `<img src="${src}" alt="${esc(alt)}" width="${width}" height="${height}" ${high?'fetchpriority="high" loading="eager"':'loading="lazy"'}>`;
}
function pageHead(kind, post, listing){
  const isStory = kind==='story';
  const path = isStory ? postUrl(post) : (listing ? listing.path : blog);
  const canonical = origin+path;
  const title = isStory?(post.seoTitle || post.headline+' | ODC Matrix'):(listing?listing.title:journal.seoTitle);
  const description = isStory?(post.excerpt || post.deck || post.headline):(listing?listing.description:journal.description);
  const imageUrl = origin+(isStory?slidesOf(post)[0][0]:slidesOf(featured)[0][0]);
  const crumbs=[['ODC Matrix','/'],['Blog',blog]];
  if(listing && listing.path !== blog) crumbs.push([listing.crumb, listing.path]);
  if(isStory) crumbs.push([post.headline, postUrl(post)]);
  const trail={'@type':'BreadcrumbList','@id':canonical+'#trail',itemListElement:crumbs.map(([name,href],i)=>({'@type':'ListItem',position:i+1,name,item:origin+href}))};
  const storyNode = p => ({'@type':['Article','BlogPosting'],'@id':origin+postUrl(p)+'#story',url:origin+postUrl(p),
    headline:p.headline+' — '+(p.subtitle||''),articleSection:p.category,description:p.deck,image:origin+slidesOf(p)[0][0],
    author:{'@type':'Organization',name:p.byline},creditText:p.byline+' · AI-assisted editorial',wordCount:words(p),timeRequired:'PT'+minutes(p)+'M',
    keywords:(p.tags||[]).join(', '),citation:(p.sources||[]).map(s=>s.url),
    ...(p.published?{datePublished:p.published,dateModified:p.updated||p.published}:{})});
  const collection={'@type':['CollectionPage','Blog'],'@id':origin+blog+'#journal',url:origin+blog,name:journal.name,
    description,image:imageUrl,isPartOf:{'@type':'WebSite',name:'ODC Matrix',url:origin+'/'},
    blogPost:published.map(p=>({'@type':['Article','BlogPosting'],'@id':origin+postUrl(p)+'#story',headline:p.headline,url:origin+postUrl(p),datePublished:p.published}))};
  const schema={'@context':'https://schema.org','@graph':isStory?[{...storyNode(post),isPartOf:{'@id':collection['@id']}},trail]:[collection,trail]};
  const meta=`<title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:type" content="${isStory?'article':'website'}">
  <meta property="og:site_name" content="ODC Matrix">
  <meta property="og:image" content="${imageUrl}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" type="application/rss+xml" title="${esc(journal.name)}" href="${origin+journal.rssPath}">
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`;
  const trailHtml = `<nav class="j-crumb" aria-label="Breadcrumb">${crumbs.map(([t,k],i)=>i===crumbs.length-1?`<span aria-current="page">${esc(t)}</span>`:link(k,t)).join('<i aria-hidden="true">/</i>')}</nav>`;
  return {meta,trailHtml};
}
function mast(isStory,trail, listing){
  const heading = listing && listing.path !== blog;
  return `<header class="j-head">
    <div class="j-meta">${trail}<div class="j-meta-links"><a href="${esc(journal.rssPath)}">${icon('rss')} RSS ${icon('out')}</a><a href="/news.html">${icon('news')} News feed ${icon('out')}</a></div></div>
    <div class="j-mast">${isStory||heading?'<a href="/blog.html">':'<h1>'}<span>ODC Matrix</span> Journal${isStory||heading?'</a>':'</h1>'}
      <div class="j-issue"><span>Issue ${esc(journal.issue)}</span> ${esc(journal.issueDate)}</div></div>
    ${isStory||heading?'':`<p class="j-standfirst">${esc(journal.description)}</p>`}
  </header>`;
}
function cardData(item){
  const tags = (item.tags||[]).join(' ');
  const search = [item.headline||item.title, item.subtitle, item.deck, item.category, item.kicker, tags, item.series].filter(Boolean).join(' ');
  return `data-kind="${esc(item.kind||'guide')}" data-category="${esc(item.category||'')}" data-series="${esc(item.series||'')}" data-tags="${esc(tags)}" data-search="${esc(search.toLowerCase())}"`;
}
function feature(){
  const post = featured;
  const slides = slidesOf(post);
  return `<article class="j-lead" aria-labelledby="j-feature">
    <figure><div class="j-art">${image(slides[0],true)}</div>
      <figcaption><span>Illustrative imagery · <span id="j-caption">${esc(slides[0][1])}</span></span>
        <div class="j-slides" role="group" aria-label="Choose cover image" hidden>${slides.map((s,i)=>`<button aria-label="${esc(s[1])}" aria-pressed="${!i}" type="button">${image(s)}</button>`).join('')}</div>
      </figcaption>
    </figure>
    <div class="j-over"><div class="j-type"><span>${esc(post.category)}</span> ${icon('clock')} ${minutes(post)} min read</div>
      <h2 id="j-feature"><a href="${postUrl(post)}">${esc(post.headline)}</a></h2><p>${esc(post.subtitle)}</p>
      <a class="j-go" href="${postUrl(post)}">Read the story ${icon('arrow')}</a>
    </div></article>`;
}
function storyCard(post){
  const s = slidesOf(post)[0];
  return `<article class="j-card" ${cardData({...post, kind: post.kind || 'analysis'})}>
      <a href="${postUrl(post)}">${image(s)}<span class="j-kicker">${esc(post.category)}</span>
      <strong>${esc(post.headline)}</strong><p>${esc(post.excerpt || post.deck || '')}</p>
      <span class="j-card-meta">${minutes(post)} min read${post.published?' · '+date(post.published):''}</span></a></article>`;
}
function months(){
  const counts = new Map();
  for (const post of published) {
    const key = monthKey(post);
    if (key) counts.set(key, (counts.get(key)||0)+1);
  }
  return [...counts.entries()].sort((a,b)=>b[0].localeCompare(a[0]));
}
function archiveNav(){
  const items = months();
  if (!items.length) return '';
  return `<nav class="j-months" aria-label="Month archive"><a href="/blog-archive.html">All months</a>${items.map(([key,n])=>`<a href="/blog-${esc(key)}.html">${esc(monthLabel(key))} <span>${n}</span></a>`).join('')}</nav>`;
}
function latestRail(){
  const latest = published.filter(p => p.slug !== featured.slug).slice(0, latestCount);
  if (!latest.length) return '';
  return `<section class="j-latest" aria-labelledby="j-latest-title"><div class="j-tools-head"><h2 id="j-latest-title">Latest</h2><a class="j-text" href="/blog-archive.html">Month archive ${icon('arrow')}</a></div>
    <ol>${latest.map(post=>`<li><a href="${postUrl(post)}"><span class="j-kicker">${esc(post.category)}</span><strong>${esc(post.headline)}</strong><span class="j-card-meta">${post.published?date(post.published):''}</span></a></li>`).join('')}</ol></section>`;
}
function hubCards(){
  return published.slice(0, pageSize).map(storyCard).join('');
}
function guides(){
  return `<section class="j-guides" aria-labelledby="j-guides-title"><h2 id="j-guides-title">Field guides</h2><div class="j-cards">${journal.library.map(item => `<article class="j-card" ${cardData({...item, kind:'guide'})}>
      <a href="${esc(item.href)}">${image(item.image)}<span class="j-kicker">${esc(item.kicker)}</span>
      <strong>${esc(item.title)}</strong><p>${esc(item.deck)}</p>
      <span class="j-card-meta">${esc(item.category)}</span></a></article>`).join('')}</div></section>`;
}
function filters(){
  const cats = ['All', ...new Set(published.map(p=>p.category).filter(Boolean))];
  const tags = grouped(published.flatMap(p=>p.tags||[])).slice(0, 16);
  return `<section class="j-tools" aria-labelledby="j-library-title" data-index="${esc(journal.indexPath||'/journal-index.json')}" data-page-size="${pageSize}">
    <div class="j-tools-head"><h2 id="j-library-title">From the Journal</h2>
      <p id="j-count" class="j-label" aria-live="polite">${published.length} ${published.length===1?'story':'stories'}</p></div>
    ${archiveNav()}
    <div class="j-toolbar">
      <label class="j-search">${icon('search')}<span class="j-sr">Search the Journal</span>
        <input id="j-search" type="search" placeholder="Search stories, series and tags" autocomplete="off"></label>
      <div class="j-filters" role="group" aria-label="Filter by category">${cats.map((c,i)=>`<button type="button" data-filter="${esc(c)}" aria-pressed="${i===0}">${esc(c)}</button>`).join('')}</div>
      <div class="j-filters j-series-filters" role="group" aria-label="Filter by series"><button type="button" data-series="" aria-pressed="true">All series</button>${journal.series.map(s=>`<button type="button" data-series="${esc(s.id)}" aria-pressed="false">${esc(s.title)}</button>`).join('')}</div>
      ${tags.length?`<div class="j-tag-row">${tags.map(t=>`<a href="/blog-tag-${esc(slugify(t))}.html">${esc(t)}</a>`).join('')}</div>`:''}
    </div>
    <div class="j-cards" id="j-cards">${hubCards()}</div>
    <p class="j-empty" id="j-empty" hidden>No Journal entries match that search.</p>
    <button class="j-more" id="j-more" type="button"${published.length<=pageSize?' hidden':''}>Load more stories</button>
    <noscript><ol class="j-all-links">${published.map(p=>`<li><a href="${postUrl(p)}">${esc(p.headline)}</a></li>`).join('')}</ol></noscript>
  </section>`;
}
function series(){
  return `<section class="j-series" aria-labelledby="j-series-title"><h2 id="j-series-title">Series</h2>
    <div>${journal.series.map(s=>{
      const n = published.filter(p=>p.series===s.id).length;
      return `<article class="j-series-card" data-status="${esc(s.status)}"><p class="j-kicker">${esc(s.status==='upcoming'?'Upcoming':'Open series')}</p>
        <h3>${esc(s.title)}</h3><p>${esc(s.dek)}</p>
        <p class="j-label">${n} published ${n===1?'piece':'pieces'}</p></article>`;
    }).join('')}</div></section>`;
}
function pulse(){
  const {total,named,countries,updated,us_states,ai,ai_power_mw,ai_power_mw_planned}=summary;
  const us=countries.find(([code])=>code==='US')[1], tx=us_states.find(([code])=>code==='TX')[1];
  assert.equal(countries.reduce((n,c)=>n+c[1],0),total);
  const stats=[
    ['Named', named, total, `of ${format(total)} mapped sites have a recorded name`],
    ['US', us, total, `of ${format(total)} mapped sites are in the United States`],
    ['Texas', tx, us, `of ${format(us)} U.S. mapped sites are in Texas`]
  ];
  const ticks=Array.from({length:48},(_,i)=>`<path transform="rotate(${7.5*i} 60 60)" d="M60 3v${i%4?3:6}"/>`).join('');
  return `<section class="j-widget j-pulse"><h2>${icon('pulse')} Infrastructure Pulse</h2>
    <div class="j-label">Catalog snapshot · ${date(updated)}</div>
    <div class="j-stats"><div><strong>${format(total)}</strong>Mapped sites</div><div><strong>${countries.length}</strong>Countries</div></div>
    <div class="j-stats j-stats-ai"><div><strong>${format(ai)}</strong>AI campuses</div><div><strong>${format(ai_power_mw)}</strong>MW at AI campuses today</div></div>
    <p class="j-label">${format(ai_power_mw_planned)} MW when those AI campuses are finished</p>
    <div class="j-meter">
      <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true"><g stroke="currentColor" stroke-width="1.4">${ticks}</g>
       <g transform="rotate(-90 60 60)" fill="none" stroke-width="7"><circle cx="60" cy="60" r="44" stroke="var(--jr)"/>
       <circle id="j-arc" cx="60" cy="60" r="44" pathLength="100" stroke="var(--ja)" stroke-dasharray="${100*named/total} 100"/></g>
       <text x="60" y="65" text-anchor="middle" fill="currentColor">${(100*named/total).toFixed(1)}%</text></svg>
      <div><p id="j-ratio" aria-live="polite"><b>${format(named)}</b> ${stats[0][3]}</p>
      <div class="j-choices" role="group" aria-label="Catalog breakdown" hidden>${stats.map(([label,n,d,t],i)=>`<button type="button" data-count="${n}" data-total="${d}" data-label="${esc(t)}" aria-pressed="${i===0}">${label}</button>`).join('')}</div></div>
    </div>
    <a class="j-text" href="/directory.html">Explore the directory ${icon('arrow')}</a>
  </section>`;
}
function signalItems(items){
  return items.map(item => {
    const href = item.url;
    const source = item.source || '';
    return `<li><a href="${esc(href)}" rel="noopener noreferrer"><span class="j-signal-meta"><span>${esc(source)} ${icon('out')}</span><time datetime="${esc(item.date||'')}">${item.date?date(item.date):''}</time></span><strong>${esc(item.title)}</strong>${item.kind?`<span class="j-kind">${esc(item.kind)}</span>`:''}</a></li>`;
  }).join('');
}
function signal(){
  const items = feed.items.slice(0, journal.signalCount);
  return `<section class="j-widget j-news" data-news-feed="${esc(journal.newsFeed)}" data-signal-count="${journal.signalCount}"><h2>${icon('signal')} Industry Signal</h2>
    <p class="j-label" id="j-signal-stamp">News snapshot · ${date(feed.updated.slice(0,10))}</p>
    <ul id="j-signal-list">${signalItems(items)}</ul>
    <a class="j-text" href="/news.html">View all news ${icon('arrow')}</a></section>`;
}
function bench(){
  const links=[['cube','Campus Builder','Model site power and cooling','/tools/campus-builder'],['rack','Rack &amp; Pod Lab','Change the load per rack','/tools/rack-lab'],['file','Engineering Brief','Check your assumptions','/engineering.html']];
  return `<section class="j-widget j-bench"><h2>${icon('cube')} Engineering Bench</h2>
    ${links.map(([i,t,d,u])=>`<a href="${u}">${icon(i)}<span><b>${t}</b>${d}</span>${icon('arrow')}</a>`).join('')}</section>`;
}
function calculator(){
  const c = journal.calculator;
  const mw = c.capacityMw / 2;
  const mwh = mw * c.hoursPerDay;
  return `<section class="j-model" data-capacity="${c.capacityMw}" data-hours-day="${c.hoursPerDay}" data-hours-year="${c.hoursPerYear}">
    <div class="j-kicker">${icon('bolt')} Power &amp; energy</div>
    <h2>What does ${format(c.capacityMw)} MW look like over time?</h2>
    <p>At full load for ${c.hoursPerDay} hours, ${format(c.capacityMw)} MW of computing equipment would use ${format(c.capacityMw * c.hoursPerDay)} MWh. This example covers IT load only and leaves out cooling and other building loads.</p>
    <p class="j-label">${esc(c.capacityNote)}</p>
    <div class="j-dial" hidden>
      <label for="j-load">Average IT load <b id="j-percent">50%</b></label>
      <input type="range" id="j-load" min="0" max="100" step="1" value="50" aria-valuetext="50 percent">
      <div class="j-scale"><span>0%</span><span>100%</span></div>
      <div class="j-period" role="group" aria-label="Time span">
        <button type="button" data-hours="${c.hoursPerDay}" aria-pressed="true">${c.hoursPerDay} hours</button>
        <button type="button" data-hours="${c.hoursPerYear}" aria-pressed="false">${format(c.hoursPerYear)} hours</button>
      </div>
      <output for="j-load">${format(mw)} MW × ${c.hoursPerDay} hours = <b>${format(mwh)} MWh</b></output>
    </div>
    <p class="j-label">${esc(c.yearNote)}</p>
    <a class="j-text" href="${article}#energy">How to read the numbers ${icon('arrow')}</a></section>`;
}
function rssCallout(){
  return `<section class="j-widget j-rss"><h2>${icon('rss')} Follow the Journal</h2>
    <p>Published stories are listed in the Journal RSS feed. The live news page remains the daily headline source.</p>
    <a class="j-text" href="${esc(journal.rssPath)}">Open the RSS feed ${icon('arrow')}</a></section>`;
}
function related(post){
  const items = [];
  for (const id of post.related || []) {
    const lib = journal.library.find(x => x.id === id);
    const other = published.find(x => x.slug === id);
    if (lib) items.push({href:lib.href, title:lib.title, kicker:lib.category, deck:lib.deck});
    else if (other) items.push({href:postUrl(other), title:other.headline, kicker:other.category, deck:other.excerpt});
  }
  if (!items.length) return '';
  return `<section class="j-related" id="related"><h2>Related reading</h2><div>${items.map(x=>`<a href="${esc(x.href)}"><span class="j-kicker">${esc(x.kicker)}</span><strong>${esc(x.title)}</strong><p>${esc(x.deck)}</p></a>`).join('')}</div></section>`;
}
function share(post){
  const url = origin + postUrl(post);
  const text = post.headline + ' — ' + post.subtitle;
  return `<div class="j-share" data-share-url="${esc(url)}" data-share-title="${esc(text)}">
    <p class="j-kicker">${icon('share')} Share</p>
    <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&amp;text=${encodeURIComponent(text)}" rel="noopener noreferrer">X</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" rel="noopener noreferrer">LinkedIn</a>
    <a href="mailto:?subject=${encodeURIComponent(text)}&amp;body=${encodeURIComponent(url)}">Email</a>
    <button type="button" class="j-copy">${icon('copy')} Copy link</button>
    <span class="j-copy-status" role="status" aria-live="polite"></span>
  </div>`;
}
function story(post){
  const citation = n => {
    const src = (post.sources||[])[n];
    return src ? link(src.url, src.short || src.label, 'j-source') : '';
  };
  const sections=(post.sections||[]).map(section=>{
    const table=post.rows && post.rows.length && post.table && post.table.section===section.id?`<table><caption>${esc(post.table.caption)}</caption><thead><tr><th>Measure</th><th>Value</th><th>What it tells us</th></tr></thead><tbody>${post.rows.map(([v,t,d])=>`<tr><th scope="row">${esc(t)}</th><td>${esc(v)}</td><td>${esc(d)}</td></tr>`).join('')}</tbody></table>`:'';
    const body = section.blocks ? renderBlocks(section.blocks) : (section.paragraphs||[]).map((p,j)=>`<p>${esc(p)}${j===(section.paragraphs||[]).length-1?' '+(section.cite||[]).map(citation).join(' '):''}</p>`).join('');
    return `<section id="${esc(section.id)}"><h2>${esc(section.title)}</h2>${table}${body}</section>`;
  });
  const tags = (post.tags||[]).map(t=>`<li><a href="/blog-tag-${esc(slugify(t))}.html">${esc(t)}</a></li>`).join('');
  return `<div class="j-grid j-detail"><article>
    <header><div class="j-kicker">${esc(post.category)} <span>·</span> ${minutes(post)} min read</div>
      <h1>${esc(post.headline)} <span>${esc(post.subtitle)}</span></h1>
      <p>${esc(post.deck)}</p>
      <div class="j-by"><span>${esc(post.byline)} · AI-assisted editorial${post.published ? '' : ' · Draft'}</span> ${post.asOf?'<span>As of '+date(post.asOf)+'</span>':''}${post.published ? ' <time datetime="'+esc(post.published)+'">Published '+date(post.published)+'</time>' : ''}</div>
      ${tags?`<ul class="j-tags">${tags}</ul>`:''}
      ${share(post)}
    </header>
    <figure>${image(slidesOf(post)[0],true)}<figcaption>${rich(post.caption || slidesOf(post)[0][2] || 'Illustrative image from the ODC Matrix film library.')}</figcaption></figure>
    <div class="j-body">${post.lead?renderBlocks(post.lead):''}${sections.join('')}
    <section id="sources"><h2>Sources and citations</h2><ol>${(post.sources||[]).map(x=>`<li>${link(x.url,x.label)}</li>`).join('')}</ol></section>
    ${related(post)}
    <a class="j-text" href="/blog.html">Back to the Journal ${icon('arrow')}</a></div>
    </article>
    <aside><nav class="j-widget j-contents" aria-label="In this article"><h2>${icon('book')} In this story</h2>
      ${[...(post.sections||[]),{id:'sources',title:'Sources and citations'}, ...(post.related&&post.related.length?[{id:'related',title:'Related reading'}]:[])].map((x,i)=>`<a href="#${x.id}"><span>${String(i+1).padStart(2,'0')}</span>${esc(x.title)}</a>`).join('')}
    </nav>${bench()}${pulse()}${signal()}</aside></div>`;
}
function hub(){
  return `${feature()}${latestRail()}
    <div class="j-grid"><div class="j-column">${filters()}${series()}${guides()}${calculator()}</div>
    <aside>${pulse()}${signal()}${rssCallout()}${bench()}</aside></div>`;
}
function listingBody(listing){
  const rows = listing.posts.map(post=>`<li><a href="${postUrl(post)}"><span class="j-kicker">${esc(post.category||'')}</span><strong>${esc(post.headline)}</strong><span class="j-card-meta">${post.published?date(post.published):''}${post.series?' · '+esc(post.series):''}</span></a></li>`).join('');
  return `<section class="j-archive"><h1>${esc(listing.crumb)}</h1><p>${esc(listing.description)}</p>
    ${listing.path==='/blog-archive.html'?archiveNav():`<p><a class="j-text" href="/blog-archive.html">All months ${icon('arrow')}</a></p>`}
    <ol class="j-archive-list">${rows}</ol></section>`;
}
function prepareShell(shell){
  assert(shell.includes('rel="canonical" href="'+origin+'/news.html"'));
  const data=links(shell);
  const start=data.indexOf('<main id="main">'), end=data.indexOf('</main>',start);
  assert(start>0 && end>start && data.includes('odc-premium-footer'));
  const extras=['/static/css/odc-blog.css','/static/js/odc-blog.js','/static/fonts/archivo-variable.woff2'].map(p=>p+'?v='+hash(file(p)));
  const base=data.slice(0,start)
    .replace(/ *<!-- Google Tag Manager[^>]+-->[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/,'')
    .replace(/<meta (?:name="description"|property="og:[^"]+"|name="twitter:card")[^>]*>/g,'')
    .replace(/<link rel="canonical"[^>]+>/,'')
    .replace(/<link rel="alternate" type="application\/rss\+xml"[^>]*>/g,'')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,'')
    .replace(/<meta name="tc-default-image"[^>]*>/,'')
    .replace(/<a href="\/news.html" aria-current="page"/g,'<a href="/news.html"');
  assert(!base.includes('googletagmanager.com'));
  return {base, tail:data.slice(end), extras};
}
function finish(prep, kind, post, content, listing){
  const isStory = kind==='story';
  const {meta,trailHtml}=pageHead(kind, post, listing);
  let head=prep.base.replace(/<title>[^<]+<\/title>/,()=>meta);
  if (head.includes(nav)) {
    head = head.replace(nav, nav.replace('<a ', isStory?'<a aria-current="location" ':'<a aria-current="page" '));
  }
  head = head.replace('</head>',`<link rel="preload" as="font" href="${prep.extras[2]}" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${prep.extras[0]}"><script defer src="${prep.extras[1]}"></script></head>`);
  return head+'<main id="main" class="journal">'+mast(isStory,trailHtml, listing)+content+prep.tail;
}
function wrap(shell, kind, post){
  const prep = prepareShell(shell);
  return finish(prep, kind, post, kind==='story'?story(post):hub());
}
function render(shell, isStory){
  return wrap(shell, isStory?'story':'hub', featured);
}
function renderPost(shell, slug){
  const post = published.find(p => p.slug === slug);
  assert(post, slug);
  return wrap(shell, 'story', post);
}
function indexJson(){
  return JSON.stringify({
    pageSize,
    posts: published.map(post => {
      const slide = slidesOf(post)[0];
      return {slug:post.slug, url:postUrl(post), headline:post.headline, excerpt:post.excerpt||post.deck||'',
        category:post.category||'', tags:post.tags||[], series:post.series||'', kind:post.kind||'analysis',
        published:post.published||'', minutes:minutes(post), image:slide[0], alt:slide[2], width:slide[3], height:slide[4],
        search:[post.headline, post.subtitle, post.deck, post.excerpt, post.category, (post.tags||[]).join(' '), post.series].filter(Boolean).join(' ').toLowerCase()};
    })
  });
}
function grouped(labels) {
  const map = new Map();
  for (const label of labels.filter(Boolean)) {
    const key = slugify(label);
    if (!map.has(key)) map.set(key,label);
  }
  return [...map.values()];
}
function listings(){
  const out = [];
  out.push({file:'blog-archive.html', path:'/blog-archive.html', crumb:'Month archive', title:'Journal month archive | ODC Matrix',
    description:'Browse ODC Matrix Journal stories by month.', posts:published});
  for (const [key] of months()) {
    const postsInMonth = published.filter(p => monthKey(p)===key);
    out.push({file:`blog-${key}.html`, path:`/blog-${key}.html`, crumb:monthLabel(key), title:`${monthLabel(key)} Journal archive | ODC Matrix`,
      description:`ODC Matrix Journal stories published in ${monthLabel(key)}.`, posts:postsInMonth});
  }
  for (const category of grouped(published.map(p=>p.category))) {
    const id = slugify(category);
    out.push({file:`blog-category-${id}.html`, path:`/blog-category-${id}.html`, crumb:category, title:`${category} | ODC Matrix Journal`,
      description:`ODC Matrix Journal stories in ${category}.`, posts:published.filter(p=>slugify(p.category)===id)});
  }
  for (const tag of grouped(published.flatMap(p=>p.tags||[]))) {
    const id = slugify(tag);
    out.push({file:`blog-tag-${id}.html`, path:`/blog-tag-${id}.html`, crumb:tag, title:`${tag} | ODC Matrix Journal`,
      description:`ODC Matrix Journal stories tagged ${tag}.`, posts:published.filter(p=>(p.tags||[]).some(t=>slugify(t)===id))});
  }
  return out;
}
function rss(){
  const items = published.map(p => `  <item>
    <title>${esc(p.headline)}</title>
    <link>${origin+postUrl(p)}</link>
    <guid>${origin+postUrl(p)}</guid>
    <description>${esc(p.excerpt)}</description>
    ${p.published?`<pubDate>${new Date(p.published+'T00:00:00Z').toUTCString()}</pubDate>`:''}
  </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${esc(journal.name)}</title>
  <link>${origin+blog}</link>
  <description>${esc(journal.description)}</description>
${items}
</channel>
</rss>
`;
}
function pages(shell, homepage, options={}){
  if (options.posts) usePosts(options.posts);
  const prep = prepareShell(shell);
  const out = {
    'blog.html': finish(prep, 'hub', featured, hub()),
    'index.html': links(homepage),
    'journal.xml': rss(),
    'journal-index.json': indexJson()
  };
  const routes = ['blog.html',...published.map(postFile),...listings().map(x=>x.file)];
  assert.equal(new Set(routes).size,routes.length,'Duplicate Journal output');
  for (const post of published) out[postFile(post)] = finish(prep, 'story', post, story(post));
  for (const listing of listings()) out[listing.file] = finish(prep, 'hub', featured, listingBody(listing), listing);
  return out;
}
module.exports = {buildPages: pages, links, unlink, article, blog, render, renderPost, rss, featured, published, journal, posts, postFile, postUrl, usePosts, listings};
