# DOT handoff: ODC Matrix Journal, December 2026 news drafts

Prepared December 31, 2026 for the release owner. **Nothing has been committed, pushed, deployed or published.** All files are drafts for review by John.

Repository: https://github.com/jcali0351/onlydatacenters (public), main at 975581a when inspected.

## 1. The four posts

| # | Proposed publish date | Title (SEO) | Slug | Proposed page | Draft files |
|---|---|---|---|---|---|
| 1 | Tue Jan 5, 2027 | PJM's 16.3 GW Capacity Shortfall, Explained | `pjm-16-gw-capacity-shortfall` | `/blog-pjm-16-gw-capacity-shortfall.html` | `/workspace/odc-blog-2026-12/pjm-16-gw-capacity-shortfall/` |
| 2 | Thu Jan 7, 2027 | Bring Your Own Power: December's Big Data Center Deals | `bring-your-own-power-deals` | `/blog-bring-your-own-power-deals.html` | `/workspace/odc-blog-2026-12/bring-your-own-power-deals/` |
| 3 | Tue Jan 12, 2027 | Cooling Becomes a Deal Business: Samsung, Trane, Munters | `cooling-industry-consolidation` | `/blog-cooling-industry-consolidation.html` | `/workspace/odc-blog-2026-12/cooling-industry-consolidation/` |
| 4 | Thu Jan 14, 2027 | Local Rules Tighten: December's Data Center Votes | `local-rules-moratoriums-water-cooling` | `/blog-local-rules-moratoriums-water-cooling.html` | `/workspace/odc-blog-2026-12/local-rules-moratoriums-water-cooling/` |

The page names follow the existing post, `/blog-texas-ai-data-center-powered-land-180-mw.html`, whose `posts.json` slug is `blog-texas-ai-data-center-powered-land-180-mw`.

## 2. How the site builds blog pages (read-only inspection)

- Post content lives in `data/editorial/posts.json`. The existing post's fields are: slug, headline, subtitle, seoTitle, deck, excerpt, byline, category, asOf, published, sources[{url,label}], slides[[path, label, alt, w, h]], rows, sections[{id, title, paragraphs[], cite[]}], signals.
- `tools/cms-blog.js` renders `blog.html` and the article page from that file. It is a CMS installer, so it was not run.
- **`tools/cms-blog.js` currently renders only the first post**: line 12 is `const [post] = json('data/editorial/posts.json');`. Adding entries after the first will not create new pages until the builder loops over all posts and the blog index lists them.
- **The byline is hardcoded with "· AI-assisted editorial"**: line 175 is `${esc(post.byline)} · AI-assisted editorial`. Public copy must not mention AI-generated content, so **this suffix must be removed before publishing**.
- The builder also hardcodes the article hero caption ("Illustrative construction scene from the ODC Matrix film library...") and the citation labels for the first post ('Form 8-K', 'Exhibit 99.1', 'IEA outlook'). Both need to become per-post fields before these drafts render correctly.
- The article template shows one hero image and has no field for inline figures, tables or lists. Each entry below therefore carries notes in `_draft` describing where its inline images and (for post 2) its table belong. The full formatted article is in each `post.md` and `post.html`.

## 3. Ready-to-merge entries

`/workspace/odc-blog-2026-12/posts-entries.json` contains four entries in the existing schema, in schedule order. Each has `published: null` so it stays a draft until release, `byline: "ODC Matrix"`, and `_draft` notes that should be removed before merging if the builder rejects unknown fields.

Target: append to `data/editorial/posts.json` (keep the existing Texas post as the first entry until the builder supports multiple posts).

## 4. Image locations

Copy each post's images into the repo under `static/media/blog/<slug>/`:

