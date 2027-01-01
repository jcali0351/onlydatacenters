#!/usr/bin/env python3
"""Where every texture in Total Demolition came from and what licence it carries.

  python tools/td_ledger.py         writes cms/rampage/TEXTURES.md and cms/rampage/TEXTURES.json
  python tools/td_ledger.py check   writes nothing; exits 1 if either file no longer matches the repository

It reads every picture and every model in cms/cast, and every place the game's code makes a texture, and joins them to
the facts below. The facts are written by hand from the notes in this repository and from Poly Haven's published file
list. Nothing is guessed: what the repository does not say is recorded as not said. A file or a texture with no fact
stops the run, so a new one cannot be added without a line here. Standard library only.
"""
import base64, hashlib, json, re, struct, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CAST, GAME = ROOT / "cms" / "cast", ROOT / "cms" / "rampage"
CHECKED = "2026-12-31"
CC0 = "CC0 1.0 Universal"
LICENCES = {
    CC0: "https://creativecommons.org/publicdomain/zero/1.0/ (Poly Haven's own statement: https://polyhaven.com/license)",
}

# How much is on record. Every file and every model group carries one of these.
RECORD = {
    "verified": "Source, author and licence are on record, and the file, or the originals it was built from, matched the publisher's own hashes on " + CHECKED + ".",
    "noted": "Source, licence setting and hashes are written in an earlier note in this repository. Not checked again here.",
    "own": "Made for this project, in code or by the project's owner. No outside source.",
    "partial": "A note names the source, but the terms are incomplete. Needs John's confirmation.",
    "missing": "The repository does not say where it came from. Needs John's confirmation.",
}

# Poly Haven's own files, unchanged. Size and MD5 are the ones Poly Haven publishes for each address
# (https://api.polyhaven.com/files/<asset>, read 2026-12-31); authors are from https://api.polyhaven.com/info/<asset>.
PUBLISHED = {
    "asphalt_02_Diffuse.jpg": dict(asset="asphalt_02", name="Asphalt 02", authors=["Rob Tuytel"], bytes=731707, md5="fa19772d4817754c3efab708c651f5a8",
        url="https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/asphalt_02_diff_1k.jpg",
        what="Road photo, colour, 1K. The game paints it into the roads on the Low tier and until the material layers have loaded."),
    "grass_ground_Diffuse.jpg": dict(asset="grass_ground", name="Grass Ground", authors=["Charlotte Baglioni"], bytes=876584, md5="299047258586c762735b7284d3c662c3",
        url="https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grass_ground/grass_ground_diff_1k.jpg",
        what="Grass photo, colour, 1K. The game paints it into the lawns on the Low tier and until the material layers have loaded."),
    "brown_mud_03_Diffuse.jpg": dict(asset="brown_mud_03", name="Brown Mud 03", authors=["Rob Tuytel"], bytes=526262, md5="b99d14c26debf660457b9497f2facec6",
        url="https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/brown_mud_03/brown_mud_03_diff_1k.jpg",
        what="Soil photo, colour, 1K. Used by the campaign (cms/campus3d.js), not by Total Demolition."),
    "fir_tree_01_twig_diff.jpg": dict(asset="fir_tree_01", name="Fir Tree 01", authors=["Rob Tuytel (photography)", "Rico Cilliers (modelling)"], bytes=371741, md5="d267b1117a5d6dbbbd620bd997fb498e",
        url="https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/fir_tree_01/fir_tree_01_twig_diff_1k.jpg",
        what="Fir twig, colour, 1K. Used by the campaign, not by Total Demolition."),
    "fir_tree_01_twig_alpha.jpg": dict(asset="fir_tree_01", name="Fir Tree 01", authors=["Rob Tuytel (photography)", "Rico Cilliers (modelling)"], bytes=274407, md5="9a681881886a9889f662bcfc2db42a97",
        url="https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/fir_tree_01/fir_tree_01_twig_alpha_1k.jpg",
        what="Fir twig, cut-out mask, 1K. Used by the campaign, not by Total Demolition."),
    "tree_small_02_leaves_diff.jpg": dict(asset="tree_small_02", name="Tree Small 02", authors=["Rico Cilliers"], bytes=340003, md5="315cbc2cebfb399e649ccd39112c109a",
        url="https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/tree_small_02/tree_small_02_leaves_diff_1k.jpg",
        what="Leaves, colour, 1K. Used by the campaign, not by Total Demolition."),
    "tree_small_02_leaves_alpha.jpg": dict(asset="tree_small_02", name="Tree Small 02", authors=["Rico Cilliers"], bytes=245083, md5="d36f9fbfa91af8dc1bca0cbafee70070",
        url="https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/tree_small_02/tree_small_02_leaves_alpha_1k.jpg",
        what="Leaves, cut-out mask, 1K. Used by the campaign, not by Total Demolition."),
    "kloofendal_48d_partly_cloudy_puresky_hdri.hdr": dict(asset="kloofendal_48d_partly_cloudy_puresky", name="Kloofendal 48d Partly Cloudy (Pure Sky)",
        authors=["Greg Zaal (original)", "Jarod Guest (sky edits)"], bytes=1435119, md5="c69498687e876bf68d2a8b8a62234eb9",
        url="https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloofendal_48d_partly_cloudy_puresky_1k.hdr",
        what="The sky, 1K high-range panorama. It is the backdrop and what every surface mirrors."),
}

