# Journal batch 01 manifest

Branch: `journal/batch-01`, based on `origin/main` at `5e432589785106774806155a65092886e8e0b00f`.
Source content: PR #8 commit `105f54b01c21ce1789069a4ec2fa2b2269868555`.
Publication date for all 13 articles: `2026-12-31`. Event dates are stored in `asOf` and `eventDate`. The page shows the event date as “As of”.
AI disclosure: main’s article template already appends `· AI-assisted editorial` to the byline and sets JSON-LD `creditText` to the same phrase. That disclosure was left in place.

## Status

READY: 13. HELD: 0.

Claims that could not be verified against a primary source were removed from the article text. They are listed under each article.

## Tests

- `node tools/test-journal-release.js` with shells prepared from the live `news.html` and `index.html`: the original check failed only because it used `published[0]` and assumed that post was the Texas story. The test now finds `blog-texas-ai-data-center-powered-land-180-mw` by slug, confirms it is published, and checks that every published post is published, dated, and rendered. The category, tag, draft and future-date assertions are unchanged. Rerun result: passed, `Verified 93 routes and normalized grouping, draft and schedule guards`.
- `node tools/test-cms-blog.js` failed on unmodified main and on this branch with the same live shells. The live homepage shell no longer round-trips through `unlink()` exactly. This failure is not caused by the 13 articles.
- Local preview: `node tools/cms-blog.js` wrote the journal pages. All 14 article pages returned HTTP 200 and included the existing AI disclosure. All 52 batch images exist.
- Not run: `tools/build_pages.py`, `tools/build_sitemaps.py`, and any CMS install.

## Publish steps for Dot

1. Review this draft PR. Do not merge until Dot decides.
2. After merge, publish in the existing order only when Dot approves: `python tools/build_pages.py`, then `python tools/build_sitemaps.py`, then the CMS installers.
3. Confirm `/blog.html`, each new `/blog-<slug>.html` or `/<slug>.html` article, and the new category and tag pages.
4. Do not publish the other 100 library posts in this batch.

## Duplicate check

Main currently publishes only `blog-texas-ai-data-center-powered-land-180-mw`. None of the 13 slugs collide with that post. The Texas post was left unchanged.

## blog-pjm-16-gw-capacity-shortfall

- Status: READY
- Headline: PJM's 16.3 GW Capacity Shortfall
- Event date: 2026-12-22
- Publication date: 2026-12-31
- Category: Power & grid

Sources:
- https://www.prnewswire.com/news-releases/pjm-capacity-auction-underscores-urgent-need-for-new-electricity-supply-302973983.html — PJM Interconnection · Capacity auction results for 2029/2030, Dec 22, 2026
- https://www.pjm.com/-/media/DotCom/markets-ops/rpm/rpm-auction-info/2029-2030/2029-2030-bra-results.xlsx — PJM · 2029/2030 Base Residual Auction results workbook
- https://www.pa.gov/governor/newsroom/2026-press-releases/gov--shapiro-leads-lawsuit-to-reform-pjm-and-protect-67-million- — Commonwealth of Pennsylvania · PJM states file FERC governance complaint, Dec 16, 2026
- https://www.pa.gov/content/dam/copapwp-pagov/en/governor/documents/complaint_of_pjmstatesexhibitpackage.pdf — PJM States · Complaint filed at FERC, Dec 16, 2026
- https://www.sec.gov/Archives/edgar/data/1692819/000114036126048913/ef20088225_8k.htm — Vistra Corp. · Form 8-K, Dec 21, 2026
- https://odcmatrix.com/data-centers-in-virginia.html — ODC Matrix · Data centers in Virginia
- https://odcmatrix.com/data-centers-in-loudoun-county-virginia.html — ODC Matrix · Data centers in Loudoun County

Images:
- Feature `/static/media/blog/pjm-16-gw-capacity-shortfall/hero.webp`: The Susquehanna nuclear plant in Luzerne County, Pennsylvania, one of the generating stations in the PJM region. Photo: Jakec · CC BY-SA 4.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Susquehanna_Steam_Electric_Station_from_Council_Cup_1.JPG)
- `/static/media/blog/pjm-16-gw-capacity-shortfall/fig-1.webp`: Capacity secured in and outside PJM's December 2026 auction fell 16,313 MW short of the reliability requirement for 2029/2030. Chart: ODC Matrix · Source: PJM, Dec 22, 2026
- `/static/media/blog/pjm-16-gw-capacity-shortfall/fig-2.webp`: An electrical substation in Manassas Park, Northern Virginia, inside the grid operated by PJM. Photo: Famartin · CC BY-SA 4.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:2016-10-11_14_27_29_An_electrical_substation_at_the_intersection_of_Conner_Drive_and_Virginia_State_Route_28_%28Centreville_Road%29_in_Manassas_Park,_Virginia.jpg)
- `/static/media/blog/pjm-16-gw-capacity-shortfall/fig-3.webp`: An AWS data center in Ashburn, Virginia, within Loudoun County and PJM territory. Photo: Vahurzpu · CC BY-SA 4.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:AWS_servers_in_Ashburn,_group_1,_2020-10-09_1.jpg)

Removed or corrected:
- July auction date, $325 prior price, 158.7 GW requirement, and the Energy Ventures Analysis simulation figures, because those were not in the PJM release.
- The 188.5 GW queue figure, the 47 GW interconnection figure, the May 2027 auction date, and the Powerton, Brandon Shores and Wagner retirement claims.
- The EPSA response quote, which was available only from a news report.

## blog-bring-your-own-power-deals

- Status: READY
- Headline: Bring Your Own Power
- Event date: 2026-12-31
- Publication date: 2026-12-31
- Category: Power & energy

Sources:
- https://www.sec.gov/Archives/edgar/data/1692819/000114036126048913/ef20088225_8k.htm — Vistra Corp. · Form 8-K, Dec 21, 2026
- https://www.nrg.com/en/about/newsroom/2026/46251 — NRG Energy · 1.2 GW Texas generation and power purchase agreement, Dec 30, 2026
- https://www.sec.gov/Archives/edgar/data/1013871/000110465926141492/tm2632852d1_8k.htm — NRG Energy · Form 8-K
- https://www.sec.gov/Archives/edgar/data/72903/000007290326000195/xel-20261230.htm — Xcel Energy · Form 8-K, Dec 30, 2026
- https://www.tshaonline.org/handbook/entries/donie-tx — Texas State Historical Association · Donie, Freestone County
- https://odcmatrix.com/data-centers-in-texas.html — ODC Matrix · Data centers in Texas

