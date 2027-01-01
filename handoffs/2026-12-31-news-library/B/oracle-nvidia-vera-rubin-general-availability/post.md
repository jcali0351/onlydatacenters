---
title: "NVIDIA Vera Rubin NVL72 and Vera CPUs Reach General Availability on OCI"
seo_title: "NVIDIA Vera Rubin NVL72 & Vera CPUs Hit GA on Oracle Cloud"
meta: "Oracle Cloud Infrastructure launched general availability of NVIDIA Vera Rubin NVL72 racks and Vera CPUs on Oct 27, 2026, scaling to multi-GW clusters."
slug: oracle-nvidia-vera-rubin-general-availability
date: 2026-10-28
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [NVIDIA, Vera Rubin, NVL72, Oracle, OCI, Spectrum-6, BlueField-4, supercluster]
sources_count: 4
status: draft
---

# NVIDIA Vera Rubin NVL72 and Vera CPUs Reach General Availability on OCI

*Oracle Cloud Infrastructure has brought NVIDIA's Vera Rubin NVL72 rack-scale systems and standalone Vera CPUs into general availability. The rollout marks one of the first live cloud deployments of NVIDIA's post-Blackwell generation and highlights how rack-scale hardware is reshaping gigawatt-class data centers.*

Moving a flagship accelerator architecture from keynote slides to general cloud availability is the real test of silicon yields, liquid-cooled rack assembly, and network integration. On October 27, 2026, during Oracle AI World, Oracle Cloud Infrastructure (OCI) announced that NVIDIA Vera Rubin NVL72 systems and Vera CPUs are now generally available on its cloud platform ([DCD, Oct 27, 2026](https://www.datacenterdynamics.com/en/news/nvidia-vera-rubin-and-vera-cpus-now-generally-available-on-oracle/)).

## Inside OCI's Vera Rubin rack and Supercluster stack

Each Vera Rubin NVL72 rack links 72 Rubin GPUs inside a single NVLink scale-up domain, treating an entire cabinet as a unified compute fabric rather than a collection of independent servers ([DCD, Oct 27, 2026](https://www.datacenterdynamics.com/en/news/nvidia-vera-rubin-and-vera-cpus-now-generally-available-on-oracle/)). Oracle said it will also add Vera Rubin systems to its OCI Superclusters offering in a multi-gigawatt-scale deployment, and plans to offer Rubin HGX NVL8 systems at a later date—an x86-based server configuration pairing eight Rubin GPUs over NVLink for customers whose software or operational workflows remain anchored to x86 hosts.

To scale beyond a single cabinet, OCI Superclusters pair NVL72 racks with Oracle Acceleron networking and NVIDIA Spectrum-X Ethernet built on NVIDIA Spectrum-6 switches and BlueField-4 DPUs. That resilient, multiplanar Ethernet fabric is designed to link hundreds of thousands of GPUs across gigawatt-class power and cooling infrastructure ([DCD, Oct 27, 2026](https://www.datacenterdynamics.com/en/news/nvidia-vera-rubin-and-vera-cpus-now-generally-available-on-oracle/)).

The deployment also spotlights standalone Vera CPUs, which Oracle said are targeting agentic AI workloads—a reminder that as multi-step reasoning and tool-use pipelines grow, high-throughput host CPUs are becoming an important capacity layer alongside GPUs.

## Two form factors for two kinds of cloud buyers

Oracle's roadmap splits Rubin hardware into two distinct footprints: the rack-scale Vera Rubin NVL72 system that is live today, and the x86-based Rubin HGX NVL8 server scheduled to follow ([DCD, Oct 27, 2026](https://www.datacenterdynamics.com/en/news/nvidia-vera-rubin-and-vera-cpus-now-generally-available-on-oracle/)). That split reflects a real operational divide among AI buyers. Frontier model builders training massive parameter counts need the unified 72-GPU NVLink domain of NVL72 to avoid inter-node communication bottlenecks, while many enterprise and mid-market engineering teams still standardize on x86-hosted 8-GPU servers that drop cleanly into existing software tooling and cluster managers.

Equally notable is OCI's pairing of Oracle Acceleron networking with NVIDIA Spectrum-X Ethernet, Spectrum-6 switches, and BlueField-4 DPUs. Rather than relying exclusively on proprietary InfiniBand fabrics, multiplanar Ethernet at hundreds-of-thousands-of-GPU scale has become a mainstream backbone for frontier AI clusters.

## Building on Abilene's 100,000-Blackwell foundation

The Vera Rubin rollout extends Oracle's existing NVIDIA Grace Blackwell Supercluster architecture, which OpenAI used in Abilene, Texas—at a scale of more than 100,000 Blackwell GPUs—to train GPT-6 Astra ([DCD, Oct 27, 2026](https://www.datacenterdynamics.com/en/news/nvidia-vera-rubin-and-vera-cpus-now-generally-available-on-oracle/)).

"As our frontier models advance, we need infrastructure that can keep pace," said Sreekanth Pothanis, engineering leader for compute infrastructure at OpenAI. "Nvidia Vera Rubin on OCI gives us the computing performance and scale to accelerate model training and serve increasingly demanding AI workloads" ([DCD, Oct 27, 2026](https://www.datacenterdynamics.com/en/news/nvidia-vera-rubin-and-vera-cpus-now-generally-available-on-oracle/)).

For facility planners, the rapid handoff from Grace Blackwell to Vera Rubin within the same multi-gigawatt campus footprint shows how fast server generations are cycling compared with the 20-to-30-year life of the concrete shell and substation. A data hall built for one generation of liquid-cooled NVL72 racks must accommodate the next generation's thermal, power, and optical-fabric requirements without tearing up the primary chilled-water plant. Readers can inspect NVIDIA's accelerator lineup on the [ODC Matrix NVIDIA Chip Profile](https://odcmatrix.com/chip-manufacturer-nvidia.html) and compare regional builds on [Data centers in Texas](https://odcmatrix.com/data-centers-in-texas.html).

Pairing NVL72 liquid-cooled racks with Spectrum-6 Ethernet and BlueField-4 DPUs establishes a repeatable multi-gigawatt blueprint for cloud operators transitioning from Blackwell to Rubin.

## What it means

**Engineers and utilities.** General availability of Vera Rubin NVL72 confirms that 72-GPU rack-scale liquid-cooled cabinets—not 8-GPU air-cooled servers—are now the default unit of frontier AI capacity. Facility designs must plan for continuous multi-generational rack swaps on shared cooling and high-voltage power backbones.

**Investors and journalists.** "General availability" on a cloud platform is a major supply-chain milestone, signaling that Rubin silicon, NVL72 racks, Spectrum-6 switches, and BlueField-4 DPUs are shipping in production volumes, even as multi-gigawatt Supercluster buildouts roll out over subsequent quarters.

**Policymakers and neighbors.** Multi-gigawatt Supercluster campuses tie local grid upgrades directly to fast-moving silicon cycles. Communities hosting large clusters should expect ongoing interior hardware refreshes inside existing shells for years after initial construction finishes.

**Students and technicians.** Understanding rack-scale NVLink domains, DPUs (like BlueField-4), and multiplanar Ethernet fabrics is now essential for high-end cloud infrastructure roles. Explore the hardware stack in [Chips and servers](https://odcmatrix.com/learn-chips.html) and the [NVIDIA chip profile](https://odcmatrix.com/chip-manufacturer-nvidia.html).

## Sources

1. [DCD · Nvidia Vera Rubin and Vera CPUs now generally available on Oracle (Oct 27, 2026)](https://www.datacenterdynamics.com/en/news/nvidia-vera-rubin-and-vera-cpus-now-generally-available-on-oracle/)
2. [ODC Matrix · NVIDIA chip manufacturer profile](https://odcmatrix.com/chip-manufacturer-nvidia.html)
3. [ODC Matrix · Chips and servers](https://odcmatrix.com/learn-chips.html)
4. [ODC Matrix · Data centers in Texas](https://odcmatrix.com/data-centers-in-texas.html)