# The other pictures in cms/cast that are not material layers.
OTHER = {
    "odc-logo.jpg": dict(record="own", source="The ODC Matrix logo on a dark ground. The logo is the owner's artwork (tools/make_logo.py says so); this JPEG came in with commit b9f5add.",
        licence="The project's own mark", what="Shown on the tablet's screen (cms/rampage/campaign.js, missions.js).", missing=None),
    "leena.jpg": dict(record="missing", source="Not written. A portrait of the campaign engineer Leena, added in commit c51bbba. It shows the model in cms/cast/leena.glb.",
        licence="Not recorded", what="Campaign portrait. Total Demolition does not load it.", missing="who rendered it, from what, and under what terms"),
    "morgan.jpg": dict(record="missing", source="Not written. A portrait of the campaign engineer Morgan, added in commit c51bbba. It shows the model in cms/cast/morgan.glb.",
        licence="Not recorded", what="Campaign portrait. Total Demolition does not load it.", missing="who rendered it, from what, and under what terms"),
}

MESHY_PRIVATE = "Meshy output under the Private licence setting, as the note records"
# Every model in cms/cast that carries pictures belongs to exactly one group.
# The KIT-002 parts whose files carry a label picture: every level of a part that has one, as tools/td-kit2.built.json lists them.
def _kit2():
    f = ROOT / "tools" / "td-kit2.built.json"
    if not f.exists(): return []
    out = []
    for e in json.loads(f.read_text(encoding="utf-8"))["parts"].values():
        if e["pictures"]: out += [l["file"][:-4] for l in e["levels"] if l["lod"] < 2]
    return sorted(out)