Images:
- Feature `/static/media/blog/bring-your-own-power-deals/hero.webp`: Beaver Valley Nuclear Power Plant in Shippingport, Pennsylvania, where Vistra agreed to supply Amazon with 1,872 MW. Photo: United States Nuclear Regulatory Commission · Public domain · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Beaver_Valley_Nuclear_Power_Plant.jpg)
- `/static/media/blog/bring-your-own-power-deals/fig-1.webp`: Transmission lines in East Texas carry electricity across the state, where NRG plans a 1.2 GW gas plant for a data center customer in Freestone County. Photo: Matthew T Rader · CC BY-SA 4.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Transmission_towers_at_sunset_in_East_Texas.jpg)
- `/static/media/blog/bring-your-own-power-deals/fig-2.webp`: Xcel Energy's Sherburne County Generating Station in Minnesota, one of the utility's existing power plants. Photo: Tony Webster · CC BY-SA 2.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Sherco_Generating_Station_-_Xcel_Energy_Sherburne_County_Coal-Fired_Power_Plant_-_Sunset_%2824077210421%29.jpg)
- `/static/media/blog/bring-your-own-power-deals/fig-3.webp`: Four December announcements describe different kinds of capacity: contracted reactor output, a proposed reactor project, a new gas plant and a utility service agreement. Chart: ODC Matrix · Source: Vistra, NRG and Xcel filings

Removed or corrected:
- The 12-unit and 80 MWe Xe-100 details, the claim that an NRC application had not been filed, and the Amazon 5 GW by 2039 goal, because the Vistra 8-K does not state them.
- Xcel’s November $7 billion and 2 GW figures, which were not in the December 8-K.

## blog-cooling-industry-consolidation

- Status: READY
- Headline: Cooling Becomes a Deal Business
- Event date: 2026-12-28
- Publication date: 2026-12-31
- Category: Cooling & hardware

Sources:
- https://investors.modexussolutions.com/news/news-details/2026/Modexus-Solutions-and-Samsung-Announce-Definitive-Agreement-for-Samsung-to-Acquire-Modexus-for-267-35-Per-Share-in-Cash/default.aspx — Modexus Solutions · Samsung agreement, Dec 8, 2026
- https://www.sec.gov/Archives/edgar/data/67347/000110465926135799/tm2631533d1_8k.htm — Modexus Solutions · Form 8-K, Dec 9, 2026
- https://investors.tranetechnologies.com/news-and-events/news-releases/news-release-details/2026/Trane-Technologies-to-Acquire-Baltimore-Aircoil-Company-Expanding-Leadership-in-Comprehensive-Thermal-Management-Solutions-for-Commercial-Industrial-and-Data-Center-Markets/default.aspx — Trane Technologies · Agreement to acquire Baltimore Aircoil, Dec 21, 2026
- https://www.munters.com/en-us/news-media/press-releases/2026/munters-wins-record-orders-for-data-center-equipment-with-a-total-value-of-bsek-4.7 — Munters · Record data center equipment orders, Dec 28, 2026
- https://odcmatrix.com/learn-cooling.html — ODC Matrix · Cooling and water

Images:
- Feature `/static/media/blog/cooling-industry-consolidation/hero.webp`: Rows of cooling units and solar panels cover the roof of a data center. Photo: Rsparks3 · CC0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Data_center_roof.jpg)
- `/static/media/blog/cooling-industry-consolidation/fig-1.webp`: An air-cooled liquid chiller, one of the equipment types covered by the Munters orders and the Modexus product range. Photo: Saud · CC BY-SA 4.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Air_Cooled_Liquid_Chiller.jpg)
- `/static/media/blog/cooling-industry-consolidation/fig-2.webp`: Trane buildings in La Crosse; Trane Technologies agreed to buy Baltimore Aircoil for $6.75 billion. Photo: Wikideas1 · CC0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Trane_buildings_La_Crosse.jpg)
- `/static/media/blog/cooling-industry-consolidation/fig-3.webp`: Industrial counterflow cooling towers at a fruit processing plant, one example of the heat-rejection equipment covered by these deals. Photo: Perfectvinod · CC BY-SA 4.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Industrial_Counterflow_Cooling_Towers.jpg)

Removed or corrected:
- The $14.46 billion figure, the Harman comparison, the 87.5% premium, the third-quarter 2027 close, and the Korea Herald revenue figures.
- The Munters euro conversion and the comparison with third-quarter order intake.
- The Samsung quote in the draft did not match the companies’ release and was replaced with the release wording.

## blog-local-rules-moratoriums-water-cooling

- Status: READY
- Headline: Local Rules Tighten
- Event date: 2026-12-29
- Publication date: 2026-12-31
- Category: Policy & community

Sources:
- https://www.congress.gov/bill/119th-congress/senate-bill/5889/text — Congress.gov · S. 5889, Moratorium on AI Data Centers Act, text
- https://www.hawley.senate.gov/hawley-introduces-ai-data-center-moratorium-bill-to-protect-american-families/ — Sen. Josh Hawley · Moratorium bill announcement, Dec 9, 2026
- https://secure.toronto.ca/council/agenda-item.do?item=2027.MM2.22 — City of Toronto · MM2.22 interim control by-law, adopted Dec 9–10, 2026
- https://www.toronto.ca/legdocs/mmis/2027/mm/bgrd/backgroundfile-291365.pdf — City of Toronto · Interim control by-law draft
- https://www.pima.gov/content/news/board-approves-new-rules-for-data-centers — Pima County · Board approves new data center rules, Dec 17, 2026
- https://content.civicplus.com/api/assets/8c0abdd6-e853-4c81-acc0-706104a652a5 — Pima County · December 15, 2026 board agenda material and draft ordinance
- https://www.houstontx.gov/council/committees/proposition-a — City of Houston · Proposition A Committee, Dec 15, 2026
- https://nmdoj.gov/press-release/new-mexico-department-of-justice-challenges-nearly-135-billion-lea-county-deal-involving-major-data-center-development/ — New Mexico Department of Justice · Lea County lawsuit, Dec 18, 2026
- https://nmdoj.gov/press-release/media-alert-new-mexico-supreme-court-grants-the-nmdojs-request-to-halt-lea-county-data-center-deal/ — New Mexico Department of Justice · Supreme Court stay, Dec 29, 2026
- https://comptroller.texas.gov/transparency/reports/tax-exemptions-and-incidence/2026/96-463.pdf — Texas Comptroller · Tax Exemptions and Tax Incidence, December 2026
- https://odcmatrix.com/projects.html — ODC Matrix · Proposed data center projects

