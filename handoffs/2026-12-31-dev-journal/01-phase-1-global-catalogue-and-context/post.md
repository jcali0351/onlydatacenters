---
title: "From Zero to 3,634 Facilities: Building the ODC Matrix Global Catalogue"
seo_title: "Building the 3,634-Site Global Catalogue | ODC Matrix"
meta: "How ODC Matrix launched its open data center catalogue: 3,634 mapped facilities, 101 AI campuses, grid context, satellite time-lapses, and SEC capex."
slug: "devjournal-01-global-catalogue-and-context"
date: "2026-12-13"
status_summary: "DEPLOYED"
featured_image: "1440x900 dark-navy hero showing the ODC Matrix homepage data hall corridor paired with the global facility directory counters (3,634 sites across 119 countries)."
tags: ["Dev Journal", "Global Catalogue", "AI Infrastructure", "Open Data", "Satellite"]
---
# From Zero to 3,634 Facilities: Building the ODC Matrix Global Catalogue

> **Summary:** Phase 1 established the public foundation of ODC Matrix: 3,634 mapped data centers, 101 AI campuses, local grid and water context, Sentinel-2 satellite time-lapses, and static indexable pages.
>
> **Release Status:** DEPLOYED | **Milestone Date:** 2026-12-13 | **Proposed Publish Date:** 2027-01-05

![ODC Matrix homepage data hall corridor](images/home.png)
*ODC Matrix homepage on odcmatrix.com showcasing the dark-navy visual architecture and primary navigation.*

![ODC Matrix global data center directory](images/directory.png)
*Global Data Center Directory indexing 3,634 facilities across 119 countries with live status and company filters.*

![ODC Matrix AI Hub page](images/ai-hub.png)
*The AI Hub landing page introducing models, chips, compute ownership, and technical explainers.*

Every serious infrastructure platform begins with a simple, stubborn question: where are the buildings, how much power do they draw, and what sits next door? When development opened on December 13, 2026, the goal behind ODC Matrix—originally launched under the name Only Data Centers—was to replace scattered spreadsheets and paywalled PDFs with one open, verifiable, grid-to-rack intelligence layer.

## The Phase 1 Foundation: 3,634 Sites on One Map [DEPLOYED]

