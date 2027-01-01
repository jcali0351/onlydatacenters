# Journal batch 05 manifest

Branch: `journal/batch-05`, based on `origin/main` at `8f02cf508715d769cdbb1ec29abc92b9faa54d5a`.
Main moved from `5e43258` to `8f02cf5` after batches 01–04 were opened. The new commit changes rampage, studio, and texture files. It does not change journal posts, routes, or the journal renderer.
Batches 01–04 are not on `main`. Each of those four branches still merges cleanly onto current `origin/main` when merged alone. They still cannot be merged together without a rebase, because each one edits `data/editorial/posts.json` and `data/editorial/journal-routes.json`.
This branch adds 15 library articles beside the Texas story already on `main`.
Source content: PR #8 commit `105f54b01c21ce1789069a4ec2fa2b2269868555`.
Publication date for all 15 articles: `2026-12-31`. Event dates are stored in `asOf` and `eventDate`. The page shows the event date as “As of”.
AI disclosure: main’s article template already appends `· AI-assisted editorial` to the byline and sets JSON-LD `creditText` to the same phrase. That disclosure was left in place.
Release test: this branch carries the same `tools/test-journal-release.js` change as batches 01–04.

## Status

READY: 15. HELD: 0.

Excluded before selection: the Texas story on `main`, batches 01–04, and the held Colorado and Ohio HB 176 articles.

Library articles still unprocessed after this batch: 40. That count excludes the two previously held articles.

## READY articles

### blog-oracle-nvidia-vera-rubin-general-availability

- Status: READY
- Headline: Oracle says Vera Rubin NVL72 and Vera CPUs are generally available on OCI
- Event date: 2026-10-27
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://blogs.oracle.com/cloud-infrastructure/nvidia-vera-rubin-vera-cpus-oci — 27 October 2026 general availability of Vera Rubin NVL72 and Vera CPUs on OCI; Oracle’s comparison of up to 30 times inference throughput per watt and 4 times training performance versus Blackwell; initial deployment of 150,000 Vera CPUs; Oracle’s statement that it is the first hyperscaler to bring Vera CPUs to market; 88 cores and 176 threads; planned Rubin NVL8 with Intel Xeon 6, described as planned rather than generally available.
- https://nvidianews.nvidia.com/news/nvidia-and-oracle-expand-nvidia-vera-rubin-to-multi-gigawatt-scale-and-bring-nvidia-vera-cpu-to-oracle-cloud-infrastructure — NVIDIA’s matching 27 October 2026 announcement of Vera Rubin NVL72 and Vera CPU general availability on OCI.

Images:
- `/static/media/blog/oracle-nvidia-vera-rubin-general-availability/fig-1.webp` — feature. Server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/oracle-nvidia-vera-rubin-general-availability/fig-2.webp` — transmission towers in East Texas, captioned as not an Oracle campus. Artist: Matthew T Rader. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Transmission_towers_and_lines_at_sunset_in_East_Texas.jpg
- `/static/media/blog/oracle-nvidia-vera-rubin-general-availability/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- Performance comparisons are identified as Oracle’s.
- The blog does not report how many Vera Rubin racks customers are already running.

### blog-nvidia-rubin-hpc-gpu-sc26

- Status: READY
- Headline: Nvidia announces the Rubin HPC GPU and says it is expected in 2028
- Event date: 2026-11-16
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://blogs.nvidia.com/blog/rubin-hpc/ — 16 November 2026 SC26 announcement of Rubin HPC; more than 50,000 CUDA cores; sparse-data acceleration; seventh-generation NVLink; expected availability in 2028; Ian Buck’s statement.

Images:
- `/static/media/blog/nvidia-rubin-hpc-gpu-sc26/fig-1.webp` — feature. Chicago skyline, the SC26 host city. Artist: Z_dead from London, UK. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Chicago_skyline.jpg
- `/static/media/blog/nvidia-rubin-hpc-gpu-sc26/fig-2.webp` — server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/nvidia-rubin-hpc-gpu-sc26/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- The library date of 17 November was replaced with the announcement date, 16 November 2026.
- The note does not report customer shipments.

