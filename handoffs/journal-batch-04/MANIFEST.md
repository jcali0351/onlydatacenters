# Journal batch 04 manifest

Branch: `journal/batch-04`, based on `origin/main` at `5e432589785106774806155a65092886e8e0b00f`.
Batches 01, 02, and 03 are not on `main`. This branch does not include those articles. It adds 15 library articles beside the Texas story already on `main`.
Source content: PR #8 commit `105f54b01c21ce1789069a4ec2fa2b2269868555`.
Publication date for all 15 articles: `2026-12-31`. Event dates are stored in `asOf` and `eventDate`. The page shows the event date as “As of”.
AI disclosure: main’s article template already appends `· AI-assisted editorial` to the byline and sets JSON-LD `creditText` to the same phrase. That disclosure was left in place.
Release test: this branch carries the same `tools/test-journal-release.js` change as batches 01, 02, and 03.

## Status

READY: 15. HELD: 0.

Excluded before selection: the Texas story on `main`, the 13 batch 01 articles, the 14 batch 02 articles, the 14 batch 03 articles, and the held Colorado and Ohio HB 176 articles.

No article in this batch was held. Claims that could not be confirmed from a primary record were removed from the article rather than published.

## READY articles

### blog-microsoft-maia-custom-ai-silicon-deployment

- Status: READY
- Headline: Microsoft says Maia 300 will become its primary AI inference system
- Event date: 2026-10-12
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://blogs.microsoft.com/blog/2026/10/12/microsoft-to-expand-azure-maia-system-to-multi-gigawatt-deployments/ — 12 October 2026: multi-gigawatt Maia deployments starting in 2027; Maia to become the primary inference system for Microsoft products; Maia 200 serving Copilot and deploying in the United States, Europe, and Australia; expected 40% more tokens per megawatt than leading GPU systems; up to 7 times Maia 200 rack-scale token throughput in a 96-accelerator configuration; eight HBM4 stacks, 18.0 TB/s, 950-watt TDP; 96 accelerators in a 167-kilowatt rack with 27.6 TB of HBM; Maia 300 production deployments begin in 2027. Performance comparisons are identified as Microsoft’s.
- https://azure.microsoft.com/en-us/blog/deep-dive-into-azure-maia-300-architecture/ — compute chiplets on TSMC N2P; rack of 96 accelerators; scale-up superpod of 12,288 accelerators.
- https://news.microsoft.com/source/emea/2026/10/microsoft-announces-maia-300-its-next-generation-custom-ai-chip/ — Microsoft Source notice of the same 12 October 2026 Maia 300 announcement.

Images:
- `/static/media/blog/microsoft-maia-custom-ai-silicon-deployment/fig-1.webp` — feature. Microsoft data center in Middenmeer, the Netherlands, 2023. Artist: Hay Kranen. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:Microsoft_Data_Center_Middenmeer,_the_Netherlands_-_1_(cropped).jpg
- `/static/media/blog/microsoft-maia-custom-ai-silicon-deployment/fig-2.webp` — Microsoft Azure data centers in Wenatchee, Washington. Artist: Tedder. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:Wenatchee_washington_azure_datacenter_aerial_2.jpg
- `/static/media/blog/microsoft-maia-custom-ai-silicon-deployment/fig-3.webp` — server racks in a data hall, labeled as an example facility. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg

Removed or corrected:
- Library heroes and charts without a verified licence were dropped.
- The notes are described as design targets and a 2027 start, not a completed multi-gigawatt fleet.

### blog-aws-launches-nvidia-vera-rubin-ultraservers

- Status: READY
- Headline: AWS makes Vera Rubin UltraServers and Rubin instances generally available
- Event date: 2026-12-01
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://aws.amazon.com/about-aws/whats-new/2026/12/amazon-ec2-p7-verarubin-rubin-available/ — 1 December 2026 general availability of P7-VeraRubin UltraServers and P7-Rubin instances; Capacity Blocks for ML; UltraServers in US East (N. Virginia); P7-Rubin instances in US West (Oregon); both available in AWS AI Factories; 72 Rubin GPUs in one NVLink domain; 2.3 times GPU compute and 2.4 times GPU memory bandwidth versus P6e-GB300; up to 115.2 Tbps EFAv5; 8 Rubin GPUs per P7-Rubin instance; 2.6 times GPU compute and 2 times GPU memory bandwidth versus P6-B300; inference on models up to about 1 trillion parameters and reinforcement-learning post-training.

