---
title: "NVIDIA, Cisco Unveil USFP Optics as 102.4T Switches Hit OCP"
seo_title: "NVIDIA & Cisco Unveil USFP Optics; 102.4T Switches Hit OCP"
meta: "At OCP Global Summit on Oct 12, 2026, NVIDIA and Cisco unveiled USFP 400G-per-lane pluggable optics while Micas showed 102.4T Tomahawk 6 switches."
slug: nvidia-cisco-pluggable-optics-ai-factories
date: 2026-10-14
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [NVIDIA, Cisco, USFP, optics, Broadcom, Tomahawk 6, co-packaged optics, OCP]
sources_count: 4
status: draft
---

# NVIDIA, Cisco Unveil USFP Optics as 102.4T Switches Hit OCP

*At the OCP Global Summit in San Jose, optical networking split into two parallel tracks: NVIDIA and Cisco unveiled a new 400G-per-lane pluggable transceiver form factor, while switch makers rolled out 102.4Tb/s Broadcom Tomahawk 6 boxes spanning air cooling, liquid cooling, and co-packaged optics.*

As AI clusters expand from thousands to hundreds of thousands of accelerators, the front faceplate of the network switch has become one of the most crowded pieces of real estate in the data center. On October 12, 2026, at the Open Compute Project (OCP) Global Summit in San Jose, two major announcements illustrated how the industry is attacking that bottleneck from both sides: extending familiar pluggable optics to higher lane speeds, while bringing co-packaged optics (CPO) closer to production ([Cisco Newsroom, Oct 12, 2026](https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2026/m10/nvidia-and-cisco-new-pluggable-optics-to-scale-ai-factories.html); [StorageReview, Oct 12, 2026](https://www.storagereview.com/news/micas-networks-tomahawk-6-102t-switches-davisson-cpo)).

## NVIDIA and Cisco bet on USFP pluggable optics

NVIDIA and Cisco announced plans for the Ultra-Dense Small Form Factor Pluggable (USFP), a new optical module designed to be the first pluggable form factor supporting 400 Gb/s-per-lane electrical signals and aggregate module capacity up to 12.8 Tb/s ([Cisco Newsroom, Oct 12, 2026](https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2026/m10/nvidia-and-cisco-new-pluggable-optics-to-scale-ai-factories.html)).

According to the joint announcement, USFP is designed to deliver four times the bandwidth density and 1.3 times the power efficiency of 200 Gb/s-per-lane optics. The goal is to let operators connect more compute nodes per switch without adding extra switch tiers, which otherwise add latency, optical transceivers, and power overhead. To avoid a single-vendor lock-in, NVIDIA and Cisco said they are working with connector giants TE Connectivity and Amphenol to build a multi-source hardware ecosystem around the new cage and connector standard ([Cisco Newsroom, Oct 12, 2026](https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2026/m10/nvidia-and-cisco-new-pluggable-optics-to-scale-ai-factories.html)).

Pluggable optics have survived multiple generations of predictions that they would be replaced because operators value field serviceability: when a laser fails, a technician pulls one module out of the front of the switch without taking down the entire box. USFP is an attempt to carry that operational model into the 400G-lane era.

## Micas puts Broadcom Tomahawk 6 in three 102.4T switches

On the same day at OCP, Micas Networks showed what the switch layer looks like right now at 102.4 Tb/s. Micas unveiled three Ethernet switches built on Broadcom's Tomahawk 6 silicon, all running the open-source SONiC network operating system, giving operators a direct comparison across cooling and optical packaging ([StorageReview, Oct 12, 2026](https://www.storagereview.com/news/micas-networks-tomahawk-6-102t-switches-davisson-cpo)):

- **4RU air-cooled (M2-W6950-128OC-FA):** 128 OSFP ports at 800G on the BCM78910 Tomahawk 6P ASIC, aimed at standard 19-inch racks and operators with existing 800G transceiver inventory. Working hardware was demonstrated on the OCP show floor, with production scheduled for Q4 2026.
- **2RU liquid-cooled (M2-W6951-64HC-CP):** 64 OSFP ports at 1.6T using liquid cooling for dense AI racks, also scheduled for Q4 2026 production.
- **1RU co-packaged optics (M2-W6950-64X3-DR8-CP08-DC):** 64 1.6T MMC DR8 optical interfaces built on Broadcom's Tomahawk 6-Davisson CPO architecture, previewed at OCP with production planned for Q1 2027.

Putting all three form factors side by side makes the physical tradeoff clear. Reaching 102.4 Tb/s takes 4RU with air cooling and 800G pluggables, shrinks to 2RU with liquid cooling and 1.6T pluggables, and compresses to a single 1RU chassis when optics move inside the package next to the switch ASIC ([StorageReview, Oct 12, 2026](https://www.storagereview.com/news/micas-networks-tomahawk-6-102t-switches-davisson-cpo)).

## Optics move closer to the compute core

As Dell'Oro Group noted from the OCP show floor, optics are steadily migrating from the outer edge of the network toward the heart of the compute domain, with Broadcom demonstrating switch CPO and Wiwynn, Ayar Labs, and GUC showing optical interconnects on compute trays ([Dell'Oro Group, Oct 2026](https://www.delloro.com/inside-ocp-global-summit-2026-cold-plates-800-vdc-sidecars-and-a-buildout-at-full-steam/)). Yet the parallel launch of USFP proves that pluggable modules are not disappearing anytime soon—operators will run both architectures in parallel for years. Readers can explore switch and accelerator pairings in the [ODC Matrix Hardware Catalog](https://odcmatrix.com/tech/hardware) and [Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab).

## What it means

**Engineers and utilities.** Moving from 4RU air-cooled switches to 2RU liquid-cooled or 1RU CPO switches frees rack units and trims networking power per bit, but it pulls the network fabric directly into the liquid-cooling loop and changes sparing strategies.

**Investors and journalists.** Watch the gap between announcements and production: Micas's 4RU air-cooled box was the only working hardware on the floor, while USFP is an announced multi-vendor form factor and the 1RU CPO switch targets Q1 2027 production.

**Policymakers and neighbors.** Lower power per bit across AI fabrics does not replace the need for grid upgrades, but cutting networking overhead helps more of a campus's contracted megawatts go to productive compute rather than waste heat.

**Students and technicians.** Data center network technicians will need to handle both traditional pluggable transceivers and new liquid-cooled or co-packaged optical switches. Review the physical stack in [Chips and servers](https://odcmatrix.com/learn-chips.html) and [Cooling and water](https://odcmatrix.com/learn-cooling.html).

## Sources

1. [Cisco Newsroom · NVIDIA and Cisco Introduce New Pluggable Optics Form Factor to Scale AI Factories (Oct 12, 2026)](https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2026/m10/nvidia-and-cisco-new-pluggable-optics-to-scale-ai-factories.html)
2. [StorageReview · Micas Networks Puts Broadcom Tomahawk 6 in Three 102.4T Switches, Including a 1RU Davisson CPO Box (Oct 12, 2026)](https://www.storagereview.com/news/micas-networks-tomahawk-6-102t-switches-davisson-cpo)
3. [Dell'Oro Group · Inside OCP Global Summit 2026: Cold Plates, 800 VDC Sidecars, and a Buildout at Full Steam (Oct 2026)](https://www.delloro.com/inside-ocp-global-summit-2026-cold-plates-800-vdc-sidecars-and-a-buildout-at-full-steam/)
4. [ODC Matrix · Hardware catalog](https://odcmatrix.com/tech/hardware)