### blog-pjm-12-month-grid-connection-proposal

- Status: READY
- Headline: PJM asks FERC to approve a 12-month Fast Energization process
- Event date: 2026-11-16
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://insidelines.pjm.com/pjm-proposal-would-cut-interconnection-process-time-in-half/ — 16 November 2026 filing; projected study timeline reduced from two years to one; generation and large-load transmission service studied together; earlier readiness requirements; cost transparency for states; 60-day comment request.
- https://www.pjm.com/pjmfiles/directory/etariff/FercDockets/9997/20261116%20er27-531-000.pdf — ER27-531 filing: Fast Energization process replacing three System Impact Study phases with a screening phase and one System Impact Study, in a 12-month process.
- https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261118/20261118-item-06c---2-november-16-large-load-and-co-located-load-filings-chart.pdf — requested 16 March 2027 effective date for some of ER27-531, and an indeterminate date for planning-process parts.

Images:
- `/static/media/blog/pjm-12-month-grid-connection-proposal/fig-1.webp` — feature. 500 kV transmission lines. Artist: Varistor60. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:500kV_3-Phase_Transmission_Lines.png
- `/static/media/blog/pjm-12-month-grid-connection-proposal/fig-2.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg
- `/static/media/blog/pjm-12-month-grid-connection-proposal/fig-3.webp` — high-voltage transformer. Artist: Magnolia677. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:High_voltage_transformer.jpg

Removed or corrected:
- The filing is described as a proposal. The materials reviewed here do not report a FERC approval.
- The library date of 20 November was replaced with the filing date, 16 November 2026.

### blog-cbre-acquires-onnec-data-center-services

- Status: READY
- Headline: CBRE agrees to acquire Onnec for £460 million plus an earnout
- Event date: 2026-10-20
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.cbre.com/press-releases/cbre-expands-critical-infrastructure-capabilities-europe-asia-pacific-onnec-acquisition — 20 October 2026 definitive agreement; initial price £460 million, about $610 million; earnout up to £300 million, about $400 million; Onnec founded 1986, London, about 800 employees; expected 2027 revenue about £370 million and core EBITDA more than £50 million; Critical Infrastructure Services expected near $4.5 billion of 2027 revenue including Onnec; closing expected around the end of 2026, subject to regulatory approvals.
- https://ir.cbre.com/financial-reports/sec-filings/content/0001193125-26-426827/cbre-20261020.htm — Form 8-K furnishing the same press release.

Images:
- `/static/media/blog/cbre-acquires-onnec-data-center-services/fig-1.webp` — feature. Frankfurt skyline. Artist: Davide Lussetti. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Frankfurt_skyline.jpg
- `/static/media/blog/cbre-acquires-onnec-data-center-services/fig-2.webp` — server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/cbre-acquires-onnec-data-center-services/fig-3.webp` — Digital Realty data center in Markham, Ontario, captioned as an example facility and not an Onnec site. Artist: Raysonho @ Open Grid Scheduler / Scalable Grid Engine. Licence: CC0. Source: https://commons.wikimedia.org/wiki/File:DigitalRealtyDatacenterMarkham1.jpg

Removed or corrected:
- The library headline said CBRE acquires Onnec. The 20 October release describes an agreement that had not yet closed.

### blog-blackstone-5bn-aws-joint-venture-majority-stake

- Status: READY
- Headline: Blackstone trust agrees to buy a majority stake in two AWS data center ventures
- Event date: 2026-11-16
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.sec.gov/Archives/edgar/data/2100161/000119312526461954/d115778d8k.htm — contribution agreement dated 11 November 2026; 75.1% controlling interest and 24.9% retained by tenant parties; aggregate gross value $5.0 billion; 7.0% capitalization rate; 13 data centers and 647 MW of IT capacity; nine buildings in northern Indiana and four in Mississippi; triple-net leases with a 12-year weighted average initial term, 32-year fully extended term, and 2.75% escalator; Amazon.com guarantee; $1.9 billion of IPO cash; about $2.5 billion of mortgage loans; closing not assured.
- https://www.blackstone.com/news/press/blackstone-digital-infrastructure-trust-announces-5-billion-acquisition-of-stabilized-data-center-portfolio/ — 16 November 2026 announcement, which rounds the stakes to 75% and 25% and says the transaction is expected to close in the fourth quarter of 2026.