Images:
- `/static/media/blog/aws-launches-nvidia-vera-rubin-ultraservers/fig-1.webp` — feature. Data center building in Ashburn, Virginia, 2020. Artist: Vahurzpu. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:AWS_servers_in_Ashburn,_group_1,_2020-10-09_3.jpg
- `/static/media/blog/aws-launches-nvidia-vera-rubin-ultraservers/fig-2.webp` — server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/aws-launches-nvidia-vera-rubin-ultraservers/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- Hourly prices from later trade coverage were not used. The AWS notice reviewed here does not publish a price.

### blog-infineon-nvidia-gan-800vdc-power-conversion

- Status: READY
- Headline: Infineon expands its Nvidia collaboration on 800 VDC power conversion
- Event date: 2026-10-21
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.infineon.com/press-release/2026/infpr202610-012 — 21 October 2026 collaboration with Nvidia on 800 VDC architectures, timed to GTC Berlin; focus on the high-voltage intermediate bus converter; prior joint work announced in May 2025 and detailed in October 2025; switching frequencies up to 1 MHz; conversion ratios 800 V to 50 V, 12 V, and 6 V; 800 VDC introduced alongside AC and lower-voltage DC; power-path protection and hot-swap functions from October 2025.

Images:
- `/static/media/blog/infineon-nvidia-gan-800vdc-power-conversion/fig-1.webp` — feature. High-voltage transformer. Artist: Magnolia677. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:High_voltage_transformer.jpg
- `/static/media/blog/infineon-nvidia-gan-800vdc-power-conversion/fig-2.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg
- `/static/media/blog/infineon-nvidia-gan-800vdc-power-conversion/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- Rack power, peak efficiency, and a 2027 deployment date from trade coverage were not in the Infineon release and were not used.

### blog-vertiv-expands-800vdc-power-systems-ai

- Status: READY
- Headline: Vertiv adds 800 VDC systems for AI compute pods and data halls
- Event date: 2026-11-16
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://investors.vertiv.com/news/news-details/2026/Vertiv-Advances-800-VDC-Power-Architectures-to-Support-Growing-AI-Data-Center-Demands/ — release datelined 16 November 2026: pod and data-hall 800 VDC systems added to a portfolio that began with the May 2026 PowerDirect 5000; AC and DC expected to coexist; PowerDirect 5000 up to 800 kW, 480 VAC to 800 VDC or ±400 VDC, 30 hot-pluggable 30 kW supplies, at least 50 seconds of hold-up; PowerDirect 9000 1.5 MW pod power center; PowerNexus MV SST 5 MW solid-state transformer with up to 98% AC-to-DC efficiency; SC26 showcase 17–22 November 2026; pilots and validation underway.

