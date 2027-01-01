# ODC Matrix Development Journal — Proposed Publishing Schedule

Cadence: **Two dispatches per week** (Tuesdays and Fridays at 9:00 AM CT), starting **Tuesday, January 5, 2027**, in strict chronological order so readers follow the platform's evolution from Phase 1 through the 2027 roadmap.

| # | Proposed Publish Date | Milestone Date | Slug | Title | Primary Status |
|---|---|---|---|---|---|
| 01 | 2027-01-05 | 2026-12-13 | `devjournal-01-global-catalogue-and-context` | From Zero to 3,634 Facilities: Building the ODC Matrix Global Catalogue | DEPLOYED |
| 02 | 2027-01-08 | 2026-12-14 | `devjournal-02-calculators-simulators-and-global-scale` | Inside the Facility: Calculators, Airflow Physics, 3D Campuses, and 14 Languages | DEPLOYED (with UX refinement sprint in ACTIVE DEVELOPMENT) |
| 03 | 2027-01-12 | 2026-12-29 | `devjournal-03-odc-matrix-rebrand-and-midnight` | Becoming ODC Matrix: The Midnight Design System and 3D Campus Studio | DEPLOYED |
| 04 | 2027-01-15 | 2026-12-30 | `devjournal-04-waves-3-to-9-intelligence-and-forum` | Waves 3 Through 9: Engineering Intelligence, Live Grid Pulse, and the Evidence Forum | DEPLOYED |
| 05 | 2027-01-19 | 2026-12-30 | `devjournal-05-conduit-convoy-circuit-and-rack-studio` | Conduit, CONVOY, Circuit, and Rack Studio: From Factory Floor to 48U Rack | DEPLOYED |
| 06 | 2027-01-22 | 2026-12-30 | `devjournal-06-total-demolition-genesis-game-001-to-015` | Total Demolition: Building a 3D Destructible Data-Center Town in Three.js | DEPLOYED (superseded by live GAME-021 baseline) |
| 07 | 2027-01-26 | 2026-12-31 | `devjournal-07-journal-chip-gallery-and-resource-hubs` | Expanding the Knowledge Graph: ODC Matrix Journal, Chip Gallery, and Six Resource Hubs | DEPLOYED |
| 08 | 2027-01-29 | 2026-12-31 | `devjournal-08-total-demolition-rpg-and-open-world` | Total Demolition Goes Full-Scale: RPG Progression, Full Soundscape, and the 4x Map (GAME-016 to GAME-021) | DEPLOYED (verified live GAME-021 baseline on odcmatrix.com) |
| 09 | 2027-02-02 | 2026-12-31 | `devjournal-09-whats-next-game-022-and-2027-roadmap` | What’s Next for ODC Matrix: Controller Support, Campaign Chapters, Visual Upgrades, and the 2027 Roadmap | PREVIEW, ACTIVE DEVELOPMENT & PLANNED (not yet deployed live) |

## Pre-Publish Checklist (Per Post)
1. Confirm any `PREVIEW` or `ACTIVE DEVELOPMENT` items referenced in Dispatch 09 have not changed status prior to February 2, 2027; update badges if `ODC-GAME-022A` or `ODC-GAME-022B` go live before then.
2. Verify all live `odcmatrix.com` URLs return HTTP 200 and all cited GitHub commit links resolve.
3. Run `node tools/test-cms-blog.js` after adding each entry to `data/editorial/posts.json`.
4. Rebuild and verify `/blog.html` and `/<slug>.html` locally before any live upload.
