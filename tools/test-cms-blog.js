// node tools/test-cms-blog.js path/to/current/shell-snapshots
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {build,links,unlink,article,blog,render} = require('./cms-blog');
const [post] = require('../data/editorial/posts.json');
const {total,updated,countries} = require('../data/site/summary.json');
const snapshot = name => fs.readFileSync(path.join(process.argv[2],name+'.html'),'utf8');
const home = snapshot('index'), news = snapshot('news');
const origin = 'https://odcmatrix.com';
let checks = 0;
function check(name, action) {
  action();
  console.log('PASS',name);
  checks++;
}
for (const [key,html] of [['Home',home],['News',news]]) {
  check(key+' native menu and footer are additive and reversible',()=>{
    const result=links(html);
    assert.equal(links(result),result);
    assert.equal(unlink(result),html);
    assert.equal(result.match(/href="\/blog\.html"/g).length,2);
    assert.equal(result.match(/href="\/news\.html"/g).length,html.match(/href="\/news\.html"/g).length);
  });
  check(key+' ambiguous or missing landmarks stop the build',()=>{
    for(const marker of ['id="odc-bay-05"','class="odc-f-directory"','Community &amp; Work','href="news.html">News']) {
      assert.throws(()=>links(html.replaceAll(marker,'missing')));
    }
    assert.throws(()=>links(links(html)+'<a href="/blog.html">Blog</a>'));
    assert.throws(()=>links(html+'<a href="/blog.html">Blog</a>'));
  });
}
check('preview never deploys or overwrites input',()=>{
  assert.throws(()=>build(process.argv[2],process.argv[2],{deploy:true}),/Local preview only/);
  assert.throws(()=>build(process.argv[2],process.argv[2]),/empty preview/);
  assert.throws(()=>render(home,false));
});
const index=render(news,false), story=render(news,true);
const includes=(s,value)=>assert(s.includes(value),value);
for(const [url,html] of [[blog,index],[article,story]]) {
  const count=re=>(html.match(re)||[]).length;
  check(url+' unique metadata and one primary heading',()=>{
    for(const re of [/<title>/g,/<h1\b/g,/<main\b/g,/<link rel="canonical"/g,/<meta name="description"/g,/<meta property="og:url"/g,/type="application\/ld\+json"/g]) assert.equal(count(re),1,re.source);
    includes(html,'rel="canonical" href="'+origin+url+'"');
    includes(html,'property="og:url" content="'+origin+url+'"');
    assert(!/googletagmanager\.com|name="robots" content="noindex/i.test(html));
  });
  check(url+' native navigation, active link and unchanged footer',()=>{
    includes(html,links(news).slice(links(news).indexOf('</main>')));
    assert.equal(count(/aria-current="(?:page|location)" href="\/blog.html"/g),1);
    assert.equal(count(/href="\/news.html" aria-current/g),0);
    assert.equal(count(/class="j-crumb"/g),1);
  });
  check(url+' unique identifiers and anchors',()=>{
    const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);
    assert.equal(new Set(ids).size,ids.length);
    for(const m of html.matchAll(/href="#([^"]+)"/g)) assert(m[1]==='top'||ids.includes(m[1]),m[1]); // #top targets the document itself.
  });
  check(url+' structured trail, page type and publishing state',()=>{
    const [page,trail]=JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    assert.deepEqual(page['@type'],url===blog?['CollectionPage','Blog']:'BlogPosting');
    assert.equal(page.url,origin+url);
    assert.equal(trail['@type'],'BreadcrumbList');
    assert.equal(trail.itemListElement.at(-1).item,page.url);
    if(url===article){
      assert.equal(page.datePublished,post.published||undefined);
      assert.deepEqual(page.citation,post.sources.map(x=>x.url));
      assert.equal(page.author.name,'Tenshi Systems');
    }else assert.equal(page.blogPost.url,origin+article);
  });
  check(url+' sourced snapshot, links and native tools without scripts',()=>{
    for (const value of [total.toLocaleString('en-US'),countries.length+'</strong>Countries','/tools/campus-builder','/tools/rack-lab','/engineering.html','/directory.html',...post.signals.map(x=>x[0])]) includes(html,value);
    assert(updated<=post.asOf);
    assert.equal(count(/class="j-meter"/g),1);
    assert.equal(count(/class="j-widget j-news"/g),1);
  });
}
check('feature, illustrations and calculator resolve to the article',()=>{
  includes(index,'href="'+article+'"');
  includes(index,'href="'+article+'#energy"');
  includes(story,'id="energy"');
  includes(index,'4,320 MWh');
  for(const [url,label,alt] of post.slides) {
    assert(url.startsWith('/static/media/') && label && alt);
    includes(index,url);
    includes(index,alt);
  }
});
check('article is original-length prose with primary citations, table and image context',()=>{
  const prose=post.sections.flatMap(x=>x.paragraphs).join(' ');
  const n=prose.trim().split(/\s+/).length;
  assert(n>=500 && n<=750,n);
  assert.equal(post.rows.length,3);
  for(const v of ['180 MW','207 MW','Unknown','1.15','485 terawatt-hours','950 terawatt-hours','September 2027','does not depict the Texas project',post.seoTitle,...post.sources.map(x=>x.url)]) includes(story,v);
  for(const {id} of post.sections) includes(story,'href="#'+id+'"');
  assert.equal(story,render(news,true));
  assert.equal(index,render(news,false));
});
console.log(checks+' checks passed');
