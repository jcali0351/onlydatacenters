---
title: "CoolIT and Ecolab Launch 3MW CDU With Continuous Coolant Monitoring"
seo_title: "CoolIT & Ecolab Launch 3MW CDU With Coolant Monitoring"
meta: "CoolIT and Ecolab unveiled the 3MW CHx 3000 CDU on Nov 18, 2026, cooling up to 18 190kW racks at 45°C warm-water operation with 3D TRASAR monitoring."
slug: coolit-ecolab-3mw-cdu-sc26
date: 2026-11-19
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [CoolIT, Ecolab, CDU, liquid cooling, 3D TRASAR, Alfa Laval, Siemens, Vera Rubin, warm-water cooling]
sources_count: 3
status: draft
---

# CoolIT and Ecolab Launch 3MW CDU With Continuous Coolant Monitoring

*CoolIT Systems and Ecolab have launched the CHx 3000, a 3-megawatt liquid-to-liquid coolant distribution unit with built-in water-chemistry telemetry. As single racks climb toward 200 kW, mechanical hardware and fluid chemistry are fusing into one integrated subsystem.*

For years, data center operators bought coolant distribution units (CDUs) from mechanical vendors, contracted water-treatment chemicals from a separate supplier, and monitored loop health through periodic manual sampling. That fragmented workflow is breaking down as direct-to-chip liquid cooling scales to megawatt-class rows where a single fouled micro-channel cold plate can throttle an entire AI cluster. On November 18, 2026, Ecolab and CoolIT unveiled the CoolIT CHx 3000, a 3 MW liquid-to-liquid CDU with Ecolab's continuous coolant monitoring built straight into the chassis ([DCD, Nov 18, 2026](https://www.datacenterdynamics.com/en/news/coolit-ecolab-launch-3mw-cdu/)).

## Inside the CHx 3000: 3 MW and 45°C warm water

The CHx 3000 is CoolIT's highest-capacity CDU to date, designed for row- and facility-level deployment and scheduled to begin shipping in Q1 2027 ([DCD, Nov 18, 2026](https://www.datacenterdynamics.com/en/news/coolit-ecolab-launch-3mw-cdu/)). Its headline engineering specifications point directly at next-generation rack-scale accelerators:

- **Cooling capacity:** 3 MW of heat rejection at a tight 3°C (37.4°F) approach temperature difference between primary and secondary loops.
- **Rack density:** Rated to support high-density hardware such as NVIDIA Vera Rubin GPUs, cooling up to **18 racks per CDU at 190 kW per rack**.
- **Warm-water operation:** Dual heat exchangers—developed with heat-exchanger specialist Alfa Laval—support **45°C (113°F)** warm-water operation.
- **Power draw:** Consumes **75 kW** of electrical power at rated capacity.

Supporting 45°C warm-water operation at a 3°C approach temperature is critical for campus energy and water efficiency. The warmer the coolant returning from the IT loop, the easier it is for outdoor dry coolers to reject heat directly into ambient air without running energy-intensive mechanical chillers or evaporating large volumes of water in cooling towers ([ODC Matrix, Cooling and water](https://odcmatrix.com/learn-cooling.html)).

## Why continuous coolant telemetry matters

What sets the CHx 3000 apart from a conventional pump-and-exchanger skid is the integration of Ecolab's 3D TRASAR technology directly inside the secondary loop serving IT equipment. The system continuously monitors temperature, differential pressure, pH, conductivity, turbidity, flow rate, and glycol concentration ([DCD, Nov 18, 2026](https://www.datacenterdynamics.com/en/news/coolit-ecolab-launch-3mw-cdu/)).

"For too long, cooling hardware, fluid management and digital technology have operated separately," said Christophe Beck, chairman, president, and CEO of Ecolab. "We're bringing them together to help our customers get more computing power, faster, while using less water and energy" ([DCD, Nov 18, 2026](https://www.datacenterdynamics.com/en/news/coolit-ecolab-launch-3mw-cdu/)).

In a direct-to-chip loop feeding 18 racks at 190 kW each, coolant chemistry is an uptime issue, not a housekeeping chore. Subtle drifts in pH, biological growth, or suspended particulates (turbidity) can clog fine micro-fin channels inside GPU cold plates, causing localized thermal throttling long before a manual quarterly water sample would catch the problem. Continuous differential-pressure and chemistry sensing lets operators intervene before racks trip offline.

## How row- and facility-scale CDUs reshape mechanical rooms

Moving from rack-mounted 100–300 kW CDUs to 3 MW row- and facility-scale units like the CHx 3000 changes how data centers allocate white space. Instead of giving up precious vertical U-space inside every compute cabinet for pumps and heat exchangers, operators centralize pumping, filtration, and dual Alfa Laval heat exchangers into dedicated mechanical corridors or end-of-row skids feeding up to 18 liquid-cooled racks at 190 kW each ([DCD, Nov 18, 2026](https://www.datacenterdynamics.com/en/news/coolit-ecolab-launch-3mw-cdu/)). That frees compute racks for GPUs and networking while concentrating maintenance—filter swaps, sensor calibration, and pump service—outside the tight IT aisle.

## Partnerships across the mechanical-electrical boundary

In the same week, Ecolab also announced a partnership with Siemens to combine Ecolab's liquid-cooling and CDU portfolio with Siemens's power distribution, automation, software, and digital-twin platforms, alongside its heat-exchanger collaboration with Alfa Laval ([DCD, Nov 18, 2026](https://www.datacenterdynamics.com/en/news/coolit-ecolab-launch-3mw-cdu/)). Together, those alliances show how the mechanical plant, water chemistry, and electrical automation layers are converging into unified, pre-engineered reference blocks for AI factories. Engineers can model row-level CDU sizing and heat-rejection tradeoffs in the [ODC Matrix Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab).

## What it means

**Engineers and utilities.** A 3 MW CDU serving 18 racks at 190 kW each cuts the number of individual cooling skids required per hall, while 45°C warm-water capability expands free-cooling hours across moderate climates and trims peak utility demand.

**Investors and journalists.** Integrating fluid-management telemetry into high-capacity CDUs creates sticky recurring software and chemical-service relationships on top of one-time mechanical equipment sales, ahead of Q1 2027 shipments.

**Policymakers and neighbors.** Higher warm-water operating temperatures reduce reliance on evaporative cooling towers, helping new campuses operate with significantly lower water intensity—a growing requirement in municipal permitting.

**Students and technicians.** Data center cooling technicians now need to read pH, conductivity, turbidity, and differential-pressure telemetry alongside mechanical pump curves. Start with [Cooling and water](https://odcmatrix.com/learn-cooling.html) and [Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab).

## Sources

1. [DCD · CoolIT & Ecolab launch 3MW CDU (Nov 18, 2026)](https://www.datacenterdynamics.com/en/news/coolit-ecolab-launch-3mw-cdu/)
2. [ODC Matrix · Cooling and water](https://odcmatrix.com/learn-cooling.html)
3. [ODC Matrix · Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab)
