---
title: "1.6T Optical Shortage Pushes Broadcom and Marvell DSP Waits Up to Two Years"
seo_title: "1.6T Optical Shortage Pushes DSP Waits Up to Two Years"
meta: "TrendForce reported Dec 31, 2026 that scarce InP wafers ($1,600), mSAP PCBs and 3nm/5nm DSPs pushed 1.6T optical module spot prices up 25–30%."
slug: broadcom-marvell-optical-chip-1-6t-shortage
date: 2026-12-31
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [optics, 1.6T, Broadcom, Marvell, DSP, indium phosphide, TrendForce, transceivers, supply chain]
sources_count: 4
status: draft
---

# 1.6T Optical Shortage Pushes Broadcom and Marvell DSP Waits Up to Two Years

*AI data centers run on light, and every link in the 1.6T optical supply chain is tightening at once. Year-end TrendForce data shows indium phosphide wafer prices tripling, optical module lead times stretching past 40 weeks, and buyers of Broadcom and Marvell optical DSPs facing waits of up to two years.*

Throughout 2026, data center operators talked about GPU allocation, HBM4 memory, and power transformers as the main bottlenecks of the AI build-out. On December 31, 2026, market research firm TrendForce highlighted a quieter crunch hitting the optical links that connect every rack: simultaneous shortages across **indium phosphide (InP) substrates and lasers**, **high-end optical digital signal processors (DSPs)**, and **mSAP printed circuit boards** are driving up costs and stretching queues for 1.6T optical transceivers ([CryptoBriefing, Dec 31, 2026 — 1.6T costs](https://cryptobriefing.com/trendforce-shortages-raise-1-6t-optical-transceiver-costs/); [CryptoBriefing, Dec 31, 2026 — DSP waits](https://cryptobriefing.com/broadcom-marvell-optical-chip-two-year-wait/)).

## Three upstream bottlenecks squeezing 1.6T modules

A finished 1.6T optical transceiver cannot ship unless all three specialized component tiers arrive together, and TrendForce reported tight constraints across every single one ([CryptoBriefing, Dec 31, 2026 — 1.6T costs](https://cryptobriefing.com/trendforce-shortages-raise-1-6t-optical-transceiver-costs/); [CryptoBriefing, Dec 31, 2026 — DSP waits](https://cryptobriefing.com/broadcom-marvell-optical-chip-two-year-wait/)):

- **Indium phosphide (InP) substrates:** Prices climbed to roughly **$1,600 per three-inch wafer** in Q4 2026—a **3.56-fold jump** from Q4 2025—with **two-thirds of market demand still unmet**, squeezing high-power laser availability.
- **High-end optical DSP chips:** The silicon brains that convert electrical signals into light and back at 1.6T speeds—concentrated at advanced **3nm and 5nm** foundry nodes—now carry lead times exceeding **one year**, with some buyers facing waits of **up to two years**. Two suppliers dominate the high-end market: **Marvell** holds an estimated **60–70% share**, and **Broadcom** holds an estimated **20–30%**.
- **mSAP printed circuit boards:** Specialized high-density PCBs engineered for high-speed transceivers rose **nearly 50%** in price over the course of 2026.

![Bar chart showing late-2026 optical supply-chain cost increases reported by TrendForce: InP three-inch wafer prices rose 256% (3.56x YoY), mSAP PCBs rose nearly 50%, 1.6T optical module spot prices rose 25–30%, and 800G modules rose about 10%](images/chart-optics-shortage.png)

*Late-2026 component and module price increases across the AI optical transceiver supply chain. Source: TrendForce via CryptoBriefing, Dec 31, 2026.*

## Contract pricing versus spot-market reality

Finished optical module lead times have now stretched **past 40 weeks** ([CryptoBriefing, Dec 31, 2026 — DSP waits](https://cryptobriefing.com/broadcom-marvell-optical-chip-two-year-wait/)). Yet pricing pressure is hitting buyers unevenly. According to TrendForce, contract manufacturers have had limited room to raise contract prices sharply on their largest cloud service provider (CSP) customers because hyperscalers buy in massive volumes under long-term agreements (LTAs) ([CryptoBriefing, Dec 31, 2026 — 1.6T costs](https://cryptobriefing.com/trendforce-shortages-raise-1-6t-optical-transceiver-costs/)).

Outside those locked-in hyperscaler contracts, however, spot markets show the true scarcity. As of late December 2026, spot prices for **800G modules rose around 10%**, while urgent orders for **1.6T modules jumped 25% to 30%** ([CryptoBriefing, Dec 31, 2026 — 1.6T costs](https://cryptobriefing.com/trendforce-shortages-raise-1-6t-optical-transceiver-costs/)). Smaller AI clouds, colocation operators, and enterprise cluster builders without multi-year LTAs are absorbing both the price hikes and the longest queues.

## Why 3nm/5nm DSPs and InP wafers scale slowly

Neither optical DSPs nor indium phosphide wafers can be ramped up overnight. High-speed 1.6T DSPs from Marvell and Broadcom require leading-edge 3nm and 5nm foundry slots that are already heavily allocated to flagship AI accelerators and mobile processors ([CryptoBriefing, Dec 31, 2026 — DSP waits](https://cryptobriefing.com/broadcom-marvell-optical-chip-two-year-wait/)). Meanwhile, indium phosphide is a fragile compound semiconductor grown in specialized crystal furnaces rather than standard silicon foundries; with two-thirds of demand unmet and three-inch wafer prices hitting $1,600 in Q4 2026, laser and photodiode makers face hard physical limits on how many 1.6T engines they can ship in 2027 ([CryptoBriefing, Dec 31, 2026 — 1.6T costs](https://cryptobriefing.com/trendforce-shortages-raise-1-6t-optical-transceiver-costs/)).

## Why optics scarcity ripples across the entire data hall

An AI supercluster cannot go live if its GPUs, liquid-cooled racks, and substations arrive on time while its 1.6T transceivers are stuck in a 40-week queue. Because optical DSPs compete for the exact same 3nm and 5nm foundry capacity as flagship CPUs and AI accelerators—and because InP substrate manufacturing scales slowly—networking components are emerging as a gating factor for 2027 cluster turn-ups right alongside transformers. Readers can inspect how networking fits into overall hardware deployments on [ODC Matrix, Hardware catalog](https://odcmatrix.com/tech/hardware) and [Chips and servers](https://odcmatrix.com/learn-chips.html).

## What it means

**Engineers and utilities.** Lock in optical-transceiver procurement 40+ weeks ahead of cluster turn-up and evaluate whether existing 800G optics (facing smaller ~10% price hikes) can bridge near-term fabrics where 1.6T modules are constrained.

**Investors and journalists.** Marvell (60–70% share) and Broadcom (20–30% share) sit at an exceptionally tight duopoly chokepoint in high-end optical DSPs, while InP wafer makers face acute multi-quarter undersupply.

**Policymakers and neighbors.** Compound-semiconductor substrates like indium phosphide are critical specialty materials that rarely appear in headline energy debates yet directly govern how fast digital infrastructure can expand.

**Students and technicians.** Optical-transceiver qualification, high-speed fiber testing, and photonics packaging are fast-growing hardware careers. Explore the underlying stack at [Chips and servers](https://odcmatrix.com/learn-chips.html) and the [Hardware catalog](https://odcmatrix.com/tech/hardware).

## Sources

1. [CryptoBriefing · TrendForce says component shortages are driving up 1.6T optical transceiver costs (Dec 31, 2026)](https://cryptobriefing.com/trendforce-shortages-raise-1-6t-optical-transceiver-costs/)
2. [CryptoBriefing · Broadcom and Marvell optical chip buyers face waits of up to two years, TrendForce says (Dec 31, 2026)](https://cryptobriefing.com/broadcom-marvell-optical-chip-two-year-wait/)
3. [ODC Matrix · Hardware catalog](https://odcmatrix.com/tech/hardware)
4. [ODC Matrix · Chips and servers](https://odcmatrix.com/learn-chips.html)
