/* SITEMAP-002: validate the visible circuit fingerprint, not merely an internal ID. */
const assert=require('node:assert/strict');
const icon=require('../../static/js/odc-sitemap-icons.js');
const maps={
  pages:'/sitemap-pages.xml',intelligence:'/sitemap-intelligence.xml',companies:'/sitemap-companies.xml',
  places:'/sitemap-places.xml',sites:'/sitemap-sites.xml'
};
const check=(rows,source)=>{
  const signatures=new Set(),art=new Set(),family=new Set(),counts={};
  for(const {path,key} of rows){
    const d=icon.describe(path,key),same=icon.describe(path,key),svg=icon.svg(d);
    assert.deepEqual(d,same,'deterministic '+path);
    assert.equal(d.signature.length,16);
    assert(d.tone && d.family && d.variant>=0 && d.variant<4,'meaningful metadata '+path);
    if(key==='pages'||key==='intelligence')assert(d.exact,'unmapped route '+path);
    if(key==='sites')assert.equal(d.family,'facility');
    if(key==='places')assert.equal(d.family,'place');
    if(key==='companies')assert.equal(d.family,'company');
    assert(!signatures.has(d.signature),'duplicate fingerprint '+path);signatures.add(d.signature);
    assert(!art.has(svg),'duplicate full visual '+path);art.add(svg);
    assert(svg.includes('class="i-main"')&&!/NaN|undefined|<script|<foreignObject|javascript:|\son\w+=|\bid=/i.test(svg),'safe bounded SVG '+path);
    const bars=[...svg.matchAll(/<rect class="i-id[^"]*" x="[^"]+" y="[^"]+" width="3.5" height="(\d+)"/g)].map(m=>(Number(m[1])-3).toString(16)).join('');
    assert.equal(bars,d.signature,'encoded visible geometry '+path);
    family.add(d.family);counts[key]=(counts[key]||0)+1;
  }
  assert(family.size>=43,'semantic diversity');
  // Each branch and every mapped route (incl. core links not in XML) must render.
  for(const path of Object.keys(icon.SPEC))assert(icon.svg(icon.describe(path,icon.keyFor(path))).includes('i-main'));
  for(const key of Object.keys(maps))assert(icon.svg(icon.describe('/branch/'+key,'branch')).includes('i-main'));
  assert(icon.svg(icon.describe('/branch/index','branch')).includes('i-main'));
  assert.equal(icon.describe('/companies.html','companies').signature,icon.describe('/companies.html','pages').signature,'same URL shared by core and inventory');
  const meanings={'/ai-hub.html':'neural','/careers.html':'career','/studio/rack.html':'rack','/forum':'forum','/live/grid':'grid','/tools/latency':'latency','/tech/stack':'stack','/power/nuclear-btm':'reactor','/sitemap.html':'sitemap','/learn-cooling.html':'thermal','/map.html':'map','/developers/mcp':'api'};
  for(const [p,f] of Object.entries(meanings)) assert.equal(icon.describe(p,icon.keyFor(p)).family,f);
  console.log('SITEMAP-002 PASS '+source+': '+rows.length+' distinct visible geometry signatures; '+family.size+' semantic families; '+JSON.stringify(counts));
};
async function main(){
  if(process.argv.includes('--stdin')){
    const chunks=[];for await(const c of process.stdin)chunks.push(c);
    check(JSON.parse(Buffer.concat(chunks).toString('utf8')),'actual XML inventory');return;
  }
  if(process.argv.includes('--live')){
    const sets=await Promise.all(Object.entries(maps).map(async([key,url])=>{
      const r=await fetch('https://odcmatrix.com'+url,{signal:AbortSignal.timeout(15000)});
      assert(r.ok,url+' '+r.status);const body=await r.text();
      return [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>({key,path:new URL(m[1]).pathname}));
    }));check(sets.flat(),'actual XML inventory');return;
  }
  const rows=Object.keys(icon.SPEC).map(path=>({path,key:icon.keyFor(path)}));
  for(const [key,num] of [['companies',226],['places',466],['sites',3630]])for(let i=0;i<num;i++)rows.push({key,path:'/'+key+'/fixture-'+i});
  check(rows,'offline scale fixture');
}
main().catch(e=>{console.error(e);process.exitCode=1});