Images:
- Feature `/static/media/blog/local-rules-moratoriums-water-cooling/hero.webp`: Toronto City Hall at Nathan Phillips Square, where the city council voted in December to pause large-scale data center developments. Photo: Jeff Hitchcock · CC BY 2.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Nathan_Phillips_Square_%2833343114810%29.jpg)
- `/static/media/blog/local-rules-moratoriums-water-cooling/fig-1.webp`: The historic Pima County Courthouse in Tucson, Arizona, in the county that approved new zoning rules for data centers on December 15. Photo: Cathy Cline · CC BY-SA 3.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Morecourthouse.JPG)
- `/static/media/blog/local-rules-moratoriums-water-cooling/fig-2.webp`: Downtown Houston, where a proposed ordinance would restrict large data centers from using city drinking water for cooling. Photo: Jason Villanueva · CC BY-SA 4.0 · [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Buildings-city-houston-skyline-1870617.jpg)
- `/static/media/blog/local-rules-moratoriums-water-cooling/fig-3.webp`: Proposed data center projects across 42 states, grouped from 157 county-level entries in the December 31, 2026 project file. Chart: ODC Matrix · Source: ODC Matrix projects data

Removed or corrected:
- The claim that the Hawley bill requires data centers to cover all utility costs. The bill text requires no residential rate increases.
- The Ontario ministers’ reversal request, which was not confirmed from a provincial release.
- The Lea County 4–1 vote and the “northwest of Hobbs” location.
- The Google spokesperson quote.
- The 230 and 121 qualifying-facility counts and Senate Bill 293, which were not in the comptroller report excerpt checked.
- Houston details that were not confirmed from the city committee page were narrowed to the December 15 committee posting.
- Project-tracker counts were corrected from the December 31, 2026 project file: 157 entries, 42 states, 28 moratorium or pause, 32 writing the rules.

## devjournal-01-global-catalogue-and-context

- Status: READY
- Headline: From Zero to 3,634 Facilities: Building the ODC Matrix Global Catalogue
- Event date: 2026-12-13
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/03066d2 — github.com/jcali0351/onlydatacenters/commit/03066d2
- https://github.com/jcali0351/onlydatacenters/commit/05b8613 — github.com/jcali0351/onlydatacenters/commit/05b8613
- https://github.com/jcali0351/onlydatacenters/commit/12ba5ab — github.com/jcali0351/onlydatacenters/commit/12ba5ab
- https://github.com/jcali0351/onlydatacenters/commit/227b3d5 — github.com/jcali0351/onlydatacenters/commit/227b3d5
- https://github.com/jcali0351/onlydatacenters/commit/351624b — github.com/jcali0351/onlydatacenters/commit/351624b
- https://github.com/jcali0351/onlydatacenters/commit/3e080a2 — github.com/jcali0351/onlydatacenters/commit/3e080a2
- https://github.com/jcali0351/onlydatacenters/commit/57e2273 — github.com/jcali0351/onlydatacenters/commit/57e2273
- https://github.com/jcali0351/onlydatacenters/commit/5d32a76 — github.com/jcali0351/onlydatacenters/commit/5d32a76
- https://github.com/jcali0351/onlydatacenters/commit/a345598 — github.com/jcali0351/onlydatacenters/commit/a345598
- https://github.com/jcali0351/onlydatacenters/commit/a9523c7 — github.com/jcali0351/onlydatacenters/commit/a9523c7
- https://github.com/jcali0351/onlydatacenters/commit/ada8369 — github.com/jcali0351/onlydatacenters/commit/ada8369
- https://github.com/jcali0351/onlydatacenters/commit/d8e52d0 — github.com/jcali0351/onlydatacenters/commit/d8e52d0
- https://github.com/jcali0351/onlydatacenters/commit/e5a00f021498048cb5ecb5ab63f6f329eb81bef8 — github.com/jcali0351/onlydatacenters/commit/e5a00f021498048cb5ecb5ab63f6f329eb81bef8
- https://github.com/jcali0351/onlydatacenters/commit/f203346 — github.com/jcali0351/onlydatacenters/commit/f203346
- https://odcmatrix.com/ai-hub.html — odcmatrix.com/ai-hub.html
- https://odcmatrix.com/ai.html — odcmatrix.com/ai.html
- https://odcmatrix.com/companies.html — odcmatrix.com/companies.html
- https://odcmatrix.com/data.html — odcmatrix.com/data.html
- https://odcmatrix.com/directory.html — odcmatrix.com/directory.html
- https://odcmatrix.com/map.html — odcmatrix.com/map.html
- https://odcmatrix.com/methodology.html — odcmatrix.com/methodology.html
- https://odcmatrix.com/news.html — odcmatrix.com/news.html
- https://odcmatrix.com/pipeline.html — odcmatrix.com/pipeline.html
- https://odcmatrix.com/satellite.html — odcmatrix.com/satellite.html

Images:
- Feature `/static/media/blog/devjournal-01-global-catalogue-and-context/hero.webp`: The deployed data center directory combines global facility counters with searchable filters for country, company and status. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-01-global-catalogue-and-context/fig-1.webp`: The AI Hub landing page introducing models, chips, compute ownership, and technical explainers. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-01-global-catalogue-and-context/fig-2.webp`: The live world map shows 3,634 mapped sites, with larger circles representing AI campuses sized by power. Screenshot: ODC Matrix · Map data: OpenStreetMap contributors
- `/static/media/blog/devjournal-01-global-catalogue-and-context/fig-3.webp`: The deployed From Space gallery pairs Sentinel-2 imagery of AI campuses with timeline controls covering 2017 through 2026. Screenshot: ODC Matrix · Imagery: Sentinel-2