KIT2 = _kit2()
GROUPS = [
    dict(id="facades", title="Town facades", record="noted", files=["town-facades"],
        source="Poly Haven: Modular Urban Apartments Facade and Modular Factory Facade by James Ray Cock, Modular Fire Escape by Juniix. One atlas of eight 1K colour maps.",
        licence=CC0, evidence="cms/rampage/TOWN-ASSETS.md: pages, authors, and the size and SHA-256 of every original"),
    dict(id="robots", title="Spider and rack robots (GAME-012)", record="noted", files=["bot-spider", "bot-spider-mid", "bot-spider-mini", "bot-rack", "bot-rack-mid"],
        source="Meshy, John's account, generated 2026-12-30. Two models.", licence=MESHY_PRIVATE,
        evidence="cms/rampage/ROBOT-ASSETS.md: Meshy task ids, and SHA-256 of the source archive, both originals and every file"),
    dict(id="scenery", title="Skyline towers and locomotive (GAME-005)", record="noted", files=["sky-glass", "sky-deco", "sky-concrete", "sky-black", "sky-round", "train-loco"],
        source="Meshy, John's account, generated 2026-12-30, from text prompts and generated pictures only. Six models.", licence=MESHY_PRIVATE,
        evidence="cms/rampage/SCENERY-ASSETS.md: SHA-256 of every original and every file"),
    dict(id="trees", title="Street trees (GAME-006)", record="noted", files=["tree-oak", "tree-maple", "tree-pine", "tree-birch", "tree-cherry"],
        source="Meshy, John's account, generated 2026-12-30. Five models. The leaf pictures are rendered from each model's own geometry and colour (tools/tree_leaf_cards.py).",
        licence=MESHY_PRIVATE, evidence="cms/rampage/TREE-ASSETS.md: SHA-256 of every original and every file"),
    dict(id="vehicles", title="Vans, trucks and train cars (GAME-008, GAME-010)", record="noted",
        files=["van-graffiti", "truck-dump", "train-caboose", "train-tank", "train-wood", "train-blue"],
        source="Meshy, John's account, generated 2026-12-30. Six models.", licence=MESHY_PRIVATE,
        evidence="cms/rampage/VEHICLE-ASSETS.md: SHA-256 of both source archives, every original and every file"),
    dict(id="weapons", title="Weapons, rocket and explosion (GAME-016)", record="partial",
        files=["gun-m4", "gun-ak47", "gun-mp5", "gun-deagle", "gun-m249", "gun-m240", "gun-m2", "gun-smaw", "gun-flame", "smaw-rocket", "blast-core",
               "gun-ak47-lite", "gun-m4-lite", "gun-m240-lite", "gun-flame-lite", "site-sentry"],
        source="Meshy: “John made and supplied the ten weapon-related models and the explosion on Meshy on 31 December 2026, and confirmed he is on a paid plan.” The -lite files and site-sentry are reduced copies.",
        licence="Meshy output on a paid plan; the licence setting is not written", evidence="cms/rampage/WEAPON-ASSETS.md",
        missing="the licence setting these were generated under (the 30 December notes say Private; this one says only “paid plan”), and hashes of the originals"),
    dict(id="remains", title="Remains (GAME-016, GAME-020)", record="partial",
        files=["gore-pool", "gore-pile", "gore-bones", "gore-pool-lite", "gore-pile-lite", "gore-bones-lite", "gore-scrap"],
        source="The note calls them “three gore props John supplied” and does not say where they were made. The -lite files and gore-scrap are reduced from them by tools/gore_lite.mjs.",
        licence="Not recorded", evidence="cms/rampage/WEAPON-ASSETS.md", missing="where the three props were made and under what terms"),
    dict(id="fittings", title="House fittings, campaign props, agents, raiders, two robots and the SUV (GAME-016, GAME-017)", record="partial",
        files=["town-door", "town-window", "town-window-far", "town-porch", "site-generator", "site-barrier", "foe-agent-a", "foe-agent-b", "foe-wasteland", "foe-pyro",
               "bot-riot", "bot-scrap", "car-suv"],
        source="Meshy, as the note labels each one (“John's Meshy models”, “Meshy”). town-window-far is a set of boxes carrying a picture of town-window.",
        licence="Meshy output; plan and licence setting are not written", evidence="cms/rampage/WEAPON-ASSETS.md",
        missing="the date, plan and licence setting, and hashes of the originals"),
    dict(id="early", title="Sprinter, overlord and tank", record="partial", files=["sprinter", "overlord", "tank"],
        source="“sprinter.glb, overlord.glb and tank.glb come from Meshy models, reduced and split into separate limbs (or hull and turret) in Blender.” cms/rampage/ROBOT-ASSETS.md adds that Meshy task 01a2ca01-7d76-738d-9486-a6b1ca689b85 is “a second conversion of the robot already in the game as overlord.glb”.",
        licence="Meshy output; plan and licence setting are not written", evidence="cms/campus3d-assets.md, cms/rampage/ROBOT-ASSETS.md",
        missing="the date, plan and licence setting for sprinter and tank, and whether the 30 December Private setting covers overlord"),
    dict(id="campaign", title="The campaign's cast and hardware, and the copies the game makes of them", record="partial",
        files=["activist", "chair", "councilor", "neighbor", "organizer", "planner", "security", "nightwatch", "leena", "morgan", "crawler", "stalker", "crossover",
               "ai_server", "cdu", "dimm", "gpu", "mainboard", "psu", "rack", "server", "switch",
               "lite-activist", "lite-chair", "lite-councilor", "lite-crawler", "lite-crossover", "lite-neighbor", "lite-organizer", "lite-planner", "lite-security", "lite-stalker",
               "town-activist", "town-chair", "town-councilor", "town-neighbor", "town-organizer", "town-planner",
               "near-activist", "near-chair", "near-councilor", "near-neighbor", "near-organizer", "near-planner", "site-rack", "site-cdu"],
        source="Meshy, in general terms only: “The people, robot designs, dozer, vehicle and hardware references were generated for this project in Meshy.” No file is named. The lite-, town-, near- and site- files are reduced or rigged copies (same note; cms/rampage/WEAPON-ASSETS.md; tools/rig_townspeople.py, tools/near_townspeople.py).",
        licence="Meshy output; account, plan and licence setting are not written", evidence="cms/campus3d-assets.md",
        missing="which model each file is, and the account, date, plan and licence setting"),
    dict(id="branded", title="Tablet and data-center sign", record="partial", files=["tool-tablet", "dc-sign"],
        source="Built in Blender for this game (commit b9f5add, “Branded tablet and lit ODC Matrix signs”). The logo pictures are the project's own mark: {logo}. How the four 512 px surface pictures (metal, rubber_n, glass, brushed) were made is not written.",
        licence="The project's own mark for the logo pictures; not recorded for the four surface pictures", evidence="the files themselves and commit b9f5add",
        missing="how the four 512 px surface pictures were made (drawn in Blender, or taken from somewhere)"),
    dict(id="buildings", title="Landmark buildings (GAME-021)", record="missing",
        files=["bld-barn", "bld-church", "bld-civic", "bld-diner", "bld-firehouse", "bld-giga", "bld-hardware", "bld-hq", "bld-office", "bld-station", "bld-theater"],
        source="Not written. Added in commits 0229dba and 3007e09 (bld-giga, bld-hq). tools/slice_building.py cuts “a finished building” into pieces and does not say where the building came from.",
        licence="Not recorded", evidence="none", missing="where each building was made, by whom, when, and under what terms"),
    dict(id="townsfolk", title="Armed townsfolk (GAME-021)", record="missing",
        files=["foe-beekeeper", "foe-chef", "foe-fisher", "foe-hazmat", "foe-lumber", "foe-mail", "foe-nurse", "foe-officer", "foe-operator", "foe-ranger", "foe-welder"],
        source="Not written. Added in commit 0229dba. They stand on the game's soldier skeleton, which is what tools/rig_enemy.py does to “a T- or A-posed Meshy person”: a hint, not a record.",
        licence="Not recorded", evidence="none", missing="where each was made, by whom, when, and under what terms"),
    dict(id="hero", title="The hero (GAME-021)", record="missing", files=["hero-john"],
        source="Not written. Added in commit 3007e09 (“John as the hero”). tools/rig_hero.py carries the same “Meshy person” header as rig_enemy.py: a hint, not a record.",
        licence="Not recorded", evidence="none", missing="where it was made, from what reference, and under what terms"),
    dict(id="aircraft", title="Helicopter, fighting vehicle and jet (GAME-021)", record="missing", files=["v-heli", "v-ifv", "v-jet"],
        source="Not written. Added in commit 0229dba. tools/split_vehicle.py cuts “a one-piece vehicle” into moving parts and does not say where it came from.",
        licence="Not recorded", evidence="none", missing="where each was made, by whom, when, and under what terms"),
    dict(id="kit2", title="Server parts kit, KIT-002 (GAME-ASSET-FIDELITY-003)", record="own", files=KIT2,
        source="Modelled for this game in Blender by tools/td_kit2_build.py from the numbers in tools/td_kit2/parts. The only pictures are the printed labels, which "
               "tools/td_kit2/labels.py draws: flat colours, made-up codes from a fixed seed, and lettering set in Blender's built-in font (Bfont, which Blender ships for use in "
               "what is made with it). No photograph, scan, download or generated image goes into them. Every name and number on a label is made up for the game.",
        licence="Original work for this project", evidence="tools/td_kit2/labels.py and each part's pictures(); the hash of every label picture is in tools/td-kit2.built.json"),
]

