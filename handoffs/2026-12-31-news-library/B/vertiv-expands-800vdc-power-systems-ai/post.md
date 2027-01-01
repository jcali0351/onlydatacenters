---
title: "Vertiv Expands 800 VDC Power Portfolio Across Rack, Pod, and Hall Levels"
seo_title: "Vertiv Expands 800 VDC Power Systems Across Rack to Hall"
meta: "On Nov 25, 2026, Vertiv expanded its 800 VDC portfolio to rack, AI compute pod and data hall levels, supporting gradual AC-to-DC coexistence."
slug: vertiv-expands-800vdc-power-systems-ai
date: 2026-11-26
author: "ODC Matrix"
category: "Supply chain"
hero: images/hero.jpg
tags: [Vertiv, 800 VDC, power distribution, PowerDirect 5000, AI compute pod, electrical infrastructure]
sources_count: 4
status: draft
---

# Vertiv Expands 800 VDC Power Portfolio Across Rack, Pod, and Hall Levels

*Vertiv has expanded its 800-volt direct-current power lineup beyond individual racks to cover full AI compute pods and data halls. Rather than pitching an all-or-nothing electrical overhaul, the vendor is betting that AC and DC architectures will coexist inside data centers for years.*

Moving an existing data center industry off decades of alternating-current (AC) power distribution standards does not happen in a single construction cycle. On November 25, 2026, Vertiv Holdings expanded its 800 VDC power portfolio to span three distinct deployment tiers—the rack, the AI compute pod, and the full data hall—building on the May 2026 launch of its Vertiv PowerDirect 5000 Power Rack ([Data Centre Magazine, Nov 25, 2026](https://datacentremagazine.com/news/vertiv-expands-800-vdc-power-systems-for-ai-data-centres)).

## Three entry points into 800 VDC

Vertiv's expansion is designed around a pragmatic reality: hyperscalers building greenfield gigawatt AI campuses, colocation operators retrofitting existing halls, and enterprises adding a single high-density pod all face completely different constraints. By offering 800 VDC hardware at three layers of the power train, Vertiv lets operators introduce high-voltage DC where rack densities demand it without ripping out working AC infrastructure elsewhere in the building ([Data Centre Magazine, Nov 25, 2026](https://datacentremagazine.com/news/vertiv-expands-800-vdc-power-systems-for-ai-data-centres)):

- **Rack level:** Converts facility AC power to 800 VDC right at the row or sidecar rack (anchored by the PowerDirect 5000 Power Rack), suited for brownfield retrofits and targeted high-density rows.
- **AI compute pod level:** Aggregates 800 VDC conversion and distribution across a multi-rack AI cluster pod, cutting duplicate AC-to-DC conversion stages and freeing floor space around compute cabinets.
- **Data hall level:** Extends coordinated 800 VDC distribution from medium-voltage utility equipment across an entire greenfield AI hall for maximum efficiency and copper reduction.

"Every layer, from the medium-voltage grid to the compute tray, is designed to work together, with safety built for DC operation," said Scott Armul, chief product and technology officer at Vertiv ([Data Centre Magazine, Nov 25, 2026](https://datacentremagazine.com/news/vertiv-expands-800-vdc-power-systems-for-ai-data-centres)).

## Why AC and DC will coexist

Vertiv explicitly stated that it expects AC and DC power architectures to coexist rather than one immediately replacing the other ([Data Centre Magazine, Nov 25, 2026](https://datacentremagazine.com/news/vertiv-expands-800-vdc-power-systems-for-ai-data-centres)). That aligns with what other major electrical vendors and open-standards groups have signaled throughout the fall of 2026: 800 VDC solves severe current, copper, and conversion-loss penalties as AI racks approach 500 kW to 1 MW, while general-purpose cloud compute, storage arrays, and enterprise colocation suites running at 10–30 kW per rack remain well served by mature AC distribution.

Safety engineering is an equally critical piece of the transition. Direct current does not pass through a zero-crossing point 100 or 120 times per second the way AC does, which means DC arc-fault protection, breaker design, grounding, and technician lockout-tagout procedures must be engineered specifically for 800 VDC rather than adapted casually from AC gear. Vertiv's emphasis on end-to-end DC safety from the medium-voltage grid to the compute tray directly addresses one of the biggest operational concerns raised by facility managers and electrical inspectors.

## What brownfield retrofits look like under a tiered catalog

For colocation operators managing dozens of existing AC data halls, Vertiv's three-tier approach is especially practical. Converting an entire legacy building to 800 VDC all at once would require replacing upstream switchgear, transformers, and busways while live tenants remain on the floor. Introducing 800 VDC first at the rack level with a sidecar cabinet—or isolating a single AI compute pod—lets operators serve megawatt-class customer deployments inside existing shells while reserving full data-hall 800 VDC layouts for newly built AI campuses ([Data Centre Magazine, Nov 25, 2026](https://datacentremagazine.com/news/vertiv-expands-800-vdc-power-systems-for-ai-data-centres)).

## Fitting into the broader 2026 power-architecture wave

Vertiv's November 25 rollout caps a rapid two-month sequence across the 800 VDC ecosystem: OCP finalized its Mt. Diablo disaggregated sidecar spec in October, Infineon and NVIDIA expanded GaN intermediate-bus-converter work for 800 VDC server trays at GTC Berlin, and Eaton highlighted solid-state transformers for 800 VDC halls in early November. With power-room equipment vendors now offering tiered rack, pod, and hall catalogs, 800 VDC has moved from conceptual diagrams into selectable engineering bills of materials. Operators can compare AC and 800 VDC campus power layouts in the [ODC Matrix 800V SST Simulator](https://odcmatrix.com/sim/800v-sst) and [Campus Builder](https://odcmatrix.com/tools/campus-builder).

## What it means

**Engineers and utilities.** Tiered 800 VDC systems allow colocation and enterprise operators to pilot high-voltage DC in a single AI pod while keeping the rest of the building on conventional AC, reducing retrofit risk while preparing teams for DC safety protocols.

**Investors and journalists.** Full-stack power vendors that supply both legacy AC gear and modular 800 VDC portfolios—like Vertiv, Eaton, and Schneider Electric—capture revenue regardless of how fast individual hyperscalers switch architectures.

**Policymakers and neighbors.** Reducing the number of AC-to-DC conversion stages between the substation and the GPU lowers parasitic electrical losses inside the data center, squeezing more productive computing out of every megawatt drawn from local transmission lines.

**Students and technicians.** High-voltage DC safety, arc-flash mitigation, and hybrid AC/DC facility maintenance are becoming prized electrical credentials. Explore the fundamentals in [Power and the grid](https://odcmatrix.com/learn-power.html) and the [800V SST Simulator](https://odcmatrix.com/sim/800v-sst).

## Sources

1. [Data Centre Magazine · Vertiv Expands 800 VDC Power Systems for AI Data Centres (Nov 25, 2026)](https://datacentremagazine.com/news/vertiv-expands-800-vdc-power-systems-for-ai-data-centres)
2. [ODC Matrix · Power and the grid](https://odcmatrix.com/learn-power.html)
3. [ODC Matrix · 800V SST Simulator](https://odcmatrix.com/sim/800v-sst)
4. [ODC Matrix · Campus Builder](https://odcmatrix.com/tools/campus-builder)