Images:
- `/static/media/blog/vertiv-expands-800vdc-power-systems-ai/fig-1.webp` — feature. Vertiv rendering of a prefabricated rack row and power equipment, labeled as a company illustration. Artist: Vertiv. Licence: CC0. Source: https://commons.wikimedia.org/wiki/File:Vertiv-smartrun-kdc_0900.webp
- `/static/media/blog/vertiv-expands-800vdc-power-systems-ai/fig-2.webp` — Vertiv rendering of a modular data center, labeled as a company illustration and not a photograph of an installed 800 VDC hall. Artist: Vertiv. Licence: CC0. Source: https://commons.wikimedia.org/wiki/File:Vertiv_onecore.jpg
- `/static/media/blog/vertiv-expands-800vdc-power-systems-ai/fig-3.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg

Removed or corrected:
- The release is described as a product announcement with pilots underway, not a shipment report.
- Vertiv’s investor page displays 17 November 2026; the release dateline is 16 November 2026. The event date uses the release dateline.

### blog-equinix-epic-liquid-cooling-testing-lab

- Status: READY
- Headline: Equinix opens liquid-cooling test centers in five cities
- Event date: 2026-10-21
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://newsroom.equinix.com/2026-10-21-Equinix-Opens-Innovation-Centers-Globally-to-Accelerate-Enterprise-Infrastructure-Deployments — 21 October 2026 EPIC launch; live in Frankfurt, London, Osaka, Paris, and Sydney; more locations expected in 2027; customers can trial liquid-cooled GPU and CPU platforms and test training and inference workloads; builds on a 2022 co-innovation facility and 2024 solution validation centers; Brian Stein’s statement.
- https://blog.equinix.com/blog/2026/10/21/inside-epic-where-enterprises-test-liquid-cooling-before-they-scale-ai/ — site codes LD5, PA10, FR6, OS3, and SY5.

Images:
- `/static/media/blog/equinix-epic-liquid-cooling-testing-lab/fig-1.webp` — feature. Equinix data center campus in Silicon Valley. Artist: Equinix, Inc. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Equinix_-_Silicon_Valley_Data_Center_(2026).jpg
- `/static/media/blog/equinix-epic-liquid-cooling-testing-lab/fig-2.webp` — Equinix AM3 and AM4 in Amsterdam, captioned as not one of the five EPIC sites. Artist: Choinowski. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Equinix_AM3_&_AM4_Amsterdam.jpg
- `/static/media/blog/equinix-epic-liquid-cooling-testing-lab/fig-3.webp` — Frankfurt skyline. Artist: Davide Lussetti. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Frankfurt_skyline.jpg

Removed or corrected:
- EPIC is described as a test environment inside existing data centers, not new customer capacity.

### blog-coolit-ecolab-3mw-cdu-sc26

- Status: READY
- Headline: Ecolab and CoolIT introduce a 3 MW coolant distribution unit
- Event date: 2026-11-16
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.ecolab.com/en-us/media-center/news/ecolab-unveils-first-of-its-kind-integrated-cooling-platform-to-unlock-the-next-generation-of-ai — 16 November 2026 SC26 announcement; CoolIT direct liquid cooling combined with Ecolab fluid management, monitoring, and service; 3D TRASAR integrated into the CoolIT CHx 3000, described as a 3-megawatt coolant distribution unit; Global High-Tech growth of more than 25% and approaching $1.5 billion in 2026 annualized sales, including Ovivo and CoolIT; $4 billion High-Tech sales target by 2030.
- https://www.coolitsystems.com/resources/news/ecolab-unveils-first-of-its-kind-integrated-cooling-platform/ — CoolIT notice of the same 16 November 2026 announcement.

Images:
- `/static/media/blog/coolit-ecolab-3mw-cdu-sc26/fig-1.webp` — feature. Server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/coolit-ecolab-3mw-cdu-sc26/fig-2.webp` — Chicago skyline, the city where Ecolab said the platform was introduced. Artist: Z_dead from London, UK. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Chicago_skyline.jpg
- `/static/media/blog/coolit-ecolab-3mw-cdu-sc26/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- The release does not name a customer deployment or a ship date. None was added.
- “First-of-its-kind” is identified as Ecolab’s characterization.

### blog-coreweave-3-66bn-revenue-capital-markets-volatility

- Status: READY
- Headline: CoreWeave reports $3.661 billion in third-quarter revenue
- Event date: 2026-11-10
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.sec.gov/Archives/edgar/data/1769628/000176962826000461/coreweave3q26earningspress.htm — 10 November 2026 results for the quarter ended 30 September 2026: revenue $3.661 billion versus $1.365 billion; operating income $207 million; net loss $709 million, or $1.27 a share; interest expense, net, $846 million; more than 200 MW of active power added, reaching over 1.7 GW; contracted power up more than 900 MW to over 4.6 GW; international contracted power over 1.3 GW, including India, Indonesia, and Spain; revenue backlog about $132.5 billion; full-year revenue guidance $13.0 billion to $13.3 billion; capital expenditures $37 billion to $39 billion; more than 1.85 GW of active power expected at year-end.
- https://www.sec.gov/Archives/edgar/data/1769628/000176962826000465/crwv-20260930.htm — Form 10-Q confirmation of the quarterly revenue and that about 90% of the quarterly revenue increase came from the existing customer base.

Images:
- `/static/media/blog/coreweave-3-66bn-revenue-capital-markets-volatility/fig-1.webp` — feature. Server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/coreweave-3-66bn-revenue-capital-markets-volatility/fig-2.webp` — data center building in Ashburn, Virginia. Artist: Vahurzpu. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:AWS_servers_in_Ashburn,_group_1,_2020-10-09_3.jpg
- `/static/media/blog/coreweave-3-66bn-revenue-capital-markets-volatility/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- The library headline referred to capital-markets volatility. The earnings exhibit reviewed here does not use that framing, so it was removed. The slug was kept.

### blog-core-scientific-1bn-credit-agreement

- Status: READY
- Headline: Core Scientific closes a $1.125 billion bridge credit facility
- Event date: 2026-11-23
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.sec.gov/Archives/edgar/data/1839341/000183934126000033/core-20261123.htm — closing date 23 November 2026; Form 8-K filed 30 November 2026; delayed-draw bridge facility of $1.125 billion; $925 million drawn at closing; $200 million remaining subject to conditions; Morgan Stanley Senior Funding as administrative and collateral agent; proceeds limited to data-center development and related fees, not debt repayment or dividends; no more than 50% of proceeds for Pecos County, Texas assets; maturity 364 days after closing; term SOFR plus 3.50%, with margin increases after 90, 180, and 270 days; liquidity covenant of at least $150 million; minimum market capitalization of $3 billion before each borrowing.

Images:
- `/static/media/blog/core-scientific-1bn-credit-agreement/fig-1.webp` — feature. Transmission towers in East Texas at sunset. Artist: Matthew T Rader. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Transmission_towers_and_lines_at_sunset_in_East_Texas.jpg
- `/static/media/blog/core-scientific-1bn-credit-agreement/fig-2.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg
- `/static/media/blog/core-scientific-1bn-credit-agreement/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- The library headline rounded the facility to $1 billion. The 8-K states $1.125 billion. The slug was kept.

### blog-digital-realty-1-4bn-north-america-apg-fund

- Status: READY
- Headline: APG commits $600 million to a Digital Realty hyperscale strategy
- Event date: 2026-12-14
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.digitalrealty.com/about/newsroom/press-releases/3420645/apg-anchors-digital-realty-s-stabilized-hyperscale-data-center-strategy — 14 December 2026: APG cornerstone commitment of $600 million; APG acting on behalf of ABP; commitment anchors the initial closing of equity commitments from North America, Europe, and Asia-Pacific; initial portfolio of ten data centers with more than 350 MW of IT capacity in Northern Virginia, Silicon Valley, Chicago, Portland, and Toronto; long-term leases, mostly with investment-grade cloud, AI, and enterprise tenants; Digital Realty retains at least 10% of aggregate committed capital; APG has capacity to invest alongside the strategy.

Images:
- `/static/media/blog/digital-realty-1-4bn-north-america-apg-fund/fig-1.webp` — feature. Digital Realty data center in Markham, Ontario, captioned as not one of the five named markets. Artist: Raysonho @ Open Grid Scheduler / Scalable Grid Engine. Licence: CC0. Source: https://commons.wikimedia.org/wiki/File:DigitalRealtyDatacenterMarkham1.jpg
- `/static/media/blog/digital-realty-1-4bn-north-america-apg-fund/fig-2.webp` — Chicago skyline, one of the named markets. Artist: Z_dead from London, UK. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Chicago_skyline.jpg
- `/static/media/blog/digital-realty-1-4bn-north-america-apg-fund/fig-3.webp` — Frankfurt skyline, captioned as a European city view and not one of the ten facilities. Artist: Davide Lussetti. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Frankfurt_skyline.jpg

Removed or corrected:
- The library headline said Digital Realty closed out $1.4 billion. The 14 December release states a $600 million APG commitment and does not state a $1.4 billion close. The slug was kept.

### blog-oracle-completes-openai-abilene-stargate-campus

- Status: READY
- Headline: Oracle says its Abilene AI datacenter campus is complete
- Event date: 2026-12-14
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.sec.gov/Archives/edgar/data/1341439/000119312526495937/orcl-ex99_1.htm — 14 December 2026: completion of a gigawatt-scale AI datacenter campus in Abilene, Texas, ahead of schedule; early delivery including Abilene contributed to cloud revenue growth; quarterly revenue $22.1 billion, up 38%; cloud revenue $14.3 billion, up 80%; cloud infrastructure revenue $10.0 billion, up 146%; remaining performance obligations $638 billion; new cloud infrastructure contracts totaling $42 billion with Google, Meta, and other customers; operating cash flow $6.4 billion; free cash flow negative $24.4 billion; fiscal 2027 capital-expenditure guidance of $90 billion to $95 billion reaffirmed.
- https://investor.oracle.com/investor-news/news-details/2026/Oracle-announces-Strong-Q2-Results-beating-revenue-guidance-by-nearly-1-billion/ — Oracle investor-relations copy of the same 14 December 2026 results release.

Images:
- `/static/media/blog/oracle-completes-openai-abilene-stargate-campus/fig-1.webp` — feature. Transmission towers in East Texas, captioned as not a photograph of the Abilene campus. Artist: Matthew T Rader. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Transmission_towers_and_lines_at_sunset_in_East_Texas.jpg
- `/static/media/blog/oracle-completes-openai-abilene-stargate-campus/fig-2.webp` — 500 kV transmission lines. Artist: Varistor60. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:500kV_3-Phase_Transmission_Lines.png
- `/static/media/blog/oracle-completes-openai-abilene-stargate-campus/fig-3.webp` — server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg

Removed or corrected:
- GPU count, IT-load, and building-count figures from later accounts of an earnings call are not in the results release reviewed here and were not used.
- The library date of 15 December was replaced with the results-release date, 14 December 2026.

### blog-alliant-energy-wisconsin-1-gw-data-center-contracts

- Status: READY
- Headline: Alliant Energy reports 3.4 GW of contracted data center demand
- Event date: 2026-10-29
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://investors.alliantenergy.com/News--Presentations/news/news-details/2026/Alliant-Energy-Announces-Third-Quarter-2026-Results-and-2027-Guidance/default.aspx — 29 October 2026: third-quarter GAAP earnings $1.52 a share versus $1.09; Interstate Power and Light and Wisconsin Power and Light have 3.4 GW of contracted data-center demand; peak demand expected to rise about 60% by 2031; 2027–2030 capital expenditures $15.9 billion, described as a 19% increase; 2026 ongoing guidance narrowed to $3.41–$3.46; 2027 guidance $3.63–$3.73; Interstate Power and Light retail electric base-rate stability plan extended through 2030.

Images:
- `/static/media/blog/alliant-energy-wisconsin-1-gw-data-center-contracts/fig-1.webp` — feature. Wisconsin State Capitol in Madison, with scaffolding on the dome. Artist: Angela Bartley. Licence: Public domain. Source: https://commons.wikimedia.org/wiki/File:Wisconsin_State_Capitol.jpg
- `/static/media/blog/alliant-energy-wisconsin-1-gw-data-center-contracts/fig-2.webp` — 500 kV transmission lines. Artist: Varistor60. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:500kV_3-Phase_Transmission_Lines.png
- `/static/media/blog/alliant-energy-wisconsin-1-gw-data-center-contracts/fig-3.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg

