"""Build a separate navy ODC Matrix site from a transferred static export."""
import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path
import conduit_export
from feature.interior import FILM_PAGES, add_feature

HERE = Path(__file__).resolve().parent
ART = HERE / "art"

def key(data):
    return hashlib.sha256(data).hexdigest()[:10]

def exact(body, before, after):
    if before not in body:
        raise ValueError("Export changed. Check " + before[:60])
    return body.replace(before, after)

def palette(css):
    # Re-map project CSS declarations only. Never touch chart data, map tiles,
    # third-party CSS, engineering simulations, images or named series colours.
    ink = {
        "#2c3a48":"#bfd1e5", "#4a5a6a":"#bfd1e5", "#1f3a5f":"#d2e6ff",
        "#0d1b2a":"#edf6ff", "#0f1720":"#edf6ff", "#002870":"#e6f2ff", "#102c4c":"#d9eafb",
        "#3c4b5a":"#c0d3e6", "#334155":"#c6dbef", "#475569":"#b7cce0", "#48627d":"#adc6de",
        "#5b6b7b":"#a8bed5", "#6b7b8b":"#a3bad1", "#64748b":"#a9c1d9",
        "#0068e8":"#77c1ff","#0050b5":"#75bfff","#0057c2":"#8accff","#004ca8":"#8accff",
        "#b42318":"#ff9385","#dc2626":"#ff9489","#1e6b35":"#72dfb2","#15803d":"#72dfb2",
        "#b45309":"#ffbc7d","#92400e":"#ffbc7d","#166534":"#6be1ab",
        "var(--p)":"var(--mx-link)","var(--a)":"var(--mx-link)","var(--dc-teal)":"var(--mx-link)",
        "var(--dc-ai-d)":"var(--mx-link)","var(--dc-ai)":"var(--mx-link)",
        "var(--dc-ink)":"var(--mx-text)","var(--blue)":"var(--mx-link)"
    }
    def recolor(m):
        prop, value = m.groups()
        prop=prop.lower()
        def token(t):
            c=t.group().lower()
            if prop in ("color","-webkit-text-fill-color"):
                night=ink.get(c,t.group())
                return f"light-dark({c},{night})" if c.startswith("#") and c!=night else night
            if not c.startswith("#"):
                return t.group()
            rgb=c[1:]
            if len(rgb)==3:
                rgb="".join(a*2 for a in rgb)
            if len(rgb)!=6:
                return t.group()
            red,green,blue=bytes.fromhex(rgb)
            if prop.startswith(("border","outline")):
                return "light-dark(#bbcad4,#324c68)" if min(red,green,blue)>175 else c
            if c in ("#fff","#ffffff"):
                return f"light-dark({c},#0e243d)"
            if min(red,green,blue)>198:
                if red>green+14 and green>blue+5:
                    return f"light-dark({c},#3e3021)"
                if red>green+14:
                    return f"light-dark({c},#3b2432)"
                if green>red+18 and green>blue+5:
                    return f"light-dark({c},#103531)"
                if blue>red+10:
                    return f"light-dark({c},#163456)"
                return f"light-dark({c},#0d223a)"
            return t.group()
        return prop+":"+re.sub(r"#[a-fA-F0-9]{3,8}\b|var\(--[\w-]+\)",token,value)
    fn = lambda text: re.sub(r"(?<![\w-])(color|background(?:-color)?|border(?:-(?:left|right|top|bottom))?(?:-color)?|outline):([^;{}]+)",recolor,text)
    parts = re.split(r"(/\* (?:CMD|C3D)-START \*/[\s\S]*?/\* (?:CMD|C3D)-END \*/)",css)
    for i,block in enumerate(parts):
        if block.startswith("/* CMD-START"):
            continue
        parts[i]=fn(block)
    return "".join(parts)

def update_styles(css):
    css=re.sub(r"/\* a glint of light[\s\S]*?(?=/\* the homepage's name)", "", css)
    css=re.sub(r"(?m)^\.odcm-word::after\s*\{[^}]+\}", "",css)
    css=palette(css)
    return css.rstrip()+"\n\n"+(HERE/"matrix.css").read_text(encoding="utf8").rstrip()+"\n"

