const fs=require("fs"),{chromium}=require("playwright-core"),{spawn}=require("child_process"),{once}=require("events");
async function start(){
 const [,,mode='photo',view='wide',sec='0,3,8.05,11,16.1,20']=process.argv;
 const film=mode==="film",mobile=view==="tall",w=mobile?720:film?1920:1440,h=mobile?1280:film?1080:810;
 const b=await chromium.launch({channel:"msedge",args:["--disable-background-networking","--enable-webgl","--ignore-gpu-blocklist","--use-angle=d3d11"]});
 try{
 const p=await b.newPage({viewport:{width:640,height:360}});
 p.on('pageerror',e=>console.log(e.message.slice(0,430)));p.on("console",m=>console.log(m.text().slice(-460)));
 await p.route("**/*",r=>{
 const f=new URL(r.request().url()).pathname.slice(1);
 if(!f)return r.fulfill({contentType:"text/html",body:'<body><script type=module src="./cinema.js"></script></body>'});
 if(!["cinema.js","three.js"].includes(f))return r.abort();
 return r.fulfill({path:f==="cinema.js"?f:"../../vendor/three.module.min.js",contentType:"text/javascript"});
 });
 await p.goto('https://cinema.test/');await p.waitForFunction(()=>window.setup,{timeout:6000});
 await p.evaluate(([w,h,m])=>setup(w,h,m),[w,h,mobile]);
 const name="hall-"+view;
 if(!film){
  for(const s of sec.split(",")){
    const data=await p.evaluate(x=>drawFrame(x),Number(s));
    fs.writeFileSync(name+s+".jpg",Buffer.from(data,"base64"));
    console.log('frame',s)
  }
  return;
 }
 const ff=spawn("ffmpeg",["-hide_banner","-loglevel","error","-y","-r","24","-f","image2pipe","-vcodec","mjpeg","-i","pipe:0","-an","-vcodec","libx264","-preset","medium","-threads","6","-crf",mobile?"22":"21","-maxrate",mobile?"1400k":"3200k","-bufsize",mobile?"2600k":"5800k","-pix_fmt","yuv420p","-movflags","+faststart","-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709",name+".mp4"],{stdio:["pipe","ignore","inherit"],windowsHide:true});
 const finished=once(ff,'close');
 for(let j=0;j<576;j++){
   const data=Buffer.from(await p.evaluate(t=>drawFrame(t),j/24),"base64");
   if([0,192,384].includes(j))fs.writeFileSync(name+"-"+j+".jpg",data);
   if(!ff.stdin.write(data))await once(ff.stdin,"drain");
   if(j%96===0)console.log(name, j,'frames');
 }
 ff.stdin.end();console.log('exit',await finished);
 }finally{await b.close()}
}
start().catch(e=>{console.error(e.message.slice(0,345));process.exitCode=1})