Removed or corrected:
- The library headline said Alliant expects to sign 1 GW of data-center contracts. The 29 October results release does not state that figure. It was removed. The slug was kept.
- Customer names from later earnings-call accounts were not added, because the results release reviewed here does not name them.

### blog-national-grid-teesside-3-2-gw-substation

- Status: READY
- Headline: National Grid agrees to lease land for a Teesside substation
- Event date: 2026-10-28
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://www.nationalgrid.com/electricity-transmission/network-and-infrastructure/infrastructure-projects/tees-dock-substation — October 2026 agreement for lease with Teesworks for 73 acres at Dorman Point; proposed substation would provide over 1 GW and is contracted for over 1 GW of import and export capacity; support for a proposed private-wire network serving a new data centre and a proposed battery storage site; September 2026 outline planning application R/2026/0711/OOM for a 400 kV substation; full EIA not required; construction subject to planning approval; remediation expected from autumn or winter 2027 if consent is given.
- https://www.teesworks.co.uk/news/teesworks-land-deal-paves-the-way-for-uks-largest-substation — agreement dated 28 October 2026 for 73.3 acres; initial capacity 1,440 MVA contracted to Steel River Power, scheduled by the end of 2029; Mayor Ben Houchen’s statement of contracted 1.44 GW with further expansion up to 3.2 GW.

