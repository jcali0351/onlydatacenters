---
title: "AWS Unveils Trainium3SR, Graviton5, and Nitro v7 Custom Silicon"
seo_title: "AWS Unveils Trainium3SR, Graviton5 & Nitro v7 Silicon"
meta: "At re:Invent on Dec 1, 2026, AWS launched Trainium3SR with an SRAM inference chip hitting 2,200 tokens/sec, previewed Trainium4, and expanded Graviton5."
slug: aws-trainium3sr-graviton5-nitro-v7-reinvent
date: 2026-12-02
author: "ODC Matrix"
category: "Cooling & hardware"
hero: images/hero.jpg
tags: [AWS, Trainium3SR, Trainium4, Graviton5, Nitro v7, SRAM, custom silicon, inference, re:Invent]
sources_count: 4
status: draft
---

# AWS Unveils Trainium3SR, Graviton5, and Nitro v7 Custom Silicon

*At re:Invent 2026, Amazon Web Services updated every pillar of its in-house chip business—introducing an SRAM-assisted Trainium3SR inference system, previewing Trainium4, and expanding Graviton5 and Nitro v7. With custom silicon past a $25 billion annual run rate, AWS is optimizing hardware specifically for token-generation speed.*

Amazon has spent more than a decade designing its own data center silicon across three product families: Trainium for AI, Graviton for general-purpose compute, and Nitro for networking and security offload. On December 1, 2026, at AWS re:Invent, the company revealed just how large that business has become—its custom-silicon portfolio exceeded a **$25 billion annual revenue run rate** in Q2 2026 and kept growing at triple-digit percentages year over year in Q3—while rolling out major upgrades across all three lines ([Amazon, Dec 1, 2026](https://www.aboutamazon.com/news/aws/aws-trainium3sr-ai-inference-chip); [heise online, Dec 14, 2026](https://www.heise.de/en/news/Trainium3SR-Graviton5-and-Nitro-v7-AWS-expands-its-chip-lineup-11560217.html)).

## Trainium3SR splits prompt processing from token generation

The headline architectural shift is **Trainium3SR**, a paired-chip inference system built to tackle the primary bottleneck in interactive AI and multi-step agent workloads: memory bandwidth during token generation ([Amazon, Dec 1, 2026](https://www.aboutamazon.com/news/aws/aws-trainium3sr-ai-inference-chip); [heise online, Dec 14, 2026](https://www.heise.de/en/news/Trainium3SR-Graviton5-and-Nitro-v7-AWS-expands-its-chip-lineup-11560217.html)).

In standard transformer inference, reading the user's prompt ("prefill") is compute-bound, while generating the response one token at a time ("decode") is heavily constrained by how fast model weights can be streamed out of memory. Trainium3SR splits those two phases across specialized silicon: the existing Trainium3 chip processes the prompt, while a new companion chip equipped with ultra-fast on-chip SRAM handles token-by-token generation ([heise online, Dec 14, 2026](https://www.heise.de/en/news/Trainium3SR-Graviton5-and-Nitro-v7-AWS-expands-its-chip-lineup-11560217.html)).

Amazon cited its new Ergo model to illustrate the speedup. On Trainium3 alone, Ergo generates more than 400 output tokens per second; paired with Trainium3SR in Turbo preview, throughput climbs up to **2,200 output tokens per second**—nearly five times faster ([Amazon, Dec 1, 2026](https://www.aboutamazon.com/news/aws/aws-trainium3sr-ai-inference-chip); [heise online, Dec 14, 2026](https://www.heise.de/en/news/Trainium3SR-Graviton5-and-Nitro-v7-AWS-expands-its-chip-lineup-11560217.html)). As always with launch demonstrations, real-world speedups will depend on model size and how well weights fit across SRAM capacity, but the disaggregated prefill-decode hardware design reflects where inference engineering is heading across the industry.

## Trainium4, Graviton5, and Nitro v7

Alongside Trainium3SR, AWS outlined the next generation of its AI roadmap and broadened its general-purpose cloud fleet ([Amazon, Dec 1, 2026](https://www.aboutamazon.com/news/aws/aws-trainium3sr-ai-inference-chip); [heise online, Dec 14, 2026](https://www.heise.de/en/news/Trainium3SR-Graviton5-and-Nitro-v7-AWS-expands-its-chip-lineup-11560217.html)):

- **Trainium4:** Previewed with a target of **10x the compute of Trainium3** for both training and inference, scheduled for availability in the second half of 2027.
- **Graviton5:** Six new EC2 instances launched to bring higher price-performance across general-purpose cloud workloads. AWS noted that over the past three years, it has installed more Graviton CPU capacity in its data centers than capacity from all other processor makers combined.
- **Nitro v7:** The seventh generation of AWS's dedicated networking, storage, and security offload cards, which run across modern EC2 hosts to keep hypervisor overhead off customer CPUs.

## General-purpose silicon still anchors the cloud floor

While Trainium3SR and Trainium4 drew most of the AI headlines at re:Invent, AWS's Graviton5 and Nitro v7 updates are just as significant for day-to-day data center capacity planning. Installing more Graviton capacity over the past three years than all other CPU makers combined—and running Nitro offload cards across modern EC2 hosts—means Amazon controls the thermal, power-management, and firmware lifecycle of the majority of its general-purpose server fleet ([heise online, Dec 14, 2026](https://www.heise.de/en/news/Trainium3SR-Graviton5-and-Nitro-v7-AWS-expands-its-chip-lineup-11560217.html)). Standardizing across proprietary CPUs, NICs, and AI accelerators simplifies rack power shelves, telemetry, and spare-parts logistics across global regions.

## Why SRAM-assisted inference matters to facility engineers

Putting high-speed SRAM onto a dedicated decode companion chip is not only a latency play—it is also a power-efficiency lever. Streaming weights repeatedly out of off-package high-bandwidth memory burns substantial energy per token. Keeping active weights closer to compute inside on-chip SRAM lets AWS extract more tokens per watt out of the same data hall power envelope, directly easing the electricity cost of serving agentic AI workloads at scale. Readers can explore Amazon's silicon portfolio on the [ODC Matrix AWS Chip Profile](https://odcmatrix.com/chip-manufacturer-aws.html) and [Energy per answer](https://odcmatrix.com/learn-energy-per-answer.html).

## What it means

**Engineers and utilities.** Disaggregated prefill-and-decode silicon means inference halls will increasingly run heterogeneous chip pairs inside tightly coupled pods, optimizing electrical draw per query rather than peak FLOPS alone.

**Investors and journalists.** Crossing a $25 billion annual revenue run rate with triple-digit Q3 growth proves hyperscaler custom silicon is no longer a side experiment—it is a core margin and capacity engine alongside merchant GPUs.

**Policymakers and neighbors.** Higher tokens-per-watt efficiency from specialized inference chips like Trainium3SR helps cloud operators serve growing AI usage without scaling electricity demand linearly with every query.

**Students and technicians.** Understanding the difference between compute-bound prefill and memory-bandwidth-bound decode—and why on-chip SRAM solves the latter—is now foundational knowledge in AI systems engineering. Start with [Chips and servers](https://odcmatrix.com/learn-chips.html) and the [AWS chip profile](https://odcmatrix.com/chip-manufacturer-aws.html).

## Sources

1. [Amazon · Amazon unveils Trainium3SR, a faster AI inference chip, plus new Trainium, Graviton, and Nitro advancements (Dec 1, 2026)](https://www.aboutamazon.com/news/aws/aws-trainium3sr-ai-inference-chip)
2. [heise online · Trainium3SR, Graviton5 and Nitro v7: AWS expands its chip lineup (Dec 14, 2026)](https://www.heise.de/en/news/Trainium3SR-Graviton5-and-Nitro-v7-AWS-expands-its-chip-lineup-11560217.html)
3. [ODC Matrix · AWS chip manufacturer profile](https://odcmatrix.com/chip-manufacturer-aws.html)
4. [ODC Matrix · Energy per answer](https://odcmatrix.com/learn-energy-per-answer.html)
