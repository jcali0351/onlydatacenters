---
title: "Total Demolition: Building a 3D Destructible Data-Center Town in Three.js"
seo_title: "Total Demolition Genesis (GAME-001 to 015) | ODC Matrix"
meta: "How ODC Matrix built Total Demolition in Three.js: destructible Cedar Valley, drivable dozer, freight trains, articulated robots, and GAME-001 to GAME-015."
slug: "devjournal-06-total-demolition-genesis-game-001-to-015"
date: "2026-12-30"
status_summary: "DEPLOYED (superseded by live GAME-021 baseline)"
featured_image: "1440x900 live capture of Total Demolition on odcmatrix.com/studio/rampage.html showing the Cedar Valley 3D town backdrop and mode-selection interface."
tags: ["Dev Journal", "Total Demolition", "Three.js", "Game Development", "Arcade"]
---
# Total Demolition: Building a 3D Destructible Data-Center Town in Three.js

> **Summary:** Between December 30 and 31, Total Demolition evolved from an initial Three.js destructible town prototype into a full 3D urban sandbox with exploding vehicles, motion-captured crowds, freight trains, and articulated robots.
>
> **Release Status:** DEPLOYED (superseded by live GAME-021 baseline) | **Milestone Date:** 2026-12-30 | **Proposed Publish Date:** 2027-01-22

![Total Demolition title screen and 3D Cedar Valley town](images/rampage.png)
*Total Demolition live on odcmatrix.com/studio/rampage.html with the 3D Cedar Valley townscape rendered behind the mode selector.*