The initial repository commit ([e5a00f0](https://github.com/jcali0351/onlydatacenters/commit/e5a00f021498048cb5ecb5ab63f6f329eb81bef8)) assembled the core data pipeline from two primary public datasets: OpenStreetMap data center records worldwide and Epoch AI's tracked frontier AI campuses. That first catalogue snapshot indexed **3,634 mapped facilities** across **119 countries**, including **3,081 named sites** and **101 AI campuses** representing **20,985 MW** of current tracked AI power and **53,928 MW** of planned capacity.

Rather than burying those records behind a single client-side table, Phase 1 shipped a complete public surface: the world map ([odcmatrix.com/map.html](https://odcmatrix.com/map.html)), the searchable global directory ([odcmatrix.com/directory.html](https://odcmatrix.com/directory.html)), individual facility records, AI campus views ([odcmatrix.com/ai.html](https://odcmatrix.com/ai.html)), and geographic place hubs. Every record clearly states its provenance—distinguishing volunteer-mapped OpenStreetMap entries from Epoch AI's satellite- and permit-verified AI campuses—and links directly to [odcmatrix.com/methodology.html](https://odcmatrix.com/methodology.html).

## The AI Hub and Plain-Language Technical Reference [DEPLOYED]

Infrastructure numbers only matter when readers understand the silicon and electrical physics behind them. Minutes after the catalogue landed, commit [f203346](https://github.com/jcali0351/onlydatacenters/commit/f203346) launched the AI Hub ([odcmatrix.com/ai-hub.html](https://odcmatrix.com/ai-hub.html)), pairing Epoch AI data tables on frontier models, accelerator chips, and compute ownership with eight illustrated explainers and an alphabetical glossary. A follow-up commit ([ada8369](https://github.com/jcali0351/onlydatacenters/commit/ada8369)) added the dedicated Methodology page so readers could audit every data join and assumption.

## Site Context: Putting Every Facility on Its Real Grid [DEPLOYED]

A dot on a map does not tell a community, utility planner, or engineer why a campus was sited there. Commit [03066d2](https://github.com/jcali0351/onlydatacenters/commit/03066d2) enriched every facility record with local physical and civic context: the nearest town, nearby high-voltage transmission substations and power plants from OpenStreetMap, regional electricity generation mixes and industrial power prices from EIA and Our World in Data, World Resources Institute Aqueduct 4.0 water-stress indicators, U.S. Census county demographics, and live local weather conditions.

That same day, commit [a345598](https://github.com/jcali0351/onlydatacenters/commit/a345598) added two dynamic tracking layers: the quarterly AI campus build pipeline ([odcmatrix.com/pipeline.html](https://odcmatrix.com/pipeline.html)), charting megawatts scheduled to come online by quarter, and a daily automated news feed ([odcmatrix.com/news.html](https://odcmatrix.com/news.html)) tagged by topic, state, and company using GDELT with Google News fallback.

## From Space, SEC Filings, and Open Data Downloads [DEPLOYED]

To make physical construction verifiable from orbit, commit [227b3d5](https://github.com/jcali0351/onlydatacenters/commit/227b3d5) launched **From Space** ([odcmatrix.com/satellite.html](https://odcmatrix.com/satellite.html)), delivering Sentinel-2 satellite time-lapses for **76 AI campuses** refreshed on a monthly cadence. Commit [a9523c7](https://github.com/jcali0351/onlydatacenters/commit/a9523c7) connected physical sites to corporate balance sheets on [odcmatrix.com/companies.html](https://odcmatrix.com/companies.html), pulling capital-expenditure figures from SEC filings alongside each operator's campuses and energy partners.

Two structural decisions locked in long-term discoverability and openness. First, commit [12ba5ab](https://github.com/jcali0351/onlydatacenters/commit/12ba5ab) introduced `tools/build_pages.py`, generating real, crawlable HTML pages for every site, country, U.S. state, county, and company instead of relying on hash routes. Second, commit [d8e52d0](https://github.com/jcali0351/onlydatacenters/commit/d8e52d0) opened the raw catalogue on [odcmatrix.com/data.html](https://odcmatrix.com/data.html) with direct CSV and GeoJSON downloads plus an embeddable map builder, while commit [5d32a76](https://github.com/jcali0351/onlydatacenters/commit/5d32a76) brought the interactive World Pulse globe to the homepage.

## Data Pipeline Architecture and Source Discipline [DEPLOYED]

Behind the public pages lies a reproducible, open-source build pipeline documented directly in the repository's `README.md`. Raw facility locations are queried globally from OpenStreetMap via QLever (`tools/osm_dc.py`) and joined against Epoch AI's structured campus and GPU-cluster releases (`tools/epoch.py`) with Nominatim geocoding cached locally to keep rebuilds deterministic. Administrative boundaries come from public-domain Natural Earth admin-0/admin-1 GeoJSON and U.S. Census 2024 county shapefiles, allowing `tools/build_catalog.py` to emit compact, static JSON payloads under `data/site/` (`points.json`, `ai.json`, `summary.json`, and per-country `sites/<CC>.json`).

Local context follows the same verifiable chain. `tools/context_osm.py` harvests nearby towns, high-voltage substations, and power plants, while `tools/build_context.py` merges EIA state generation and industrial electricity tables, Our World in Data energy series, U.S. Census ACS 5-year county tables, and WRI Aqueduct 4.0 water-risk layers. By keeping every join transparent and publishing the full raw catalogue as CSV and GeoJSON on [odcmatrix.com/data.html](https://odcmatrix.com/data.html), ODC Matrix ensures journalists, planners, and engineers can audit every figure back to its upstream public record.

## Visual Identity Foundations and Performance Guardrails [DEPLOYED]

Even on Day 1, the team iterated rapidly on visual legibility and mobile responsiveness. Commits [57e2273](https://github.com/jcali0351/onlydatacenters/commit/57e2273), [3e080a2](https://github.com/jcali0351/onlydatacenters/commit/3e080a2), and [05b8613](https://github.com/jcali0351/onlydatacenters/commit/05b8613) standardized the palette around deep navy and electric blue (`#0068E8` / `#38A3FF` on dark surfaces), replaced external font dependencies with self-hosted Inter and Source Sans 3 (OFL), and tightened table spacing and filter bars across data-heavy views. Adding 49 freely licensed, individually credited Wikimedia Commons photographs ([351624b](https://github.com/jcali0351/onlydatacenters/commit/351624b)) grounded the numbers in real industrial architecture—setting the visual and editorial standard for everything that followed.

## Featured Image Brief

- **Subject**: Split-frame editorial composition pairing the live ODC Matrix dark-navy server hall hero (`home.png`) with the live global directory counter bar (`directory.png`: 3,634 matching sites, 119 countries, 100 AI campuses, 52 under construction).
- **Palette & Style**: Deep navy (`#07111f`) ground with electric-blue (`#00c7f6`) callout rules and crisp tabular numerals—zero stock clipart.
- **Usage**: Primary cover for Dev Journal #01 on `/blog.html` and social Open Graph card (1200×630 crop).

**DESIGN. DEVELOP. DOMINATE.**