def update_js(js,word_hash):
    js=re.sub(r"pic.width = (?:1280|652); pic.height = (?:177|87);","pic.width = 1224; pic.height = 189;",js)
    js=exact(js, 'root() + "brand/word.svg"', 'root() + "brand/logo.svg?v='+word_hash+'"')
    # The header ships as a native SVG even if JavaScript is disabled.
    js,n=re.subn(r'    const sharp = new Image\(\);\s*sharp\.onload = .*?;\s*sharp\.src = root\(\) \+ "brand/logo\.svg(?:\?v=[\w-]+)?";', "", js)
    if n!=1:
        raise ValueError("Check logo fallback in export")
    # The homepage intro's paragraphs are put in place whole (mxIntro in header.js), before the rest of the page is translated.
    js=exact(js,"lang = l; D = J.t || {};","lang = l; D = J.t || {}; if (window.mxIntro) window.mxIntro((J.intro || []).map((s) => s.replace(NUM, (n, at) => figure(n, s.slice(0, at)))));")
    js=exact(js,"    if (document.__enTitle) document.title = document.__enTitle;\n  }","    if (document.__enTitle) document.title = document.__enTitle;\n    if (window.mxIntro) window.mxIntro(null);\n  }")
    # Glossary buttons would cut translated paragraphs into pieces: the intro has them in English only.
    js=exact(js,'if (SKIP_TAGS.has(p.tagName) || p.classList.contains("dc-gl")','if (SKIP_TAGS.has(p.tagName) || (document.documentElement.lang !== "en" && p.classList.contains("mx-intro")) || p.classList.contains("dc-gl")')
    # ... and marks its terms again when a visitor goes back to English.
    js=exact(js,'html.dir = "ltr"; note(false); label(); return Promise.resolve();','html.dir = "ltr"; note(false); label(); document.dispatchEvent(new Event("dc:english")); return Promise.resolve();')
    js=exact(js,'["dc:record", "dc:place"].forEach((ev) => document.addEventListener(ev, run));','["dc:record", "dc:place", "dc:english"].forEach((ev) => document.addEventListener(ev, run));')
    # Figures in each language's own number format (figures.js), inside the translator.
    line='  const NUM = /\\d[\\d,.]*\\d|\\d/g;\n'
    js=exact(js,line,line+(HERE/"figures.js").read_text(encoding="utf8"))
    js=exact(js,'const nums = k.match(NUM), pk = k.replace(NUM, "#");','const nums = [], pk = k.replace(NUM, (n, at) => { nums.push(figure(n, k.slice(0, at))); return "#"; });')
    js=exact(js,'if (m && D[m[1]] != null) v = D[m[1]] + " " + m[2]; }','if (m && D[m[1]] != null) v = D[m[1]] + " " + (figures(m[2]) || m[2]); }')
    js=exact(js,'if (pe.tagName !== "OPTION") { stats.all += len; stats.done += len; } return; }','if (pe.tagName !== "OPTION") { stats.all += len; if (!n.__figure) stats.done += len; } return; }')
    js=exact(js,'if (n.__set === undefined || n.nodeValue !== n.__set) n.__en = n.nodeValue;','if (n.__set === undefined || n.nodeValue !== n.__set) n.__en = n.nodeValue;\n    n.__figure = false;')
    js=exact(js,'const t = look(n.__en); if (t != null) { n.__set = t; n.nodeValue = t; } return; }','const t = look(n.__en) || figures(n.__en); if (t != null) { n.__set = t; n.nodeValue = t; } return; }')
    js=exact(js,'n.__set = t; n.nodeValue = t; } else n.__set = undefined;','n.__set = t; n.nodeValue = t; }\n    else { const f = figures(n.__en); n.__set = f == null ? undefined : f; if (f != null) { n.__figure = true; n.nodeValue = f; } }')
    js=exact(js,'const t = look(el[key]); if (t != null) { el[setk]','const t = look(el[key]) || (a === "placeholder" ? null : figures(el[key])); if (t != null) { el[setk]')
    # Numbers that count up are redrawn every frame: give them their marks at once, before the frame is painted.
    js=exact(js,'if (m.type === "characterData") queue.add(m.target);','if (m.type === "characterData") soon(m.target);')
    js=exact(js,'else m.addedNodes.forEach((x) => queue.add(x)); });','else m.addedNodes.forEach(soon); });')
    js=exact(js,'function flush() { raf = 0; const q = queue;','const soon = (x) => { if (x.nodeType === 3 && x.nodeValue.length < 24 && /^\\D?\\d/.test(x.nodeValue)) doText(x); else queue.add(x); };\n  function flush() { raf = 0; const q = queue;')
    # A page can ask for its translation before the dictionary has arrived.
    js=exact(js,'document.addEventListener("dc:translate", () => { if (lang !== "en") walk','document.addEventListener("dc:translate", () => { if (lang !== "en" && D) walk')
    # A glossary button cuts a text in two: cut the English one, so that switching back to English finds English figures.
    js=exact(js,"let m, text = node.nodeValue, out = null, last = 0;","let m, text = node.__figure ? node.__en : node.nodeValue, out = null, last = 0;")
    # What was typed in the search box stands apart, so the words before it can be translated.
    js=exact(js,"""'<p class="dc-qsearch-hint">No matches for "' + esc(""","""'<p class="dc-qsearch-hint"><span>No matches for</span> "' + esc(""")
    js=conduit_export.scripts(js)
    return js+"\n"+(HERE/"header.js").read_text(encoding="utf8")+"\n"+(HERE/"motion.js").read_text(encoding="utf8")