Images:
- `/static/media/blog/blackstone-5bn-aws-joint-venture-majority-stake/fig-1.webp` — feature. Data center building in Ashburn, Virginia, captioned as not one of the Indiana or Mississippi campuses. Artist: Vahurzpu. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:AWS_servers_in_Ashburn,_group_1,_2020-10-09_3.jpg
- `/static/media/blog/blackstone-5bn-aws-joint-venture-majority-stake/fig-2.webp` — Chicago skyline. Artist: Z_dead from London, UK. Licence: CC BY 2.0. Source: https://commons.wikimedia.org/wiki/File:Chicago_skyline.jpg
- `/static/media/blog/blackstone-5bn-aws-joint-venture-majority-stake/fig-3.webp` — server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg

Removed or corrected:
- The article uses the 8-K figures of 75.1% and 647 MW, and notes the press release’s rounded stakes.
- The announcement is not treated as a completed closing.

### blog-johns-hopkins-us-grid-equipment-shortfall-2030

- Status: READY
- Headline: Johns Hopkins researchers project U.S. grid-equipment shortages by 2030
- Event date: 2026-11-17
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://hub.jhu.edu/2026/11/17/transformer-shortages-loom-for-strained-us-power-grid/ — 17 November 2026 university account: shortages possible as early as the following year and acute by 2030; baseline shortfall of about 16% for non-transformer equipment; high-growth shortfall of almost 15% for transformers and 30% for other equipment; as much as two-thirds of shortages fueled by data centers; trade-disruption case of about 25% transformer shortage and 36% for other equipment; lead times from six months to more than two years; Hub statement that the work was published that day in Cell Reports Sustainability.
- https://www.rtoinsider.com/wp-content/uploads/2026/11/JHU-GSE-Report.pdf — paper text: unmet demand of 269.6 to 274.1 GVA, about 28.5% to 28.6%, by 2030 under high-growth scenarios; copper first limits material access in 2027. The PDF carries an issue date of 22 January 2027.

Images:
- `/static/media/blog/johns-hopkins-us-grid-equipment-shortfall-2030/fig-1.webp` — feature. High-voltage transformer. Artist: Magnolia677. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:High_voltage_transformer.jpg
- `/static/media/blog/johns-hopkins-us-grid-equipment-shortfall-2030/fig-2.webp` — 500 kV transmission lines. Artist: Varistor60. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:500kV_3-Phase_Transmission_Lines.png
- `/static/media/blog/johns-hopkins-us-grid-equipment-shortfall-2030/fig-3.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg

Removed or corrected:
- The library date of 23 December was the Utility Dive date. The event date used here is the Johns Hopkins Hub date, 17 November 2026.
- The Hub publication date and the paper PDF’s 22 January 2027 issue date are both stated.
- The study is described as a model, not a measured inventory.

### blog-blue-owl-reit-acquires-virginia-gcdc-building

- Status: READY
- Headline: Blue Owl trust completes purchase of a 54 MW Gainesville data center
- Event date: 2026-11-10
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.sec.gov/Archives/edgar/data/2069692/000206969226000072/osnl-20261110.htm — closing on 10 November 2026; purchase price about $779.5 million; 54 MW facility in Gainesville, Virginia; 100% leased to a hyperscaler that the filing does not name; mortgage of about $512.6 million from Citibank and Wells Fargo; initial maturity December 2028; SOFR plus 2.00%, then 2.25%, then 2.50%; purchase agreement dated 18 May 2026.

Images:
- `/static/media/blog/blue-owl-reit-acquires-virginia-gcdc-building/fig-1.webp` — feature. Data center building in Ashburn, Virginia, captioned as not the Gainesville property. Artist: Vahurzpu. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:AWS_servers_in_Ashburn,_group_1,_2020-10-09_3.jpg
- `/static/media/blog/blue-owl-reit-acquires-virginia-gcdc-building/fig-2.webp` — Digital Realty data center in Markham, Ontario, captioned as an example facility. Artist: Raysonho @ Open Grid Scheduler / Scalable Grid Engine. Licence: CC0. Source: https://commons.wikimedia.org/wiki/File:DigitalRealtyDatacenterMarkham1.jpg
- `/static/media/blog/blue-owl-reit-acquires-virginia-gcdc-building/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- Later reports named a tenant. The 8-K does not. No tenant name was added.
- The library date of 18 November was replaced with the closing date, 10 November 2026.