Images:
- `/static/media/blog/national-grid-teesside-3-2-gw-substation/fig-1.webp` — feature. Tees Transporter Bridge. Artist: Stinglehammer. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Tees_Transporter_Bridge.jpg
- `/static/media/blog/national-grid-teesside-3-2-gw-substation/fig-2.webp` — electrical substation, captioned as not the proposed Tees Dock site. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg
- `/static/media/blog/national-grid-teesside-3-2-gw-substation/fig-3.webp` — high-voltage transformer. Artist: Magnolia677. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:High_voltage_transformer.jpg

Removed or corrected:
- The library headline treated 3.2 GW as the substation size. National Grid’s project page says over 1 GW. The 3.2 GW figure is attributed to the mayor’s statement. The slug was kept.
- The land agreement is distinguished from planning approval and construction.

### blog-google-quaise-oregon-50mw-geothermal-ppa

- Status: READY
- Headline: Google signs a 50 MW geothermal power agreement with Quaise
- Event date: 2026-11-17
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://www.quaise.com/news/quaise-energy-signs-50-mw-geothermal-power-purchase-agreement-with-google — 17 November 2026: Google signed a PPA for 50 MW from Project Obsidian in Central Oregon; power slated to support Google’s data centers in The Dalles beginning as early as 2030; initial phase uses conventional drilling; second phase expected to be the first use of millimeter-wave drilling; 200 to 400 construction jobs and more than 50 permanent jobs. The release does not state a contract price.