def intro_figures(archive):
    """The live figures inside the homepage overview and its translations."""
    totals=json.loads(archive.read("dc/summary.json"))
    layers=json.loads(archive.read("dc/layers.json"))
    def count(n):
        return f"{n:,}"
    def gigawatts(mw):
        return f"{mw/1000:,.1f}".removesuffix(".0")
    return dict(
        sites=count(totals["total"]), countries=count(len(totals["countries"])),
        campuses=count(totals["ai"]), running=gigawatts(totals["ai_power_mw"]),
        planned=gigawatts(totals["ai_power_mw_planned"]),
        substations=count(len(layers["subs"])), plants=count(len(layers["plants"])),
        water=count(len(layers["water"])))

def intro_below(page, archive):
    """Render the homepage overview immediately below its catalogue totals."""
    m=re.search(r'\n[ \t]*<p class="lead" data-edit="text">([^<]*)</p>',page)
    if not m or len(m[1])<390:
        return page
    if not m[1].startswith("An open intelligence platform and 3D engineering studio"):
        raise ValueError("Review the changed homepage introduction before replacing it")
    overview=(HERE/"overview.html").read_text(encoding="utf8").strip().format(**intro_figures(archive))
    style=(HERE/"overview.css").read_text(encoding="utf8").strip()
    page=page[:m.start()]+page[m.end():]
    page=exact(page,"</head>",'<style id="mx-overview-css">\n'+style+'\n</style>\n</head>')
    stats=page.index('<div class="dc-stats"></div>')
    at=page.index("</section>",stats)+len("</section>")
    page=page[:at]+'\n'+overview+page[at:]
    # the second button is added by site.js otherwise, which moves the first
    return exact(page,'data-edit="button_text">Find a Data Center</a>','data-edit="button_text">Find a Data Center</a> <a class="btn dc-hero-secondary" href="studio/index.html">Arcade &amp; Engineer</a>')

