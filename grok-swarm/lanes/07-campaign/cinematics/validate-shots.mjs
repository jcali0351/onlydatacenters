import fs from "node:fs";

const errors=[];
const ok=(c,m)=>{if(!c)errors.push(m);};
const readJSON=name=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url),"utf8"));
let data,listing;
try{
  data=readJSON("./shots.json");
  listing=readJSON("./cast-listing.json");
}catch(e){
  console.error("Could not parse cinematic JSON: "+e.message);
  process.exit(1);
}
const {MISSIONS}=await import("../missions.js");
const {BARKS}=await import("../extras/barks.js");
const md=fs.readFileSync(new URL("./act1-intro-storyboard.md",import.meta.url),"utf8");
const cast=new Set(listing.files||[]);
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const near=(a,b)=>Math.abs(a-b)<1e-6;

function resolve(id){
  if(typeof id!=="string")return null;
  const bark=id.match(/^bark:([a-z]+):([A-Za-z]+):(0|[1-9]\d*)$/);
  if(bark){
    const x=BARKS[bark[1]]?.[bark[2]]?.[Number(bark[3])];
    return typeof x==="string"?{speaker:bark[1],line:x}:x||null;
  }
  const p=id.match(/^(a[1-5]m\d+):(?:(beat-(?:intro|midpoint|outro|onFail)|engineer|security):)?(0|[1-9]\d*)$/);
  if(!p)return null;
  const m=MISSIONS.find(x=>x.id===p[1]&&x.act===1);
  if(!m)return null;
  const i=Number(p[3]);
  if(!p[2])return m.dialogue[i]||null;
  if(p[2].startsWith("beat-"))return m.beats.find(b=>b.at===p[2].slice(5))?.lines[i]||null;
  return m.branch[p[2]]?.dialogue[i]||null;
}

ok(listing.repository==="jcali0351/onlydatacenters","listing repository mismatch");
ok(listing.commit==="975581a0bbe0a194697ea94824be14c974aa3249","listing is not from 975581a");
ok(cast.size>0&&[...cast].every(f=>f.startsWith("cms/cast/")),"invalid cast listing");
ok(data.baseCommit==="975581a","storyboard base commit mismatch");
for(const k of ["title","logline","moodLine","aspectRatio"])ok(nonempty(data[k]),"missing "+k);
ok(Array.isArray(data.palette)&&data.palette.length>0&&data.palette.every(p=>nonempty(p.name)&&/^#[0-9A-Fa-f]{6}$/.test(p.hex)),"invalid palette");
for(const p of data.palette||[])ok(md.includes(p.hex),"palette missing from markdown: "+p.hex);

const seqs=Array.isArray(data.sequences)?data.sequences:[];
ok(seqs.length===1,"expected exactly one sequence");
const s=seqs[0]||{};
ok(s.id==="act1-intro"&&s.act===1&&s.kind==="intro","sequence must be the Act 1 intro");
const shots=Array.isArray(s.shots)?s.shots:[];
ok(shots.length>=6&&shots.length<=8,"expected 6-8 shots");
ok(data.totalRuntimeSec>=25&&data.totalRuntimeSec<=40,"total runtime must be 25-40 seconds");

let cursor=0,sum=0;
const ids=new Set(),used=new Set();
for(const [i,sh] of shots.entries()){
  const id=sh.id||("shot "+(i+1));
  ok(!ids.has(id),"duplicate shot id "+id);ids.add(id);
  for(const k of ["id","framing","subject","action","lighting","sound","transition"])ok(nonempty(sh[k]),id+" missing "+k);
  if(typeof sh.action==="string")ok(!/[\r\n]/.test(sh.action),id+" action must be one line");
  for(const k of ["move","start","end","easing"])ok(sh.camera&&nonempty(sh.camera[k]),id+" missing camera "+k);
  for(const k of ["startSec","endSec","durationSec"])ok(typeof sh[k]==="number"&&Number.isFinite(sh[k]),id+" invalid "+k);
  ok(near(sh.startSec,cursor),id+" starts at "+sh.startSec+", expected "+cursor);
  ok(sh.durationSec>0&&near(sh.endSec-sh.startSec,sh.durationSec),id+" duration mismatch");
  cursor=sh.endSec;sum+=sh.durationSec;
  ok(md.includes(sh.action),id+" action missing from markdown");

  ok(Array.isArray(sh.lines),id+" lines must be an array");
  for(const l of sh.lines||[]){
    if(l&&typeof l==="object"&&l.flag==="NEW"){
      ok(nonempty(l.speaker)&&nonempty(l.line),id+" invalid NEW dialogue");
      ok(md.includes("NEW")&&md.includes(l.line),id+" NEW dialogue not flagged in markdown");
      continue;
    }
    const line=resolve(l);
    ok(line,id+" unresolved dialogue "+JSON.stringify(l));
    if(line){
      ok(md.includes(l)&&md.includes(line.line),id+" dialogue missing from markdown: "+l);
      if(line.acts)ok(line.acts[0]<=1&&line.acts[1]>=1,id+" bark unavailable in Act 1");
    }
  }
  ok(Array.isArray(sh.assets)&&sh.assets.length>0,id+" assets missing");
  for(const a of sh.assets||[]){
    ok(typeof a==="string"&&a.startsWith("cms/cast/")&&cast.has(a),id+" asset not in cms/cast at 975581a: "+a);
    ok(md.includes(a),id+" asset missing from markdown: "+a);
    used.add(a);
  }
}
ok(near(cursor,data.totalRuntimeSec),"final shot does not end at total runtime");
ok(near(sum,data.totalRuntimeSec),"shot durations do not sum to total runtime");
ok(near(s.durationSec,data.totalRuntimeSec),"sequence duration mismatch");

console.log(JSON.stringify({sequences:seqs.length,shots:shots.length,totalRuntimeSec:sum,assetsUsed:used.size,errors},null,2));
process.exitCode=errors.length?1:0;