Images:
- `/static/media/blog/google-quaise-oregon-50mw-geothermal-ppa/fig-1.webp` — feature. Google data center in The Dalles, Oregon. Artist: Visitor7. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Google_Data_Center,_The_Dalles.jpg
- `/static/media/blog/google-quaise-oregon-50mw-geothermal-ppa/fig-2.webp` — The Dalles Dam on the Columbia River. Artist: Visitor7. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:The_Dalles_Dam.jpg
- `/static/media/blog/google-quaise-oregon-50mw-geothermal-ppa/fig-3.webp` — Columbia River Gorge. Artist: JR98664 at English Wikipedia. Licence: Public domain. Source: https://commons.wikimedia.org/wiki/File:Columbia_River_Gorge.jpg

Removed or corrected:
- A deal value reported by trade press was not in the Quaise release and was not used.
- The library date of 18 November was replaced with the announcement date, 17 November 2026.
- Drilling plans are described as forward-looking.

### blog-njdep-vineland-data-center-generator-settlement

- Status: READY
- Headline: New Jersey settles Vineland data center generator violations for nearly $2 million
- Event date: 2026-12-21
- Publication date: 2026-12-31
- Category: Policy & community

Sources and the claims they support:
- https://www.nj.gov/governor/news/2026/20261221b.shtml — 21 December 2026: nearly $2 million from DataOne for Vineland data-center violations; settled fine of $486,000 plus $1.45 million for environmental mitigation; stop 16 of 58 generators by 1 January 2027 or pay $4,000 per day per operating generator; remaining 42 generators could accrue up to $672,000 if they run through April; all 58 must stop and be removed by 16 April, after which penalties rise to $10,000 per day per generator; settlement concludes an administrative notice that assessed an initial penalty of $1.07 million for operating mobile gas generators without required permits.