### blog-lambda-nvidia-photonics-switches-qscale

- Status: READY
- Headline: Lambda says it deployed Nvidia photonics switches across more than 10,000 GPUs
- Event date: 2026-11-16
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://lambda.com/blog/worlds-first-large-scale-deployment-of-nvidia-photonics-switches-with-cpo — 16 November 2026 deployment of more than 10,000 Blackwell Ultra GPUs in Quebec; Lambda’s “world’s first” characterization; 144 ports at 800 Gb/s; 18 removable light sources; latency 3.8% lower at rack scale and 10.1% lower at pod scale; median optics temperature 36°C versus 51°C; up to 15 times higher reliability; campus figures of 142 MW, nearly 100% renewable energy, free cooling up to 80% of the year, and PUE 1.2.
- https://blogs.nvidia.com/blog/lambda-photonics/ — NVIDIA’s 16 November 2026 account, including up to 5 times better power efficiency and up to 15 times higher reliability.

Images:
- `/static/media/blog/lambda-nvidia-photonics-switches-qscale/fig-1.webp` — feature. Server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/lambda-nvidia-photonics-switches-qscale/fig-2.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg
- `/static/media/blog/lambda-nvidia-photonics-switches-qscale/fig-3.webp` — Ashburn data center, captioned as not the Quebec campus. Artist: Vahurzpu. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:AWS_servers_in_Ashburn,_group_1,_2020-10-09_3.jpg

Removed or corrected:
- Benchmark figures are identified as Lambda’s and Nvidia’s reported results.
- The library date of 21 November was replaced with the announcement date, 16 November 2026.

### blog-ocp-mt-diablo-800vdc-sidecar-power-rack

- Status: READY
- Headline: Open Compute publishes the Mt. Diablo sidecar power-rack specification
- Event date: 2026-10-08
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.opencompute.org/documents/mt-diablo-disaggregated-power-rack-specification-v1-0-0/ — version 1.0.0 effective 8 October 2026; authors Microsoft, Meta, and Google; sidecar rack delivering ±400 VDC; scale from 800 kW to 1 MW and above; three-phase AC input options including 480 V, 415 V, and 400 V; efficiency above 97% at full load for one 480 V option and above 96.5% for other options; rack height 2329 mm.
- https://www.opencompute.org/wp-content/uploads/2026/10/OCP-Specification-Mt.-Diablo-Disaggregated-Power-Rack-Specification-v1.0.0.pdf — the same specification PDF.