## devjournal-02-calculators-simulators-and-global-scale

- Status: READY
- Headline: Inside the Facility: Calculators, Airflow Physics, 3D Campuses, and 14 Languages
- Event date: 2026-12-14
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/07a0ff3 — github.com/jcali0351/onlydatacenters/commit/07a0ff3
- https://github.com/jcali0351/onlydatacenters/commit/20d3a43 — github.com/jcali0351/onlydatacenters/commit/20d3a43
- https://github.com/jcali0351/onlydatacenters/commit/2509c74 — github.com/jcali0351/onlydatacenters/commit/2509c74
- https://github.com/jcali0351/onlydatacenters/commit/2cef2e0 — github.com/jcali0351/onlydatacenters/commit/2cef2e0
- https://github.com/jcali0351/onlydatacenters/commit/30ba12f — github.com/jcali0351/onlydatacenters/commit/30ba12f
- https://github.com/jcali0351/onlydatacenters/commit/4429a5b — github.com/jcali0351/onlydatacenters/commit/4429a5b
- https://github.com/jcali0351/onlydatacenters/commit/49b2170 — github.com/jcali0351/onlydatacenters/commit/49b2170
- https://github.com/jcali0351/onlydatacenters/commit/75fa8a1 — github.com/jcali0351/onlydatacenters/commit/75fa8a1
- https://github.com/jcali0351/onlydatacenters/commit/7d104b1 — github.com/jcali0351/onlydatacenters/commit/7d104b1
- https://github.com/jcali0351/onlydatacenters/commit/82eb42b — github.com/jcali0351/onlydatacenters/commit/82eb42b
- https://github.com/jcali0351/onlydatacenters/commit/8846471 — github.com/jcali0351/onlydatacenters/commit/8846471
- https://github.com/jcali0351/onlydatacenters/commit/8a4412d — github.com/jcali0351/onlydatacenters/commit/8a4412d
- https://github.com/jcali0351/onlydatacenters/commit/8b978d1 — github.com/jcali0351/onlydatacenters/commit/8b978d1
- https://github.com/jcali0351/onlydatacenters/commit/9259155 — github.com/jcali0351/onlydatacenters/commit/9259155
- https://github.com/jcali0351/onlydatacenters/commit/9297750 — github.com/jcali0351/onlydatacenters/commit/9297750
- https://github.com/jcali0351/onlydatacenters/commit/98f3191 — github.com/jcali0351/onlydatacenters/commit/98f3191
- https://github.com/jcali0351/onlydatacenters/commit/9b0b552 — github.com/jcali0351/onlydatacenters/commit/9b0b552
- https://github.com/jcali0351/onlydatacenters/commit/b28a40f — github.com/jcali0351/onlydatacenters/commit/b28a40f
- https://github.com/jcali0351/onlydatacenters/commit/cca9e12 — github.com/jcali0351/onlydatacenters/commit/cca9e12
- https://github.com/jcali0351/onlydatacenters/commit/e316e2a — github.com/jcali0351/onlydatacenters/commit/e316e2a
- https://github.com/jcali0351/onlydatacenters/commit/ecc3f9c — github.com/jcali0351/onlydatacenters/commit/ecc3f9c
- https://github.com/jcali0351/onlydatacenters/commit/fafc226 — github.com/jcali0351/onlydatacenters/commit/fafc226
- https://odcmatrix.com/calculators.html — odcmatrix.com/calculators.html
- https://odcmatrix.com/campus-3d.html — odcmatrix.com/campus-3d.html
- https://odcmatrix.com/compare.html — odcmatrix.com/compare.html
- https://odcmatrix.com/debate.html — odcmatrix.com/debate.html
- https://odcmatrix.com/history.html — odcmatrix.com/history.html
- https://odcmatrix.com/inside.html — odcmatrix.com/inside.html
- https://odcmatrix.com/near.html — odcmatrix.com/near.html
- https://odcmatrix.com/what-runs-here.html — odcmatrix.com/what-runs-here.html