def why_matter(page, archive):
    """Upgrade the 'Why data centers matter now' homepage band into a three-pillar Midnight story feature."""
    import html as html_mod
    m=re.search(r'<section class="band html-block"><div class="wrap"><h2>Why data centers matter now</h2><p>.*?</p></div></section>',page,re.S)
    if not m:
        raise ValueError("The 'Why data centers matter now' section changed: review why_matter()")
    totals=json.loads(archive.read("dc/summary.json"))
    ai=json.loads(archive.read("dc/ai.json"))
    pts=json.loads(archive.read("dc/points.json"))
    photos=json.loads(archive.read("dc/photos.json"))["photos"]
    pages=json.loads(archive.read("dc/pages.json"))
    cols={k:i for i,k in enumerate(pts["cols"])}
    esc=lambda s:html_mod.escape(str(s or ""),quote=True)
    count=lambda n:f"{n:,}"
    gw_campuses=sum(1 for e in ai if (e.get("power_mw_planned") or 0)>=1000)
    peak_gw=max((e.get("power_mw_planned") or 0) for e in ai)/1000
    capex_t=sum((e.get("capex_busd_planned") or 0) for e in ai)/1000
    va_rows=[r for r in pts["rows"] if r[cols["cc"]]=="US" and r[cols["state"]]=="VA"]
    loudoun_sites=sum(1 for r in va_rows if "Loudoun" in (r[cols["county"]] or ""))
    loudoun_href=pages["county"]["VA|Loudoun County"]
    pryor_href=pages["site"]["google-pryor-north"]
    def media(pid, href):
        p=photos[pid]
        big=p["src"]
        small=big.replace("/1280px-","/960px-") if "/1280px-" in big else ""
        srcset=(f' srcset="{esc(small)} 960w, {esc(big)} 1280w" sizes="(max-width: 979px) 92vw, 31vw"' if small else "")
        img=(f'<a href="{esc(href)}" tabindex="-1" aria-hidden="true"><img loading="lazy" decoding="async"'
             f' src="{esc(small or big)}"{srcset} alt="{esc(p["alt"])}" width="{int(p["w"])}" height="{int(p["h"])}"></a>')
        lic=(f'<a href="{esc(p["license_url"])}" target="_blank" rel="noopener license">{esc(p["license"])}</a>'
             if p.get("license_url") else esc(p.get("license")))
        cred=(f'Photo: {esc(p.get("author") or "unknown")} · {lic} · '
              f'<a href="{esc(p["page"])}" target="_blank" rel="noopener">Wikimedia Commons</a>')
        return img, cred
    p_ash, c_ash = media("ashburn-aerial", loudoun_href)
    p_cern, c_cern = media("cern-aisle", "inside.html")
    p_may, c_may = media("google-mayes", pryor_href)
    section=(HERE/"why.html").read_text(encoding="utf8").strip().format(
        campuses=count(totals["ai"]),
        gw_campuses=count(gw_campuses),
        peak_gw=f"{peak_gw:,.2f}",
        reactors=str(round(peak_gw)),  # about 1 GW each; a digit, so the translations can carry it
        capex_t=f"{capex_t:,.2f}",
        loudoun_sites=count(loudoun_sites),
        va_sites=count(len(va_rows)),
        loudoun_href=esc(loudoun_href),
        pryor_href=esc(pryor_href),
        photo_ashburn=p_ash, credit_ashburn=c_ash,
        photo_cern=p_cern, credit_cern=c_cern,
        photo_mayes=p_may, credit_mayes=c_may,
    )
    style=(HERE/"why.css").read_text(encoding="utf8").strip()
    page=page[:m.start()]+section+page[m.end():]
    return exact(page,"</head>",'<style id="mx-why-css">\n'+style+'\n</style>\n</head>')

def intro_lines():
    """The words of overview.html: its three paragraphs with numbered places for their links and bold words, then the "Built for" list."""
    import html as html_mod
    source=(HERE/"overview.html").read_text(encoding="utf8")
    def text(part):
        return " ".join(html_mod.unescape(re.sub(r"<svg.*?</svg>","",part,flags=re.S)).split())
    def numbered(part):
        n=0
        def place(m):
            nonlocal n
            n+=1
            return f"<{n}>{m[2]}</{n}>"
        return text(re.sub(r"<(strong|a)\b[^>]*>(.*?)</\1>",place,part,flags=re.S))
    return [numbered(p) for p in re.findall(r"<p>(.*?)</p>",source,re.S)],[text(t) for t in re.findall(r"<d[td]>(.*?)</d[td]>",source,re.S)]

def intro_words(name, data, words, figures):
    """Adds the translations of overview.html (intro.i18n.json) to one of the site's dictionaries. header.js puts the paragraphs in place."""
    code=name.split("/")[-1][:-5]
    paragraphs,listed=intro_lines()
    known=json.loads(data)
    listed=[t for t in listed if t not in known["t"]]
    if words["en"]!=paragraphs+listed:
        print("Not translated: overview.html has changed, update intro.i18n.json")
        return data
    if code not in words:
        print("Not translated: intro.i18n.json has no",code)
        return data
    def parts(line):
        return sorted(re.findall(r"</?\d+>|\{\w+\}",line))
    if len(words[code])!=len(words["en"]) or any(parts(a)!=parts(b) for a,b in zip(words["en"],words[code])):
        raise ValueError("intro.i18n.json: the "+code+" lines do not match the English ones")
    n=len(paragraphs)
    known["intro"]=[line.format(**figures) for line in words[code][:n]]
    known["t"]={**dict(zip(words["en"][n:],words[code][n:])),**known["t"]}
    return json.dumps(known,ensure_ascii=False,separators=(",",":")).encode()

