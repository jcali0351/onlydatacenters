const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const j=require('./journal-render'), routes=require('../data/editorial/journal-routes.json');
const snap=f=>fs.readFileSync(path.join(process.argv[2],f+'.html'),'utf8');
const out=j.buildPages(snap('news'),snap('index'));
assert.deepEqual(Object.keys(out).filter(x=>x.startsWith('blog')&&x.endsWith('.html')).sort(),routes);
for (const name of routes) assert(out[name].includes('rel="canonical" href="https://odcmatrix.com/'+name+'"'));
assert.equal(out['index.html'],snap('index'));
const p=j.published[0],other={...p,slug:'blog-test',category:'AI infrastructure',tags:['NVIDIA']};
j.usePosts([{...p,tags:['Nvidia']},other,{...p,slug:'draft',status:'draft'},{...p,slug:'future',published:'2099-01-01'}]);
for(const file of ['blog-category-ai-infrastructure.html','blog-tag-nvidia.html']){
 const matches=j.listings().filter(x=>x.file===file);
 assert.equal(matches.length,1);assert.equal(matches[0].posts.length,2);
}
console.log('Verified',routes.length,'routes and normalized grouping, draft and schedule guards');