Images:
- `/static/media/blog/ocp-mt-diablo-800vdc-sidecar-power-rack/fig-1.webp` — feature. Electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg
- `/static/media/blog/ocp-mt-diablo-800vdc-sidecar-power-rack/fig-2.webp` — high-voltage transformer. Artist: Magnolia677. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:High_voltage_transformer.jpg
- `/static/media/blog/ocp-mt-diablo-800vdc-sidecar-power-rack/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- The library date of 21 October was replaced with the specification effective date, 8 October 2026.
- The document is described as a specification, not a deployment count.

### blog-coreweave-22-5mw-atnorth-denmark-lease

- Status: READY
- Headline: CoreWeave brings most of 22.5 MW online at an atNorth site in Denmark
- Event date: 2026-10-27
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://coreweave.com/news/coreweave-expands-global-ai-cloud-platform-with-new-capacity-in-denmark-and-first-ai-network-backbone — 27 October 2026: majority of planned 22.5 MW online at atNorth DEN01 in Copenhagen; first Denmark deployment; heat-reuse agreement; NVIDIA Blackwell and Quantum-X800 InfiniBand; nine European data centers across five geographies; network expansion to the United Arab Emirates, India, Indonesia, Singapore, Australia, Korea, and Japan, starting later in the fourth quarter of 2026 and reaching a full loop in mid-2027.

Images:
- `/static/media/blog/coreweave-22-5mw-atnorth-denmark-lease/fig-1.webp` — feature. Server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/coreweave-22-5mw-atnorth-denmark-lease/fig-2.webp` — Frankfurt skyline, captioned as not the Copenhagen site. Artist: Davide Lussetti. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Frankfurt_skyline.jpg
- `/static/media/blog/coreweave-22-5mw-atnorth-denmark-lease/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- CoreWeave said the majority of 22.5 MW was online, not the full amount.
- DEN01 floor area and rack-density figures from trade coverage were not in the CoreWeave release and were not used.

### blog-cheyenne-light-wyoming-microsoft-google-deals

- Status: READY
- Headline: Cheyenne Light discloses Google data center agreements and a FERC filing
- Event date: 2026-11-24
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://www.sec.gov/Archives/edgar/data/1130464/000119312526449130/R13.htm — September 2026 agreements with Google and other partners for a planned Cheyenne data center, running through December 2048; 2.7 GW resource mix including reserve margins; service expected in late 2027 and peak load by the end of 2030; up to 590 MW of grid-connected service; about 2.1 GW of third-party resources on a microgrid; 564 MW of planned gas generation from 2027 to 2029; refundable advances of $398.8 million repayable by 30 June 2027.
- https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=ER27-634-000 — Cheyenne Light filing on 24 November 2026 of load facility expansion agreements, requested effective date 24 December 2026, docket ER27-634.
- https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261124-5256 — public file list naming facility expansion agreements for the Meadowlark, Equality, and Frontier campuses.

Images:
- `/static/media/blog/cheyenne-light-wyoming-microsoft-google-deals/fig-1.webp` — feature. 500 kV transmission lines. Artist: Varistor60. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:500kV_3-Phase_Transmission_Lines.png
- `/static/media/blog/cheyenne-light-wyoming-microsoft-google-deals/fig-2.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg
- `/static/media/blog/cheyenne-light-wyoming-microsoft-google-deals/fig-3.webp` — high-voltage transformer. Artist: Magnolia677. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:High_voltage_transformer.jpg

Removed or corrected:
- The library headline named Microsoft and Google. The 10-Q supports the Google agreements. The FERC docket sheet and public file list reviewed here do not name the customer on the three campus agreements, so Microsoft was not named.
- The event date is the FERC filing date, 24 November 2026. The library date of 25 November was not used.

### blog-virginia-senator-proposes-strict-data-center-regulation-package

- Status: READY
- Headline: Virginia senator prefiles four data center bills for the 2027 session
- Event date: 2026-12-29
- Publication date: 2026-12-31
- Category: Policy & community

Sources and the claims they support:
- https://lis.virginia.gov/bill-details/20271/SB890 — local referendum required before data center rezoning or special-use approval; three-year limit on a repeat referendum at the same location; prefiled 29 December 2026; offered 13 January 2027; referred to Senate Local Government.
- https://lis.virginia.gov/bill-details/20271/SB891 — Dominion Energy and Appalachian Power barred from recovering data-center transmission and distribution costs, including land acquisition, from non-data-center customers; referred to Senate Commerce and Labor.
- https://lis.virginia.gov/bill-details/20271/SB892 — DEQ required to prohibit evaporative cooling at data centers on or after 1 July 2027; referred to Senate Agriculture, Conservation and Natural Resources.
- https://lis.virginia.gov/bill-details/20271/SB893 — data center retail sales and use tax exemption, and extensions, end on and after 1 July 2027; referred to Senate Finance and Appropriations.