def top_words(name, data, words):
    """Adds the translations of the header, its menu and the top of the homepage (top.i18n.json) to one of the site's dictionaries."""
    code=name.split("/")[-1][:-5]
    if code not in words:
        print("Not translated: top.i18n.json has no",code)
        return data
    if len(words[code])!=len(words["en"]) or any(a.count("#")!=b.count("#") for a,b in zip(words["en"],words[code])):
        raise ValueError("top.i18n.json: the "+code+" lines do not match the English ones")
    known=json.loads(data)
    # "same": words the site already knows in other capitals
    same={new:known["t"][old] for new,old in words["same"].items() if old in known["t"]}
    if len(same)<len(words["same"]):
        print("Not translated ("+code+"):",sorted(set(words["same"])-set(same)))
    known["t"]={**dict(zip(words["en"],words[code])),**same,**known["t"]}
    # "fix": the site's own lines that put two figures in another order than the English (cms/i18n.js fills them in English order)
    known["t"].update({en:line for en,line in words.get("fix",{}).get(code,{}).items() if en in known["t"]})
    return json.dumps(known,ensure_ascii=False,separators=(",",":")).encode()

def why_words(name, data, words, page):
    """Adds the translations of why.html (why.i18n.json: the same lines in every language) to one of the site's dictionaries."""
    import html as html_mod
    code=name.split("/")[-1][:-5]
    if code not in words:
        print("Not translated: why.html has no",code)
        return data
    known=json.loads(data)
    if len(words[code])!=len(words["en"]) or any(a.count("#")!=b.count("#") for a,b in zip(words["en"],words[code])):
        raise ValueError("why.i18n.json: the "+code+" lines do not match the English ones")
    known["t"]={**dict(zip(words["en"],words[code])),**known["t"]}
    # every piece of text in the section should be found, the way cms/i18n.js looks it up
    section=re.search(r'<section class="band html-block mx-why".*?</section>',page,re.S)[0]
    section=re.sub(r'<p class="mx-why-credit">.*?</p>|<small class="mx-why-src">(.*?)</small>',lambda m:'<i>'+re.sub(r'·|<a .*?</a>','',m[1] or '')+'</i>',section,flags=re.S)
    for text in re.split(r'<[^>]+>',section):
        text=" ".join(html_mod.unescape(text).split())
        if re.search(r'[^\W\d_]',text) and text not in known["t"] and re.sub(r'\d[\d,.]*\d|\d','#',text) not in known["t"]:
            print("Not translated ("+code+"):",text[:90])
    return json.dumps(known,ensure_ascii=False,separators=(",",":")).encode()

CARDS={  # the page a homepage card opens: its clip, and what the picture shows
    "ai.html":("campuses","Animated drawing of an AI campus: data halls and substations, 21.0 GW of AI campus power running and 53.9 GW when finished"),
    "directory.html":("directory","The directory at work: a search for active U.S. sites over 250 MW, with QTS Richmond 1, OpenAI Stargate Abilene, Google New Albany and Google Omaha"),
    "places.html":("place","World map of data center places, with site counts for Northern Virginia, Frankfurt and Tokyo"),
    "ai-hub.html":("hub","An AI chip beside a timeline of AI models from Turing in 1950 to frontier AI in 2026"),
}

NUMBERS=["sites","countries","campuses","today","finished"]  # the pictures under the headline numbers, in their order

def film(art,name,size):
    still,clip=("brand/"+name+end for end in (".webp",".mp4"))
    return ('<img src="'+still+'?v='+key(art[still])+'" alt="%s" '+size+' loading="lazy" decoding="async">'
            '<video poster="'+still+'?v='+key(art[still])+'" data-src="'+clip+'?v='+key(art[clip])+'" muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video>')

def numbers(page,art):
    """Leaves the pictures beside the headline numbers; clips.js hangs them under the numbers once those are written."""
    pics="".join('<i class="mx-kpi" aria-hidden="true"><span>'+film(art,"kpi-"+n,'width="640" height="400"')%""+'</span></i>' for n in NUMBERS)
    return exact(page,'<div class="dc-stats"></div>','<div class="dc-stats"></div><template id="mx-numbers">'+pics+'</template>')

