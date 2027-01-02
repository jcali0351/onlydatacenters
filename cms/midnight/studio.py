"""Build the Studio namespace in memory. All modules and artwork are same-origin."""
from pathlib import Path, PurePosixPath
from hashlib import sha256
import json, re, html as markup
from html.parser import HTMLParser
from urllib.parse import urlsplit
from posixpath import normpath

here = Path(__file__).resolve().parent
cms = here.parent
if (cms/"studio-src").is_dir():
    cms = cms/"studio-src"
eng = cms/"engineer"
art = eng/"public"
files = {}
def digest(data):
    return sha256(data).hexdigest()
def put(name,data):
    assert name not in files and re.fullmatch(r"[\w./-]+", name)
    assert ".." not in PurePosixPath(name).parts and not name.startswith("/")
    files[name] = data.encode() if isinstance(data,str) else data
def one(text,old,new):
    if text.count(old)!=1:
        raise ValueError('Unexpected source for '+old[:60])
    return text.replace(old,new)
def read(f):
    return f.read_text(encoding="utf8")

for name in ("vendor/three.module.min.js","vendor/three-LICENSE.txt","engineer-portrait.css","fonts/inter.woff2"):
    put(name,z.read(name))
for name in z.namelist():
    if name.startswith(("fonts/inter/","fonts/source-sans-3/")):
        put(name,z.read(name))
for name in ("brand/logo.svg","brand/logo-still.png","brand/mark.svg","brand/grid.svg","brand/directory.svg","brand/build.svg","favicon.svg"):
    put(name,theme[name])
put("brand/mark-still.svg",theme["brand/mark.svg"].split(b'<g class="signal"')[0]+b"</svg>")
grid=read(here/"grid.css")
# The original builder populates its sample selector from the catalogue.
items = json.loads(z.read("dc/ai.json"))
put("dc/ai.json",json.dumps([{k:c.get(k) for k in ("slug","name","power_mw","power_mw_planned")} for c in items],separators=(',',':')))
css=theme["style.css"].decode()
start="/* C3D-START */"
end="/* C3D-END */"
assert css.count(start)==css.count(end)==1
css=css.split(start)[0]+read(cms/"campus3d.css")+css.split(end)[1]
for name in ["district-surfaces.webp","district-joinery.webp"]:
    put(name,(cms/name).read_bytes())
for path in sorted((cms/"cast").iterdir()):
    if path.suffix in {".glb",".js",".hdr",".jpg",".mp3"} or path.name in {"LICENSE.txt","cloud25.png","billow25.webp"}:
        put("cast/"+path.name,path.read_bytes())
credits=read(cms/"campus3d-assets.md")
# Serve embedded GLB images through the Three.js HTML image fallback. The site
# permits blob images while keeping fetch limited to its existing connect list.
factory=files.pop("cast/loader.js").decode()
factory=one(factory,'typeof createImageBitmap>"u"||i||n&&r<98?this.textureLoader=new Ft(this.options.manager):this.textureLoader=new ht(this.options.manager)',
    'this.textureLoader=new Ft(this.options.manager)')
put("cast/loader.js",factory)
put("credits.txt","ODC MATRIX / STUDIO\n\nThe people,"+credits.split("The people,")[1].split("## West campus")[0]+
    "Three.js r160 and its loaders use the MIT license. See vendor/three-LICENSE.txt and cast/LICENSE.txt.\n"+
    "Inter and Source Sans 3 are distributed with license files under fonts/.\n\n"+
    "The environment textures"+credits.split("The environment textures")[1].split("## Campaign checks")[0])
for label in ["campus","lab","drive","hearing","gate","power","engineer","trailer","demolition"]:
    name="scene-"+label+".jpg"
    put("views/"+name,(art/name).read_bytes())
for name in ["Cooling-study.json","Cooling-study.pdf","Cooling-study.csv","ODC-Matrix-Engineer-Classroom.zip"]:
    put("downloads/"+name,(art/name).read_bytes())