| Draft file | Proposed repo path |
|---|---|
| `pjm-16-gw-capacity-shortfall/images/hero-substation-dusk.jpg` | `static/media/blog/pjm-16-gw-capacity-shortfall/hero-substation-dusk.jpg` |
| `pjm-16-gw-capacity-shortfall/images/ashburn-data-centers-aerial.jpg` | `static/media/blog/pjm-16-gw-capacity-shortfall/ashburn-data-centers-aerial.jpg` |
| `pjm-16-gw-capacity-shortfall/images/chart-pjm-shortfall.png` | `static/media/blog/pjm-16-gw-capacity-shortfall/chart-pjm-shortfall.png` |
| `bring-your-own-power-deals/images/hero-power-plant-data-center-dusk.jpg` | `static/media/blog/bring-your-own-power-deals/hero-power-plant-data-center-dusk.jpg` |
| `bring-your-own-power-deals/images/beaver-valley-nuclear-power-plant.jpg` | `static/media/blog/bring-your-own-power-deals/beaver-valley-nuclear-power-plant.jpg` |
| `bring-your-own-power-deals/images/chart-power-deals.png` | `static/media/blog/bring-your-own-power-deals/chart-power-deals.png` |
| `cooling-industry-consolidation/images/hero-liquid-cooled-hall.jpg` | `static/media/blog/cooling-industry-consolidation/hero-liquid-cooled-hall.jpg` |
| `cooling-industry-consolidation/images/chart-cooling-deals.png` | `static/media/blog/cooling-industry-consolidation/chart-cooling-deals.png` |
| `cooling-industry-consolidation/images/data-center-roof-cooling-units.jpg` | `static/media/blog/cooling-industry-consolidation/data-center-roof-cooling-units.jpg` |
| `cooling-industry-consolidation/images/cern-computer-center.jpg` | `static/media/blog/cooling-industry-consolidation/cern-computer-center.jpg` |
| `local-rules-moratoriums-water-cooling/images/hero-rural-campus-construction.jpg` | `static/media/blog/local-rules-moratoriums-water-cooling/hero-rural-campus-construction.jpg` |
| `local-rules-moratoriums-water-cooling/images/chart-projects-by-status.png` | `static/media/blog/local-rules-moratoriums-water-cooling/chart-projects-by-status.png` |
| `local-rules-moratoriums-water-cooling/images/ashburn-data-centers-aerial.jpg` | `static/media/blog/local-rules-moratoriums-water-cooling/ashburn-data-centers-aerial.jpg` |