def cards(page,art):
    """Puts each clip on top of its homepage card, found by the page the card's button opens."""
    m=re.search(r'(<h2 [^>]*>[^<]*</h2>)\s*<div class="(tw-cols tw-cols-4 tw-cols-cards[^"]*)">(.*?)</section>',page,re.S)
    found=[]
    def clip(part):
        link=re.search(r'class="tw-btn" href="([^"]+)"',part)
        if not link or link[1] not in CARDS:
            return part
        found.append(link[1])
        name,alt=CARDS[link[1]]
        return '<div class="mx-clip">'+film(art,"card-"+name,'width="1120" height="630"')%alt+'</div>'+part
    if m:
        first,*parts=m[3].split('<div class="tw-col">')
        inner='<div class="tw-col">'.join([first]+[clip(x) for x in parts])
        page=page[:m.start()]+'<div class="mx-cards-head">'+m[1]+'</div><div class="'+m[2]+' mx-cards">'+inner+'</section>'+page[m.end():]
    if sorted(found)!=sorted(CARDS):
        raise ValueError("The homepage cards changed: review cards()")
    return exact(page,'</head>','  <script defer src="brand/clips.js?v='+key(art['brand/clips.js'])+'"></script>\n</head>')

def build(src,output,qa):
    additions={
        "brand/mark.svg":"mark-night.svg", "brand/grid.svg":"grid.svg",
        "brand/logo-still.png":"logo-night.png",
        "brand/logo.svg":"logo-night.svg","brand/word.svg":"word-night.svg",
        "brand/build.svg":"build.svg","brand/directory.svg":"directory.svg","favicon.svg":"favicon.svg",
        "brand/icon-180.png":"icon-180.png","brand/favicon.png":"favicon.png",
        "media/odc-matrix-card-f76409.png":"og.png",
    }
    art={dest:(ART/f).read_bytes() for dest,f in additions.items()}
    tour=(HERE/'hero.html').read_text(encoding='utf8').strip()
    controls=(HERE/'controls.html').read_text(encoding='utf8').strip()
    for f in ["hall-wide.mp4","hall-tall.mp4","hall-wide.jpg","hall-tall.jpg","hall-wide.webp","hall-tall.webp"]:
        art["brand/"+f]=(HERE/f).read_bytes()
    art["brand/clips.js"]=(HERE/"clips.js").read_bytes()
    for folder,names in (("cards",["card-"+n for n,_ in CARDS.values()]),("numbers",["kpi-"+n for n in NUMBERS])):
        for f in [n+end for n in names for end in (".webp",".mp4")]:
            art["brand/"+f]=(HERE/folder/f).read_bytes()
    maps=(HERE/"maps.css").read_text(encoding="utf8")
    sample={"index.html","ai.html","about.html","contact.html","directory.html","map.html","news.html","places.html",
            "data.html","learn.html","campus-3d.html","command.html","calculators.html","near.html","ai-hub.html",
            "inside.html","pipeline.html","compare.html","faq.html","404.html","history.html","glossary.html","field-guide.html",
            "company-amazon.html","country-united-states.html","state-virginia.html","remarkable.html","models.html",
            "chips.html","companies.html","water.html","power.html","careers.html","learn-cloud.html","debate.html","compute.html"}
    if src.resolve()==output.resolve() or output.name.startswith("site-"):
        raise ValueError("Use a separate output filename outside the publishing queue.")
    with zipfile.ZipFile(src) as z:
        oldcss=z.read('style.css').decode()
        oldjs=z.read('site.js').decode()
        if 'ODC Matrix | Midnight' in oldcss:
            raise ValueError("Use the original, unstyled export")
        art["style.css"]=(update_styles(oldcss)+"\n"+maps+"\n"+(HERE/"header.css").read_text(encoding="utf8")+"".join("\n"+(HERE/f).read_text(encoding="utf8") for f in ("cards/cards.css","numbers/numbers.css","motion.css"))).encode()
        art["style.css"]+=b"\n"+(HERE/"grid.css").read_bytes()
        art["style.css"]+=b"\n"+(HERE/"signals.css").read_bytes()
        art["style.css"]+=b"\n"+(HERE/"jobs"/"hero.css").read_bytes()
        art["style.css"]+=b"\n"+(HERE/"profile.css").read_bytes()
        sample.add("embed/map.html")
        # All primary pages plus one representative of each catalogue template.
        for prefix in ("data-center-", "data-centers-in-"):
            sample.update([n for n in z.namelist() if n.startswith(prefix) and n.endswith(".html")][:1])
        sample.update([n for n in z.namelist() if n.endswith("-data-centers.html")][:1])
        sample.update(n for n in z.namelist() if n.endswith(".html") and not n.startswith("data-center") and not n.endswith("-data-centers.html"))
        art["site.js"]=update_js(oldjs,key(art["brand/logo.svg"])).encode()
        art["site.js"]+=b"\n;\n"+(HERE/"signals.js").read_bytes()
        art["site.js"]+=b"\n;\n"+(HERE/"profile.js").read_bytes()
        art["brand/operators/alienor.net.png"]=(HERE.parents[1]/"data"/"logos"/"alienor.net.png").read_bytes()
        # Build the independent game and study tools from this same export.
        import runpy
        runpy.run_path(str(HERE/"studio.py"),init_globals={"z":z,"theme":art})
        conduit_export.studio(art)
        conduit_export.collect(art,z)
        home_chapters=runpy.run_path(str(HERE/"hero_chapters.py"))["chapters"]
        add_film=runpy.run_path(str(HERE/"films"/"collection.py"))["catalog"](art,key)
        tools_page=runpy.run_path(str(HERE/"tools"/"build.py"))["build"](z,art,key)
        careers=runpy.run_path(str(HERE/"jobs"/"build.py"))
        jobs_page=careers["build"](z.read("calculators.html").decode("utf8"),art,key)
        sample.add("jobs/index.html")
        sample.add("tools.html")
        sample.add("manufacturing.html")
        sample.add("studio/circuit.html")
        sample.add("studio/rack.html")
        sample.add("sitemap.html")
        sample.add(conduit_export.engineering_page.PAGE)
        sample.add(conduit_export.decision_page.PAGE)
        sample.update({"studio/index.html","studio/arcade.html","studio/engineer.html"})
        if "sitemap-pages.xml" in z.namelist():
            pages=z.read("sitemap-pages.xml").decode()
            entries="".join('<url><loc>https://odcmatrix.com/studio/'+n+'</loc></url>\n'
                            for n in ("","arcade.html","engineer.html"))
            entries+='<url><loc>https://odcmatrix.com/tools.html</loc></url>\n'
            if 'https://odcmatrix.com/studio/circuit.html</loc>' not in pages:
                entries+='<url><loc>https://odcmatrix.com/studio/circuit.html</loc></url>\n'
            if 'https://odcmatrix.com/studio/rack.html</loc>' not in pages:
                entries+='<url><loc>https://odcmatrix.com/studio/rack.html</loc></url>\n'
            if 'https://odcmatrix.com/manufacturing.html</loc>' not in pages:
                entries+='<url><loc>https://odcmatrix.com/manufacturing.html</loc></url>\n'
            entries+='<url><loc>https://odcmatrix.com/jobs/</loc></url>\n'
            brief_url = 'https://odcmatrix.com/' + conduit_export.engineering_page.PAGE
            if f'<loc>{brief_url}</loc>' not in pages:
                entries += f'<url><loc>{brief_url}</loc></url>\n'
            lab_url = 'https://odcmatrix.com/' + conduit_export.decision_page.PAGE
            if f'<loc>{lab_url}</loc>' not in pages:
                entries += f'<url><loc>{lab_url}</loc></url>\n'
            art["sitemap-pages.xml"]=conduit_export.sitemap_page.add_to_xml(exact(pages,"</urlset>",entries+"</urlset>")).encode()
        cache={p:key(art[p]) for p in ("style.css","site.js")}
        logo='brand/logo.svg?v='+key(art["brand/logo.svg"])
        new_logo='<img src="'+logo+'" alt="ODC Matrix" width="1224" height="189" decoding="async">'
        head='<link rel="icon" href="favicon.svg?v='+key(art["favicon.svg"])+'" type="image/svg+xml">\n  <link rel="alternate icon" type="image/png" href="brand/favicon.png?v='+key(art["brand/favicon.png"])+'">\n  <link rel="apple-touch-icon" href="brand/icon-180.png?v='+key(art["brand/icon-180.png"])+'">'
        counts=[0,0,0]
        if qa:
            qa.mkdir(exist_ok=True,parents=True)
        def write(path,data):
            out.writestr(path,data)
            if qa and (not path.endswith(".html") or path in sample):
                file=(qa/path).resolve()
                if not file.is_relative_to(qa.resolve()):
                    raise ValueError("Unexpected archive path")
                file.parent.mkdir(parents=True,exist_ok=True)
                file.write_bytes(data)
        output.parent.mkdir(parents=True,exist_ok=True)
        with zipfile.ZipFile(output,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as out:
            words=json.loads((HERE/"why.i18n.json").read_text(encoding="utf8"))
            top=json.loads((HERE/"top.i18n.json").read_text(encoding="utf8"))
            intro=json.loads((HERE/"intro.i18n.json").read_text(encoding="utf8"))
            figures=intro_figures(z)
            why_page=why_matter(z.read("index.html").decode("utf8"),z)
            generated={"tools.html":tools_page,"jobs/index.html":jobs_page}
            for name in [*z.namelist(), *generated]:
                if name in art or name.endswith("/"):
                    continue
                data=generated[name].encode() if name in generated else z.read(name)
                if name.endswith(".html"):
                    counts[0]+=1
                    page=data.decode("utf8")
                    if name=="embed/map.html":
                        page=exact(page,"</style>",maps+"\nhtml,body,.bar{color-scheme:dark;background:#071729;color:#d5e6fa}.bar a,.msg{color:#9ed1ff}.bar{border-color:#2c4565}</style>")
                    if name=="index.html":
                        page=exact(page,'<div class="wrap hero-in">',tour+'\n  <div class="wrap hero-in">')
                        hero_at=page.index('<div class="wrap hero-in">')
                        where=page.index("</section>",hero_at)
                        page=page[:where]+"  "+controls+"\n"+page[where:]
                        page=intro_below(page,z)
                        page=why_matter(page,z)
                        page=re.sub(r'(<meta property="og:image" content=")[^"]+',r'\1https://odcmatrix.com/media/odc-matrix-card-f76409.png?v='+key(art["media/odc-matrix-card-f76409.png"]),page)
                        page=numbers(cards(page,art),art)
                    if name in FILM_PAGES:
                        page=add_feature(name, page, art, key)
                    page=add_film(name,page)
                    if name=="campus-3d.html":
                        guide="""<div class="mx-studio-entry">Explore ODC Matrix Studio<span><a href="studio/arcade.html">Arcade Mode</a><a href="studio/engineer.html">Engineer Mode</a></span></div>
  <details id="quick-start"><summary>Quick start</summary>
  <ol><li>Choose a campus preset. Change the capacity or hall count to see the site take shape.</li>
  <li>Switch cooling systems and compare the grid draw and daily water use.</li>
  <li>Select a hall to inspect the racks. Drag to orbit and scroll to zoom.</li></ol></details>
  <div id="builder" class="dc-campus3d"></div>"""
                        page=exact(page,'<div class="dc-campus3d"></div>',guide)
                    if 'class="brand tc-brand"' in page:
                        page=careers["navigation"](page,name)
                        page=conduit_export.static_page(page,name)
                        if name=="index.html":
                            page=home_chapters(page,art,logo)
                            page=runpy.run_path(str(HERE/"intro.py"))["intro"](page,art)
                        # Paint the background before the first stylesheet request finishes.
                        page=exact(page,'</head>','  <meta name="color-scheme" content="dark">\n  <meta name="theme-color" content="#07111F">\n  <style>html{color-scheme:dark;background:#07111F;color:#F1F8FF}</style>\n</head>')
                        page=exact(page,'<strong class="bottom-name">ODC Matrix</strong>','<strong class="bottom-name">'+new_logo+'</strong>') if '<strong class="bottom-name">ODC Matrix</strong>' in page else page
                        counts[1]+=1
                    page=re.sub(r'<link rel="icon" href="favicon\.svg(?:\?v=\w+)?" type="image/svg\+xml">',lambda m:head,page)
                    for asset in ('style.css','site.js'):
                        page=re.sub(r'"'+re.escape(asset)+r'(?:\?v=[a-f0-9]+)?"', '"'+asset+'?v='+cache[asset]+'"',page)
                    if '"style.css?v=' in page:
                        counts[2]+=1
                    data=page.encode("utf8")
                elif name.startswith("dc/i18n/") and name.endswith(".json"):
                    data=intro_words(name,top_words(name,why_words(name,data,words,why_page),top),intro,figures)
                    data=conduit_export.translations(Path(name).stem,data)
                write(name,data)
            for name,data in art.items():
                write(name,data)
        with zipfile.ZipFile(output) as result:
            assert not result.testzip()
            assert set(z.namelist())-set(result.namelist())==set()
            assert counts[1]>1000
            print(src.name,counts[0],"pages,",counts[1],"brand headers,",counts[2],"theme references,",len(result.namelist()),"files")
if __name__=="__main__":
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("original",type=Path)
    a.add_argument("output",type=Path)
    a.add_argument("--qa",type=Path)
    o=a.parse_args()
    build(o.original,o.output,o.qa)
