# Journal batch 03 manifest

Branch: `journal/batch-03`, based on `origin/main` at `5e432589785106774806155a65092886e8e0b00f`.
Batches 01 and 02 are not on `main`. This branch does not include those articles. It adds 14 library articles beside the Texas story already on `main`.
Source content: PR #8 commit `105f54b01c21ce1789069a4ec2fa2b2269868555`.
Publication date for all 14 articles: `2026-12-31`. Event dates are stored in `asOf` and `eventDate`. The page shows the event date as “As of”.
AI disclosure: main’s article template already appends `· AI-assisted editorial` to the byline and sets JSON-LD `creditText` to the same phrase. That disclosure was left in place.
Release test: this branch carries the same `tools/test-journal-release.js` change as batches 01 and 02.

This revision expands the manifest to the per-article depth requested for later batches: each source URL is paired with the claim it supports, and each image is listed with its licence, Commons source, and artist credit.

## Status

READY: 14. HELD: 1.

Excluded before selection: the Texas story on `main`, the 13 batch 01 articles, the 14 batch 02 articles, and the held Colorado tariff article.

## Held

### blog-ohio-dewine-signs-data-center-reform-tax-law

- Status: HELD
- Reason: The Ohio House page lists HB 176 as enrolled and sent to the governor, and the enrolled text is public. News reports say Governor DeWine signed it on 31 December 2026. The governor’s news page, checked for this batch, does not list that signing. The signature was not confirmed from an official source, so the article was not published.
- Backfill: not added. 14 READY articles is inside the requested 10–15 range.

## READY articles

### blog-amd-instinct-mi400-mi455x-helios-racks

- Status: READY
- Headline: AMD adds the MI450X and reports MI455X inference results on Helios
- Event date: 2026-11-12
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://newsroom.amd.com/news/amd-advances-instinct-mi400-series-ai-scientific-computing/ — AMD’s 12 November 2026 note: MI430X native FP64, 432 GB HBM4, up to 23.3 TB/s; MI455X on Helios at 21,333 tokens per second per GPU on DeepSeek-R1 MLPerf Inference Offline, which AMD said was up to 30% above Nvidia’s latest published Vera Rubin offline result; MI450X with 288 GB HBM4 and the same core compute, bandwidth, and connectivity as the MI455X. The performance figures are identified as AMD’s own.
- https://odcmatrix.com/chip-manufacturer-amd.html — internal directory link only. It is not used as a factual source.

Images:
- `/static/media/blog/amd-instinct-mi400-mi455x-helios-racks/fig-3.webp` — feature. Frontier at Oak Ridge National Laboratory. Artist: OLCF at ORNL. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Frontier_Supercomputer_(2).jpg
- `/static/media/blog/amd-instinct-mi400-mi455x-helios-racks/fig-1.webp` — AMD Instinct MI325X displayed at CES 2025. Artist: 极客湾Geekerwan. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:超级核显来袭！AMD新品现场体验_(2160p_60fps_VP9-128kbit_AAC)-00.06.51.561.png
- `/static/media/blog/amd-instinct-mi400-mi455x-helios-racks/fig-2.webp` — earlier AMD Fiji GPU package with HBM. Artist: C. Spille/pcgameshardware.de. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:AMD_Fiji_GPU_package_with_GPU,_HBM_memory_and_interposer.jpg

Removed or corrected:
- AMD performance figures are identified as AMD’s own test results.
- The 12 November note does not announce a customer shipment schedule. A later 23 November note about a Helios system in an Azure lab is described as separate.

### blog-nvidia-cisco-pluggable-optics-ai-factories

- Status: READY
- Headline: Nvidia and Cisco announce USFP pluggable optics for AI factories
- Event date: 2026-10-12
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2026/m10/nvidia-and-cisco-new-pluggable-optics-to-scale-ai-factories.html — 12 October 2026 OCP announcement of planned USFP modules: first module designed for 400 Gb/s-per-lane electrical signals, capacity up to 12.8 Tb/s, 16 full-duplex lanes in an OSFP-sized footprint, 4 times the bandwidth density and about 1.3 times the power efficiency of 200 Gb/s-per-lane modules, up to 100 W without a dedicated cooling circuit, work with TE Connectivity and Amphenol, and a planned open specification.
- https://nvidianews.nvidia.com/news/nvidia-and-cisco-introduce-new-pluggable-optics-form-factor-to-scale-ai-factories — NVIDIA’s matching announcement of the same planned USFP form factor.