# Every place the game's code makes a texture. The key is the file and the start of the call, as it stands in the code.
RUNTIME = [
    ("cms/cast/actors.js", "CanvasTexture(art)", "Lettering on the placard a townsperson carries (code shared with the campaign).", "drawn in code"),
    ("cms/rampage/arsenal.js", "CanvasTexture(c)", "Weapon effects: muzzle-flash petals, flame plume, bullet hole, blast ring (one maker, several pictures).", "drawn in code"),
    ("cms/rampage/campaign.js", "CanvasTexture((()=>", "Warning mark that floats over campaign equipment.", "drawn in code"),
    ("cms/rampage/campaign.js", "CanvasTexture(tab)", "The tablet's live screen, 512 × 336.", "drawn in code, with cms/cast/odc-logo.jpg"),
    ("cms/rampage/look.js", "WebGLRenderTarget(w,h,", "The frame itself, in high range, before glow and grading.", "the game's own picture"),
    ("cms/rampage/look.js", "WebGLRenderTarget(cw,ch,", "The glow chain: the frame again at half size, several times.", "the game's own picture"),
    ("cms/rampage/loot.js", "CanvasTexture(c)", "Loot beam, its ground ring and the banknote face (one maker, three pictures).", "drawn in code"),
    ("cms/rampage/missions.js", "CanvasTexture(c)", "The screen of the mission tablet, 512 × 336.", "drawn in code, with cms/cast/odc-logo.jpg"),
    ("cms/rampage/panel.js", "CanvasTexture(c)", "Soft shadow under the figure in the character panel.", "drawn in code"),
    ("cms/rampage/rampage.js", "DataTexture(new Uint8Array(12*SKY*SKY)", "A black sky light, 768 × 1024 at one byte a pixel, that stands in until the sky panorama has arrived and is then freed. It lights nothing: "
        "with it the shaders built before the sky comes are the ones used after it. Numbers, not a picture.", "made in code: every byte is zero"),
    ("cms/rampage/rampage.js", "CanvasTexture(gc)", "The town's ground, 4096 px (2048 on a phone). With material layers on it is a flat plan the ground shader reads; otherwise the grass and asphalt photos are painted into it.",
        "drawn in code, with cms/cast/grass_ground_Diffuse.jpg and asphalt_02_Diffuse.jpg"),
    ("cms/rampage/rampage.js", "CanvasTexture(q)", "The street block and the field outside the town, made the same way as the town's ground (one maker, two pictures).",
        "drawn in code, with the same two photos"),
    ("cms/rampage/rampage.js", "CanvasTexture(paper)", "Fir outlines for the far tree line, 192 × 384.", "drawn in code"),
    ("cms/rampage/rampage.js", "CanvasTexture(sheet)", "Twigs and leaf clusters for the crowns of the code-built trees, 256 px.", "drawn in code"),
    ("cms/rampage/rampage.js", "CanvasTexture(blot)", "Ground stain shape, 128 px.", "drawn in code"),
    ("cms/rampage/rampage.js", "CanvasTexture(tc)", "Tread marks, 64 px.", "drawn in code"),
    ("cms/rampage/rampage.js", "DataTexture(data,nb*3", "Table of bone positions for the crowd, baked from the townspeople's animation clips. Numbers, not a picture.", "computed from cms/cast/town-*.glb"),
    ("cms/rampage/rampage.js", "CanvasTexture(c);t.flipY", "New clothes for an enemy: a copy of the model's own colour picture with the uniform and cap re-dyed.", "each enemy model's own picture"),
    ("cms/rampage/rampage.js", "CanvasTexture(ink)", "Shop lettering, 2048 × 1024.", "drawn in code"),
    ("cms/rampage/rampage.js", "CanvasTexture(shade)", "Contact shadow under vehicles and people, 96 px.", "drawn in code"),
    ("cms/rampage/rampage.js", "CanvasTexture(c);t.colorSpace", "Protest-sign lettering, one sheet for all signs (one maker, two sheets).", "drawn in code"),
    ("cms/rampage/rampage.js", "PMREMGenerator(renderer)", "Blurred copies of the sky that surfaces mirror.", "computed from the sky panorama"),
    ("cms/rampage/rampage.js", "WebGLRenderTarget(Math.min(W", "A photograph of each skyline tower, taken in the game and shown in place of the tower.", "rendered from cms/cast/sky-*.glb"),
    ("cms/rampage/robot-bay.js", "PMREMGenerator(renderer)", "The same blurred sky, in the Robot Bay viewer.", "computed from the sky panorama"),
    ("cms/rampage/surfaces.js", "DataArrayTexture(data,size,size,n)", "The material layers packed for the graphics card: colour with height, and normal with roughness (one maker, two stacks).",
        "the 33 cms/cast/surf-*.jpg files"),
]
NOT_EVERYWHERE = {"DataTexture(new Uint8Array(12*SKY*SKY)"}      # made by STEADY-LIGHTS-001; a tree without that change has no such call, and that is not a fault
MAKERS = re.compile(r"\bnew\s+(?:[A-Za-z_$][\w$]*\.)?((?:CanvasTexture|DataTexture|DataArrayTexture|Data3DTexture|CompressedTexture|CompressedArrayTexture|VideoTexture|DepthTexture|FramebufferTexture|CubeTexture|WebGLRenderTarget|WebGLCubeRenderTarget|WebGL3DRenderTarget|WebGLArrayRenderTarget|PMREMGenerator)\()")
PICTURES = {".jpg", ".jpeg", ".png", ".webp", ".hdr", ".exr", ".ktx2", ".basis", ".gif", ".bmp", ".tga", ".avif", ".svg"}
USES = [("pbrMetallicRoughness.baseColorTexture", "colour"), ("pbrMetallicRoughness.metallicRoughnessTexture", "metal and roughness"), ("normalTexture", "normal"),
        ("occlusionTexture", "occlusion"), ("emissiveTexture", "glow")]