Images:
- Feature `/static/media/blog/devjournal-02-calculators-simulators-and-global-scale/hero.webp`: The deployed 3D Campus Builder renders a configurable 250 MW campus with controls for data halls, cooling and power. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-02-calculators-simulators-and-global-scale/fig-1.webp`: The live colocation calculator estimates power draw and monthly and annual electricity costs from rack settings and local electricity rates. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-02-calculators-simulators-and-global-scale/fig-2.webp`: The deployed power failure simulator lets visitors disconnect utility feeds, batteries, generators or power strips to test redundancy. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-02-calculators-simulators-and-global-scale/fig-3.webp`: The live Data Centers Near Me finder maps sites within 25 miles of a ZIP code and lists the companies operating them. Screenshot: ODC Matrix · Map data: OpenStreetMap contributors

Removed or corrected:
- Future proposed publish dates were removed where present.

## devjournal-03-odc-matrix-rebrand-and-midnight

- Status: READY
- Headline: Becoming ODC Matrix: The Midnight Design System and 3D Campus Studio
- Event date: 2026-12-29
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/21dbdb3 — github.com/jcali0351/onlydatacenters/commit/21dbdb3
- https://github.com/jcali0351/onlydatacenters/commit/34917db — github.com/jcali0351/onlydatacenters/commit/34917db
- https://github.com/jcali0351/onlydatacenters/commit/3bf6bed — github.com/jcali0351/onlydatacenters/commit/3bf6bed
- https://github.com/jcali0351/onlydatacenters/commit/42b1ccf — github.com/jcali0351/onlydatacenters/commit/42b1ccf
- https://github.com/jcali0351/onlydatacenters/commit/5411397 — github.com/jcali0351/onlydatacenters/commit/5411397
- https://github.com/jcali0351/onlydatacenters/commit/5c32d8d — github.com/jcali0351/onlydatacenters/commit/5c32d8d
- https://github.com/jcali0351/onlydatacenters/commit/672ce0e — github.com/jcali0351/onlydatacenters/commit/672ce0e
- https://github.com/jcali0351/onlydatacenters/commit/74aa6cf — github.com/jcali0351/onlydatacenters/commit/74aa6cf
- https://github.com/jcali0351/onlydatacenters/commit/7957275 — github.com/jcali0351/onlydatacenters/commit/7957275
- https://github.com/jcali0351/onlydatacenters/commit/b762e0e — github.com/jcali0351/onlydatacenters/commit/b762e0e
- https://github.com/jcali0351/onlydatacenters/commit/c685409 — github.com/jcali0351/onlydatacenters/commit/c685409
- https://github.com/jcali0351/onlydatacenters/commit/cb82090 — github.com/jcali0351/onlydatacenters/commit/cb82090
- https://github.com/jcali0351/onlydatacenters/commit/cc0432c — github.com/jcali0351/onlydatacenters/commit/cc0432c
- https://github.com/jcali0351/onlydatacenters/commit/de335fa — github.com/jcali0351/onlydatacenters/commit/de335fa
- https://github.com/jcali0351/onlydatacenters/commit/e0c8a74 — github.com/jcali0351/onlydatacenters/commit/e0c8a74
- https://odcmatrix.com/ — odcmatrix.com/
- https://odcmatrix.com/studio/ — odcmatrix.com/studio/
- https://odcmatrix.com/studio/arcade.html — odcmatrix.com/studio/arcade.html
- https://odcmatrix.com/studio/engineer.html — odcmatrix.com/studio/engineer.html

Images:
- Feature `/static/media/blog/devjournal-03-odc-matrix-rebrand-and-midnight/hero.webp`: The deployed ODC Matrix homepage shows the new rack logo and headline over the Midnight data hall tour. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-03-odc-matrix-rebrand-and-midnight/fig-1.webp`: ODC Matrix Studio & Field hub on odcmatrix.com/studio/ unifying Rack Studio, Engineer Mode, Circuit, and Arcade experiences. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-03-odc-matrix-rebrand-and-midnight/fig-2.webp`: Engineer Mode Hall Design Studio on odcmatrix.com/studio/engineer.html modeling 48 racks, busways, water loops, and N-1 failure scenarios. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-03-odc-matrix-rebrand-and-midnight/fig-3.webp`: The live homepage figure band presents five catalogue statistics with cyan and amber Midnight graphics. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-03-odc-matrix-rebrand-and-midnight/fig-4.webp`: The deployed Capacity atlas applies the Midnight theme to a dense engineering screen with a 3D globe, timeline and layer controls. Screenshot: ODC Matrix

Removed or corrected:
- Future proposed publish dates were removed where present.

## devjournal-04-waves-3-to-9-intelligence-and-forum

- Status: READY
- Headline: Waves 3 Through 9: Engineering Intelligence, Live Grid Pulse, and the Evidence Forum
- Event date: 2026-12-30
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/05d3a01 — github.com/jcali0351/onlydatacenters/commit/05d3a01
- https://github.com/jcali0351/onlydatacenters/commit/3606736 — github.com/jcali0351/onlydatacenters/commit/3606736
- https://github.com/jcali0351/onlydatacenters/commit/466dd7e — github.com/jcali0351/onlydatacenters/commit/466dd7e
- https://github.com/jcali0351/onlydatacenters/commit/5a9900d — github.com/jcali0351/onlydatacenters/commit/5a9900d
- https://github.com/jcali0351/onlydatacenters/commit/6aac20d — github.com/jcali0351/onlydatacenters/commit/6aac20d
- https://github.com/jcali0351/onlydatacenters/commit/7024997 — github.com/jcali0351/onlydatacenters/commit/7024997
- https://github.com/jcali0351/onlydatacenters/commit/729b6dc — github.com/jcali0351/onlydatacenters/commit/729b6dc
- https://github.com/jcali0351/onlydatacenters/commit/89227cf — github.com/jcali0351/onlydatacenters/commit/89227cf
- https://github.com/jcali0351/onlydatacenters/commit/9164777 — github.com/jcali0351/onlydatacenters/commit/9164777
- https://github.com/jcali0351/onlydatacenters/commit/b50e086 — github.com/jcali0351/onlydatacenters/commit/b50e086
- https://github.com/jcali0351/onlydatacenters/commit/b9fa90a — github.com/jcali0351/onlydatacenters/commit/b9fa90a
- https://github.com/jcali0351/onlydatacenters/commit/c432269 — github.com/jcali0351/onlydatacenters/commit/c432269
- https://github.com/jcali0351/onlydatacenters/commit/d0bbe2a — github.com/jcali0351/onlydatacenters/commit/d0bbe2a
- https://github.com/jcali0351/onlydatacenters/commit/d476677 — github.com/jcali0351/onlydatacenters/commit/d476677
- https://github.com/jcali0351/onlydatacenters/commit/ef3ba97 — github.com/jcali0351/onlydatacenters/commit/ef3ba97
- https://odcmatrix.com/developers/mcp — odcmatrix.com/developers/mcp
- https://odcmatrix.com/forum — odcmatrix.com/forum
- https://odcmatrix.com/jobs/ — odcmatrix.com/jobs/
- https://odcmatrix.com/legal/covenants — odcmatrix.com/legal/covenants
- https://odcmatrix.com/legal/global-compliance — odcmatrix.com/legal/global-compliance
- https://odcmatrix.com/live/grid — odcmatrix.com/live/grid
- https://odcmatrix.com/orbital/sentinel — odcmatrix.com/orbital/sentinel
- https://odcmatrix.com/policy/moratoriums — odcmatrix.com/policy/moratoriums
- https://odcmatrix.com/power/nuclear-btm — odcmatrix.com/power/nuclear-btm
- https://odcmatrix.com/tools.html — odcmatrix.com/tools.html
- https://odcmatrix.com/twin — odcmatrix.com/twin

Images:
- Feature `/static/media/blog/devjournal-04-waves-3-to-9-intelligence-and-forum/hero.webp`: The deployed Grid Pulse dashboard shows regional electricity demand, forecast error and generation mix across U.S. power regions. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-04-waves-3-to-9-intelligence-and-forum/fig-1.webp`: The live Evidence Forum organizes moderated technical discussions into topic channels with search across all discussions. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-04-waves-3-to-9-intelligence-and-forum/fig-2.webp`: The deployed public job board lists employer openings with their locations, disciplines and posting dates. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-04-waves-3-to-9-intelligence-and-forum/fig-3.webp`: The live Power Atlas maps U.S. nuclear sites and shows nearby data centers and a wholesale market scenario for the selected station. Screenshot: ODC Matrix