Images:
- `/static/media/blog/nvidia-cisco-pluggable-optics-ai-factories/fig-1.webp` — feature. Cisco 10G pluggable optical modules, an earlier generation. Artist: ITEagle Europe - Sebastiaan Broekhoven. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Cisco_SFP-10G-SR_10GBASE-SR_SFP+_optical_transceiver_modules_(lot)_-_overview.jpg
- `/static/media/blog/nvidia-cisco-pluggable-optics-ai-factories/fig-2.webp` — Building 10 at the Cisco campus in San Jose. Artist: Travis Wise. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Cisco_Systems_Headquarters_(Building_10),_Cisco_San_Jose_Main_Campus.jpg
- `/static/media/blog/nvidia-cisco-pluggable-optics-ai-factories/fig-3.webp` — San Jose McEnery Convention Center. Artist: Anne Jacko. Licence: CC BY-SA 2.0. Source: https://commons.wikimedia.org/wiki/File:San_Jose_Photos_067_(26174736630)_(cropped).jpg

Removed or corrected:
- The announcement is described as a plan. No ship date or production volume was added.

### blog-chemours-faizeon-two-phase-liquid-cooling

- Status: READY
- Headline: Chemours launches Faizeon two-phase cooling fluids
- Event date: 2026-11-02
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.chemours.com/en/news-media-center/all-news/press-releases/2026/chemours-launches-faizeon — 2 November 2026 launch of Faizeon 100, 110, 200, and 220 for two-phase direct-to-chip cooling and Faizeon 500 for two-phase immersion cooling; Faizeon 500 was formerly Opteon 2P50; independent third-party testing in which Faizeon 200 kept a GPU up to 19°C cooler than a single-phase water-based fluid at a lower flow rate; the release does not name the laboratory; Denise Dignam’s statement; the company’s claim that the fluids can reduce cooling energy and, depending on design, nearly eliminate cooling-related water use.
- https://www.prnewswire.com/news-releases/chemours-launches-faizeon-two-phase-liquid-cooling-solutions-for-ai-data-centers-302926843.html — the same Chemours release as distributed by PR Newswire.

Images:
- `/static/media/blog/chemours-faizeon-two-phase-liquid-cooling/fig-3.webp` — feature. Summit at Oak Ridge National Laboratory. Artist: Oak Ridge National Laboratory. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Summit_supercomputer_(44552257460).jpg
- `/static/media/blog/chemours-faizeon-two-phase-liquid-cooling/fig-1.webp` — Immers liquid-cooling system shown in 2014. Artist: PereslavlFoto. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Ips-nscf-2014-immers-5991.jpg
- `/static/media/blog/chemours-faizeon-two-phase-liquid-cooling/fig-2.webp` — boards and piping in an earlier Immers system, 2013. Artist: PereslavlFoto. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Ips-nscf-2013-immers-3808.jpg

Removed or corrected:
- Chemical-formula guesses from trade press were not used. The release does not name the testing laboratory.

### blog-equinix-q3-2026-record-bookings-533m

- Status: READY
- Headline: Equinix reports record $533 million in quarterly bookings
- Event date: 2026-10-28
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://investor.equinix.com/news-events/press-releases/detail/1128/equinix-reports-third-quarter-results-and-raises-2026 — 28 October 2026 results for the quarter ended 30 September 2026: revenue $2.571 billion, up 11%; record annualized gross bookings of $533 million, up 35%; operating income $600 million; net income attributable to common stockholders $489 million; AFFO $1.156 billion; interconnection revenue up 10%; Fabric revenue up 24%; full-year 2026 guidance raised for the third consecutive quarter; Adaire Fox-Martin’s comment.
- https://investor.equinix.com/sec-filings/quarterly-reports/content/0001101239-26-000180/0001101239-26-000180.pdf — Form 10-Q confirmation of the $533 million bookings figure and that the measure covers contracts expected to start generating revenue within 90 days.