Images:
- `/static/media/blog/njdep-vineland-data-center-generator-settlement/fig-1.webp` — feature. Downtown Vineland, New Jersey. Artist: Smallbones. Licence: Public domain. Source: https://commons.wikimedia.org/wiki/File:Vineland_Downtown.JPG
- `/static/media/blog/njdep-vineland-data-center-generator-settlement/fig-2.webp` — backup batteries in a data center, captioned as not the Vineland generators. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg
- `/static/media/blog/njdep-vineland-data-center-generator-settlement/fig-3.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg

Removed or corrected:
- The library date of 29 December was replaced with the governor’s announcement date, 21 December 2026.
- The article relies on the governor’s announcement. The full consent-order text was not published on that page.

### blog-germany-revises-data-center-energy-efficiency-act

- Status: READY
- Headline: Germany publishes a revised energy efficiency law covering data centers
- Event date: 2026-12-30
- Publication date: 2026-12-31
- Category: Policy & community

Sources and the claims they support:
- https://www.recht.bund.de/bgbl/1/2026/437/VO.html — Act to Accelerate Implementation of the Energy Efficiency Directive, BGBl. 2026 I Nr. 437, published 30 December 2026, executed 22 December 2026.
- https://www.gesetze-im-internet.de/enefg/BJNR1350B0023.html — consolidated Energy Efficiency Act: covered data center from 500 kW installed IT power; facilities operating before 1 July 2026 must reach PUE of 1.6 or lower from 1 July 2027 and 1.4 or lower from 1 July 2030; facilities starting from 1 July 2026 must reach 1.2 at 10 MW or more, or 1.3 below that, plus reused-energy shares rising from 10% to 20%, within four years of commissioning; renewable-electricity balance-sheet shares of 50% from 1 January 2024, 100% from 1 January 2028 at 10 MW or more, and 100% from 1 January 2030 below 10 MW.
- https://www.bundeswirtschaftsministerium.de/Redaktion/DE/Pressemitteilungen/2026/12/20261211-novellierungen-des-energierechts.html — ministry statement that the Bundestag debated energy-law revisions, including the Energy Efficiency Act, on 10 December 2026, and that the efficiency-law revision is intended to relieve business.

Images:
- `/static/media/blog/germany-revises-data-center-energy-efficiency-act/fig-1.webp` — feature. The Bundestag in Berlin. Artist: Ank Kumar. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Bundestag,_Berlin_(Ank_Kumar)_08.jpg
- `/static/media/blog/germany-revises-data-center-energy-efficiency-act/fig-2.webp` — Reichstag building in Berlin, seen from the west. Artist: Jörg Braukmann. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Reichstagsgebäude_von_Westen.jpg
- `/static/media/blog/germany-revises-data-center-energy-efficiency-act/fig-3.webp` — Frankfurt skyline, captioned as not a regulated data center. Artist: Davide Lussetti. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Frankfurt_skyline.jpg

Removed or corrected:
- The article states the current consolidated rules and the gazette dates. It does not reconstruct every change from the 2023 text.
- The library date of 31 December was replaced with the gazette publication date, 30 December 2026. The gazette page reviewed here does not state an entry-into-force date, so none was added.

## Tests

- `node tools/test-journal-release.js /tmp/odc-shell-clean`: passed, `Verified 78 routes and normalized grouping, draft and schedule guards`.
- Local preview: `node tools/cms-blog.js /tmp/odc-shell-clean /tmp/batch04-preview` wrote the journal pages. All 16 article pages, including Texas, exist. Each new article includes `· AI-assisted editorial` and “As of”. Referenced journal images exist on disk and returned HTTP 200 from a local server rooted at the repository.
- Not run: `tools/build_pages.py`, `tools/build_sitemaps.py`, and any CMS install. `tools/test-cms-blog.js` was not rerun on this branch; on batch 03 it failed on the homepage `unlink()` round-trip already present on unmodified `main`.

## Duplicate and copy checks

None of the 15 slugs collide with the Texas story or with the slugs published on `journal/batch-01`, `journal/batch-02`, or `journal/batch-03`. The Texas post was left unchanged. Article text was rewritten from the primary records. A 12-gram check against the library drafts found no remaining overlap after one Digital Realty sentence was rewritten.

## Merge order for Dot

`journal/batch-01`, `journal/batch-02`, `journal/batch-03`, and `journal/batch-04` all start from `main` and all edit `data/editorial/posts.json` and `data/editorial/journal-routes.json`. Merge in this order: batch 01, then batch 02, then batch 03, then batch 04, rebasing each later branch after the previous merge. The image folders do not overlap. All four branches carry the same release-test fix.

## Publish steps for Dot

1. Review this draft PR. Do not merge until Dot decides.
2. After merge, publish in the existing order only when Dot approves: `python tools/build_pages.py`, then `python tools/build_sitemaps.py`, then the CMS installers.
3. Confirm `/blog.html`, each new article, and the new category and tag pages.
4. Do not publish the held Colorado article, the held Ohio HB 176 article, or the rest of the library in this batch.
