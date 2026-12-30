// Portable lab. Build into the same directory as the launcher and Arcade Mode.
const fs = require('node:fs'), path = require('node:path');
const root=path.resolve(__dirname,'..'),src=path.join(root,'cms/engineer');
const read=f=>fs.readFileSync(path.join(src,f),'utf8');
const encode=f=>fs.readFileSync(path.join(root,f)).toString('base64');
const fonts=[400,500,600,700].map(n=>'@font-face{font-family:Inter;font-weight:'+n+';src:url(data:font/woff2;base64,'+encode('brand-fonts/inter/inter-'+n+'.woff2')+') format("woff2");font-display:swap}').join('\n');
const out=path.resolve(process.argv[2]||'ODC-Matrix-Engineer.html');
if (path.basename(out)!=='ODC-Matrix-Engineer.html') throw Error('Expected ODC-Matrix-Engineer.html');
let template=read("index.html");
if(process.argv.includes('--classroom')){
  // A student can open this copy without the much larger campaign or its launcher.
  template=template.replace(/<a href="Play-ODC-Matrix.html"[^>]*>(<img [^>]*>)<\/a>/,'$1')
    .replace(/<a [^>]*id="arcade">.*?<\/a><span class="rule"><\/span>/,'');
  if(/(?:ODC-Matrix-Campaign|Play-ODC-Matrix)\.html/.test(template))throw Error('Classroom still links to an offline game file');
}
const content=template.replace("logo.svg",()=> "data:image/svg+xml;base64,"+encode('cms/engineer/logo.svg'))
  .replace('/* STYLE */',()=>read('style.css').replace('/* FONTS */',()=>fonts))
  .replace('/* MODEL */',()=>read('model.js'))
  .replace('/* MAIN */',()=>read('main.js'))
  .replace('/* SCENE */',()=>read('scene.js').replace('../vendor/three.module.min.js',()=> 'data:text/javascript;base64,'+encode('vendor/three.module.min.js')));
fs.writeFileSync(out,content+'\n<!-- '+read('../../vendor/three-LICENSE.txt')+'\n'+read('../../brand-fonts/inter/LICENSE.txt')+' -->');
console.log('Engineer Mode',out,fs.statSync(out).size);