Removed or corrected:
- Future proposed publish dates were removed where present.

## devjournal-05-conduit-convoy-circuit-and-rack-studio

- Status: READY
- Headline: Conduit, CONVOY, Circuit, and Rack Studio: From Factory Floor to 48U Rack
- Event date: 2026-12-30
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/0e928b0 — github.com/jcali0351/onlydatacenters/commit/0e928b0
- https://github.com/jcali0351/onlydatacenters/commit/195e587 — github.com/jcali0351/onlydatacenters/commit/195e587
- https://github.com/jcali0351/onlydatacenters/commit/38e7555 — github.com/jcali0351/onlydatacenters/commit/38e7555
- https://github.com/jcali0351/onlydatacenters/commit/4df1cc8 — github.com/jcali0351/onlydatacenters/commit/4df1cc8
- https://github.com/jcali0351/onlydatacenters/commit/57a96c1 — github.com/jcali0351/onlydatacenters/commit/57a96c1
- https://github.com/jcali0351/onlydatacenters/commit/6fa52cb — github.com/jcali0351/onlydatacenters/commit/6fa52cb
- https://github.com/jcali0351/onlydatacenters/commit/7d878de — github.com/jcali0351/onlydatacenters/commit/7d878de
- https://github.com/jcali0351/onlydatacenters/commit/8075993 — github.com/jcali0351/onlydatacenters/commit/8075993
- https://github.com/jcali0351/onlydatacenters/commit/85f3181 — github.com/jcali0351/onlydatacenters/commit/85f3181
- https://github.com/jcali0351/onlydatacenters/commit/86257df — github.com/jcali0351/onlydatacenters/commit/86257df
- https://github.com/jcali0351/onlydatacenters/commit/889b023 — github.com/jcali0351/onlydatacenters/commit/889b023
- https://github.com/jcali0351/onlydatacenters/commit/8c62c5f — github.com/jcali0351/onlydatacenters/commit/8c62c5f
- https://github.com/jcali0351/onlydatacenters/commit/974c599 — github.com/jcali0351/onlydatacenters/commit/974c599
- https://github.com/jcali0351/onlydatacenters/commit/9a1a42d — github.com/jcali0351/onlydatacenters/commit/9a1a42d
- https://github.com/jcali0351/onlydatacenters/commit/a5dc8b9 — github.com/jcali0351/onlydatacenters/commit/a5dc8b9
- https://github.com/jcali0351/onlydatacenters/commit/a8da05f — github.com/jcali0351/onlydatacenters/commit/a8da05f
- https://github.com/jcali0351/onlydatacenters/commit/b3f0dc4 — github.com/jcali0351/onlydatacenters/commit/b3f0dc4
- https://github.com/jcali0351/onlydatacenters/commit/bd04c88 — github.com/jcali0351/onlydatacenters/commit/bd04c88
- https://github.com/jcali0351/onlydatacenters/commit/c350dfb — github.com/jcali0351/onlydatacenters/commit/c350dfb
- https://github.com/jcali0351/onlydatacenters/commit/d1e0f2a — github.com/jcali0351/onlydatacenters/commit/d1e0f2a
- https://github.com/jcali0351/onlydatacenters/commit/d41c875 — github.com/jcali0351/onlydatacenters/commit/d41c875
- https://github.com/jcali0351/onlydatacenters/commit/d7a7e7f — github.com/jcali0351/onlydatacenters/commit/d7a7e7f
- https://github.com/jcali0351/onlydatacenters/commit/e143bda — github.com/jcali0351/onlydatacenters/commit/e143bda
- https://github.com/jcali0351/onlydatacenters/commit/e4e5dca — github.com/jcali0351/onlydatacenters/commit/e4e5dca
- https://github.com/jcali0351/onlydatacenters/commit/fa5e2bc — github.com/jcali0351/onlydatacenters/commit/fa5e2bc
- https://github.com/jcali0351/onlydatacenters/commit/fe80098 — github.com/jcali0351/onlydatacenters/commit/fe80098
- https://odcmatrix.com/engineering.html — odcmatrix.com/engineering.html
- https://odcmatrix.com/glossary.html — odcmatrix.com/glossary.html
- https://odcmatrix.com/manufacturing.html — odcmatrix.com/manufacturing.html
- https://odcmatrix.com/studio/circuit.html — odcmatrix.com/studio/circuit.html
- https://odcmatrix.com/studio/rack.html — odcmatrix.com/studio/rack.html
- https://odcmatrix.com/tech/catalog — odcmatrix.com/tech/catalog
- https://odcmatrix.com/tech/hardware — odcmatrix.com/tech/hardware
- https://odcmatrix.com/tech/vendors — odcmatrix.com/tech/vendors
- https://odcmatrix.com/tools/bom-studio — odcmatrix.com/tools/bom-studio

