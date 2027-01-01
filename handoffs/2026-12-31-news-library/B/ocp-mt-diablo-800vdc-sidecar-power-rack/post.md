---
title: "OCP Finalizes Mt. Diablo Sidecar Power Rack Spec for 1MW+ AI Racks"
seo_title: "OCP Finalizes Mt. Diablo Sidecar Power Spec for 1MW Racks"
meta: "Microsoft, Meta and Google authored OCP's Mt. Diablo v1.0.0 sidecar power rack spec, separating 800 VDC power conversion from IT racks up to 1MW+."
slug: ocp-mt-diablo-800vdc-sidecar-power-rack
date: 2026-10-21
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [OCP, Mt. Diablo, 800 VDC, power rack, sidecar, Microsoft, Meta, Google]
sources_count: 4
status: draft
---

# OCP Finalizes Mt. Diablo Sidecar Power Rack Spec for 1MW+ AI Racks

*The Open Compute Project has published version 1.0.0 of the Mt. Diablo Disaggregated Power Rack Specification, authored by Microsoft, Meta, and Google. By moving power shelves into a separate sidecar cabinet, hyperscalers are preparing data halls for racks that draw 800 kW to more than 1 MW.*

For more than a decade, open server racks tucked AC-to-DC power shelves inside the same cabinet as the compute trays. That layout worked at 15 kW or 33 kW per rack, but it breaks down as AI clusters climb past 100 kW toward a full megawatt. In October 2026, the Open Compute Project (OCP) published the final v1.0.0 release of the Mt. Diablo Disaggregated Power Rack Specification—written by engineers from Microsoft, Meta, and Google—which formally separates power conversion into an adjacent "sidecar" rack ([DataCenterFeed, Oct 20, 2026](https://datacenterfeed.com/article/ocp-mt-diablo-sidecar-power-rack-spec-microsoft-meta-google-october-2026)).

## What the Mt. Diablo v1.0.0 specification changes

The document took effect October 8, 2026, following earlier 0.5.x drafts in May 2025 and 0.7 revisions in February 2026, and was highlighted days later at the OCP Global Summit in San Jose ([DataCenterFeed, Oct 20, 2026](https://datacenterfeed.com/article/ocp-mt-diablo-sidecar-power-rack-spec-microsoft-meta-google-october-2026)). Its scope links the redesign directly to rising density: as rack power rises from 33 kW into the hundreds of kilowatts, moving power shelves into a dedicated sidecar rack lets operators scale power from 800 kW to 1 MW and beyond—with the option to parallelize multiple power racks—while keeping the disaggregated IT rack itself unchanged.

That separation solves two operational headaches at once. First, compute cabinets recover vertical rack units previously consumed by power shelves and battery backup units, leaving more space for tightly coupled GPU trays and liquid-cooling manifolds. Second, power-conversion hardware can evolve on its own lifecycle without forcing an operator to redesign the compute rack every time rack wattage doubles.

The v1.0.0 release also standardized key terminology across the ecosystem. Its revision log replaced the earlier working name "Diablo 400" with "Mt. Diablo," updated references to "differential 800Vdc" throughout the text, and aligned voltage-class diagrams under LVDC ([DataCenterFeed, Oct 20, 2026](https://datacenterfeed.com/article/ocp-mt-diablo-sidecar-power-rack-spec-microsoft-meta-google-october-2026)).

## 800 VDC moves from whitepaper to show-floor hardware

The timing of the final specification coincided with a broader shift on display at the October 12–15 OCP Global Summit in San Jose. OCP leaders warned that single-rack power is on track to surpass 1 MW, and vendors including Meta, Nvidia, Cooler Master, and Flex demonstrated hardware built around liquid cooling and 800 VDC power distribution ([DataCenterFeed, Oct 20, 2026](https://datacenterfeed.com/article/ocp-mt-diablo-sidecar-power-rack-spec-microsoft-meta-google-october-2026); [Dell'Oro Group, Oct 2026](https://www.delloro.com/inside-ocp-global-summit-2026-cold-plates-800-vdc-sidecars-and-a-buildout-at-full-steam/)).

Moving from 48V or 54V DC rack busbars to 800 VDC is governed by basic physics: delivering hundreds of kilowatts at low voltage requires massive currents and prohibitively heavy copper busbars, while raising voltage cuts current and reduces resistive losses. EE Times noted that data center power architecture became one of the most prominent themes of the entire summit, reflecting how electrical engineering now gates compute density just as tightly as silicon design ([EE Times, Oct 2026](https://www.eetimes.com/data-center-power-a-prominent-highlight-of-ocp-2026/)). Engineers can model 800V solid-state transformer and DC rack architectures using the [ODC Matrix 800V SST Simulator](https://odcmatrix.com/sim/800v-sst) and [Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab).

## Why multi-hyperscaler authorship matters

When a single cloud provider publishes an internal rack design, suppliers hesitate to tool up dedicated factories. Having Microsoft, Meta, and Google co-author Mt. Diablo v1.0.0 gives power-shelf, busbar, connector, and cabinet vendors a shared mechanical and electrical target across three of the world's largest data center builders. That does not mean every hall will switch to 800 VDC overnight—existing 48V and AC facilities will operate for years—but greenfield AI halls designed in late 2026 now have an open, finalized blueprint for megawatt-scale rows. Readers can review the underlying facility electrical path in [ODC Matrix, Power and the grid](https://odcmatrix.com/learn-power.html).

## What it means

**Engineers and utilities.** Disaggregated sidecar racks change floor layouts, row lengths, and weight loading per square foot. While utility-side substations still deliver AC to the campus, inside the hall 800 VDC sidecars alter protection schemes, service clearances, and electrical safety procedures.

**Investors and journalists.** Mt. Diablo v1.0.0 is an open specification, not an instant replacement of installed base. Look for which power-electronics, busbar, and rack-integration suppliers announce shipping Mt. Diablo-compliant sidecars in 2027.

**Policymakers and neighbors.** Higher electrical conversion efficiency inside the data hall trims wasted megawatts, meaning fewer upstream grid losses for the same computing output, though total campus power requests remain large.

**Students and technicians.** Working around differential 800 VDC power racks requires stricter high-voltage DC safety training than traditional 48V IT service. Explore the electrical path in [Power and the grid](https://odcmatrix.com/learn-power.html) and the [800V SST Simulator](https://odcmatrix.com/sim/800v-sst).

## Sources

1. [DataCenterFeed · OCP Publishes Final Mt. Diablo Sidecar Power Rack Spec From Microsoft, Meta and Google as Racks Near 1 MW (Oct 20, 2026)](https://datacenterfeed.com/article/ocp-mt-diablo-sidecar-power-rack-spec-microsoft-meta-google-october-2026)
2. [Dell'Oro Group · Inside OCP Global Summit 2026: Cold Plates, 800 VDC Sidecars, and a Buildout at Full Steam (Oct 2026)](https://www.delloro.com/inside-ocp-global-summit-2026-cold-plates-800-vdc-sidecars-and-a-buildout-at-full-steam/)
3. [EE Times · Data Center Power a Prominent Highlight of OCP 2026 (Oct 2026)](https://www.eetimes.com/data-center-power-a-prominent-highlight-of-ocp-2026/)
4. [ODC Matrix · Power and the grid](https://odcmatrix.com/learn-power.html)