Images:
- `/static/media/blog/virginia-senator-proposes-strict-data-center-regulation-package/fig-1.webp` — feature. Data center building in Ashburn, Virginia, 2020. Artist: Vahurzpu. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:AWS_servers_in_Ashburn,_group_1,_2020-10-09_3.jpg
- `/static/media/blog/virginia-senator-proposes-strict-data-center-regulation-package/fig-2.webp` — Wisconsin State Capitol, captioned as an example capitol and not the Virginia Capitol. Artist: Angela Bartley. Licence: Public domain. Source: https://commons.wikimedia.org/wiki/File:Wisconsin_State_Capitol.jpg
- `/static/media/blog/virginia-senator-proposes-strict-data-center-regulation-package/fig-3.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg

Removed or corrected:
- The library date of 31 December was the Virginia Mercury date. The event date used here is the prefile date, 29 December 2026.
- The bills are described as introduced proposals, not enacted law.
- Quotations from the Mercury interview were not used.

### blog-grid-operators-file-large-load-reforms-ferc

- Status: READY
- Headline: PJM and MISO file large-load tariff proposals with FERC
- Event date: 2026-11-16
- Publication date: 2026-12-31
- Category: Power & grid

Sources and the claims they support:
- https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261118/20261118-item-06c---2-november-16-large-load-and-co-located-load-filings-chart.pdf — 16 November 2026 PJM filings ER27-522, ER27-531, and ER27-520; ride-through and reporting requirements; requested effective dates of 16 January 2027 and 16 March 2027.
- https://insidelines.pjm.com/pjm-proposal-would-cut-interconnection-process-time-in-half/ — Fast Energization designed to reduce the projected study timeline from two years to one.
- https://www.misoenergy.org/planning/large-loads---container-page/large-load-additions/ — MISO proposed tariff changes after FERC’s show-cause order; faster studies, flexible service, reliability requirements, and cost transparency; FERC reviewing the proposals; retail protections remain with states; implementation planning for the first quarter of 2027.
- https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=ER27-526-000 — MISO filing on 16 November 2026 in ER27-526, requested effective date 14 February 2027.

Images:
- `/static/media/blog/grid-operators-file-large-load-reforms-ferc/fig-1.webp` — feature. 500 kV transmission lines. Artist: Varistor60. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:500kV_3-Phase_Transmission_Lines.png
- `/static/media/blog/grid-operators-file-large-load-reforms-ferc/fig-2.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg
- `/static/media/blog/grid-operators-file-large-load-reforms-ferc/fig-3.webp` — high-voltage transformer. Artist: Magnolia677. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:High_voltage_transformer.jpg

Removed or corrected:
- The filings are described as proposals under FERC review.
- The library date of 18 November was replaced with the filing date, 16 November 2026.
- Detailed GRITS rate and curtailment figures from secondary summaries were not used, because the MISO page reviewed here does not state them.

### blog-aramco-acquires-49-percent-stake-humain

- Status: READY
- Headline: Aramco closes a 49% stake in HUMAIN
- Event date: 2026-11-01
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.aramco.com/en/news-media/news/2026/pif-and-aramco-close-humain-transaction-to-accelerate-humains-global-growth — 1 November 2026 closing; Aramco 49%, PIF 51%; transfer of AI assets and about SAR 9.9 billion, or $2.6 billion, in cash in 2026; HUMAIN launched May 2025; planned 3 GW of AI data center capacity by 2030; $11.3 billion Technology Realized Value since 2023; Amin H. Nasser’s statement.

