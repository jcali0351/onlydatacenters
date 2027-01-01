---
title: "Infineon and NVIDIA Partner on GaN Power Conversion for 800VDC Racks"
seo_title: "Infineon & NVIDIA Partner on GaN Power for 800VDC Racks"
meta: "At GTC Berlin on Oct 22, 2026, Infineon and NVIDIA expanded their 800 VDC partnership to build 1MHz gallium nitride intermediate bus converters."
slug: infineon-nvidia-gan-800vdc-power-conversion
date: 2026-10-23
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [Infineon, NVIDIA, GaN, gallium nitride, 800 VDC, power conversion, IBC, GTC Berlin]
sources_count: 3
status: draft
---

# Infineon and NVIDIA Partner on GaN Power Conversion for 800VDC Racks

*Infineon and NVIDIA are extending their 800 VDC data center collaboration into gallium nitride power semiconductors. By shrinking the intermediate bus converters that step 800 volts down to board-level rails, the partnership targets one of the hardest physical bottlenecks in megawatt-class server racks.*

Bringing 800 volts of direct current to the back of an AI server rack solves the copper-busbar problem, but it immediately creates a board-level engineering challenge: every accelerator tray still needs clean, tightly regulated low-voltage power at the silicon die. On October 22, 2026, at NVIDIA's GTC Berlin developer conference, German chipmaker Infineon Technologies announced a new partnership with NVIDIA to develop gallium nitride (GaN) power conversion technology specifically for 800 VDC data center racks ([DCD, Oct 22, 2026](https://www.datacenterdynamics.com/en/news/infineon-and-nvidia-to-develop-gallium-nitride-power-conversion-tech-for-800vdc-data-center-racks/)).

## Inside the intermediate bus converter bottleneck

The agreement builds on an earlier May 2025 collaboration—detailed in October 2025—that focused on serviceable, hot-swappable 800 VDC server racks. This latest phase targets high-voltage intermediate bus converters (IBCs), the critical power-conversion stage that steps down the main 800V bus feeding accelerator cards to a lower-voltage rail so downstream point-of-load regulators can supply the core voltages AI processors require ([DCD, Oct 22, 2026](https://www.datacenterdynamics.com/en/news/infineon-and-nvidia-to-develop-gallium-nitride-power-conversion-tech-for-800vdc-data-center-racks/)).

On a dense GPU board, every square millimeter of circuit-board area and every millimeter of vertical clearance matters. Infineon says its multi-stage conversion approach cuts distribution losses while staying within strict limits on board footprint, thermal dissipation, and uptime. Crucially, Infineon emphasized that 800 VDC is being rolled out alongside existing AC and lower-voltage DC rack architectures as an additional option for higher-density compute rather than an overnight replacement for legacy halls ([DCD, Oct 22, 2026](https://www.datacenterdynamics.com/en/news/infineon-and-nvidia-to-develop-gallium-nitride-power-conversion-tech-for-800vdc-data-center-racks/)).

## Why gallium nitride switches at 1 MHz

Conventional silicon power transistors struggle to switch efficiently at high voltage and high frequency at the same time. Infineon states that GaN switches faster than silicon with lower switching losses, enabling frequencies up to 1 MHz at the intermediate bus converter stage ([DCD, Oct 22, 2026](https://www.datacenterdynamics.com/en/news/infineon-and-nvidia-to-develop-gallium-nitride-power-conversion-tech-for-800vdc-data-center-racks/)).

Higher switching frequency has a direct mechanical payoff: inductors, transformers, and other magnetic and passive components shrink dramatically, raising power density and lowering board height. That extra physical headroom becomes vital as AI rack power approaches the 1 MW range and liquid cold plates compete for space above the PCB.

Infineon's GaN portfolio covers 800V-to-50V, 800V-to-12V, and 800V-to-6V conversion ratios. To deliver complete IBC system solutions rather than isolated transistors, Infineon pairs its GaN switches with its PSoC Control C3 microcontrollers and EiceDRIVER gate-driver families, while continuing to offer IBC solutions in silicon and silicon carbide for different cost and thermal envelopes ([DCD, Oct 22, 2026](https://www.datacenterdynamics.com/en/news/infineon-and-nvidia-to-develop-gallium-nitride-power-conversion-tech-for-800vdc-data-center-racks/)).

## Multi-material power chains inside the rack

One practical detail in Infineon's GTC Berlin announcement is that gallium nitride does not displace silicon or silicon carbide everywhere along the electrical path. Infineon continues to offer intermediate bus converter solutions in silicon, silicon carbide (SiC), and GaN, matching each semiconductor material to its optimal voltage, cost, and thermal window ([DCD, Oct 22, 2026](https://www.datacenterdynamics.com/en/news/infineon-and-nvidia-to-develop-gallium-nitride-power-conversion-tech-for-800vdc-data-center-racks/)). In a full 800 VDC hall, silicon carbide commonly handles higher-power facility and rack-shelf rectification stages, while GaN excels inside the server tray where switching at up to 1 MHz shrinks magnetics and frees precious vertical height.

Pairing the power switches with PSoC Control C3 microcontrollers and EiceDRIVER gate drivers is equally important for reliability. At 800 volts and megawatt-class rack loads, transient spikes during AI training synchronization—when thousands of GPUs ramp power draw simultaneously—require tight digital control loops to keep board-level rails stable without tripping breakers.

## Power semiconductors become a core AI supply chain

The GTC Berlin announcement underscores how the AI hardware race now reaches far beyond flagship GPUs and HBM memory. Wide-bandgap semiconductors—both gallium nitride and silicon carbide—are becoming essential building blocks inside the server chassis itself, sitting right beside the compute silicon. Engineers can explore how 800V facility-to-rack conversion compares with traditional AC distribution in the [ODC Matrix 800V SST Simulator](https://odcmatrix.com/sim/800v-sst) and [Power and the grid](https://odcmatrix.com/learn-power.html).

## What it means

**Engineers and utilities.** Higher-efficiency GaN IBCs trim conversion waste inside the server tray, which reduces both electrical draw and the heat load that cold plates have to reject. That compounds with facility-level 800 VDC distribution to improve overall rack-to-grid efficiency.

**Investors and journalists.** Partnerships like Infineon–NVIDIA show that power-semiconductor suppliers with strong GaN and SiC portfolios are capturing growing bill-of-materials content per AI rack, though volume depends on how rapidly hyperscalers adopt 800 VDC halls.

**Policymakers and neighbors.** Every percentage point saved in power conversion inside a 100 MW campus represents megawatts of electricity that do not need to be generated, transmitted, or rejected as waste heat into the local environment.

**Students and technicians.** Power electronics—wide-bandgap devices, high-frequency magnetics, and DC-DC regulation—is one of the highest-demand electrical engineering specialties in modern computing. Start with [Power and the grid](https://odcmatrix.com/learn-power.html) and the [800V SST Simulator](https://odcmatrix.com/sim/800v-sst).

## Sources

1. [DCD · Infineon and Nvidia to develop gallium nitride power conversion tech for 800VDC data center racks (Oct 22, 2026)](https://www.datacenterdynamics.com/en/news/infineon-and-nvidia-to-develop-gallium-nitride-power-conversion-tech-for-800vdc-data-center-racks/)
2. [ODC Matrix · Power and the grid](https://odcmatrix.com/learn-power.html)
3. [ODC Matrix · 800V SST Simulator](https://odcmatrix.com/sim/800v-sst)