Most technical reference sites stop at charts and forms. ODC Matrix took a bolder bet: alongside precision engineering labs like Rack Studio and Circuit, what if visitors could step directly into a browser-based 3D town, build and defend a data center, or drive a bulldozer through every block? On December 30, 2026, **Total Demolition** (`cms/rampage/`, live at [odcmatrix.com/studio/rampage.html](https://odcmatrix.com/studio/rampage.html)) was born—running natively in the browser on Three.js ES modules with zero plugins required.

## First Commit: Cedar Valley, the Dozer, and Security Mode [DEPLOYED]

Commit [1876e81](https://github.com/jcali0351/onlydatacenters/commit/1876e81) shipped the first playable foundation: a destructible 3D town, a drivable bulldozer, and a first-person Security mode. Eleven minutes later, commit [b876970](https://github.com/jcali0351/onlydatacenters/commit/b876970) added an armored tank with a detachable turret. Commit [7dc2709](https://github.com/jcali0351/onlydatacenters/commit/7dc2709) (**GAME-001**) wired the game seamlessly into the Studio navigation transition so players could jump straight from engineering labs into Cedar Valley.

From there, fifteen numbered engineering milestones—**GAME-001 through GAME-015**—transformed the prototype into a living, high-framerate 3D world:

## Living Streets, Physics, and Townspeople (GAME-002 to GAME-004) [DEPLOYED]

- **GAME-002** ([55c32a5](https://github.com/jcali0351/onlydatacenters/commit/55c32a5)): Upgraded Cedar Valley with damage-linked 3D architecture and a responsive instrument HUD that scales cleanly across desktop and narrower viewports.
- **GAME-003** ([6a6ab17](https://github.com/jcali0351/onlydatacenters/commit/6a6ab17)): Made vehicles reactive—cars now explode, flip, and burn when rammed by the dozer, shot, or caught inside a blast radius.
- **GAME-004** ([ee44d51](https://github.com/jcali0351/onlydatacenters/commit/ee44d51)): Replaced static capsules with rigged skeletal townspeople driven by motion-captured walk, run, fall, and get-up cycles, while matching raider stride cadence to movement speed.

## World Detail and Frame-Rate Engineering (GAME-005 to GAME-011) [DEPLOYED]

Visual ambition in a browser WebGL engine only works if frame times stay smooth. Commits GAME-005 through GAME-011 alternated between richer environmental storytelling and strict rendering optimization:

- **Skyline & Freight Train** (**GAME-005** [77abacc](https://github.com/jcali0351/onlydatacenters/commit/77abacc), **GAME-008** [4d352bf](https://github.com/jcali0351/onlydatacenters/commit/4d352bf), **GAME-010** [75270cd](https://github.com/jcali0351/onlydatacenters/commit/75270cd)): Added a distant downtown skyline, parked graffiti vans and dump trucks, and a passing freight train complete with locomotive, boxcars, tank car, and caboose, paired with crisper vehicle shading.
- **Five Street Tree Species** (**GAME-006** [ded50c4](https://github.com/jcali0351/onlydatacenters/commit/ded50c4)): Replaced simple foliage with detailed oak, maple, pine, birch, and cherry trees built with trimmed leaf cards.
- **Rendering Speed Passes** (**GAME-007** [7372fe0](https://github.com/jcali0351/onlydatacenters/commit/7372fe0), **GAME-009** [07a2b1b](https://github.com/jcali0351/onlydatacenters/commit/07a2b1b), **GAME-011** [5b8d09b](https://github.com/jcali0351/onlydatacenters/commit/5b8d09b)): Implemented strict view-frustum culling, front-to-back wall and foliage sorting, view-bounded shadow casting, late ground/hill drawing to reduce overdraw, and viewpoint-photographed billboards for distant skyline towers.

## Articulated Robots, Boss Rehearsal, and GAME-015 Consolidation [DEPLOYED]

In the early hours of December 31, commit [a699339](https://github.com/jcali0351/onlydatacenters/commit/a699339) (**GAME-012**) introduced articulated four-legged spider robots and server-rack robots with real walking legs—optimized from high-resolution source meshes documented in `cms/rampage/ROBOT-ASSETS.md` down to browser-friendly runtime GLB assets. Commits [4e8ae5a](https://github.com/jcali0351/onlydatacenters/commit/4e8ae5a) (**GAME-013**) and [a87dcf6](https://github.com/jcali0351/onlydatacenters/commit/a87dcf6) (**GAME-014**) built an isolated boss-fight rehearsal harness for **The Colossus**, testing progression and impact cues without destabilizing the main game.

At 09:57 on December 31, commit [f3e646a](https://github.com/jcali0351/onlydatacenters/commit/f3e646a) (**GAME-015**) consolidated GAME-005 through GAME-014 together with exploding cars and skeletal townspeople into a single unified release—setting the stage for the RPG and open-world leap that followed hours later.

## Modular WebGL Architecture Without a Heavy Engine [DEPLOYED]

Rather than shipping a bloated multi-hundred-megabyte game engine bundle, Total Demolition was architected directly on Three.js ES modules (`vendor/three.module.min.js` and `GLTFLoader`) inside `cms/rampage/`. Separating the runtime into focused ES modules—handling terrain and landmarks, vehicles, articulated cast loading, destructible geometry, rubble, and HUD state—allowed the development team to land fifteen rapid milestones in under 24 hours without breaking the live browser experience.

Every asset class carries its own public provenance and optimization record in the repository: `TOWN-ASSETS.md`, `VEHICLE-ASSETS.md`, `TREE-ASSETS.md`, `SCENERY-ASSETS.md`, `WEAPON-ASSETS.md`, and `ROBOT-ASSETS.md`. High-poly source models—such as the 3.2-million-triangle four-legged spider robot and 3.38-million-triangle server-rack robot documented in `ROBOT-ASSETS.md`—were decimated, baked, split into articulated limbs, and packed via dedicated scripts (`tools/robot_bake.py`, `tools/robot_limbs.py`, `tools/robot_pack.mjs`, `tools/vehicle_pack.mjs`, `tools/tree_pack.mjs`) so they stream cleanly over standard web connections.

## Why Performance Passes Mattered as Much as New Content [DEPLOYED]

Browser 3D games live or die on frame pacing. By interleaving feature drops (GAME-005 skyline, GAME-006 trees, GAME-008/010 freight train) with dedicated speed-only commits (GAME-007 frustum culling, GAME-009 nearest-first draw ordering and tight shadow frustums, GAME-011 distant skyline billboards and late ground rendering), Cedar Valley grew dramatically richer while staying playable on ordinary laptops. That discipline paid off immediately when GAME-015 consolidated all fifteen milestones—giving the team the frame-time headroom needed to quadruple the map size and add full RPG systems later that same day.

## Featured Image Brief

- **Subject**: Live 1440×900 capture of Total Demolition (`rampage.png`) highlighting the bold `TOTAL DEMOLITION` masthead, five playable modes (Campaign, Demolition Day, Security, Free roam, The Colossus), and the rendered 3D Cedar Valley neighborhood behind the overlay.
- **Palette & Style**: Midnight navy modal cards, industrial amber/electric-blue accents, and dusk-lit 3D streets.
- **Usage**: Primary cover for Dev Journal #06 on `/blog.html`.

**DESIGN. DEVELOP. DOMINATE.**
