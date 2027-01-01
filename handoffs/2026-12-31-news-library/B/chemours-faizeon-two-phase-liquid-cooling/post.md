---
title: "Chemours Launches Faizeon Two-Phase Fluids for AI Liquid Cooling"
seo_title: "Chemours Launches Faizeon Two-Phase Liquid Cooling Fluids"
meta: "Chemours launched its Faizeon dielectric fluids on Nov 2, 2026, targeting two-phase direct-to-chip and immersion cooling with up to 19°C lower GPU temps."
slug: chemours-faizeon-two-phase-liquid-cooling
date: 2026-11-04
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [Chemours, Faizeon, two-phase cooling, liquid cooling, immersion, dielectric fluid, ORNL, ZutaCore]
sources_count: 4
status: draft
---

# Chemours Launches Faizeon Two-Phase Fluids for AI Liquid Cooling

*Chemical maker Chemours has introduced its Faizeon line of dielectric fluids for two-phase direct-to-chip and immersion cooling. With single-phase water loops working harder as accelerator wattages climb, phase-change cooling is moving from lab demos toward commercial supply chains.*

Most liquid-cooled AI halls running today rely on single-phase direct-to-chip loops, where a water-glycol mixture absorbs heat from cold plates without boiling. That design handles current rack densities well, but thermal engineers have warned that next-generation accelerators with rising heat flux will push single-phase pumping power and cold-plate temperature differentials to their limits. On November 2, 2026, The Chemours Company launched Faizeon, a portfolio of dielectric fluids engineered for both two-phase direct-to-chip and two-phase immersion cooling in AI, high-performance computing (HPC), and high-density data centers ([Chemours, Nov 2, 2026](https://www.chemours.com/en/news-media-center/all-news/press-releases/2026/chemours-launches-faizeon); [DCD, Nov 5, 2026](https://www.datacenterdynamics.com/en/news/chemours-releases-two-fluids-for-two-phase-liquid-cooling/)).

## How two-phase cooling changes the thermal equation

Unlike single-phase water loops that rely on sensible heat capacity alone, two-phase cooling exploits latent heat of vaporization: the dielectric fluid absorbs heat directly from the processor, boils into vapor inside a sealed cold plate or tank, carries heat away to a condenser, and returns as liquid ([Chemours, Nov 2, 2026](https://www.chemours.com/en/news-media-center/all-news/press-releases/2026/chemours-launches-faizeon)). Because phase change absorbs far more energy per unit of mass than simply warming a liquid, the loop can move large heat loads at lower coolant flow rates and with more uniform temperatures across the silicon die.

Chemours reported that in independent third-party testing, a two-phase direct-to-chip system running its Faizeon 200 fluid held a GPU at up to 19°C (66°F) lower than a single-phase, water-based fluid while operating at a lower coolant flow rate ([Chemours, Nov 2, 2026](https://www.chemours.com/en/news-media-center/all-news/press-releases/2026/chemours-launches-faizeon); [DCD, Nov 5, 2026](https://www.datacenterdynamics.com/en/news/chemours-releases-two-fluids-for-two-phase-liquid-cooling/)). Keeping junction temperatures lower can improve chip reliability and give operators headroom to run warmer facility rejection loops, which in turn reduces chiller electricity and evaporative water use.

"AI's rapid growth is increasing the demands on data center infrastructure, and cooling is becoming a critical constraint," said Denise Dignam, president and CEO of Chemours. "With our liquid cooling solutions, we are applying more than 90 years of thermal management expertise to help data centers manage higher heat loads while improving performance and dramatically reducing energy and water demand" ([Chemours, Nov 2, 2026](https://www.chemours.com/en/news-media-center/all-news/press-releases/2026/chemours-launches-faizeon)).

## Ecosystem validation from Oak Ridge to ZutaCore

A cooling fluid cannot win hyperscale adoption on its own—it has to be qualified with cold plates, seals, pumps, condensers, and server materials so nothing corrodes, leaks, or degrades over years of continuous operation. Chemours said it collaborated across the data center ecosystem during development, working with the US Department of Energy's Oak Ridge National Laboratory (ORNL), NTT DATA, 2CRSi, DataVolt, Munters, Accelsius, and ZutaCore ([DCD, Nov 5, 2026](https://www.datacenterdynamics.com/en/news/chemours-releases-two-fluids-for-two-phase-liquid-cooling/)).

That partner list is telling. Accelsius and ZutaCore are leading two-phase direct-to-chip specialists, Munters supplies heat-rejection equipment, 2CRSi builds servers, NTT DATA and DataVolt operate facilities, and ORNL brings national-laboratory supercomputing testbeds. Bringing fluid chemistry, hardware vendors, and operators into the same qualification loop addresses one of the biggest hurdles two-phase cooling has faced since legacy fluorochemical suppliers began exiting older PFAS-based fluids: proving long-term material compatibility and supply continuity.

## Water, energy, and sealed-loop operations

In practical data hall operations, the appeal of two-phase dielectric cooling reaches beyond chip junction temperatures. Because the fluid is electrically non-conductive, a fitting leak inside a direct-to-chip manifold or an immersion tank does not short out multimillion-dollar accelerator boards the way a conductive water-glycol spill can. At the same time, running lower coolant flow rates reduces the electrical draw of circulation pumps inside the coolant distribution unit, trimming parasitic mechanical overhead across a large AI pod ([Chemours, Nov 2, 2026](https://www.chemours.com/en/news-media-center/all-news/press-releases/2026/chemours-launches-faizeon)). Operators still have to manage sealed-loop containment, vapor-condenser maintenance, and fluid lifecycle costs, which is why multi-vendor qualification with partners like ORNL, Munters, Accelsius, and ZutaCore matters before hyperscalers commit entire halls.

## Single-phase today, two-phase on the horizon

None of this means single-phase water-glycol cooling is obsolete. Water-based cold plates remain cheaper, familiar to mechanical contractors, and backed by huge installed capacity. Rather, Faizeon's launch gives data center architects a commercially supported dielectric option for both immersion tanks and sealed two-phase direct-to-chip loops as chip wattages continue climbing. Readers can compare air, single-phase liquid, and two-phase heat rejection trade-offs in [ODC Matrix, Cooling and water](https://odcmatrix.com/learn-cooling.html) and test rack thermal envelopes in the [Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab).

## What it means

**Engineers and utilities.** Lower flow rates and dielectric safety reduce the risk of catastrophic electrical shorts from a cold-plate leak, while a 19°C thermal margin opens the door to warmer dry-cooler rejection loops that cut water consumption.

**Investors and journalists.** Specialty-fluid launches signal that chemical companies see multi-year recurring revenue in AI thermal management, though large-scale two-phase adoption still trails single-phase direct-to-chip deployments in volume.

**Policymakers and neighbors.** Dielectric fluids that allow higher heat-rejection temperatures can help data centers rely more on dry coolers instead of evaporative cooling towers in water-stressed regions, though regulators will continue scrutinizing chemical lifecycle and containment standards.

**Students and technicians.** Servicing two-phase systems blends HVAC refrigeration skills with IT hardware maintenance—managing sealed loops, vapor condensers, and dielectric fluid handling. Start with [Cooling and water](https://odcmatrix.com/learn-cooling.html) and the [3D Campus](https://odcmatrix.com/campus-3d.html).

## Sources

1. [Chemours · Chemours Launches Faizeon Two-Phase Liquid Cooling Solutions for AI Data Centers (Nov 2, 2026)](https://www.chemours.com/en/news-media-center/all-news/press-releases/2026/chemours-launches-faizeon)
2. [DCD · Chemours releases two fluids for two-phase liquid cooling (Nov 5, 2026)](https://www.datacenterdynamics.com/en/news/chemours-releases-two-fluids-for-two-phase-liquid-cooling/)
3. [ODC Matrix · Cooling and water](https://odcmatrix.com/learn-cooling.html)
4. [ODC Matrix · Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab)