def page(name,html,description):
    path=name
    title=re.search(r"<title>(.*?)</title>",html)[1]
    url="https://odcmatrix.com/studio/"+path
    schema=json.dumps({"@context":"https://schema.org","@type":"WebApplication","name":markup.unescape(title),"url":url,"description":description,"applicationCategory":"EducationalApplication" if name=="engineer.html" else "GameApplication","operatingSystem":"Web browser"})
    if "<h1" not in html:
        html=one(html,"<main>",'<main><h1 class="studio-a11y">'+title+'</h1>')
    html=html.replace("<header>",'<header class="odc-mast">')
    html=html.replace('src="brand/logo.svg"','src="brand/logo.svg?v='+digest(files["brand/logo.svg"])[:10]+'"')
    head=f"""<meta name="description" content="{description}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://odcmatrix.com/media/odc-matrix-card-f76409.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{schema}</script>
<meta name="theme-color" content="#080f1c">
<meta name="color-scheme" content="dark">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="canonical" href="https://odcmatrix.com/studio/{path}">
"""
    html=one(html,"</head>",head+"</head>")
    for v in re.findall(r'(?:href|src)="([^"]+\.(?:js|css))"',html):
        html=html.replace('"'+v+'"','"'+v+'?v='+digest(files[v])[:12]+'"')
    put(name,html)

home=read(eng/"launcher.html")
style=home.split('<style>')[1].split('</style>')[0].replace("Preview/fonts/","fonts/")
style+="""
.study-links{display:flex;gap:15px 26px;align-items:center;flex-wrap:wrap;margin:4px var(--g) 24px;padding:18px 0;border-top:1px solid #284159;color:#88d4ff;font-size:.86rem;font-weight:560}
.study-links strong{color:white;margin-right:auto}.study-links a:hover{text-decoration:underline;color:white}
@media(max-width:650px){.study-links strong{width:100%}.study-links{margin-bottom:0}}
"""
put("studio.css",style+grid)
home=re.sub(r'<style>.*?</style>','<link rel="stylesheet" href="studio.css">',home,flags=re.S)
home=home.replace('release/brand/','brand/').replace('src="scene-','src="views/scene-')
home=one(home,'<header><img src="brand/logo.svg" alt="ODC Matrix"><a href="Model-library.html">Model library ↗</a></header>',
    '<header><a href="../index.html"><img src="brand/logo.svg" alt="ODC Matrix"></a><a href="../campus-3d.html">Campus builder ↗</a></header>')
home=home.replace('ODC-Matrix-Campaign.html','arcade.html').replace('ODC-Matrix-Engineer.html','engineer.html')
home=home.replace('Meet-the-district.html#','arcade.html#').replace('ODC-Matrix-Grid-Drill.html','arcade.html#power')
home=one(home,'</main>',"""<div class="study-links" aria-label="Engineer Mode downloads">
<strong>Cooling study</strong><a href="downloads/Cooling-study.pdf">Worked example ↗</a>
<a href="downloads/Cooling-study.csv" download>Results CSV ↓</a>
<a href="downloads/Cooling-study.json" download>Project JSON ↓</a>
<a href="downloads/ODC-Matrix-Engineer-Classroom.zip" download>Classroom kit ↓</a></div></main>""")
home=one(home,'Offline preview &nbsp;·&nbsp; Progress saves in this browser.','<a href="credits.txt">Credits</a> &nbsp;·&nbsp; Progress saves in this browser.')
page('index.html',home,'Play the ODC Matrix data center campaign or design a rack layout and test power and cooling limits in Engineer Mode.')

# Serve first-party modules from the same origin, rather than the large embedded offline builds.
studio=read(eng/'index.html').replace('Play-ODC-Matrix.html','index.html').replace('ODC-Matrix-Campaign.html','arcade.html').replace('src="logo.svg"','src="brand/logo.svg"')
studio=one(studio,'<style>/* STYLE */</style>','<link rel="stylesheet" href="engineer.css">')
font='@font-face{font-family:Inter;font-weight:100 900;src:url("fonts/inter.woff2") format("woff2");font-display:swap}'
put('engineer.css',one(read(eng/'style.css'),'/* FONTS */',font)+grid)
js=read(eng/'model.js')+'\n'+read(eng/'scene.js')+'\n'+read(eng/'main.js')
put('engineer.js',one(js,'../vendor/three.module.min.js','./vendor/three.module.min.js'))
studio=one(studio,'<script>/* MODEL */</script><script>/* SCENE */</script><script>/* MAIN */</script>','<script defer src="engineer.js"></script>')
page('engineer.html',studio,'Model a server hall and compare capacity, redundancy, thermal flow, energy use and water consumption with guided exercises.')