Images:
- `/static/media/blog/equinix-q3-2026-record-bookings-533m/fig-2.webp` — feature. Equinix data center campus in Silicon Valley. Artist: Equinix, Inc. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Equinix_-_Silicon_Valley_Data_Center_(2026).jpg
- `/static/media/blog/equinix-q3-2026-record-bookings-533m/fig-3.webp` — Equinix AM3 and AM4 in Amsterdam. Artist: Choinowski. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Equinix_AM3_&_AM4_Amsterdam.jpg

Removed or corrected:
- Annualized gross bookings are described as contracted recurring revenue, not installed capacity.
- A third image was not added because the remaining library images were unverified.

### blog-digital-realty-q3-2026-revenue-backlog

- Status: READY
- Headline: Digital Realty reports $1.9 billion in quarterly revenue and a $2.5 billion backlog
- Event date: 2026-10-29
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://investor.digitalrealty.com/news-releases/news-release-details/digital-realty-reports-third-quarter-2026-results — 29 October 2026 results: third-quarter revenue $1.9 billion, 21% above the year-earlier quarter; bookings expected to generate $855 million of annualized GAAP base rent at 100% share, or $627 million at Digital Realty’s share; backlog $2.5 billion at 100% share and $1.8 billion at its share; weighted-average lag of 17 months between new leases and contractual start; cash renewal rates up 11.8%; Core FFO $2.10 per share; 2026 Core FFO outlook, excluding net promote, raised to $8.30 to $8.35 per share; Andy Power’s comment.
- https://www.sec.gov/Archives/edgar/data/1297996/000110465926120212/dlr-ex99d2.htm — SEC exhibit supporting the same quarterly figures.

Images:
- `/static/media/blog/digital-realty-q3-2026-revenue-backlog/fig-3.webp` — feature. Digital Realty data center in Markham, Ontario. Artist: Raysonho @ Open Grid Scheduler / Scalable Grid Engine. Licence: CC0. Source: https://commons.wikimedia.org/wiki/File:DigitalRealtyDatacenterMarkham1.jpg

Removed or corrected:
- Backlog is described as rent under signed leases that have not yet commenced, not current-quarter revenue.
- Only one verified photo remained after unverified library images were dropped.

### blog-microsoft-q3-earnings-25-year-data-center-life

- Status: READY
- Headline: Microsoft reports $92.3 billion in quarterly revenue and 48% Azure growth
- Event date: 2026-10-28
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.sec.gov/Archives/edgar/data/789019/000119312526436122/msft-ex99_1.htm — 28 October 2026 results for the quarter ended 30 September 2026: revenue $92.3 billion, up 19%; operating income $45.9 billion; net income $36.6 billion; Microsoft Cloud revenue $63.9 billion, up 30%; Azure revenue up 48%; commercial remaining performance obligation up 73% to $677 billion; Amy Hood’s comment.
- https://www.sec.gov/Archives/edgar/data/789019/000119312526436133/msft-20260930.htm — Form 10-Q: cost of revenue rose $6.2 billion, or 35%, driven by datacenter infrastructure; additional leases, primarily for datacenters, that had not yet commenced totaled $364.6 billion. The 10-Q reviewed here does not state a change in data-center useful life from 15 years to 25 years.

Images:
- `/static/media/blog/microsoft-q3-earnings-25-year-data-center-life/fig-2.webp` — feature. Microsoft data center in Middenmeer, the Netherlands, 2023. Artist: Hay Kranen. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:Microsoft_Data_Center_Middenmeer,_the_Netherlands_-_1_(cropped).jpg
- `/static/media/blog/microsoft-q3-earnings-25-year-data-center-life/fig-3.webp` — Microsoft Azure data centers in Wenatchee, Washington. Artist: Tedder. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:Wenatchee_washington_azure_datacenter_aerial_2.jpg

Removed or corrected:
- The library headline said data centers can last 25 years. The Form 10-Q reviewed here does not state that change, so the claim was removed. The slug was kept so the library identity stays stable.

### blog-firstenergy-26-gw-data-center-pipeline

