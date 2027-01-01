---
title: "Lambda Deploys NVIDIA Photonics CPO Switches Across 10,000+ GPUs in Quebec"
seo_title: "Lambda Deploys NVIDIA Photonics CPO Switches at QScale"
meta: "On Nov 20, 2026, Lambda deployed liquid-cooled NVIDIA Photonics co-packaged optics switches at QScale in Quebec across 10,000+ GB300 NVL72 GPUs."
slug: lambda-nvidia-photonics-switches-qscale
date: 2026-11-21
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [Lambda, NVIDIA Photonics, QScale, co-packaged optics, CPO, Quebec, GB300 NVL72, networking]
sources_count: 4
status: draft
---

# Lambda Deploys NVIDIA Photonics CPO Switches Across 10,000+ GPUs in Quebec

*Cloud provider Lambda has deployed liquid-cooled NVIDIA Photonics co-packaged optics switches at a QScale data center in Quebec, linking more than 10,000 GPUs in GB300 NVL72 racks. The rollout tests whether co-packaged optics can deliver lower latency and higher reliability outside the lab.*

Co-packaged optics (CPO) has spent years on optical-networking roadmaps while operators stuck with field-replaceable pluggable transceivers. On November 20, 2026, that balance shifted toward production reality: AI cloud provider Lambda announced it had deployed NVIDIA Photonics CPO switches at a QScale data center in Quebec, Canada, connecting NVIDIA GB300 NVL72 racks totaling more than 10,000 GPUs ([DCD, Nov 20, 2026](https://www.datacenterdynamics.com/en/news/lambda-deploys-nvidia-photonics-switches-at-qscale-data-center/)).

## What Lambda and QScale put into production

Lambda described the installation as the world's first large-scale production deployment of co-packaged optical networking ([DCD, Nov 20, 2026](https://www.datacenterdynamics.com/en/news/lambda-deploys-nvidia-photonics-switches-at-qscale-data-center/)). Each deployed NVIDIA Photonics switch provides **144 ports running at 800 Gbps** and is **liquid-cooled**, matching the thermal architecture of the GB300 NVL72 compute racks it interconnects.

Unlike conventional pluggable optics—where high-speed electrical signals travel across inches of printed circuit board from the switch ASIC to retimers and optical modules plugged into the front faceplate—co-packaged optics places the optical engines directly beside the switch ASIC inside the package, shrinking the electrical path from inches to millimeters ([DCD, Nov 20, 2026](https://www.datacenterdynamics.com/en/news/lambda-deploys-nvidia-photonics-switches-at-qscale-data-center/)).

Shortening that copper trace produces measurable gains in both power and latency. According to testing reported with the rollout, the CPO switches reduced network latency by roughly **4% at rack scale** and **up to 10% at pod scale**. NVIDIA SVP of networking Gilad Shainer added that NVIDIA Photonics cuts network power, improves resiliency, and delivers "up to 15x higher reliability" compared with traditional optical link architectures, translating into more uninterrupted GPU training hours ([DCD, Nov 20, 2026](https://www.datacenterdynamics.com/en/news/lambda-deploys-nvidia-photonics-switches-at-qscale-data-center/)).

## Why network reliability matters at 10,000-GPU scale

In a tightly synchronized training job spanning more than 10,000 GPUs, a single flapping optical link or failed transceiver can stall an entire cluster checkpoint and waste thousands of GPU-minutes. Dave Ward, president of cloud services at Lambda, framed the deployment in operational terms: "Networking has to keep pace with the demands of increasingly large AI clusters. Bringing co-packaged optics into a deployment of this scale is an important step toward building the infrastructure needed to support the next generation of AI" ([DCD, Nov 20, 2026](https://www.datacenterdynamics.com/en/news/lambda-deploys-nvidia-photonics-switches-at-qscale-data-center/)).

Historically, skeptics worried that co-packaged optics would hurt serviceability—if an optical engine failed inside the switch package, operators might have to pull the entire switch rather than swapping one front-panel module. NVIDIA's claim of up to 15x higher reliability (a vendor figure that will now be tested under real production workloads at QScale) is meant to counter that concern by eliminating thousands of discrete pluggable connectors and retimer failure points.

## Comparing CPO with next-generation pluggables

Lambda's Quebec rollout arrives just weeks after NVIDIA and Cisco introduced the USFP pluggable optics form factor at OCP Global Summit, underscoring that the industry is not picking a single optical winner yet. Pluggable transceivers remain ideal for general-purpose cloud networks and facilities that prioritize individual port swaps, while liquid-cooled co-packaged optics switches like the 144-port 800G units at QScale target tightly coupled, multi-thousand-GPU AI factories where every watt of switch power and every percentage point of pod-scale latency directly affects cluster utilization ([DCD, Nov 20, 2026](https://www.datacenterdynamics.com/en/news/lambda-deploys-nvidia-photonics-switches-at-qscale-data-center/)).

## Liquid cooling reaches the top of the network rack

Putting liquid-cooled 144-port 800G CPO switches into QScale's Quebec campus also confirms another structural trend: networking gear is joining compute sleds on the liquid-cooling loop. As switch ASICs and optical engines pack more than 100 Tb/s into compact chassis, air-cooling fans struggle to pull enough airflow across dense fiber faceplates without noisy, power-hungry blowers. Integrating switch manifolds into the same chilled-water or warm-water distribution plant simplifies hall airflow and cuts fan overhead. Readers can explore how switches and accelerators fit into full cluster topologies on [ODC Matrix, Hardware catalog](https://odcmatrix.com/tech/hardware) and [Cooling and water](https://odcmatrix.com/learn-cooling.html).

## What it means

**Engineers and utilities.** Liquid-cooled CPO switches trim both networking electricity and pod-scale latency, but they require network engineers and mechanical teams to coordinate on switch-rack manifolds, optical fiber routing, and spare-switch replacement workflows.

**Investors and journalists.** Lambda's 10,000-GPU Quebec deployment is a milestone proof point for co-packaged optics, though pluggable optics (including 800G/1.6T OSFP and upcoming USFP) will continue serving the majority of data halls while CPO supply chains mature.

**Policymakers and neighbors.** Quebec's hydro-powered, cool-climate campuses like QScale demonstrate how high-efficiency liquid cooling and lower-power optical networking combine to maximize compute output per megawatt of clean grid power.

**Students and technicians.** Silicon photonics, fiber-ribbon handling, and liquid-cooled switch maintenance are emerging career specializations at the intersection of optics and HPC. Start with [Chips and servers](https://odcmatrix.com/learn-chips.html) and the [Hardware catalog](https://odcmatrix.com/tech/hardware).

## Sources

1. [DCD · Lambda deploys Nvidia Photonics switches at QScale data center (Nov 20, 2026)](https://www.datacenterdynamics.com/en/news/lambda-deploys-nvidia-photonics-switches-at-qscale-data-center/)
2. [ODC Matrix · Hardware catalog](https://odcmatrix.com/tech/hardware)
3. [ODC Matrix · Cooling and water](https://odcmatrix.com/learn-cooling.html)
4. [ODC Matrix · Chips and servers](https://odcmatrix.com/learn-chips.html)
