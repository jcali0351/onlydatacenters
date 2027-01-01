---
title: "Conduit, CONVOY, Circuit, and Rack Studio: From Factory Floor to 48U Rack"
seo_title: "Conduit, CONVOY, Circuit & Rack Studio | ODC Matrix"
meta: "Waves 10–15 of ODC Matrix: 65 technical SVG schematics, 56 vendors, 188 manufacturing plants in CONVOY, 3D Circuit yard, and 42U/48U Rack Studio."
slug: "devjournal-05-conduit-convoy-circuit-and-rack-studio"
date: "2026-12-30"
status_summary: "DEPLOYED"
featured_image: "1440x900 engineering triptych featuring the 3D 42U Rack Studio cabinet, the CONVOY Manufacturing Atlas globe (188 plants, 42 manufacturers, 32 countries), and the 3D Circuit yard."
tags: ["Dev Journal", "Conduit", "CONVOY", "Circuit", "Rack Studio", "Foundry"]
---
# Conduit, CONVOY, Circuit, and Rack Studio: From Factory Floor to 48U Rack

> **Summary:** Waves 10 through 15 unified navigation under Conduit, added 65 original technical schematics, mapped 188 equipment manufacturing plants in CONVOY, and launched 3D Circuit and 42U/48U Rack Studio.
>
> **Release Status:** DEPLOYED | **Milestone Date:** 2026-12-30 | **Proposed Publish Date:** 2027-01-19

![ODC Matrix 3D Rack Studio](images/rack-studio.png)
*Rack Studio on odcmatrix.com/studio/rack.html showing an interactive 42U Training Cluster with 10.2 kW accelerator node inspection and thermal/power limits.*

![ODC Matrix CONVOY Manufacturing Atlas](images/manufacturing.png)
*CONVOY Manufacturing Atlas on odcmatrix.com/manufacturing.html mapping 188 equipment plants across 32 countries with great-circle supply scenarios.*

![ODC Matrix Circuit 3D campus builder](images/circuit.png)
*Circuit interactive 3D campus builder on odcmatrix.com/studio/circuit.html tracing power from generation station to GPU rack.*

If Waves 3 through 9 connected ODC Matrix to the electrical grid and public policy, Waves 10 through 15 zoomed all the way down to the physical hardware—and all the way out to the factories that build it. Across a single marathon day on December 30, 2026, six coordinated release waves delivered unified navigation, original engineering drawings, global supply-chain mapping, and two flagship interactive 3D design studios.

## Wave 10 Conduit & Wave 12 Kinetic: Unified Navigation and 65 Original Schematics [DEPLOYED]