arc=read(cms/'campus3d.js')
root=next(t for t in arc.splitlines() if t.startswith('  function root()'))
arc=one(arc,root,"""  const resources = new URL(".",document.currentScript.src).href;
  function root(){return resources}
  const practice = ["#drive","#gate","#patrol","#hearing","#engineer","#trailer","#power"].includes(location.hash) ? location.hash : "";
  const memo=new Map();
  const localStorage=practice?{getItem:key=>memo.get(key)??null,setItem:(key,v)=>memo.set(key,String(v))}:
    {getItem:key=>window.localStorage.getItem(key),setItem:(key,v)=>window.localStorage.setItem(key,v)};
  if(practice)document.querySelector(".stage-name").textContent="Arcade practice · Resets on reload";
""")
arc=one(arc,'"odc.studio.v2:"','"odc.arcade.layout.v1:"')
# The campaign is the page in Arcade. Keep the instrument bar usable while
# the underlying editor is inert. Embedded campaigns still use their modal.
arc=one(arc,'studio.append(ui);ui.append(canvas);ui.showModal();',"""studio.append(ui);ui.append(canvas);
      const under=[...studio.children].filter(el=>el!==ui&&!el.inert);
      under.forEach(el=>el.inert=true);
      ui.dataset.arcade="page";
      ui.setAttribute("closedby","closerequest");
      ui.show();""")
arc=one(arc,'function mapPoint(x,y){',"""function mapPoint(x,y){
        const r=canvas.getBoundingClientRect();
        x-=r.left;y-=r.top;""")
arc=one(arc,'listen(window,"resize",resize);',"""const bounds=new ResizeObserver(resize);
      bounds.observe(ui);
      listen(window,"resize",resize);
      if(!("closedBy" in ui))listen(window,"keydown",e=>{
        if(e.key==="Escape"&&!e.defaultPrevented&&!document.querySelector(":popover-open,dialog:modal")){
          e.preventDefault();
          ui.dispatchEvent(new Event("cancel",{cancelable:true}));
        }
      },{capture:true});""")
arc=one(arc,'old.prepend(canvas);ui.close();ui.remove();',"""bounds.disconnect();under.forEach(el=>el.inert=false);
        old.prepend(canvas);ui.close();ui.remove();""")
arc=one(arc,'let game=loadRegion(regionId),stored=true;',"""let game=loadRegion(regionId),stored=true;
      const startPractice=practice&&!sessions.size;
      if(startPractice){
        game=newDistrict("us");
        game.phase="capital";game.generation="gas";boardMove(game,"raise",0);
        if(practice!=="#drive")for(const i of game.sites)boardMove(game,"doze",i);
        if(practice!=="#drive"&&practice!=="#hearing"){
          councilVote(game,0);Object.assign(game,firstBuild(game).draft);game.guards=practice==="#power"?0:2;
        }
        game.heat=practice==="#patrol"?0:41;
        game.news="Practice district · Reload to reset";
      }""")
arc=one(arc,'resize();renderUI();cityFrame(performance.now());',"""resize();
      if(startPractice&&(practice==="#gate"||practice==="#patrol"))gateView();
      if(startPractice&&practice==="#drive"){followBlade=true;cat.position.set(0,.13,9);cat.rotation.y=-Math.PI/2;}
      if(startPractice&&practice==="#power"){traceOpen();traceStage(1);}else renderUI();
      cityFrame(performance.now());""")