Images:
- `/static/media/blog/aramco-acquires-49-percent-stake-humain/fig-1.webp` — feature. Server racks in a data hall. Artist: Victorgrigas. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Wikimedia_Foundation_Servers-8055_08.jpg
- `/static/media/blog/aramco-acquires-49-percent-stake-humain/fig-2.webp` — Frankfurt skyline, captioned as not a HUMAIN site. Artist: Davide Lussetti. Licence: CC BY-SA 4.0. Source: https://commons.wikimedia.org/wiki/File:Frankfurt_skyline.jpg
- `/static/media/blog/aramco-acquires-49-percent-stake-humain/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- The library date of 3 November was replaced with the announcement date, 1 November 2026.
- The 3 GW figure is described as a plan.

### blog-eaton-ac-to-dc-800v-data-center-migration

- Status: READY
- Headline: Eaton launches a UL-certified medium-voltage solid-state transformer
- Event date: 2026-12-16
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources and the claims they support:
- https://www.eaton.com/us/en-us/company/news-insights/news-releases/2026/eaton-ul-certified-solid-state-transformer-launch.html — 16 December 2026 commercial availability of NeoCore; UL Solutions certification to the sixth edition of UL 2877; role in emerging 800 VDC systems; 15 kV technology introduced and 35 kV platform in development; indoor and outdoor rating; customer pilots underway; manufacture in Youngsville, North Carolina; Aidan Graham’s statement.

Images:
- `/static/media/blog/eaton-ac-to-dc-800v-data-center-migration/fig-1.webp` — feature. High-voltage transformer, captioned as not the NeoCore unit. Artist: Magnolia677. Licence: CC BY 4.0. Source: https://commons.wikimedia.org/wiki/File:High_voltage_transformer.jpg
- `/static/media/blog/eaton-ac-to-dc-800v-data-center-migration/fig-2.webp` — electrical substation. Artist: Vitold Muratov. Licence: CC BY-SA 3.0. Source: https://commons.wikimedia.org/wiki/File:Electrical_substation.jpg
- `/static/media/blog/eaton-ac-to-dc-800v-data-center-migration/fig-3.webp` — backup batteries in a data center. Artist: Jelson25. Licence: CC BY 3.0. Source: https://commons.wikimedia.org/wiki/File:Datacenter_Backup_Batteries.jpg

Removed or corrected:
- The library article centered on an earnings-call remark reported by trade press. An official Eaton transcript of that remark was not used. The article instead uses Eaton’s 16 December product release. The slug was kept.
- The library date of 6 November was replaced with the product-release date, 16 December 2026.

## Tests

- `node tools/test-journal-release.js /tmp/odc-shell-clean`: passed, `Verified 76 routes and normalized grouping, draft and schedule guards`.
- Local preview: `node tools/cms-blog.js /tmp/odc-shell-clean /tmp/batch05-preview` wrote the journal pages. All 16 article pages, including Texas, include `· AI-assisted editorial`. Each new article shows “As of”. Referenced journal images returned HTTP 200 from a local server rooted at the repository.
- Not run: `tools/build_pages.py`, `tools/build_sitemaps.py`, and any CMS install.

## Duplicate and copy checks

None of the 15 slugs collide with the Texas story or with slugs on `journal/batch-01` through `journal/batch-04`. The Texas post was left unchanged. Article text was rewritten from the primary records. A 12-gram check against the library drafts found no remaining overlap after two sentences were rewritten.

## Merge order for Dot

`journal/batch-01` through `journal/batch-05` all edit `data/editorial/posts.json` and `data/editorial/journal-routes.json`. Each branch currently merges cleanly onto `origin/main` at `8f02cf5` if merged alone. Merge in this order: batch 01, then batch 02, then batch 03, then batch 04, then batch 05, rebasing each later branch after the previous merge. The image folders do not overlap. All five branches carry the same release-test fix.

## Publish steps for Dot

1. Review this draft PR. Do not merge until Dot decides.
2. After merge, publish in the existing order only when Dot approves: `python tools/build_pages.py`, then `python tools/build_sitemaps.py`, then the CMS installers.
3. Confirm `/blog.html`, each new article, and the new category and tag pages.
4. Do not publish the held Colorado article, the held Ohio HB 176 article, or the remaining 40 library articles in this batch.