Images:
- Feature `/static/media/blog/devjournal-05-conduit-convoy-circuit-and-rack-studio/hero.webp`: The deployed Rack Studio lets users assemble a 42U cabinet in 3D and inspect individual servers, power draw and cooling limits. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-05-conduit-convoy-circuit-and-rack-studio/fig-1.webp`: The live CONVOY Manufacturing Atlas maps equipment plants on a globe and compares distances between factories and data centers. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-05-conduit-convoy-circuit-and-rack-studio/fig-2.webp`: The deployed Circuit studio traces the power path through a 3D campus from the power station to the GPU. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-05-conduit-convoy-circuit-and-rack-studio/fig-3.webp`: The live glossary pairs definitions with original technical drawings of data center hardware, cooling and infrastructure. Screenshot: ODC Matrix

Removed or corrected:
- Future proposed publish dates were removed where present.

## devjournal-06-total-demolition-genesis-game-001-to-015

- Status: READY
- Headline: Total Demolition: Building a 3D Destructible Data-Center Town in Three.js
- Event date: 2026-12-30
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/07a2b1b — github.com/jcali0351/onlydatacenters/commit/07a2b1b
- https://github.com/jcali0351/onlydatacenters/commit/1876e81 — github.com/jcali0351/onlydatacenters/commit/1876e81
- https://github.com/jcali0351/onlydatacenters/commit/4d352bf — github.com/jcali0351/onlydatacenters/commit/4d352bf
- https://github.com/jcali0351/onlydatacenters/commit/4e8ae5a — github.com/jcali0351/onlydatacenters/commit/4e8ae5a
- https://github.com/jcali0351/onlydatacenters/commit/55c32a5 — github.com/jcali0351/onlydatacenters/commit/55c32a5
- https://github.com/jcali0351/onlydatacenters/commit/5b8d09b — github.com/jcali0351/onlydatacenters/commit/5b8d09b
- https://github.com/jcali0351/onlydatacenters/commit/6a6ab17 — github.com/jcali0351/onlydatacenters/commit/6a6ab17
- https://github.com/jcali0351/onlydatacenters/commit/7372fe0 — github.com/jcali0351/onlydatacenters/commit/7372fe0
- https://github.com/jcali0351/onlydatacenters/commit/75270cd — github.com/jcali0351/onlydatacenters/commit/75270cd
- https://github.com/jcali0351/onlydatacenters/commit/77abacc — github.com/jcali0351/onlydatacenters/commit/77abacc
- https://github.com/jcali0351/onlydatacenters/commit/7dc2709 — github.com/jcali0351/onlydatacenters/commit/7dc2709
- https://github.com/jcali0351/onlydatacenters/commit/a699339 — github.com/jcali0351/onlydatacenters/commit/a699339
- https://github.com/jcali0351/onlydatacenters/commit/a87dcf6 — github.com/jcali0351/onlydatacenters/commit/a87dcf6
- https://github.com/jcali0351/onlydatacenters/commit/b876970 — github.com/jcali0351/onlydatacenters/commit/b876970
- https://github.com/jcali0351/onlydatacenters/commit/ded50c4 — github.com/jcali0351/onlydatacenters/commit/ded50c4
- https://github.com/jcali0351/onlydatacenters/commit/ee44d51 — github.com/jcali0351/onlydatacenters/commit/ee44d51
- https://github.com/jcali0351/onlydatacenters/commit/f3e646a — github.com/jcali0351/onlydatacenters/commit/f3e646a
- https://odcmatrix.com/studio/rampage.html — odcmatrix.com/studio/rampage.html

Images:
- Feature `/static/media/blog/devjournal-06-total-demolition-genesis-game-001-to-015/hero.webp`: The live Demolition Day mode puts the player in a bulldozer on a Cedar Valley street, with the downtown skyline in the distance. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-06-total-demolition-genesis-game-001-to-015/fig-1.webp`: Total Demolition live on odcmatrix.com/studio/rampage.html with the 3D Cedar Valley townscape rendered behind the mode selector. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-06-total-demolition-genesis-game-001-to-015/fig-2.webp`: In the live Security mode, the player defends the data center on foot from a first-person view. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-06-total-demolition-genesis-game-001-to-015/fig-3.webp`: The live Colossus boss fight sends a giant multi-legged robot down a Cedar Valley street. Screenshot: ODC Matrix

Removed or corrected:
- Future proposed publish dates were removed where present.

## devjournal-07-journal-chip-gallery-and-resource-hubs

- Status: READY
- Headline: Expanding the Knowledge Graph: ODC Matrix Journal, Chip Gallery, and Six Resource Hubs
- Event date: 2026-12-31
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/171a67d — github.com/jcali0351/onlydatacenters/commit/171a67d
- https://github.com/jcali0351/onlydatacenters/commit/a5da09e — github.com/jcali0351/onlydatacenters/commit/a5da09e
- https://github.com/jcali0351/onlydatacenters/commit/c0f4b87 — github.com/jcali0351/onlydatacenters/commit/c0f4b87
- https://github.com/jcali0351/onlydatacenters/commit/d697a29 — github.com/jcali0351/onlydatacenters/commit/d697a29
- https://github.com/jcali0351/onlydatacenters/commit/e422afe — github.com/jcali0351/onlydatacenters/commit/e422afe
- https://github.com/jcali0351/onlydatacenters/commit/e5948f5 — github.com/jcali0351/onlydatacenters/commit/e5948f5
- https://odcmatrix.com/blog.html — odcmatrix.com/blog.html
- https://odcmatrix.com/chips.html — odcmatrix.com/chips.html
- https://odcmatrix.com/grant-writing-library.html — odcmatrix.com/grant-writing-library.html
- https://odcmatrix.com/grants.html — odcmatrix.com/grants.html
- https://odcmatrix.com/learn-chips.html — odcmatrix.com/learn-chips.html
- https://odcmatrix.com/legal/library.html — odcmatrix.com/legal/library.html
- https://odcmatrix.com/quantum.html — odcmatrix.com/quantum.html
- https://odcmatrix.com/students.html — odcmatrix.com/students.html
- https://odcmatrix.com/studio/architecture.html — odcmatrix.com/studio/architecture.html

