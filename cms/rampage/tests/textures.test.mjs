// node textures.test.mjs : every texture the game ships or makes has a source and a licence on record, and the record still matches the files
import assert from "node:assert/strict";import {readFileSync,readdirSync,existsSync} from "node:fs";import {createHash} from "node:crypto";import {fileURLToPath} from "node:url";import {extname} from "node:path";
import {LAYERS,SIZES} from "../surfaces.js";let n=0;const ok=t=>{n++;console.log("ok",t)};
const here=p=>fileURLToPath(new URL(p,import.meta.url)),text=p=>readFileSync(here(p),"utf8"),json=p=>JSON.parse(text(p));
const R=json("../TEXTURES.json"),md=text("../TEXTURES.md"),built=json("../../../tools/td-textures.built.json"),pins=json("../../../tools/td-textures.sources.json");
const cast=here("../../cast/"),sha=b=>createHash("sha256").update(b).digest("hex"),md5=b=>createHash("md5").update(b).digest("hex");
const LEVELS=["verified","noted","own","partial","missing"],PICTURES=new Set([".jpg",".jpeg",".png",".webp",".hdr",".exr",".ktx2",".basis",".gif",".bmp",".tga",".avif",".svg"]);
const onDisk=readdirSync(cast),said=s=>typeof s==="string"&&s.trim().length>3;

// ---- picture files
{const want=onDisk.filter(f=>PICTURES.has(extname(f).toLowerCase())).map(f=>"cms/cast/"+f).sort(),have=R.picture_files.map(f=>f.file).sort();
  assert.deepEqual(have,want,"a picture in cms/cast is missing from TEXTURES.json, or the record names one that is gone: run python tools/td_ledger.py");
  for(const f of R.picture_files){const b=readFileSync(cast+f.file.slice(9));assert.equal(b.length,f.bytes,f.file);assert.equal(sha(b),f.sha256,f.file+" changed since it was recorded")}
  ok(`all ${have.length} pictures in cms/cast are on record with their size and SHA-256`)}

// ---- models and the pictures inside them
{const want=onDisk.filter(f=>f.endsWith(".glb")).map(f=>"cms/cast/"+f).sort();assert.deepEqual(R.models.map(m=>m.file).sort(),want,"a model in cms/cast is missing from TEXTURES.json, or the record names one that is gone");
  const group=new Map();for(const g of R.model_groups)for(const f of g.files){assert(!group.has(f),f+" is in two groups");group.set(f,g)}
  let inside=0;for(const m of R.models){const b=readFileSync(cast+m.file.slice(9));assert.equal(sha(b),m.sha256,m.file+" changed since it was recorded");
    assert.equal(b.toString("latin1",0,4),"glTF",m.file);const head=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12))),pics=head.images||[];
    assert.equal(pics.length,m.pictures.length,m.file+" holds a different number of pictures than recorded");inside+=pics.length;
    for(const[i,q]of m.pictures.entries()){const v=head.bufferViews[pics[i].bufferView],at=28+b.readUInt32LE(12)+(v.byteOffset||0);assert.equal(sha(b.subarray(at,at+v.byteLength)),q.sha256,m.file+" picture "+i)}
    if(pics.length){assert(group.has(m.file),m.file+" carries pictures and belongs to no group");assert.equal(m.group,group.get(m.file).id);assert.equal(m.record,group.get(m.file).record)}
    else assert(!group.has(m.file),m.file+" has no pictures and should not be in a group")}
  for(const f of group.keys())assert(want.includes(f),f+" is grouped and is not in cms/cast");
  ok(`all ${want.length} models are on record, with the ${inside} pictures inside them hashed one by one`)}

// ---- every entry says where it came from, under what terms, and how sure that is
{const confirm=md.slice(md.indexOf("## Needs John's confirmation"),md.indexOf("## Licences named"));assert(confirm.length>200);
  for(const e of [...R.picture_files,...R.model_groups]){const name=e.file||e.title;assert(LEVELS.includes(e.record),name+": record level");assert(said(e.source),name+": source");assert(said(e.licence),name+": licence");assert(said(e.evidence),name+": evidence");
    if(e.record==="partial"||e.record==="missing"){assert(said(e.missing),name+" must say what is missing");assert(confirm.includes(e.file?"`"+e.file+"`":"**"+e.title+"**"),name+" must be listed for John's confirmation")}
    else assert(!e.missing,name+" is complete and should not list anything missing")}
  for(const g of R.model_groups)if(g.record==="missing")assert(/^Not written\./.test(g.source),g.title+": a source that is not on record must say so, not suggest one");
  for(const k of LEVELS)assert(said(R.record_levels[k]));
  ok("every picture and every model group names a source, a licence and the evidence; what is not known is listed for John, not guessed")}

// ---- Poly Haven's own files are byte for byte what Poly Haven publishes
{const own=R.picture_files.filter(f=>f.published);assert(own.length>=8);
  for(const f of own){const b=readFileSync(cast+f.file.slice(9));assert.equal(b.length,f.published.bytes,f.file);assert.equal(md5(b),f.published.md5,f.file+" is no longer the file Poly Haven publishes");
    assert(f.published.url.startsWith("https://dl.polyhaven.org/file/ph-assets/"),f.file);assert.equal(f.licence,"CC0 1.0 Universal");assert.equal(f.record,"verified");assert(f.page.startsWith("https://polyhaven.com/a/"))}
  ok(`${own.length} pictures match the size and MD5 Poly Haven publishes for them`)}