- Status: READY
- Headline: FirstEnergy reports 7.9 GW of contracted large-load demand
- Event date: 2026-10-27
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://investors.firstenergycorp.com/investor-materials/news-releases/news-details/2026/FIRSTENERGY-DELIVERS-STRONG-THIRD-QUARTER-RESULTS-BUILDS-MOMENTUM-FOR-LONG-TERM-GROWTH/ — 27 October 2026: third-quarter GAAP earnings $0.96 per share; 7.9 GW of contracted large-load demand, nearly double the level at the start of the year; active negotiations for about 4 GW more; Siemens turbine reservation for the proposed Maidsville Energy Center, with delivery expected in 2030; West Virginia commission approval sought, with a final order projected in the fourth quarter of 2026; growing demand expected to drive at least a 25% increase in the current $19 billion 2026–2030 transmission investment plan when that plan rolls forward.
- https://www.sec.gov/Archives/edgar/data/1031296/000103129626000142/ex992-3q26festrategicand.htm — strategic highlights exhibit: contracted data center demand nearly doubled to about 8 GW, with pipeline demand of 19 GW; cumulative contracted and pipeline demand of 26,950 MW by 2036; West Virginia contracted and pipeline demand rose about sixfold to about 6 GW since the beginning of the year.

Images:
- `/static/media/blog/firstenergy-26-gw-data-center-pipeline/fig-1.webp` — feature. Fort Martin Power Station in Maidsville, West Virginia. Artist: Quintin Soloviev. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:Fort_Martin_Power_Station.jpg
- `/static/media/blog/firstenergy-26-gw-data-center-pipeline/fig-2.webp` — Harrison Power Station in West Virginia. Artist: Quintin Soloviev. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:Harrison_Power_Station_(West_Virginia).jpg

Removed or corrected:
- The 7.9 GW contracted figure is separated from the exhibit’s 26,950 MW cumulative 2036 contracted-and-pipeline total.

### blog-nerc-ai-data-center-reliability-standards

- Status: READY
- Headline: NERC board adopts computational-load reliability standards
- Event date: 2026-10-26
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://www.nerc.com/newsroom/nerc-advances-grid-reliability-with-computational-load-standards-and-standards-process-modernization — Board of Trustees adoption of foundational computational-load reliability standards on 26 October 2026, after a final ballot that ended on 14 October; NERC said it would file the standards with FERC.
- https://www.nerc.com/standards/reliability-standards/clo/clo-001-1 — CLO-001-1 board adoption date of 26 October 2026 and filing date of 16 November 2026; status filed and pending regulatory approval.
- https://www.nerc.com/globalassets/standards/projects/2026-02/final-ballots/project-2026-02-computational-loads-clo-002-1-standard-final-redline.pdf — CLO-002-1 applies to computational load sites with total connected load of at least 50 MW supplied through electrical equipment connected at 100 kV or above.
- https://www.nerc.com/initiatives/large-loads-action-plan — NERC submitted the FERC petition on 16 November 2026. Filing is not approval. The board package also lists CLO-001-1, CLO-002-1, CLO-003-1, and revisions to FAC-001-5 and FAC-002-5.

