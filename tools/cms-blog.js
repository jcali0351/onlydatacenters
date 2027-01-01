/* Local static preview and CMS page builder for the ODC Matrix Journal.
 * Supply a current news.html and index.html in the input directory and an empty output directory.
 * No CMS or network writes. Do not run this against production from an agent session. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const journal = require('./journal-render');
function build(source,out,{deploy=false}={}){
  assert.equal(deploy,false,'Local preview only');
  assert(!fs.existsSync(out) || !fs.readdirSync(out).length,'Use an empty preview directory');
  const shell=fs.readFileSync(path.join(source,'news.html'),'utf8');
  const homepage=fs.readFileSync(path.join(source,'index.html'),'utf8');
  const pages=journal.buildPages(shell, homepage);
  fs.mkdirSync(out,{recursive:true});
  for (const [k,v] of Object.entries(pages)) fs.writeFileSync(path.join(out,k),v,{flag:'wx'});
}
module.exports={build,links:journal.links,unlink:journal.unlink,article:journal.article,blog:journal.blog,render:journal.render};
if(require.main===module)build(process.argv[2],process.argv[3]);
