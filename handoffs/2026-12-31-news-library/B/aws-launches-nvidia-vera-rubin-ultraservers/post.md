---
title: "AWS Launches NVIDIA Vera Rubin UltraServers and Details 50,000-Rack Weekly Pace"
seo_title: "AWS Launches NVIDIA Vera Rubin UltraServers at re:Invent"
meta: "AWS launched P7-VeraRubin UltraServers on Dec 1, 2026 with 2.3x GPU compute, 115.2 Tbps EFAv5 networking, and a 50,000-rack weekly manufacturing pace."
slug: aws-launches-nvidia-vera-rubin-ultraservers
date: 2026-12-03
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [AWS, NVIDIA, Vera Rubin, UltraServers, NVL72, EFAv5, re:Invent, rack manufacturing]
sources_count: 4
status: draft
---

# AWS Launches NVIDIA Vera Rubin UltraServers and Details 50,000-Rack Weekly Pace

*Alongside its own Trainium announcements at re:Invent, Amazon Web Services brought NVIDIA Vera Rubin UltraServers into general availability and disclosed the sheer physical scale of its hardware pipeline: more than 50,000 server racks manufactured every week and an AI chip installed roughly every 14 seconds.*

Even as hyperscalers expand custom silicon, merchant GPUs remain a massive physical supply chain. On December 1, 2026, at AWS re:Invent in Las Vegas, Amazon Web Services announced general availability of its **P7-VeraRubin UltraServers**—accelerated by NVIDIA Vera Rubin NVL72—alongside Amazon EC2 P7-Rubin instances ([DCD, Dec 1, 2026](https://www.datacenterdynamics.com/en/news/aws-launches-nvidia-vera-rubin-ultraservers-and-instances-powered-by-rubin-gpus/)). In parallel disclosures the same day, AWS stated it has built the world's largest NVIDIA GPU fleet and plans to deploy **2 million more NVIDIA GPUs** across 2027 and 2028 ([Securities.io, Dec 1, 2026](https://www.securities.io/aws-claims-largest-nvidia-gpu-fleet-and-reveals-ai-chip-installation-pace/)).

## Inside the P7-VeraRubin UltraServer architecture

AWS first introduced its UltraServer concept in December 2024 with Trainium2, linking multiple server nodes so they operate as a single unified compute unit, before expanding the format to Trainium3 and NVIDIA Grace Blackwell. The new P7-VeraRubin UltraServer carries that rack-scale model to NVIDIA's Rubin generation ([DCD, Dec 1, 2026](https://www.datacenterdynamics.com/en/news/aws-launches-nvidia-vera-rubin-ultraservers-and-instances-powered-by-rubin-gpus/)):

- **Scale-up domain:** Connects **72 NVIDIA Rubin GPUs** inside a single NVLink domain.
- **Generational jump:** Delivers **2.3x the GPU compute** and **2.4x the GPU memory bandwidth** of AWS's prior P6e-GB300 UltraServers.
- **Scale-out networking:** Inside Amazon EC2 UltraClusters, each UltraServer supports up to **115.2 Tbps** of AWS Elastic Fabric Adapter (EFAv5) scale-out networking bandwidth.

AWS positioned standalone P7-VeraRubin UltraServers for serving multi-trillion-parameter Mixture-of-Experts (MoE) models, long-context reasoning workloads, and large-model fine-tuning, while multi-rack UltraClusters tied together by 115.2 Tbps EFAv5 fabrics handle frontier-scale training runs ([DCD, Dec 1, 2026](https://www.datacenterdynamics.com/en/news/aws-launches-nvidia-vera-rubin-ultraservers-and-instances-powered-by-rubin-gpus/)).

## Manufacturing 50,000 racks a week

Perhaps the most striking numbers from December 1 were operational rather than silicon specs. Amazon reported that it is now **manufacturing more than 50,000 server racks per week** and **installing an AI chip roughly every 14 seconds** across its global infrastructure ([Securities.io, Dec 1, 2026](https://www.securities.io/aws-claims-largest-nvidia-gpu-fleet-and-reveals-ai-chip-installation-pace/)).

At that velocity, data center deployment looks far more like automotive assembly than traditional enterprise IT procurement. Delivering 50,000 racks a week requires tightly choreographed factories for sheet metal, busbars, liquid-cooling manifolds, optical transceivers, and power shelves—plus regional integration centers capable of rolling pre-cabled, pre-tested UltraServer cabinets directly onto data hall floors. Installing an AI chip every 14 seconds (more than 6,000 chips per day) also explains why AWS's commitment to add 2 million more NVIDIA GPUs in 2027 and 2028—first announced August 26, 2026—depends as much on electrical, cooling, and logistics execution as on wafer supply ([Securities.io, Dec 1, 2026](https://www.securities.io/aws-claims-largest-nvidia-gpu-fleet-and-reveals-ai-chip-installation-pace/)).

## Networking bandwidth as a first-class rack specification

Pairing 72 Rubin GPUs inside a single NVLink domain with up to 115.2 Tbps of EFAv5 scale-out bandwidth highlights how tightly compute and networking have fused inside hyperscale halls ([DCD, Dec 1, 2026](https://www.datacenterdynamics.com/en/news/aws-launches-nvidia-vera-rubin-ultraservers-and-instances-powered-by-rubin-gpus/)). Multi-trillion-parameter Mixture-of-Experts models constantly route tokens across experts residing on different accelerators; if the scale-out Ethernet fabric falls behind GPU compute, expensive silicon sits idle waiting on all-to-all collectives. Delivering 115.2 Tbps per UltraServer means every liquid-cooled compute row now requires matching high-density optical trunking and low-jitter switch fabrics to keep utilization high.

## Dual-track cloud capacity at industrial scale

Launching P7-VeraRubin UltraServers on the exact same day as Trainium3SR demonstrates how the largest cloud platforms manage hardware risk: they invest billions in proprietary silicon for cost-sensitive inference while simultaneously securing millions of flagship merchant GPUs for customers standardized on NVIDIA's software ecosystem. Readers can compare both hardware tracks on the [ODC Matrix NVIDIA Chip Profile](https://odcmatrix.com/chip-manufacturer-nvidia.html) and [AWS Chip Profile](https://odcmatrix.com/chip-manufacturer-aws.html), or model UltraServer pod power and cooling in the [Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab).

Sustaining a 50,000-rack weekly manufacturing pace alongside a two-million-GPU multi-year rollout turns physical rack integration, optical cabling, and liquid-cooling logistics into core cloud differentiators.

## What it means

**Engineers and utilities.** A 2.3x compute and 2.4x memory-bandwidth leap per 72-GPU cabinet—paired with 115.2 Tbps of scale-out EFAv5 optics—concentrates immense thermal and optical density into every row, making pre-tested liquid-cooled rack delivery mandatory.

**Investors and journalists.** Look at physical installation pace alongside capex headlines: manufacturing 50,000 racks per week and planning 2 million additional NVIDIA GPUs in 2027–2028 underscores sustained demand for optical transceivers, CDUs, power shelves, and cabling suppliers.

**Policymakers and neighbors.** Hyperscale hardware factories and integration hubs sit upstream of the data centers themselves, creating manufacturing and logistics employment across North America and Asia even before cabinets arrive at local campuses.

**Students and technicians.** Large-scale rack integration, automated burn-in testing, and 100+ Tbps optical cluster commissioning are now mainstream cloud-engineering careers. Explore the stack in [Chips and servers](https://odcmatrix.com/learn-chips.html) and [Data center careers](https://odcmatrix.com/careers.html).

## Sources

1. [DCD · AWS launches Nvidia Vera Rubin UltraServers and instances powered by Rubin GPUs (Dec 1, 2026)](https://www.datacenterdynamics.com/en/news/aws-launches-nvidia-vera-rubin-ultraservers-and-instances-powered-by-rubin-gpus/)
2. [Securities.io · AWS Claims Largest NVIDIA GPU Fleet and Reveals AI Chip Installation Pace (Dec 1, 2026)](https://www.securities.io/aws-claims-largest-nvidia-gpu-fleet-and-reveals-ai-chip-installation-pace/)
3. [ODC Matrix · NVIDIA chip manufacturer profile](https://odcmatrix.com/chip-manufacturer-nvidia.html)
4. [ODC Matrix · Rack & Pod Lab](https://odcmatrix.com/tools/rack-lab)
