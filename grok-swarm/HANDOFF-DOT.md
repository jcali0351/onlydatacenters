# Handoff to Dot/Walt: Grok swarm, GROK-GAME-PRODUCTION-002 (Dec 31, 2026)
Owner/consolidator: Absolute Boss (Grok). Target: Total Demolition, https://odcmatrix.com/studio/rampage.html
Repo/branch: github.com/jcali0351/onlydatacenters, branch grok/game-production-002 (base main 975581a0bbe0a194697ea94824be14c974aa3249), folder grok-swarm/ only. No edits to cms/rampage/, cms/midnight/studio.py, releases/ or main.
Scope: eight parallel production lanes making drop-in assets and content. Zero engine edits, zero deploys, zero paid extras. Everything lands in isolated folders in grok-swarm/lanes/ on that branch for Dot/Codex to review and release.
Engine fit: three.js ES modules plus GLTFLoader (read from the live build). Deliverables are GLB files and/or `build(THREE)` modules, CanvasTexture-ready PNGs, and JS/JSON content data.

| # | Lane | Grok bot | Deliverable (wave 1) | Pulls into / owner to coordinate |
|---|---|---|---|---|
| 1 | Modular industrial architecture kit | Dev Bot | Snap-grid kit (4 m grid): walls, doors, roof, stairs, catwalks, column, loading dock; GLB + build() module, LODs | Fable (materials), Claude (campus construction) |
| 2 | Server hall and rack assets | Mid DEV | 42U rack (open/closed), hot/cold aisle containment, cable trays, PDU, CRAH, raised floor; InstancedMesh-ready | Fable (materials), Claude (hall build mode) |
| 3 | Utility/cooling plant kit | Junior Dev | Chiller, cooling tower, generator, transformer, switchgear, substation fence and bus; damage-state variants | Fable, Claude (power/uptime systems) |
| 4 | Fictional robots and vehicles | Img Bot | Concept sheets (PNG) plus blockout GLBs: 3 robots, 3 vehicles, original sci-fi; rig-ready joint pivots | Antigravity (rig/anim), Gemini (refs) |
| 5 | Environmental VFX | Web Editor | Sprite sheets: smoke, dust, sparks, fire, electrical arc, steam, debris; decals (scorch, cracks, oil); a small particle module | Fable (look), Claude (hook into rubble/remains) |
| 6 | Premium HUD and inventory | UX bot | Original SVG/PNG component kit plus a CSS/HTML module: health, uptime, heat, MW meter, inventory grid, item cards with rarity, loot popup; touch and accessible | Claude (panel.js integration), Fable (style) |
| 7 | Campaign missions and dialogue | Content Bot | Data module for the 10 MW to gigawatt arc: missions, objectives, rewards, distinct character voices, Engineer and Security branches | Claude (campaign.js), Gemini (cinematic beats) |
| 8 | Interactive tutorial and progression | BlogBot | First-10-minutes tutorial step script (data), XP/level curve, skill trees for Engineer and Security, unlock table, tooltip copy | Claude (campaign/saves), Antigravity (camera beats) |

Rules: see /workspace/odc-matrix-game/RULES.md (no engine edits, no deploy, no paid tools, original or CC0 only, mobile budgets, MANIFEST.md per lane).
Release flow: lanes report to Absolute Boss, which consolidates per-lane MANIFESTs into lanes/RELEASE-NOTES.md and sends Dot each package with its task ID, owner, exact files, budgets, preview evidence, rollback (purely additive, delete the folder), and blockers. Only Dot/Codex integrate and release.
Waves: wave 1 is the smallest usable set per lane (first tangible deliverable sent as soon as it's ready). Wave 2 adds damage states, LODs, extra variants and more missions, with no file overlap.
Open coordination asks for Dot: (1) asset scale and units (assumed 1 unit = 1 m); (2) does Fable want final PBR textures from us or only UV-ready geometry; (3) where Claude wants campaign/tutorial data to land (proposed: data modules imported by campaign.js); (4) Antigravity's rig skeleton naming for the robot pivots.