// ---- material layers: the game's table, the build record, the pinned sources and this record agree
{const keys=Object.keys(built.layers);assert.deepEqual(LAYERS.map(l=>l.key),keys,"surfaces.js and tools/td-textures.built.json list different layers: run python tools/td_textures.py build");
  assert(Math.max(...Object.values(SIZES))<=built.size);let files=0;
  for(const[i,k]of keys.entries()){const L=built.layers[k];assert.equal(L.index,i);assert.deepEqual(LAYERS[i].tile,L.tile_m,k+" repeat");
    assert.deepEqual(Object.keys(L.files).sort(),["c","h","n"].map(s=>`surf-${k}-${s}.jpg`),k);
    for(const[name,f]of Object.entries(L.files)){const e=R.picture_files.find(x=>x.file==="cms/cast/"+name);assert(e,name);assert.equal(e.sha256,f.sha256,name+" is not the file the build tool made");assert.equal(e.layer,k);files++;
      if(L.from.asset){assert.equal(e.record,"verified");assert.equal(e.licence,"CC0 1.0 Universal");assert.equal(e.made_from.length,4,name)}else{assert.equal(e.record,"own");assert(!e.made_from)}}
    if(L.from.asset){const a=pins.assets[L.from.asset];assert(a,k+": source is not pinned");assert.equal(L.from.licence,"CC0 1.0 Universal");assert.equal(pins.licence,"CC0 1.0 Universal");
      for(const[m,o]of Object.entries(L.from.originals)){assert.equal(o.md5,a.files[m].md5,k+" "+m);assert.equal(o.bytes,a.files[m].bytes,k+" "+m);assert(/^[0-9a-f]{64}$/.test(o.sha256));
        assert(/^https:\/\/(dl\.polyhaven\.org|ambientcg\.com)\//.test(a.files[m].url),"downloaded textures come from Poly Haven or ambientCG only")}}}
  assert.equal(files,R.picture_files.filter(f=>f.group==="layers").length);
  ok(`${keys.length} material layers (${files} files) trace to pinned CC0 originals or to this project's own code`)}

// ---- every texture the code makes is described
{const MAKERS=/\bnew\s+(?:[A-Za-z_$][\w$]*\.)?((?:CanvasTexture|DataTexture|DataArrayTexture|Data3DTexture|CompressedTexture|CompressedArrayTexture|VideoTexture|DepthTexture|FramebufferTexture|CubeTexture|WebGLRenderTarget|WebGLCubeRenderTarget|WebGL3DRenderTarget|WebGLArrayRenderTarget|PMREMGenerator)\()/g;
  const dirs=[["cms/rampage/","../"],["cms/cast/","../../cast/"]],found=[];
  for(const[label,rel]of dirs)for(const f of readdirSync(here(rel)).filter(f=>/\.m?js$/.test(f)).sort()){const t=text(rel+f);for(const m of t.matchAll(MAKERS))found.push([label+f,t.slice(m.index+m[0].length-m[1].length,m.index+m[0].length-m[1].length+48)])}
  const left=R.made_in_code.map(r=>({...r}));
  for(const[file,call]of found){const i=left.findIndex(r=>r.file===file&&call.startsWith(r.call));assert(i>=0,`${file} makes a texture (${call.slice(0,32)}…) that TEXTURES.json does not describe: add it to tools/td_ledger.py`);left.splice(i,1)}
  assert.deepEqual(left.map(r=>r.file+" "+r.call),[],"TEXTURES.json describes a texture the code no longer makes");
  for(const r of R.made_in_code){assert(said(r.what));assert(said(r.made_from))}
  ok(`all ${found.length} places where the code makes a texture are described`)}

// ---- the readable copy is complete and the counts add up
{for(const f of R.picture_files)if(f.group!=="layers")assert(md.includes("`"+f.file.slice(9)+"`"),f.file+" is not in TEXTURES.md");
  for(const l of LAYERS)assert(md.includes("`surf-"+l.key+"-c.jpg`"),l.key+" is not in TEXTURES.md");
  for(const m of R.models)assert(md.includes("`"+m.file.slice(9)+"`"),m.file+" is not in TEXTURES.md");
  const s=R.summary,sum=o=>Object.values(o).reduce((a,b)=>a+b,0);assert.equal(sum(s.picture_files),R.picture_files.length);assert.equal(sum(s.models_with_pictures)+s.models_without_pictures,R.models.length);
  assert.equal(sum(s.pictures_inside_models),R.models.reduce((a,m)=>a+m.pictures.length,0));assert.equal(s.textures_made_in_code,R.made_in_code.length);
  assert(existsSync(here("../../../tools/td_ledger.py")));
  ok("TEXTURES.md names every picture file and every model, and the summary counts add up")}
console.log(n+" passed");