def sha(b):
    return hashlib.sha256(b).hexdigest()


def px(b):
    """Width and height of a PNG, JPEG, WebP or Radiance picture, from its header."""
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        return list(struct.unpack(">II", b[16:24]))
    if b[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(b):
            if b[i] != 0xFF:
                i += 1
                continue
            m = b[i + 1]
            if m in (0xFF, 0x00, 0x01, 0xD8) or 0xD0 <= m <= 0xD7:
                i += 1 if m == 0xFF else 2
                continue
            if 0xC0 <= m <= 0xCF and m not in (0xC4, 0xC8, 0xCC):
                h, w = struct.unpack(">HH", b[i + 5:i + 9])
                return [w, h]
            i += 2 + struct.unpack(">H", b[i + 2:i + 4])[0]
    if b[:2] == b"#?":
        m = re.search(rb"[-+]Y (\d+) [-+]X (\d+)", b[:4096])
        if m:
            return [int(m.group(2)), int(m.group(1))]
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP":
        if b[12:16] == b"VP8X":
            return [int.from_bytes(b[24:27], "little") + 1, int.from_bytes(b[27:30], "little") + 1]
        if b[12:16] == b"VP8 ":
            w, h = struct.unpack("<HH", b[26:30])
            return [w & 0x3FFF, h & 0x3FFF]
        if b[12:16] == b"VP8L":
            v = int.from_bytes(b[21:25], "little")
            return [(v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1]
    raise SystemExit("cannot read the size of a picture: " + repr(b[:12]))


def model(path):
    """The pictures inside a .glb: what each is used for, its size and its hash."""
    b = path.read_bytes()
    if b[:4] != b"glTF":
        raise SystemExit("not a binary glTF: " + path.name)
    n = struct.unpack_from("<I", b, 12)[0]
    j, body = json.loads(b[20:20 + n]), 28 + n
    use = {}
    for m in j.get("materials", []):
        for key, word in USES:
            o = m
            for part in key.split("."):
                o = (o or {}).get(part)
            if o is not None:
                t = j["textures"][o["index"]]
                src = t.get("source")
                for e in (t.get("extensions") or {}).values():
                    src = e.get("source", src) if isinstance(e, dict) else src
                use.setdefault(src, [])
                if word not in use[src]:
                    use[src].append(word)
    out = []
    for i, im in enumerate(j.get("images", [])):
        if "bufferView" in im:
            v = j["bufferViews"][im["bufferView"]]
            d = b[body + v.get("byteOffset", 0):body + v.get("byteOffset", 0) + v["byteLength"]]
        elif im.get("uri", "").startswith("data:"):
            d = base64.b64decode(im["uri"].split(",", 1)[1])
        else:
            raise SystemExit(path.name + " points at a picture outside itself: " + str(im.get("uri")))
        out.append({"index": i, "name": im.get("name"), "use": use.get(i, ["not used by a material"]), "type": im.get("mimeType"), "px": px(d), "bytes": len(d), "sha256": sha(d)})
    return {"file": "cms/cast/" + path.name, "bytes": len(b), "sha256": sha(b), "pictures": out}


def sites():
    """Every call in the game's code that makes a texture: file, line, and the start of the call."""
    out = []
    for p in sorted([*GAME.glob("*.js"), *GAME.glob("*.mjs"), *CAST.glob("*.js")]):
        t = p.read_text(encoding="utf-8")
        for m in MAKERS.finditer(t):
            out.append({"file": p.relative_to(ROOT).as_posix(), "line": t.count("\n", 0, m.start()) + 1, "call": t[m.start(1):m.start(1) + 48]})
    return out


def gather():
    built = json.loads((ROOT / "tools" / "td-textures.built.json").read_text(encoding="utf-8"))
    pins = json.loads((ROOT / "tools" / "td-textures.sources.json").read_text(encoding="utf-8"))
    layer_of = {f: (k, L) for k, L in built["layers"].items() for f in L["files"]}
    files, problems = [], []
    for p in sorted(CAST.iterdir()):
        if p.suffix.lower() not in PICTURES:
            continue
        b = p.read_bytes()
        e = {"file": "cms/cast/" + p.name, "bytes": len(b), "sha256": sha(b), "px": px(b)}
        if p.name in layer_of:
            k, L = layer_of[p.name]
            if L["files"][p.name]["sha256"] != e["sha256"]:
                problems.append(p.name + " is not the file tools/td_textures.py built")
            part = {"c": "colour with ambient occlusion folded in", "n": "normal (red, green) and roughness (blue)", "h": "height"}[p.stem[-1]]
            if L["from"].get("asset"):
                a = pins["assets"][L["from"]["asset"]]
                e.update(record="verified", group="layers", layer=k, what="Material layer “" + k + "”: " + part + ", " + str(built["size"]) + " px.",
                         source="Poly Haven: " + a["name"] + " by " + ", ".join(a["authors"]), page=a["page"], licence=CC0,
                         evidence="Built by tools/td_textures.py from originals that matched Poly Haven's published size and MD5 (tools/td-textures.sources.json); hashes of originals and results in tools/td-textures.built.json",
                         made_from=[dict(v, url=a["files"][m]["url"]) for m, v in L["from"]["originals"].items()], processing=L["steps"])
            else:
                e.update(record="own", group="layers", layer=k, what="Material layer “" + k + "”: " + part + ", " + str(built["size"]) + " px.",
                         source="Made in code by " + L["from"]["made"] + ". No photograph or outside file goes into it.", licence="Original work for this project",
                         evidence="tools/td_textures.py; hashes in tools/td-textures.built.json", processing=L["steps"])
        elif p.name in PUBLISHED:
            f = PUBLISHED[p.name]
            if len(b) != f["bytes"] or hashlib.md5(b).hexdigest() != f["md5"]:
                problems.append(p.name + " no longer matches the size and MD5 Poly Haven publishes")
            e.update(record="verified", group="poly-haven", what=f["what"], source="Poly Haven: " + f["name"] + " by " + ", ".join(f["authors"]),
                     page="https://polyhaven.com/a/" + f["asset"], licence=CC0, published={"url": f["url"], "bytes": f["bytes"], "md5": f["md5"]},
                     evidence="Byte for byte the file Poly Haven publishes at that address: same size, same MD5")
        elif p.name in OTHER:
            f = OTHER[p.name]
            e.update(record=f["record"], group="other", what=f["what"], source=f["source"], licence=f["licence"], evidence="the file and its commit")
            if f["missing"]:
                e["missing"] = f["missing"]
        else:
            problems.append(p.name + " has no entry in tools/td_ledger.py")
        files.append(e)
    for name in [*layer_of, *PUBLISHED, *OTHER]:
        if not (CAST / name).exists():
            problems.append(name + " is described in tools/td_ledger.py but is not in cms/cast")

    group_of = {}
    for g in GROUPS:
        for s in g["files"]:
            if s in group_of:
                problems.append(s + ".glb is in two groups")
            group_of[s] = g
    models = []
    for p in sorted(CAST.glob("*.glb")):
        m = model(p)
        g = group_of.get(p.stem)
        if m["pictures"] and not g:
            problems.append(p.name + " carries pictures and has no group in tools/td_ledger.py")
        if g and not m["pictures"]:
            problems.append(p.name + " is in a group but carries no pictures")
        m["group"] = g["id"] if g else None
        m["record"] = g["record"] if g else None
        models.append(m)
    for s in group_of:
        if not (CAST / (s + ".glb")).exists():
            problems.append(s + ".glb is described in tools/td_ledger.py but is not in cms/cast")

    logo = ROOT / "cms" / "midnight" / "art" / "logo-night.png"
    same = logo.exists() and any(q["sha256"] == sha(logo.read_bytes()) for m in models if m["file"].endswith("tool-tablet.glb") for q in m["pictures"])
    logo_note = ("the tablet's is byte for byte cms/midnight/art/logo-night.png, and the sign's face is a 1760 × 286 plate of the same logo" if same
                 else "the tablet's and the sign's are pictures of the ODC Matrix logo")
    groups = [dict({k: v for k, v in g.items() if k != "files"}, source=g["source"].replace("{logo}", logo_note),
                   files=["cms/cast/" + s + ".glb" for s in sorted(g["files"])]) for g in GROUPS]

    runtime, found = [], sites()
    for s in found:
        hit = [r for r in RUNTIME if r[0] == s["file"] and s["call"].startswith(r[1])]
        if len(hit) != 1:
            problems.append(f'{s["file"]}:{s["line"]} makes a texture ({s["call"][:30]}…) with {"no" if not hit else "more than one"} description in tools/td_ledger.py')
            continue
        runtime.append({"file": s["file"], "line": s["line"], "call": hit[0][1], "what": hit[0][2], "made_from": hit[0][3]})
    for r in RUNTIME:
        n = sum(1 for s in found if s["file"] == r[0] and s["call"].startswith(r[1]))
        if n != 1 and not (n == 0 and r[1] in NOT_EVERYWHERE):
            problems.append(f"{r[0]}: expected one texture made by “{r[1]}”, found {n}")
    if problems:
        raise SystemExit("The record cannot be written:\n  " + "\n  ".join(problems))

    count = lambda rows: {k: sum(1 for r in rows if r.get("record") == k) for k in RECORD}
    with_pics = [m for m in models if m["pictures"]]
    summary = {"picture_files": count(files), "models_with_pictures": count(with_pics),
               "pictures_inside_models": {k: sum(len(m["pictures"]) for m in with_pics if m["record"] == k) for k in RECORD},
               "models_without_pictures": sum(1 for m in models if not m["pictures"]), "textures_made_in_code": len(runtime)}
    return {"about": "Source and licence of every texture in Total Demolition. Written by tools/td_ledger.py; do not edit by hand. The readable copy is TEXTURES.md.",
            "checked": CHECKED, "record_levels": RECORD, "licences": LICENCES, "summary": summary, "picture_files": files, "model_groups": groups, "models": models,
            "made_in_code": runtime}


def n(v):
    return f"{v:,}"


def size(p):
    return f"{p[0]} × {p[1]}" if p[0] != p[1] else f"{p[0]} px"


def markdown(d):
    s, files, models = d["summary"], d["picture_files"], d["models"]
    built = json.loads((ROOT / "tools" / "td-textures.built.json").read_text(encoding="utf-8"))
    pins = json.loads((ROOT / "tools" / "td-textures.sources.json").read_text(encoding="utf-8"))["assets"]
    out = []
    w = out.append
    tot = lambda k: sum(s[k].values())
    w("# Textures: source and licence")
    w("")
    w("Every picture Total Demolition ships or makes, with where it came from and the terms it carries. Checked " + d["checked"] + ".")
    w("`tools/td_ledger.py` writes this file and `TEXTURES.json` (the same record, with every hash, for programs) from the files themselves.")
    w("`node cms/rampage/tests/textures.test.mjs` fails when a texture is added, changed or removed without this record following.")
    w("")
    w("Covered: every picture in `cms/cast` (" + str(tot("picture_files")) + " files), every picture inside a model in `cms/cast` (" + str(tot("pictures_inside_models")) +
      " pictures in " + str(tot("models_with_pictures")) + " models) and every texture the game's code makes while it runs (" + str(s["textures_made_in_code"]) + " places).")
    w("The Studio build publishes the whole of `cms/cast`, so files that only the campaign uses are here too.")
    w("Not covered: the campaign's own code and its two atlases (`cms/campus3d-assets.md`), the website's pictures under `cms/midnight`, sound, and fonts.")
    w("")
    w("## Where the record stands")
    w("")
    w("| Record | Meaning | Picture files | Models | Pictures inside models |")
    w("| --- | --- | ---: | ---: | ---: |")
    names = {"verified": "Verified", "noted": "Noted", "own": "Own work", "partial": "Partial", "missing": "Missing"}
    for k, text in d["record_levels"].items():
        w(f"| {names[k]} | {text} | {s['picture_files'][k]} | {s['models_with_pictures'][k]} | {s['pictures_inside_models'][k]} |")
    w(f"| Total | | {tot('picture_files')} | {tot('models_with_pictures')} | {tot('pictures_inside_models')} |")
    w("")
    w(str(s["models_without_pictures"]) + " more models in `cms/cast` carry no picture at all (plain colours only), so they have nothing to record here.")
    w("")
    w("## Needs John's confirmation")
    w("")
    w("Nothing below was found to be wrongly used. The repository simply does not hold the statement, so it cannot be shown. One line from John per item closes it; add it to the item's group in `tools/td_ledger.py` and run the tool.")
    w("")
    i = 0
    for g in d["model_groups"]:
        if g["record"] in ("partial", "missing"):
            i += 1
            w(f"{i}. **{g['title']}** ({len(g['files'])} model{'s' if len(g['files']) > 1 else ''}, {names[g['record']].lower()}). Missing: {g['missing']}.")
    for f in files:
        if f["record"] in ("partial", "missing"):
            i += 1
            w(f"{i}. **`{f['file']}`** ({names[f['record']].lower()}). Missing: {f['missing']}.")
    w("")
    w("Meshy's terms depend on the plan and the licence setting a model was generated under, which is why those two facts are asked for. This file does not interpret Meshy's terms.")
    w("")
    w("## Licences named in this record")
    w("")
    w("- **" + CC0 + "**: " + LICENCES[CC0] + ". A public-domain dedication: the authors waive their rights as far as the law allows, so the work may be copied, changed and sold without asking or crediting. Credits are kept here anyway.")
    w("- **Meshy output**: models and their pictures generated on Meshy. The notes record the account, the date and the licence setting where they were written down.")
    w("- **Own work**: made in this repository's code, or the owner's own artwork.")
    w("")
    w("## Material layers (GAME-MATERIALS-001)")
    w("")
    w(f"{sum(1 for f in files if f['group'] == 'layers')} files, three per layer (`-c` colour, `-n` normal and roughness, `-h` height), {built['size']} px, loaded by `cms/rampage/surfaces.js` on the Medium, High and Ultra tiers.")
    w("Each original was fetched from the address pinned in `tools/td-textures.sources.json` and used only after its size and MD5 matched the ones Poly Haven publishes. The originals are not in this repository.")
    w("")
    w("| Layer | Files | From | Author | Licence | Repeats every | What was done |")
    w("| --- | --- | --- | --- | --- | --- | --- |")
    for k, L in built["layers"].items():
        fr = L["from"]
        src = f"[{pins[fr['asset']]['name']}]({fr['page']})" if fr.get("asset") else "Made in code"
        who = ", ".join(fr.get("authors", [])) or "this project"
        lic = CC0 if fr.get("asset") else "Own work"
        tile = L["tile_m"]
        w(f"| {k} | `surf-{k}-c.jpg`, `-n`, `-h` | {src} | {who} | {lic} | {tile[0]:g} × {tile[1]:g} m | {L['steps']} |")
    w("")
    w("The originals, as Poly Haven publishes them (2K JPEG). SHA-256 of each is in `TEXTURES.json` and `tools/td-textures.built.json`.")
    w("")
    w("| Asset | File | Bytes | MD5 |")
    w("| --- | --- | ---: | --- |")
    for k, L in built["layers"].items():
        for m, o in (L["from"].get("originals") or {}).items():
            w(f"| {L['from']['asset']} | `{o['file']}` | {n(o['bytes'])} | `{o['md5']}` |")
    w("")
    w("## Other pictures in cms/cast")
    w("")
    w("| File | Bytes | Size | What it is | Source | Licence | Record |")
    w("| --- | ---: | --- | --- | --- | --- | --- |")
    for f in files:
        if f["group"] == "layers":
            continue
        src = f["source"] + (f" ([page]({f['page']}))" if f.get("page") else "")
        rec = names[f["record"]] + (": same size and MD5 (`" + f["published"]["md5"] + "`) as [Poly Haven's file](" + f["published"]["url"] + ")" if f.get("published") else "")
        w(f"| `{f['file'][9:]}` | {n(f['bytes'])} | {size(f['px'])} | {f['what']} | {src} | {f['licence']} | {rec} |")
    w("")
    w("## Pictures inside models")
    w("")
    w("A model's pictures came with the model, so they carry the model's source and terms. Sizes are in pixels; the hash is the first 16 digits of the file's SHA-256 (all 64 are in `TEXTURES.json`, with a hash for every picture).")
    by = {m["file"]: m for m in models}
    short = {"colour": "colour", "metal and roughness": "metal/rough", "normal": "normal", "occlusion": "occlusion", "glow": "glow", "not used by a material": "unused"}
    for g in d["model_groups"]:
        w("")
        w(f"### {g['title']}")
        w("")
        w(f"- Record: **{names[g['record']]}**. {g['source']}")
        w(f"- Licence: {g['licence']}.")
        w(f"- Written in: {g['evidence']}.")
        if g.get("missing"):
            w(f"- Missing: {g['missing']}.")
        w("")
        w("| Model | Pictures | Picture bytes | File SHA-256 |")
        w("| --- | --- | ---: | --- |")
        for f in g["files"]:
            m = by[f]
            pics = ", ".join("/".join(short[u] for u in q["use"]) + " " + size(q["px"]) for q in m["pictures"])
            w(f"| `{f[9:]}` | {pics} | {n(sum(q['bytes'] for q in m['pictures']))} | `{m['sha256'][:16]}` |")
    w("")
    w("### Models with no picture")
    w("")
    w(", ".join("`" + m["file"][9:] + "`" for m in models if not m["pictures"]) + ".")
    w("")
    w("## Textures the game makes while it runs")
    w("")
    w("None of these is a file. Each is drawn or computed by the game's own code, so each is the project's own work; the last column says which shipped pictures, if any, go into it.")
    w("")
    w("| Where | Made by | What it is | Made from |")
    w("| --- | --- | --- | --- |")
    for r in d["made_in_code"]:
        w(f"| `{r['file']}:{r['line']}` | `{r['call']}` | {r['what']} | {r['made_from']} |")
    w("")
    w("## Keeping this record true")
    w("")
    w("- New or changed texture: add its fact to `tools/td_ledger.py`, then `python tools/td_ledger.py`. The tool stops if any picture, model or texture-making call has no fact.")
    w("- New material layer: pin the originals in `tools/td-textures.sources.json`, then `python tools/td_textures.py fetch CACHE` and `build CACHE`, then the line above.")
    w("- `python tools/td_ledger.py check` and `node cms/rampage/tests/textures.test.mjs` both fail when the files and this record disagree.")
    w("- Only CC0 sources (Poly Haven, ambientCG) for downloaded textures, as the art brief requires. Nothing downloaded is committed; only what the build tool makes from it.")
    return "\n".join(out) + "\n"


def main(a):
    d = gather()
    texts = {GAME / "TEXTURES.json": json.dumps(d, indent=1, ensure_ascii=False) + "\n", GAME / "TEXTURES.md": markdown(d)}
    if a[:1] == ["check"]:
        stale = [p.name for p, t in texts.items() if not p.exists() or p.read_text(encoding="utf-8").replace("\r\n", "\n") != t]
        print("out of date: " + ", ".join(stale) if stale else "TEXTURES.md and TEXTURES.json match the repository")
        return 1 if stale else 0
    for p, t in texts.items():
        p.write_text(t, encoding="utf-8", newline="\n")
    s = d["summary"]
    print("picture files", s["picture_files"], "\nmodels", s["models_with_pictures"], "\npictures inside models", s["pictures_inside_models"],
          "\nmodels without pictures", s["models_without_pictures"], "| textures made in code", s["textures_made_in_code"])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