Images:
- Feature `/static/media/blog/devjournal-07-journal-chip-gallery-and-resource-hubs/hero.webp`: The deployed ODC Matrix Journal opens with the Texas feature Beyond the Megawatt, alongside Infrastructure Pulse and Industry Signal. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-07-journal-chip-gallery-and-resource-hubs/fig-1.webp`: The live chip explorer presents illustrated accelerator profiles that visitors can search, filter and sort. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-07-journal-chip-gallery-and-resource-hubs/fig-2.webp`: The deployed Quantum Computing hub explains how a quantum processor is cooled, from control lines down to the cold device. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-07-journal-chip-gallery-and-resource-hubs/fig-3.webp`: The live Architecture Studio lets visitors explore conceptual data center buildings, including this horizontal hyperscale campus. Screenshot: ODC Matrix

Removed or corrected:
- The 4,443 indexed-URL figure was replaced with 4,452, the count of URLs in the live XML sitemaps when checked.

## devjournal-08-total-demolition-rpg-and-open-world

- Status: READY
- Headline: Total Demolition Goes Full-Scale: RPG Progression, Full Soundscape, and the 4x Map (GAME-016 to GAME-021)
- Event date: 2026-12-31
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/0981082 — github.com/jcali0351/onlydatacenters/commit/0981082
- https://github.com/jcali0351/onlydatacenters/commit/098dc49 — github.com/jcali0351/onlydatacenters/commit/098dc49
- https://github.com/jcali0351/onlydatacenters/commit/11c17f7 — github.com/jcali0351/onlydatacenters/commit/11c17f7
- https://github.com/jcali0351/onlydatacenters/commit/1d072e7 — github.com/jcali0351/onlydatacenters/commit/1d072e7
- https://github.com/jcali0351/onlydatacenters/commit/2626ad7 — github.com/jcali0351/onlydatacenters/commit/2626ad7
- https://github.com/jcali0351/onlydatacenters/commit/3007e09 — github.com/jcali0351/onlydatacenters/commit/3007e09
- https://github.com/jcali0351/onlydatacenters/commit/4589982 — github.com/jcali0351/onlydatacenters/commit/4589982
- https://github.com/jcali0351/onlydatacenters/commit/4de0449 — github.com/jcali0351/onlydatacenters/commit/4de0449
- https://github.com/jcali0351/onlydatacenters/commit/8ccddeb79e040346c04c32d6fc75794d54450a63 — github.com/jcali0351/onlydatacenters/commit/8ccddeb79e040346c04c32d6fc75794d54450a63
- https://github.com/jcali0351/onlydatacenters/commit/abe3223 — github.com/jcali0351/onlydatacenters/commit/abe3223
- https://github.com/jcali0351/onlydatacenters/commit/af6dc52 — github.com/jcali0351/onlydatacenters/commit/af6dc52
- https://github.com/jcali0351/onlydatacenters/commit/b9f5add — github.com/jcali0351/onlydatacenters/commit/b9f5add
- https://github.com/jcali0351/onlydatacenters/commit/c941ef9fb538c00b888e47e3813e36d9351f8c34 — github.com/jcali0351/onlydatacenters/commit/c941ef9fb538c00b888e47e3813e36d9351f8c34
- https://github.com/jcali0351/onlydatacenters/commit/d55aa30 — github.com/jcali0351/onlydatacenters/commit/d55aa30
- https://odcmatrix.com/studio/rampage.html — odcmatrix.com/studio/rampage.html

Images:
- Feature `/static/media/blog/devjournal-08-total-demolition-rpg-and-open-world/hero.webp`: The live Character screen shows the site operator alongside statistics, equipment slots, inventory and weapons. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-08-total-demolition-rpg-and-open-world/fig-1.webp`: The live Talents screen displays the Assault, Bulwark and Operator branches for the Security profile. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-08-total-demolition-rpg-and-open-world/fig-2.webp`: The live Free roam mode lets the player leave the bulldozer and explore Cedar Valley in third person. Screenshot: ODC Matrix

Removed or corrected:
- Future proposed publish dates were removed where present.

## devjournal-09-whats-next-game-022-and-2027-roadmap

- Status: READY
- Headline: What’s Next for ODC Matrix: Controller Support, Campaign Chapters, Visual Upgrades, and the 2027 Roadmap
- Event date: 2026-12-31
- Publication date: 2026-12-31
- Category: Development Journal

Sources:
- https://github.com/jcali0351/onlydatacenters/commit/3029c7e — github.com/jcali0351/onlydatacenters/commit/3029c7e
- https://github.com/jcali0351/onlydatacenters/commit/3c7982b — github.com/jcali0351/onlydatacenters/commit/3c7982b
- https://github.com/jcali0351/onlydatacenters/commit/41e53bb — github.com/jcali0351/onlydatacenters/commit/41e53bb
- https://github.com/jcali0351/onlydatacenters/commit/55d983a — github.com/jcali0351/onlydatacenters/commit/55d983a
- https://github.com/jcali0351/onlydatacenters/commit/677f5f6 — github.com/jcali0351/onlydatacenters/commit/677f5f6
- https://github.com/jcali0351/onlydatacenters/commit/975581a0bbe0a194697ea94824be14c974aa3249 — github.com/jcali0351/onlydatacenters/commit/975581a0bbe0a194697ea94824be14c974aa3249
- https://github.com/jcali0351/onlydatacenters/commit/fafc226 — github.com/jcali0351/onlydatacenters/commit/fafc226
- https://github.com/jcali0351/onlydatacenters/commit/fe7f011 — github.com/jcali0351/onlydatacenters/commit/fe7f011
- https://odcmatrix.com/ — odcmatrix.com/
- https://odcmatrix.com/studio/rampage.html — odcmatrix.com/studio/rampage.html
- https://odcmatrix.com/manufacturing.html — ODC Matrix · Manufacturing atlas

Images:
- Feature `/static/media/blog/devjournal-09-whats-next-game-022-and-2027-roadmap/hero.webp`: The Total Demolition story scene gallery, captured on odcmatrix.com on December 31, 2026, presents ten scenes across five acts. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-09-whats-next-game-022-and-2027-roadmap/fig-1.webp`: ODC Matrix interactive site map on odcmatrix.com/sitemap.html documenting the deployed 2026 baseline: 4,452 unique indexed URLs across 5 branches. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-09-whats-next-game-022-and-2027-roadmap/fig-2.webp`: The Total Demolition controller settings captured on odcmatrix.com on December 31, 2026 show look speed, dead zone and button remapping controls. Screenshot: ODC Matrix
- `/static/media/blog/devjournal-09-whats-next-game-022-and-2027-roadmap/fig-3.webp`: Weekly and daily commits on the public main branch show development concentrated at the start of the project and in the final three days of December. Chart: ODC Matrix · Source: GitHub

Removed or corrected:
- The 4,443 indexed-URL figure was replaced with 4,452, the live sitemap count.
- The 344-commit figure was replaced with 345, the number of commits on main through December 31, 2026.
- Future “Proposed Publish Date” lines were removed.

## Commit

SHA: 225d3deda1a4ed80f6afcf5469db8aa90811b5f2
