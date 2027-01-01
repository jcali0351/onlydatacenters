// node play.cjs            : play the real game with the selector patched in, at the printed address. Ctrl+C stops it.
// node play.cjs TEST.cjs   : serve, run that test, stop.
// The patch is applied to a temporary copy, so the repository's own files are never changed. Needs git and node only.
const http=require("http"),fs=require("fs"),os=require("os"),path=require("path"),{spawn,execFileSync}=require("child_process");
const HERE=path.join(__dirname,".."),REPO=path.join(HERE,"..",".."),TMP=fs.mkdtempSync(path.join(os.tmpdir(),"victor-services-")),lf=f=>fs.readFileSync(path.join(REPO,f),"utf8").replace(/\r\n/g,"\n");
for(const f of["cms/rampage/rampage.js","cms/midnight/studio.py"]){fs.mkdirSync(path.join(TMP,path.dirname(f)),{recursive:true});fs.writeFileSync(path.join(TMP,f),lf(f))}
execFileSync("git",["apply","--whitespace=nowarn",path.join(HERE,"integration.patch")],{cwd:TMP,env:{...process.env,GIT_CEILING_DIRECTORIES:path.dirname(TMP)},stdio:"inherit"});
const game=fs.readFileSync(path.join(TMP,"cms/rampage/rampage.js")),mod=fs.readFileSync(path.join(HERE,"victor-services.js"));fs.rmSync(TMP,{recursive:true});
if(!game.includes("mountVictorServices(d,"))throw Error("the patch was not applied");
const page=()=>lf("cms/rampage/rampage.html").replace("</body>",'<script type="module" src="review.js"></script></body>');
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",svg:"image/svg+xml",glb:"model/gltf-binary",wav:"audio/wav",json:"application/json"};
const own={"/rampage.js":()=>game,"/victor-services.js":()=>mod,"/review.html":page,"/review.js":()=>fs.readFileSync(path.join(__dirname,"review.js"))};
const where=p=>p.startsWith("/cast/")?path.join(REPO,"cms",p):p.startsWith("/vendor/")?path.join(REPO,p):path.join(REPO,"cms/rampage",p);
const s=http.createServer((q,r)=>{const p=decodeURIComponent(q.url.split("?")[0]);if(p.includes("..")){r.writeHead(400);return r.end()}const send=b=>{r.writeHead(200,{"content-type":TYPES[p.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b)};
  if(own[p])return send(own[p]());fs.readFile(where(p),(e,b)=>{if(e){r.writeHead(404);return r.end()}send(b)})});
s.listen(+process.env.PORT||0,"127.0.0.1",()=>{const url=`http://127.0.0.1:${s.address().port}/`;
  if(!process.argv[2]){console.log("desktop: "+url+"review.html\ntouch:   "+url+"review.html#touch\nno quest system yet: "+url+"review.html?quests=off");return}
  spawn(process.execPath,[path.resolve(process.argv[2]),url,...process.argv.slice(3)],{stdio:"inherit"}).on("exit",c=>{s.close();process.exit(c??1)})});
