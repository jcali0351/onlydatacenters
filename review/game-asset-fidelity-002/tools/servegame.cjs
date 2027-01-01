// node servegame.cjs GAME_DIR REPO TEST.cjs [more args for the test] : serve the game as the Studio build lays it out, run one browser test against it, stop.
const http=require("http"),fs=require("fs"),path=require("path"),{spawn}=require("child_process");
const [,, GAME, REPO, TEST, ...rest]=process.argv;
const TYPES={js:"application/javascript",mjs:"application/javascript",css:"text/css",html:"text/html; charset=utf-8",jpg:"image/jpeg",png:"image/png",webp:"image/webp",hdr:"application/octet-stream",glb:"model/gltf-binary",wav:"audio/wav",mp3:"audio/mpeg",json:"application/json"};
const where=p=>p.startsWith("/cast/")?path.join(REPO,"cms",p):p.startsWith("/vendor/")?path.join(REPO,p):path.join(GAME,p);
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";if(p.includes("..")){r.writeHead(400);r.end();return}
  fs.readFile(where(p),(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":TYPES[p.split(".").pop()]||"application/octet-stream","cache-control":"no-store"});r.end(b)})});
s.listen(0,"127.0.0.1",()=>{const url=`http://127.0.0.1:${s.address().port}/`;console.log("serving",GAME,"at",url);
  const c=spawn(process.execPath,[TEST,url,path.join(__dirname,"pw-gpu"),...rest],{stdio:"inherit",env:process.env});c.on("exit",code=>{s.close();process.exit(code??1)})});