arc=one(arc,'if(location.hash==="#campaign")openCampaign();else if(location.hash==="#engineer")beginShift();','if(practice==="#engineer")beginShift();else openCampaign();')
arc=one(arc,'if(location.hash==="#trailer"&&!playedTrailer)','if(practice==="#trailer"&&!playedTrailer)')
arc=one(arc,'line9("Local save",stored?"Active":"Unavailable")','line9(practice?"Practice district":"Local save",practice?"Resets on reload":stored?"Active":"Unavailable")')
arc=one(arc,'>Play engineer</button>','>Work the floor</button>')
arc=one(arc,'>Play campaign</button>','>Arcade Mode</button>')
# In the compact game HUD, keep the region label and use the same animated mark.
arc,n=re.subn(r'(<div class="ee-brand">)<svg .*?</svg>',r'\1<img class="ee-current" alt="" src="brand/mark.svg">',arc)
assert n==1
put("arcade.js",arc)
css+="""
html,body{background:#071729;color:#f1f7ff;margin:0}
#arcade-nav,main{width:min(1470px,96%);margin:auto}
#arcade-nav{min-height:74px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:12px 0}
#arcade-nav img{width:min(184px,42vw);height:auto;display:block}
#arcade-nav a{color:#7dd3ff;font-weight:600;font-size:14px}#arcade-nav a:hover{color:white}
.stage-name{margin-right:auto;color:#b5cbe3;font-size:14px}
@media(max-width:550px){.stage-name{display:none}}
"""
css+="""
.ee-brand .ee-current{display:block;width:40px;max-height:34px;object-fit:contain}
body #arcade-nav{width:100%;padding-inline:3%}
"""
put("arcade.css",css)
page('arcade.html',"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Arcade Mode · ODC Matrix</title>
<link rel="stylesheet" href="arcade.css"><link rel="stylesheet" id="odc-portrait" href="engineer-portrait.css">
<script defer src="arcade.js"></script></head>
<body class="style-bold"><div id="arcade-nav"><a href="index.html" aria-label="ODC Matrix mode selector"><img src="brand/logo.svg" alt="ODC Matrix"></a>
<span class="stage-name">Arcade Mode</span><a href="index.html">All modes</a><a href="rampage.html">Total Demolition</a><a href="engineer.html">Engineer Mode →</a></div>
<main><noscript>Enable JavaScript to play.</noscript><div class="dc-campus3d"></div></main></body></html>""",
'Develop a gigawatt data center campus in this fictional strategy campaign. Raise funding, construct halls and compete in the race to AGI.')

# Total Demolition: a self-contained action game that shares the cast models.
ramp=cms/"rampage"
# The game's own modules carry their hash in the import, so a browser never mixes an old one with a new game.
game=read(ramp/"rampage.js")
put("campus-plot.js",read(ramp/"campus-plot.js"))
for part in ("arsenal.js","ragdoll.js","campaign.js","remains.js","soundscape.js","gear.js","loot.js","saves.js","panel.js","landmarks.js","rivals.js","doors.js","rubble.js","vehicles.js","hero.js","gamepad.js","missions.js","look.js","surfaces.js","victor-services.js","cast-profiles.js","waveDirector.mjs"):
    put(part,read(ramp/part))
    if part=="campaign.js": files[part]=files[part].replace(b'./campus-plot.js"',b'./campus-plot.js?v='+digest(files["campus-plot.js"])[:12].encode()+b'"')
    game=one(game,'from "./'+part+'"','from "./'+part+'?v='+digest(files[part])[:12]+'"')
# Publish only dialogue listed in the game's local voice inventory.
for part in ("mission-data.js","voice-cast.js","voice-data.mjs","voice-radio.mjs","voice-bridge.mjs"):
    put(part,(ramp/part).read_bytes())
game=one(game,'from "./voice-bridge.mjs"','from "./voice-bridge.mjs?v='+digest(files["voice-bridge.mjs"])[:12]+'"')
for line in (line for source in ("voice-data.mjs","voice-radio.mjs")
             for line in json.loads(files[source].decode().removeprefix("export default ").strip().rstrip(";"))):
    asset=line["asset"]
    if not re.fullmatch(r"voice/[a-z0-9-]{1,64}\.wav",asset):
        raise ValueError("Invalid dialogue path")
    clip=(cms/"cast"/asset).read_bytes()
    if digest(clip)!=line["sha256"]:
        raise ValueError("Dialogue digest mismatch: "+asset)
    put("cast/"+asset,clip)
greeting=(cms/"cast/voice/victor-greeting.wav").read_bytes()
if digest(greeting)!="fc0f81d94f569437dfd2d13726cd8be44a98c77ba39a88628c1fdf0519570129":
    raise ValueError("Victor dialogue digest mismatch")
put("cast/voice/victor-greeting.wav",greeting)
community=json.loads(files["voice-bridge.mjs"].decode().split("const community=",1)[1].split(";\n",1)[0])
for line in community:
    if not re.fullmatch(r"voice/community-[0-9]{2}\.wav",line["asset"]):raise ValueError("Community path")
    clip=(cms/"cast"/line["asset"]).read_bytes()
    if digest(clip)!=line["sha256"]:raise ValueError("Community dialogue digest mismatch")
    put("cast/"+line["asset"],clip)
# Hardware Assembly Workbench (GAME-TECH-RACE-004 / 005 / 006 / 007 / 008 / 009 / 010): exact scoped runtime modules, data and stylesheet.
# Tests and standalone harnesses stay out of the production site.
for part in (
    "tech-race-kit-bridge.js",
    "tech-race-progression.js",
    "tech-race-inspect.js",
    "tech-race-contracts.js",
    "tech-race-cluster.js",
    "tech-race-gamepad.js",
    "tech-race-adapter.js",
    "rack-finish.js",
    "tech-race-ui.js",
    "tech-race-ui.css",
    "tech-race/js/tech_race_engine.mjs",
    "tech-race/js/checkpoint_v2_adapter_v4.mjs",
    "tech-race/js/contract_rewards_v3.mjs",
    "tech-race/data/tech_catalog_v1.json",
    "tech-race/data/tech_catalog_v1_001c.patch.json",
    "tech-race/data/engineering_contracts_v1.json",
):
    put(part,(ramp/part).read_bytes())
put("rampage.js",game)
put("rampage.css",read(ramp/"rampage.css"))
# The Colossus, the optional fourth mode. Tests, notes and the old test page stay out of the site.
for path in sorted((ramp/"rehearsal").rglob("*")):
    if path.suffix in {".js",".css"}:
        put("rehearsal/"+path.relative_to(ramp/"rehearsal").as_posix(),path.read_bytes())
page("rampage.html",re.sub(r'<meta name="claude:search"[^>]*>\s*',"",read(ramp/"rampage.html")),
    "Drive a bulldozer through a fully destructible town or defend a data center in a first-person action game.")

put("robot-bay.js",read(ramp/"robot-bay.js"))
put("robot-bay.html",one(read(ramp/"robot-bay.html"),'src="robot-bay.js"','src="robot-bay.js?v='+digest(files["robot-bay.js"])[:12]+'"'))
# Standalone opt-in inspection. Keep test tooling and source manifests private.
for asset in ("main.js","config.js","controls.js","fixedLoop.js","hallLayout.js","physicsFallback.js",
              "physicsLoader.js","physicsRapier.js","sceneBuilder.js","rapier-0.19.3.mjs","NOTICE.txt","walk.css"):
    put("inspection/"+asset,(ramp/"inspection"/asset).read_bytes())
put("inspection.html",read(ramp/"inspection"/"index.html"))

class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k in {"src","href"} and not urlsplit(v).scheme:
                path=normpath(urlsplit(v).path)
                assert path in files or path in ("../index.html","../campus-3d.html"),(tag,path)
for name,data in files.items():
    if name.endswith(".html"):
        Links().feed(data.decode())
    if name.endswith('.css'):
        for url in re.findall(r'url\(["\']?([^"\')]+)',data.decode()):
            if not url.startswith('data:'):
                assert urlsplit(url).path in files,(name,url[:110])
    if name.endswith(('.html','.js','.css')):
        assert b'file:///' not in data and b'localhost:' not in data and b'C:\\Users' not in data
assert all(k in files for k in ["cast/actors.js","cast/loader.js","vendor/three.module.min.js","vendor/three-LICENSE.txt"])
assert len([n for n in files if n.endswith('.glb')])>=20
for name,data in files.items():
    if "studio/"+name in z.namelist():
        raise ValueError("Refusing to replace an existing Studio directory")
    theme["studio/"+name]=data