Images:
- `/static/media/blog/nerc-ai-data-center-reliability-standards/fig-3.webp` — feature. 500 kV transmission lines. Artist: Varistor60. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:500kV_3-Phase_Transmission_Lines.png
- `/static/media/blog/nerc-ai-data-center-reliability-standards/fig-1.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg
- `/static/media/blog/nerc-ai-data-center-reliability-standards/fig-2.webp` — Sandy Pond converter station in Ayer, Massachusetts. Artist: Nick Allen. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_Substation_Ayer_MA_Aerial.JPG

Removed or corrected:
- Board adoption is distinguished from FERC approval. The standards were filed and remain pending.

### blog-tva-1-7b-data-center-deal-large-load-tariff

- Status: READY
- Headline: TVA reports a $1.7 billion data center capacity commitment
- Event date: 2026-11-10
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://www.sec.gov/Archives/edgar/data/1376986/000137698626000041/R32.htm — Capacity Commitment Charge effective 1 October 2026 for new and expanding data center loads above 5 MW; on 10 November 2026 TVA entered a capacity commitment agreement entitling it to aggregate payments of $1.7 billion; initial payment of $31 million due on execution, with the balance over 59 later installments; charges based on about $1.5 million per MW of requested capacity above 5 MW, reflecting current cohort pricing that may be revised. The note does not name the customer.
- https://tva-azr-eastus-cdn-ep-tvawcm-prd.azureedge.net/cdn-tvawcma/docs/default-source/about-tva/board-of-directors/august-20--2026/resolutions/board-resolution---rate-change-and-related-actions---stamped-(1).pdf?sfvrsn=fefcb72d_1 — August board resolution describing a dedicated wholesale rate for data center customers and a capacity commitment charge for new or expanded load above 5 MW; about 5,000 MW of data center load was in the connection process.

Images:
- `/static/media/blog/tva-1-7b-data-center-deal-large-load-tariff/fig-1.webp` — feature. TVA headquarters in Knoxville, 2025. Artist: Antony-22. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:TVA_Headquarters_2025.jpg
- `/static/media/blog/tva-1-7b-data-center-deal-large-load-tariff/fig-2.webp` — Sequoyah Nuclear Power Plant in Tennessee. Artist: Photorush. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Sequoyah_Nuclear_Power_Plant.JPG
- `/static/media/blog/tva-1-7b-data-center-deal-large-load-tariff/fig-3.webp` — Watts Bar Nuclear Generating Station. Artist: TVA Web Team. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Watts_Bar-6.jpg

Removed or corrected:
- The securities note does not name the customer. No customer name was added.

### blog-spp-22-8b-transmission-plan-colorado-expansion

- Status: READY
- Headline: SPP board approves a $23.7 billion transmission portfolio
- Event date: 2026-11-17
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://www.spp.org/news-list/spp-board-approves-2026-integrated-transmission-plan/ — 17 November 2026 board approval of the 2026 Integrated Transmission Plan; total cost of projects receiving a notice to construct is $23.7 billion; about 35 GW of added transfer capability; about 40 GW of capacity to connect new customers and generation; peak demand projected from about 58 GW in 2026 to about 72 GW by 2030 and 96 to 110 GW by 2035; 765 kV backbone requiring nine lines, compared with 41 lines for a 345 kV alternative that costs about 1.9 times as much.
- https://spp.org/documents/78442/2026-11-17%20board%20of%20directors%20members%20committee%20meetings%20minutes.pdf — minutes describing a $23.7 billion 10-year portfolio, including approximately $22.8 billion in projects requiring notices to construct.
- https://www.spp.org/news-list/black-hills-energy-s-colorado-electric-utility-joins-southwest-power-pool-s-western-regional-transmission-organization/ — 25 November 2026 announcement that Black Hills Energy’s Colorado electric utility signed an agreement to join SPP’s western RTO in the fourth quarter of 2027, pending state and federal approvals.

Images:
- `/static/media/blog/spp-22-8b-transmission-plan-colorado-expansion/fig-1.webp` — feature. Huerfano River Wind Farm in southern Colorado. Artist: Jeffrey Beall. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:Huerfano_River_Wind_Farm.JPG

Removed or corrected:
- The $23.7 billion notice-to-construct portfolio is distinguished from the minutes’ approximately $22.8 billion subset.
- Only one verified photo remained after unverified library images were dropped.

### blog-texas-approves-amazon-vistra-nuclear-colocation

- Status: READY
- Headline: Texas regulators approve Amazon's net-metering deal at Comanche Peak
- Event date: 2026-12-11
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://interchange.puc.texas.gov/Documents/59399_106_1708981.PDF — PUCT order filed 11 December 2026 approving a net-metering arrangement requested by Comanche Peak Power Company and Amazon Data Services; Comanche Peak described as a two-unit nuclear plant of about 2,400 MW in Somervell County; Amazon developing an approximately 1,200 MW load on land owned by the plant company and leased to Amazon; power flows through a company-owned substation; the Amazon load is netted against plant output at existing settlement meters and is not configured to buy grid power or take retail distribution service; Amazon will develop on-site backup generation independent of ERCOT; full 1,200 MW is not projected until fall 2031; after energization Amazon must fully curtail within 30 minutes of an ERCOT instruction needed to avoid or mitigate a transmission emergency or energy emergency alert; the plant company must make available capacity available for ERCOT dispatch unless the plant is on outage.

Images:
- `/static/media/blog/texas-approves-amazon-vistra-nuclear-colocation/fig-1.webp` — feature. Transmission towers in East Texas at sunset. Artist: Matthew T Rader. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Transmission_towers_and_lines_at_sunset_in_East_Texas.jpg

Removed or corrected:
- The order does not use the later trade date of 22 December. The order filing date is 11 December 2026.
- Only one verified photo remained after unverified library images were dropped.

### blog-loudoun-county-pauses-new-data-center-applications

- Status: READY
- Headline: Loudoun County pauses board action on data center and substation applications
- Event date: 2026-11-17
- Publication date: 2026-12-31
- Category: Policy & community

Sources and the claims they support:
- https://www.loudoun.gov/m/newsflash/home/detail/10993 — 17 November 2026 board vote to pause action on legislative data center and electrical substation applications for up to 12 months, retroactively effective 15 September; vote 7-1-1; pause lasts until the board adopts comprehensive-plan and zoning amendments expected in summer 2027; developers may still submit applications and staff will continue review and Planning Commission hearings; 33 legislative applications were active; grid-reliability substations can be excepted; applications near a statutory deadline can still come to the board; the pause does not apply to administrative applications; the county attorney advised that a broader moratorium stopping all approvals is not legal; the pause gives time to finish Phase 2 covering locations, height, noise, and onsite power.
- https://www.loudoun.gov/DocumentCenter/View/223074/Release---Loudoun-Board-Formally-Adopts-Data-Center-Pause — county release confirming the formal adoption of the pause.
- https://odcmatrix.com/data-centers-in-loudoun-county-virginia.html — internal directory link only. It is not used as a factual source.

Images:
- `/static/media/blog/loudoun-county-pauses-new-data-center-applications/fig-1.webp` — feature. Loudoun County Courthouse in Leesburg. Artist: General George Marshall. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Loudoun_County,_Virginia_Courthouse.jpg
- `/static/media/blog/loudoun-county-pauses-new-data-center-applications/fig-2.webp` — data center building in Ashburn, Virginia. Artist: Vahurzpu. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:AWS_servers_in_Ashburn,_group_1,_2020-10-09_3.jpg
- `/static/media/blog/loudoun-county-pauses-new-data-center-applications/fig-3.webp` — residential street in Ashburn Village. Artist: James H Dunning. Licence: CC BY 2.5. Source: https://commons.wikimedia.org/wiki/File:Ashburn_Village_VA_20147_Ringold.JPG

Removed or corrected:
- The pause is described as a deferral of board hearings and votes. Applications and staff review continue.

### blog-amazon-cdm-smith-mississippi-reclaimed-water

- Status: READY
- Headline: Amazon and CDM Smith plan reclaimed-water cooling at the Canton campus
- Event date: 2026-12-16
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.cdmsmith.com/en/news/amazon-selects-cdm-smith-to-complete-water-treatment-design-build — 16 December 2026: Amazon is advancing a reclaimed-water project at its Canton, Mississippi, campus; CDM Smith is designing and building a treatment system so the facility can use reclaimed wastewater for cooling; once operational, the facility will save an average of 83 million gallons of potable water a year; construction expected to be completed in fall 2027; Amazon’s investment is part of more than $154 million in local water and sewer improvements; Canton Municipal Utilities water-system capacity to increase by more than 39%, adding 315 million gallons a year; Beatties Bluff Wastewater Treatment Plant capacity to expand by 50%.
- https://www.globenewswire.com/news-release/2026/12/17/3424021/0/en/cdm-smith-and-amazon-advance-plans-to-power-mississippi-data-center-cooling-with-100-reclaimed-water.html — the same project announcement as distributed on 17 December 2026.

Images:
- `/static/media/blog/amazon-cdm-smith-mississippi-reclaimed-water/fig-1.webp` — feature. Courthouse Square in Canton, Mississippi. Artist: James Case. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Courthouse_Square,_Canton,_Mississippi.jpg
- `/static/media/blog/amazon-cdm-smith-mississippi-reclaimed-water/fig-2.webp` — Blue Plains wastewater treatment plant in Washington, D.C., shown as an example of municipal treatment infrastructure. Artist: dbking. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Blue_Plains_WWTP_-_aerial_2009.jpg
- `/static/media/blog/amazon-cdm-smith-mississippi-reclaimed-water/fig-3.webp` — purple pipes marking reclaimed water at the Sunnyvale plant in California. Artist: Grendelkhan. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Workers_at_Sunnyvale_Water_Pollution_Control_Plant.jpg

Removed or corrected:
- The CDM Smith announcement does not give the Canton campus megawatt size or building count. Those figures were not added.

### blog-europe-eesc-data-center-waste-heat-recovery

- Status: READY
- Headline: EU advisory committee calls for reuse of data center waste heat
- Event date: 2026-12-16
- Publication date: 2026-12-31
- Category: Policy & community

Sources and the claims they support:
- https://www.eesc.europa.eu/en/our-work/opinions-information-reports/opinions/virtuous-circularity-energies-europe — own-initiative opinion adopted 16 December 2026: residual heat and cold should be recognized as industrial energy resources and recovered where technically, economically, and environmentally viable; data centers named among facilities that should connect to district heating and local users; three-part approach of measuring recoverable flows, connecting producers and users, and developing business models; rapporteur Daniela-Raluca Dărăban; the opinion is advisory.
- https://www.eesc.europa.eu/en/news-media/after-cop31s-failure-eesc-calls-renewed-and-bolder-climate-ambition — plenary summary stating that the opinion highlights more than 300 TWh of recoverable urban waste heat a year.

Images:
- `/static/media/blog/europe-eesc-data-center-waste-heat-recovery/fig-1.webp` — feature. A European institutional building in Brussels, 2007. Artist: Alina Zienowicz Ala z. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:2007_07_16_parlament_europejski_bruksela_66.JPG
- `/static/media/blog/europe-eesc-data-center-waste-heat-recovery/fig-2.webp` — district-heating pipes at the Inzersdorf plant in Vienna. Artist: wdwd. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Fernheizkraftwerk_Inzersdorf_Hauptfernw%C3%A4rmeleitungen.JPG
- `/static/media/blog/europe-eesc-data-center-waste-heat-recovery/fig-3.webp` — district-heating pipes staged in San Donato Milanese, Italy, 2022. Artist: Terramargia. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Tubi_del_Teleriscaldamento_di_A2A_a_San_Donato_Milanese_(Giugno_2022).jpg

Removed or corrected:
- The EESC opinion is described as advisory.

## Tests

- `node tools/test-journal-release.js` with shells prepared from the live `news.html` and `index.html`: passed, `Verified 72 routes and normalized grouping, draft and schedule guards`.
- `node tools/test-cms-blog.js` failed on the same live shells. The failure is the homepage `unlink()` round-trip already present on unmodified `main`.
- Local preview: `node tools/cms-blog.js` wrote the journal pages. All 15 article pages, including Texas, exist. Each new article includes `· AI-assisted editorial` and “As of”. Referenced images exist on disk.
- Not run: `tools/build_pages.py`, `tools/build_sitemaps.py`, and any CMS install.

## Duplicate and copy checks

None of the 14 slugs collide with the Texas story, the 13 batch 01 slugs, or the 14 batch 02 slugs. The Texas post was left unchanged. Article text was rewritten from the primary records rather than copied from the library drafts.

## Merge order for Dot

`journal/batch-01`, `journal/batch-02`, and `journal/batch-03` all start from `main` and all edit `data/editorial/posts.json` and `data/editorial/journal-routes.json`. Merge in this order: batch 01, then batch 02, then batch 03, rebasing each later branch after the previous merge. The image folders do not overlap. All three branches carry the same release-test fix.

## Publish steps for Dot

1. Review this draft PR. Do not merge until Dot decides.
2. After merge, publish in the existing order only when Dot approves: `python tools/build_pages.py`, then `python tools/build_sitemaps.py`, then the CMS installers.
3. Confirm `/blog.html`, each new article, and the new category and tag pages.
4. Do not publish the held Ohio article, the held Colorado article, or the rest of the library in this batch.
