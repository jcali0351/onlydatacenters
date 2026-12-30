/* Run offline from cms/midnight/films. The published site receives only the finished movies. */
const {chromium}=require('playwright-core'), fs=require('node:fs'), {spawn}=require('node:child_process'), {once}=require('node:events');
(async()=>{
 const [, ,mode,...films]=process.argv;
 const full=mode==='film';
 if(!['film','proof'].includes(mode)||!films.length)throw Error('render.cjs proof|film film-name …');
 const browser=await chromium.launch({channel:'msedge',args:['--disable-background-networking','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
 const p=await browser.newPage();
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800));else if(m.type()==='log')console.log(m.text().slice(0,110))});
 await p.route('**/*',r=>{
   const f=new URL(r.request().url()).pathname;
   if(f==='/')return r.fulfill({contentType:'text/html',body:'<script type="module" src="/film.js"></script>'});
   if(f==='/three.js')return r.fulfill({path:'../../../vendor/three.module.min.js',contentType:'text/javascript'});
   if(f==='/film.js')return r.fulfill({body:['../cinema.js','shots.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n'),contentType:'text/javascript'});
   return r.abort();
 });
 await p.goto('https://film.test/');
 if(errors.length)throw Error(errors.join(' '));
 if(films.includes('atlas')){
    const {cols,rows}=JSON.parse(fs.readFileSync('../../../data/site/points.json','utf8'));
    const points=rows.map(r=>[r[cols.indexOf('lat')],r[cols.indexOf('lon')]]).filter(p=>p.every(Number.isFinite));
    if(points.length<500)throw Error('Check the atlas coordinate columns');
    await p.evaluate(p=>window.sites=p,points); console.log('Atlas positions',points.length);
 }
 await p.evaluate(([w,h])=>window.prepare(w,h),full?[1600,720]:[1000,450]);
 for(const name of films){
    await p.evaluate(n=>window.startShot(n),name);
    let ff,finish;
    if(full){
     ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','medium','-threads','6','-crf','20','-g','48','-maxrate','2450k','-bufsize','3200k','-pix_fmt','yuv420p','-movflags','+faststart','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',name+'.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
     finish=once(ff,'close');
    }
    for(let i=0;i<(full?192:3);i++){
      const data=Buffer.from(await p.evaluate(t=>window.take(t),full?i/24:[.25,3,5.5][i]),'base64');
      if(errors.length)throw Error(errors.join(' '));
      if(!full)fs.writeFileSync(name+'-proof'+i+'.jpg',data);
      else if(!ff.stdin.write(data))await once(ff.stdin,'drain');
    }
    if(full){
      ff.stdin.end();
      if((await finish)[0])throw Error('Encoding failed');
      const poster=spawn('ffmpeg',['-v','error','-y','-ss','0.5','-i',name+'.mp4','-frames:v','1','-quality','86',name+'.webp'],{windowsHide:true,stdio:'inherit'});
      if((await once(poster,'close'))[0])throw Error('Poster failed');
    }
    console.log(name,mode,'complete');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,870));process.exitCode=1});