Photo credits (keep these in captions):
- Data centers in Ashburn: Photo: Theodore Christopher · CC0 · Wikimedia Commons (https://commons.wikimedia.org/wiki/File:Data_centers_in_Ashburn.jpg)
- Beaver Valley Nuclear Power Plant: Photo: United States Nuclear Regulatory Commission · Public domain · Wikimedia Commons (https://commons.wikimedia.org/wiki/File:Beaver_Valley_Nuclear_Power_Plant.jpg)
- Data center roof: Photo: Rsparks3 · CC0 · Wikimedia Commons (https://commons.wikimedia.org/wiki/File:Data_center_roof.jpg)
- CERN Computer Center: Photo: SimonWaldherr · CC BY-SA 4.0 · Wikimedia Commons (https://commons.wikimedia.org/wiki/File:CERN_Computer_Center_02.jpg)

## 5. Commit and publish steps (only when John approves)

1. Get John's explicit approval for the posts and for any builder change.
2. Create a review branch from current main, for example `grok/dot-handoffs`. Do not commit to main directly.
3. Update `tools/cms-blog.js`: remove "· AI-assisted editorial" from the byline; make it render every post in `posts.json`; make the hero caption and citation labels per post; add support for inline figures and the post 2 table, or place those images manually.
4. Copy the images to `static/media/blog/<slug>/` and append the entries from `posts-entries.json` to `data/editorial/posts.json`. Set `published` to the release date when each post goes live.
5. Build the blog pages with the blog installer, then preview locally and check the byline, captions, links and images.
6. Commit to the review branch with a message naming the posts, and open it for review. Do not merge without John's approval.
7. Publish only on John's word, in the site's publish order: `python tools/build_pages.py`, then `python tools/build_sitemaps.py`, then the CMS installers.
8. After publishing, check each live URL, its title and meta description, and that it appears on `/blog.html` and in the sitemap.

Rollback: the posts are additive. Revert the review-branch commit, or remove the entries and images, to undo.

## 6. Proposed publishing schedule

| Date | Post |
|---|---|
| Tue Jan 5, 2027 | PJM's 16.3 GW Capacity Shortfall, Explained |
| Thu Jan 7, 2027 | Bring Your Own Power: December's Big Data Center Deals |
| Tue Jan 12, 2027 | Cooling Becomes a Deal Business: Samsung, Trane, Munters |
| Thu Jan 14, 2027 | Local Rules Tighten: December's Data Center Votes |

Before each date, recheck any story that may have moved on: FERC's response to the PJM complaint, closing of the Samsung and Trane deals, the New Mexico case, and any Houston council vote.

## 7. Accuracy checklist (claim → source)

### Post 1: PJM's 16.3 GW Capacity Shortfall, Explained
- PJM released 2029/2030 auction results on Dec 22, 2026; shortfall 16.3 GW vs 6.8 GW in July → https://www.datacenterdynamics.com/en/news/pjms-capacity-shortfall-more-than-doubles-to-163gw-amid-surging-data-center-demand/ ; https://www.evainc.com/analytics/pjm-2029-2030-base-residual-auction/
- 131.5 GW auction capacity + 10.9 GW outside = 142.4 GW; requirement 158.7 GW → DCD; Energy Ventures Analysis (above)
- Price cap $337.83/MW-day, up from $325; fourth consecutive year at the ceiling → DCD
- Simulation without cap: $594.48/MW-day, $16.2B → $32.4B, still about 15.8 GW short → Energy Ventures Analysis
- Reserve margin 8.0% vs 20.4% target → Energy Ventures Analysis
- Forecast peak up 6 GW to 171.9 GW; load growth added about 5.6 GW to the shortfall → DCD; Energy Ventures Analysis
- 160.1 GW forecast incl. 20.6 GW adjustments mostly data centers; 139.5 GW without them vs 143.8 GW in 2025; Dominion, AEP, ComEd 77% → Energy Ventures Analysis
- Offered capacity down 6.1 GW; 1.34 GW of new generation and upgrades → DCD
- Queue about 188.5 GW, only 7.0 GW (<4%) at agreement or construction → Energy Ventures Analysis
- David Mills quote; controlled outage warning for summer 2027; about 47 GW with interconnection agreements not online → DCD
- 13 states' FERC complaint filed Dec 16; Shapiro lead; states' asks; complaint quote; Snitchler quote → https://www.politico.com/news/2026/12/17/governors-electricity-shapiro-ferc-pjm-grid-01217931
- Bresler criticism; Amazon–Vistra 1,872 MW Beaver Valley 20-year deal plus 960 MW exploration → DCD
- Backstop procurement planned for March pending FERC approval; next auction May 2027, staff proposal to move to 2030; Powerton 1.5 GW to May 2031; Brandon Shores and Wagner 2.0 GW → Energy Ventures Analysis
- Virginia 190 sites, Loudoun County 103 → https://odcmatrix.com/data-centers-in-virginia.html ; https://odcmatrix.com/data-centers-in-loudoun-county-virginia.html

### Post 2: Bring Your Own Power
- Dec 21 announcement; 1,872 MW for 20 years from Jan 1, 2027, full volume by Jan 1, 2029 (Vistra 8-K) → https://cloudnews.tech/amazon-vistra-x-energy-smr-beaver-valley-what-is-signed/
- 12 Xe-100 units, 80 MWe each, up to 960 MW; conditional on feasibility; NRC application not filed; no online date or cost → CloudNews
- Beaver Valley third project toward Amazon's 5 GW by 2039 goal; none has an operating date → CloudNews
- NRG 1.2 GW gas plant, estimated $3.2 billion, about 1 GW data center load in Freestone County, about 200 MW for ERCOT; unnamed customer; Kiewit TIC and GE Vernova; first unit late 2029, full capacity early 2030; 15-year earnings period; "Bring Your Own Power" quote; dry cooling up to 96% less water; 2.4 GW under discussion → https://www.enr.com/articles/print/64631-kiewit-ge-vernova-to-build-32b-texas-power-plant-for-undisclosed-ai-hyperscaler
- Texas 124 sites, 14 AI campuses planned to reach 8.87 GW → https://odcmatrix.com/data-centers-in-texas.html
- Xcel 20-year agreement; about 4,400 MW new generation (3,000 MW owned, 1,400 MW PPAs); about $8 billion; hyperscaler responsible for costs; approval to be sought in 2027; location not disclosed; November $7 billion plan and 2 GW → https://www.datacenterdynamics.com/en/news/xcel-energy-enters-into-20-year-44gw-hyperscale-data-center-energy-deal/

### Post 3: Cooling Becomes a Deal Business
- Samsung–Modexus $14.46 billion, Dec 9, board unanimous, 100% stake; largest ever vs Harman $8 billion; FläktGroup last year → https://en.yna.co.kr/view/AEN20261209001452320
- Modexus 29 sites in 10 countries; product range; Roh quote; $267.35 per share; 87.5% premium; close expected Q3 2027 → Yonhap
- Founded Wisconsin 1916; data center revenue $290 million (FY2024) → about $1.1 billion (FY2026); hyperscaler approval takes years → https://www.koreaherald.com/article/10964317
- Trane–BAC $6.75 billion ($6.23 billion net), Dec 21; product range; 3,500+ employees; Regnery quote on flexibility; earlier 2026 acquisitions; 16.3x EBITDA; close late Q2 2027 → https://investors.tranetechnologies.com/news-and-events/news-releases/news-release-details/2026/Trane-Technologies-to-Acquire-Baltimore-Aircoil-Company-Expanding-Leadership-in-Comprehensive-Thermal-Management-Solutions-for-Commercial-Industrial-and-Data-Center-Markets/default.aspx
- Munters about SEK 4.7 billion / €420 million, record, unnamed US colocation customer; CRAHs, CDUs, air-cooled chillers; Texas and Virginia plants; Q1 2028–Q2 2029; SEK 4.9 billion Q3 DCT orders; order intake not revenue → https://mugglehead.com/munters-data-centre-cooling-orders-us-colocation-customer/ ; https://www.coolingpost.com/world-news/munters-lands-e420m-data-centre-orders/
- Cooling towers vs chillers/dry coolers water-electricity trade-off → https://odcmatrix.com/learn-cooling.html

### Post 4: Local Rules Tighten
- Hawley bill Dec 9; one-year moratorium incl. upgrades; five requirements; 150% of market value; quote; first Republican senator per his office → https://techcrunch.com/2026/12/09/senator-hawley-introduces-a-data-center-moratorium-bill-the-first-from-a-republican/
- Toronto 22–2, at least one year, up to two; hyperscale and expansions of 5,000 m² or more; exemptions; province urges reversal → https://www.cbc.ca/news/canada/toronto/ontario-toronto-moratorium-data-centres-9.7457528
- Pima County 4–1 on Dec 15; Type III CUP with two hearings; closed-loop required, evaporative banned; noise, generators, twice-yearly water reports; September moratorium expiring January 2027; Allen quote → https://www.kvoa.com/news/local/pima-county-approves-strict-new-rules-for-building-data-centers/article_8b23ca2f-1585-455c-8ad2-c343670bda65.html
- Large-scale = more than 25,000 sq ft or more than 20 MW; half-mile setback → https://www.kold.com/2026/12/16/pima-county-supervisors-approve-new-data-center-rules/
- Houston proposal by Castillo; no city drinking water for cooling chips; noise +5 dB; disclosure; new data centers only; vote hoped for next year → https://www.houstonchronicle.com/politics/houston/article/houston-city-council-data-center-water-noise-rules-22595429.php
- 75 MW threshold → https://texasscorecard.com/local/houston-considers-data-center-restrictions-as-687-million-campus-is-planned/
- Lea County 4–1 on Nov 19 for $130 billion IRBs; NM DOJ suit filed Thursday Dec 17; allegations; relief sought; Google statement → https://www.abqjournal.com/news/new-mexico-doj-sues-lea-county-google-over-data-center-deal/3183515
- Texas nearly $6.6 billion over two years; $2.61B (2027), $3.97B (2028); $3.2 billion estimate two years earlier; 230 qualified vs 121 in April; SB 293 → https://www.texastribune.org/2026/12/18/texas-data-centers-sales-tax-exemption-estimate-2027-2028/
- 156 county entries, 42 states, 28 "Moratorium or pause" in 21 states, 31 "Writing the rules"; Loudoun County marked "Moratorium or pause" → ODC Matrix data/news/projects.json (updated Dec 31, 2026), shown at https://odcmatrix.com/projects.html

## 8. Checks already run

- Title lengths: 43, 54, 56 and 49 characters. Meta descriptions: 155, 154, 155 and 150 characters.
- Word counts (article text, excluding Sources): 1,136; 1,131; 1,006; 1,161.
- All internal odcmatrix.com links and source links returned HTTP 200, except Politico (403 to automated checks; the article was read earlier) and Wikimedia Commons file pages (429 rate limit; the images were downloaded from Commons earlier).
- The proposed page URLs return 404 today, as expected for unpublished drafts.