Commit [d7a7e7f](https://github.com/jcali0351/onlydatacenters/commit/d7a7e7f) launched **Conduit**, unifying site navigation across five top-level pillars—Atlas, Foundry, Simulators, Charter, and Studio & Field—while introducing silent orbit equipment films ([d1e0f2a](https://github.com/jcali0351/onlydatacenters/commit/d1e0f2a)) and flush-left page alignment across every template ([57a96c1](https://github.com/jcali0351/onlydatacenters/commit/57a96c1)).

To replace generic placeholder diagrams, three consecutive illustration batches ([fe80098](https://github.com/jcali0351/onlydatacenters/commit/fe80098), [974c599](https://github.com/jcali0351/onlydatacenters/commit/974c599), [a8da05f](https://github.com/jcali0351/onlydatacenters/commit/a8da05f), consolidated in [6fa52cb](https://github.com/jcali0351/onlydatacenters/commit/6fa52cb)) delivered **65 original technical SVG drawings** spanning cooling loops, switchgear, optical networks, storage, grid studies, and chip cross-sections, powering 48 illustrated entries on [odcmatrix.com/glossary.html](https://odcmatrix.com/glossary.html) ([889b023](https://github.com/jcali0351/onlydatacenters/commit/889b023)). Wave 12 **Kinetic** ([8c62c5f](https://github.com/jcali0351/onlydatacenters/commit/8c62c5f), verified in [a5dc8b9](https://github.com/jcali0351/onlydatacenters/commit/a5dc8b9)) animated those diagrams and navigation panels with explicit `Motion: On/Off` and `reduced-motion` accessibility controls.

## Wave 11 Foundry & Wave 13 CONVOY: Vendors, Hardware, and 188 Manufacturing Plants [DEPLOYED]

Wave 11 **Foundry** ([86257df](https://github.com/jcali0351/onlydatacenters/commit/86257df), [d41c875](https://github.com/jcali0351/onlydatacenters/commit/d41c875)) seeded the hardware intelligence layer with **56 equipment vendors** and **90 balance-of-plant products** alongside open rack, UPS, and server parts—live across [odcmatrix.com/tech/vendors](https://odcmatrix.com/tech/vendors), [odcmatrix.com/tech/catalog](https://odcmatrix.com/tech/catalog), [odcmatrix.com/tech/hardware](https://odcmatrix.com/tech/hardware), and [odcmatrix.com/tools/bom-studio](https://odcmatrix.com/tools/bom-studio).

Wave 13 **CONVOY** ([e4e5dca](https://github.com/jcali0351/onlydatacenters/commit/e4e5dca), [7d878de](https://github.com/jcali0351/onlydatacenters/commit/7d878de), [8075993](https://github.com/jcali0351/onlydatacenters/commit/8075993)) turned that vendor index into a global supply-chain atlas at [odcmatrix.com/manufacturing.html](https://odcmatrix.com/manufacturing.html). CONVOY maps **188 sourced manufacturing plants** across **42 manufacturers** and **32 countries**, complete with provenance checks, regional-uncertainty flags, and great-circle distance scenarios comparing factories directly against catalogued data centers.

## Wave 14 Circuit & Wave 15 Rack Studio: Interactive 3D From Yard to 48U Cabinet [DEPLOYED]

Two flagship 3D engineering applications closed out the wave sequence:

- **Circuit** ([9a1a42d](https://github.com/jcali0351/onlydatacenters/commit/9a1a42d), [c350dfb](https://github.com/jcali0351/onlydatacenters/commit/c350dfb)): Live at [odcmatrix.com/studio/circuit.html](https://odcmatrix.com/studio/circuit.html), guiding visitors step by step from Power Station through Substation, UPS, Data Hall, and GPU with interactive 3D equipment cutaways, PUE and supply-margin telemetry, and three capacity labs.
- **Rack Studio** ([0e928b0](https://github.com/jcali0351/onlydatacenters/commit/0e928b0), [e143bda](https://github.com/jcali0351/onlydatacenters/commit/e143bda), [bd04c88](https://github.com/jcali0351/onlydatacenters/commit/bd04c88)): Live at [odcmatrix.com/studio/rack.html](https://odcmatrix.com/studio/rack.html), allowing users to drag-and-drop accelerator nodes, CPU servers, NVMe arrays, switches, CDUs, and battery shelves into interactive **42U and 48U 3D cabinets**, inspect nine exploded assemblies, replay thermal and power paths across five operating scenarios, and export shareable project links directly into the **Engineering Brief** ([odcmatrix.com/engineering.html](https://odcmatrix.com/engineering.html), [fa5e2bc](https://github.com/jcali0351/onlydatacenters/commit/fa5e2bc)) and **Engineering Decision Lab** ([195e587](https://github.com/jcali0351/onlydatacenters/commit/195e587)).

## Closing the Loop Between Hardware Specs, Supply Chains, and 3D Design [DEPLOYED]

Waves 10 through 15 transformed ODC Matrix from a collection of standalone tools into an interconnected engineering workspace. A visitor inspecting a liquid-cooled accelerator node or switchgear assembly in the **Component Catalog** ([odcmatrix.com/tech/catalog](https://odcmatrix.com/tech/catalog)) or **Hardware Index** ([odcmatrix.com/tech/hardware](https://odcmatrix.com/tech/hardware)) can jump directly to the **Vendor Directory** ([odcmatrix.com/tech/vendors](https://odcmatrix.com/tech/vendors)), trace where balance-of-plant cooling or power equipment is fabricated on the **CONVOY Manufacturing Atlas** ([odcmatrix.com/manufacturing.html](https://odcmatrix.com/manufacturing.html)), and then model that exact hardware footprint inside **Rack Studio** ([odcmatrix.com/studio/rack.html](https://odcmatrix.com/studio/rack.html)).

Inside Rack Studio, every cabinet is governed by physical constraints—rack units (42U or 48U), peak electrical draw in kW, cooling capacity, and equipment mass in kilograms. The live *Training cluster* preset, for example, populates 40 of 42U at 29.02 kW of a 40 kW power envelope and 53 kW cooling envelope, flagging immediately whether the configuration remains within modeled limits. Switching between 3D, Front, Rear, Side, 2D, Heat, and Power views—or opening any of the nine exploded hardware assemblies—gives engineers and students instant X-ray clarity into modern high-density cabinets.

## Local-First Sharing and Accessibility at Scale [DEPLOYED]

Every workflow across Waves 10–15 was engineered for zero-friction sharing and inclusive access. Commits [b3f0dc4](https://github.com/jcali0351/onlydatacenters/commit/b3f0dc4) and [85f3181](https://github.com/jcali0351/onlydatacenters/commit/85f3181) let users preview and apply local Rack Studio shares inside the **Engineering Brief** ([odcmatrix.com/engineering.html](https://odcmatrix.com/engineering.html)) and compare them directly against Campus Builder snapshots, while [4df1cc8](https://github.com/jcali0351/onlydatacenters/commit/4df1cc8) enabled sharing reproducible rack studies into moderated forum drafts. Meanwhile, Wave 12 Kinetic's independent accessibility harness ([a5dc8b9](https://github.com/jcali0351/onlydatacenters/commit/a5dc8b9)) verified that animated schematics, silent hero films, and interactive site-map symbols ([38e7555](https://github.com/jcali0351/onlydatacenters/commit/38e7555)) degrade cleanly whenever a visitor turns motion off.

## Featured Image Brief

- **Subject**: Flagship engineering showcase led by the 3D 42U Training Cluster in Rack Studio (`rack-studio.png`), paired with the CONVOY global manufacturing globe (`manufacturing.png`) and Circuit power-path stage (`circuit.png`).
- **Palette & Style**: High-precision CAD-inspired navy and electric-blue 3D viewport with crisp capacity bars and great-circle arcs.
- **Usage**: Primary cover for Dev Journal #05 on `/blog.html`.

**DESIGN. DEVELOP. DOMINATE.**
