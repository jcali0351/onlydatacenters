# DOT handoff: backup of PR #8 at 105f54b

This folder is a backup of draft PR #8 (`cursor/journal-hub-redesign-72ac`) at commit `105f54b01c21ce1789069a4ec2fa2b2269868555`.

Dot publishes by following PR #8's `DOT-HANDOFF.md`: rebase on main, merge, deploy, and confirm `/blog.html` shows 114 posts with backdates intact.

If PR #8 is unavailable, copy these files to the same paths at the repo root:

- `data/editorial/posts.json`
- `static/media/blog/`
- `docs/editorial/VALIDATION-ABCD.md`
- `docs/editorial/december-2026/IMAGES-README.md`
- `docs/editorial/devjournal/IMAGES-README.md`
- `DOT-HANDOFF.md` — use the PR #8 original reproduced below, not this backup note

The original PR #8 `DOT-HANDOFF.md` from `105f54b` follows.

---

# DOT handoff: ODC Matrix Journal redesign

**Do not merge. Do not deploy. Do not publish.** This branch is a draft for the release owner.

## What changed

The live Journal at `https://odcmatrix.com/blog.html` is generated from `data/editorial/posts.json` by `tools/cms-blog.js`, using a current `news.html` shell. The previous builder rendered only the first post, hardcoded citation labels (`Form 8-K`, `Exhibit 99.1`, `IEA outlook`) and the Texas image caption, and appended `· AI-assisted editorial` to the byline.

This branch:

- Renders every non-draft post in `posts.json` on the hub grid and as its own article page.
- Reads citation labels, captions, tags, series, related links and tables from post data.
- Prints the byline as written. Public copy no longer says AI-assisted.
- Adds search, category filters, series filters, reading time, a live Industry Signal from `data/news/news.json`, catalog stats from `data/site/summary.json`, an RSS file, and article tools (contents, sources, related reading, share links).
- Scales the hub for 100+ posts: a latest rail, load-more pagination, month/category/tag archive pages, and a compact `journal-index.json` for search.
- Article URLs follow `/blog-<slug>.html`. A slug that already starts with `blog-` keeps `/<slug>.html`.
- Leaves newsletter signup out. The site has a contact form, not a Journal mailing list.

New posts, including a news series or development-journal series, drop in as `posts.json` objects. Cover images go under `static/media/`. See `data/editorial/README.md`.

## Populated Journal content

`data/editorial/posts.json` now has **114** posts. That is the original Texas story plus 113 later posts: 4 December news posts, 9 Development Journal posts, and 100 library posts (25 from batch 1, 25 from lane B, 25 from lane A, 25 from lane D).

| Group | Count | Series | Dates kept |
| --- | ---: | --- | --- |
| Original Issue 01 story | 1 | `issue-01` | 2026-12-31 |
| Backdated news library | 25 | `news-series` | 2026-10-01 to 2026-12-23 |
| December news posts | 4 | `news-series` | 2026-12-31 |
| Development Journal | 9 | `development-journal` | milestone dates 2026-12-13 to 2026-12-31 |
| Batch 2a lane B news | 25 | `news-series` | 2026-10-03 to 2026-12-31 |
| Batch 2b lane A news | 25 | `news-series` | 2026-10-01 to 2026-12-30 |
| Batch 2c lane D news | 25 | `news-series` | 2026-10-06 to 2026-12-31 |

Images live in `static/media/blog/<slug>/` as WebP. Final batch: the 9 Development Journal entries, the 4 December entries and the Texas entry were replaced by slug, and their images were converted to WebP under `static/media/blog/<slug>/`. Post 09 now treats `game-023c-look` as merged in `3c7982b`. `docs/editorial/VALIDATION-ABCD.md` and the two `IMAGES-README.md` files are included, along with the December and Texas credit records from the batch manifest.

Slimming: every blog image is WebP quality 72, with the long edge at most 1400 px. Before this batch, `static/media/blog/` held 417 files and 77,262,686 bytes. After the batch and before slimming the earlier library images, it held 440 files and 77,535,826 bytes. After slimming, it holds 440 files and 51,729,400 bytes. Width and height in each `slides[0]` and figure block match the slimmed files. The Texas story now uses `/static/media/blog/texas-ai-data-center-powered-land-180-mw/`.

Article bodies, source lists, image captions and photo credits were taken from each `post.md`. Template copy does not say a post was AI-assisted.

### Schedule note

- The 100 backdated library posts go live all at once, with their original October–December 2026 dates.
- The 4 December news posts follow this schedule unless the owner prefers to publish them all at once: Jan 5 PJM shortfall, Jan 7 bring-your-own-power deals, Jan 12 cooling consolidation, Jan 14 local rules.
- The 9 Development Journal posts follow `SCHEDULE.md` unless the owner prefers to publish them all at once: Jan 5, 8, 12, 15, 19, 22, 26, 29 and Feb 2, 2027.
- This branch currently marks all 114 posts `published` so the local preview can render every article. If the owner wants the January/February schedule, set the 4 December posts and 9 Development Journal posts to `draft` before the production install, then publish each on its date.

## Changed files

- `data/editorial/posts.json` — Texas story plus 113 later posts
- `static/media/blog/` — WebP images for every Journal post, slimmed to quality 72 and a 1400 px long edge
- `docs/editorial/` — `VALIDATION-ABCD.md`, both `IMAGES-README.md` files, and the December and Texas credit records
- `tools/journal-render.js` — article hero loads eagerly; inline figures stay lazy
- `static/css/odc-blog.css` — inline figures keep their natural aspect ratio and show caption credits
- `data/editorial/journal.json` — hub copy, series, library cards, calculator constants, news feed URL
- `data/editorial/README.md` — how to add a post
- `tools/journal-render.js` — shared renderer
- `tools/cms-blog.js` — builder now writes every published article, archive pages, `journal.xml` and `journal-index.json`
- `tools/preview-journal.js` — local preview server; no CMS writes
- `tools/journal-scale-fixture.js` — local 100-post preview fixture, not published
- `tools/build_sitemaps.py` — adds `blog.html`, `journal.xml`, article URLs and archive pages when the owner later runs it
- `static/css/odc-blog.css`
- `static/js/odc-blog.js`
- `DOT-HANDOFF.md`

Not changed: `cms/rampage/`, `cms/midnight/studio.py`, `releases/`.

## How to preview

Save current `news.html` and `index.html` into an empty shell directory, then:

```bash
node tools/preview-journal.js /path/to/shells /tmp/odc-preview 4177
node tools/preview-journal.js /path/to/shells /tmp/odc-preview 4177 --scale
```

Open `http://127.0.0.1:4177/blog.html`. `--scale` adds a local fixture of 100 news posts, 4 December posts and 8 development-journal posts. Those fixture entries are not written to `posts.json`. The preview serves local Journal CSS/JS and proxies other assets from odcmatrix.com. It does not install pages.

`tools/cms-blog.js` can also write the same files locally:

```bash
node tools/cms-blog.js /path/to/shells /tmp/odc-journal-out
```

Do not point either script at the live CMS.

## Publish steps, in order, only after the owner approves

1. Merge only when the owner decides. This PR stays draft until then.
2. `python tools/build_pages.py`
3. `python tools/build_sitemaps.py`
4. Decide the schedule: publish the 100 backdated library posts now; publish the December and Development Journal posts on their dates, or all at once if preferred.
5. Run the CMS installers, including the Journal install that publishes `blog.html`, each `/blog-<slug>.html` article, month/category/tag archive pages, `journal.xml`, `journal-index.json`, `static/media/blog/`, `static/css/odc-blog.css` and `static/js/odc-blog.js`.
6. Confirm `https://odcmatrix.com/blog.html`, a new article URL, `https://odcmatrix.com/journal.xml` and `https://odcmatrix.com/journal-index.json`.

Do not run those publish commands from this agent session.

## Rollback

1. Reinstall the previous Journal HTML, CSS and JS from the last production commit (`171a67d` introduced the Journal; later news-feed commits did not change it).
2. Remove `journal.xml`, `journal-index.json` and any archive pages if they were published.
3. If sitemaps were rebuilt, restore the previous sitemap files.

## Risks

- `tools/test-cms-blog.js` still expects the old single-post markup, hardcoded 3 min read, and the previous Industry Signal URLs. It was not run or updated, per the no-test instruction.
- Live `news.html` already contains a Blog link in a newer card nav. The builder now adds the Journal nav/footer only when those exact snippets are missing.
- Industry Signal fetches `https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/news/news.json`, the same feed the news page uses. Until this branch is on `main`, the live widget still shows the snapshot baked from the branch checkout.
- Catalog figures are the `data/site/summary.json` snapshot dated 2026-12-13: 3,634 mapped sites, 3,081 with a recorded name, 119 countries, 1,183 U.S. sites, 124 in Texas, 101 AI campuses, 20,985 MW today, 53,928 MW when finished.
- RSS is a real file (`journal.xml`). It 404s on the live site until the owner publishes it.
- A 113-post local scale build wrote 136 files in about 0.25 seconds on this machine. Hub HTML stays small because only the first 12 cards are inlined; search and load-more read `journal-index.json`.
- Archive pages list every matching story as text links so crawlers can find articles without executing JavaScript.
- Article `dateModified` uses `published` unless a post sets `updated`.
- Existing tests and any CMS installer that assumed a single article page will need a later pass.

## Post inventory

Every post in `data/editorial/posts.json`, with its backdate and image folder.

| Backdate | Slug | Headline | Series | Image folder |
| --- | --- | --- | --- | --- |
| 2026-10-01 | `blog-amazon-constellation-calvert-cliffs-nuclear-ppa` | Amazon and Constellation Sign 690 MW Calvert Cliffs Nuclear PPA | `news-series` | `/static/media/blog/amazon-constellation-calvert-cliffs-nuclear-ppa` |
| 2026-10-01 | `blog-nebius-50mw-lease-aib-data-centers` | Nebius Signs 50 MW Lease With AIB Data Centers in the Southeast | `news-series` | `/static/media/blog/nebius-50mw-lease-aib-data-centers` |
| 2026-10-03 | `blog-oif-448g-1600zr-ai-optics` | OIF Advances 448G Lanes and 1.6T Coherent Optics for AI Clusters | `news-series` | `/static/media/blog/oif-448g-1600zr-ai-optics` |
| 2026-10-05 | `blog-ibm-silicon-valley-research-campus-data-center-sale` | Blackstart Digital to Acquire Former IBM Almaden Campus in San Jose | `news-series` | `/static/media/blog/ibm-silicon-valley-research-campus-data-center-sale` |
| 2026-10-06 | `blog-miso-lars-fast-track-large-load-study` | MISO Proposes 120-Day Fast-Track Study for 200+ MW Data Centers | `news-series` | `/static/media/blog/miso-lars-fast-track-large-load-study` |
| 2026-10-06 | `blog-raleigh-six-month-data-center-moratorium` | Raleigh Passes Six-Month Data Center Moratorium on 7–1 Vote | `news-series` | `/static/media/blog/raleigh-six-month-data-center-moratorium` |
| 2026-10-07 | `blog-google-constellation-pjm-nuclear-gas-deal` | Google and Constellation Strike 3.6 GW PJM Nuclear and Power Deal | `news-series` | `/static/media/blog/google-constellation-pjm-nuclear-gas-deal` |
| 2026-10-07 | `blog-south-bend-neighborhoods-first-data-center-framework` | South Bend Unveils Draft Neighborhoods-First Data Center Rules | `news-series` | `/static/media/blog/south-bend-neighborhoods-first-data-center-framework` |
| 2026-10-13 | `blog-ferc-rejects-pjm-large-load-curtailment-plan` | FERC Rejects Most of PJM's Large-Load Curtailment Plan | `news-series` | `/static/media/blog/ferc-rejects-pjm-large-load-curtailment-plan` |
| 2026-10-13 | `blog-microsoft-maia-custom-ai-silicon-deployment` | Microsoft Unveils Maia 300 in Its Biggest Bet on Custom AI Silicon | `news-series` | `/static/media/blog/microsoft-maia-custom-ai-silicon-deployment` |
| 2026-10-14 | `blog-nvidia-cisco-pluggable-optics-ai-factories` | NVIDIA, Cisco Unveil USFP Optics as 102.4T Switches Hit OCP | `news-series` | `/static/media/blog/nvidia-cisco-pluggable-optics-ai-factories` |
| 2026-10-15 | `blog-grid-equipment-factory-wave-transformers` | Seven US Grid-Equipment Factories Total $1.84 Billion in Eight Weeks | `news-series` | `/static/media/blog/grid-equipment-factory-wave-transformers` |
| 2026-10-15 | `blog-meta-mason-county-kentucky-3000-acre-campus` | Meta Named Behind $10 Billion, 3,000-Acre Kentucky Data Center Campus | `news-series` | `/static/media/blog/meta-mason-county-kentucky-3000-acre-campus` |
| 2026-10-16 | `blog-nerc-ai-data-center-reliability-standards` | NERC Stakeholders Pass AI Data Center Reliability Standards | `news-series` | `/static/media/blog/nerc-ai-data-center-reliability-standards` |
| 2026-10-20 | `blog-cbre-acquires-onnec-data-center-services` | CBRE Acquires UK Data Center Services Firm Onnec for $610 Million | `news-series` | `/static/media/blog/cbre-acquires-onnec-data-center-services` |
| 2026-10-20 | `blog-wisconsin-dnr-sierra-club-data-center-settlement` | Wisconsin DNR Settles Sierra Club Lawsuit With Statewide Review | `news-series` | `/static/media/blog/wisconsin-dnr-sierra-club-data-center-settlement` |
| 2026-10-21 | `blog-memphis-rejects-18-month-moratorium-passes-135-day-pause` | Memphis Rejects 18-Month Moratorium, Passes 135-Day Pause | `news-series` | `/static/media/blog/memphis-rejects-18-month-moratorium-passes-135-day-pause` |
| 2026-10-21 | `blog-ocp-mt-diablo-800vdc-sidecar-power-rack` | OCP Finalizes Mt. Diablo Sidecar Power Rack Spec for 1MW+ AI Racks | `news-series` | `/static/media/blog/ocp-mt-diablo-800vdc-sidecar-power-rack` |
| 2026-10-22 | `blog-equinix-epic-liquid-cooling-testing-lab` | Equinix Launches EPIC Liquid-Cooled AI Test Labs in Four Global Hubs | `news-series` | `/static/media/blog/equinix-epic-liquid-cooling-testing-lab` |
| 2026-10-23 | `blog-infineon-nvidia-gan-800vdc-power-conversion` | Infineon and NVIDIA Partner on GaN Power Conversion for 800VDC Racks | `news-series` | `/static/media/blog/infineon-nvidia-gan-800vdc-power-conversion` |
| 2026-10-24 | `blog-vineland-data-center-clean-air-act-generator-notice` | Community Group Threatens Clean Air Act Suit in Vineland, NJ | `news-series` | `/static/media/blog/vineland-data-center-clean-air-act-generator-notice` |
| 2026-10-27 | `blog-aurora-colorado-rejects-indefinite-data-center-moratorium` | Aurora Votes Down Indefinite Data Center Moratorium, Advances 750-Foot Setback | `news-series` | `/static/media/blog/aurora-colorado-rejects-indefinite-data-center-moratorium` |
| 2026-10-27 | `blog-coreweave-22-5mw-atnorth-denmark-lease` | CoreWeave Leases 22.5 MW at atNorth's Copenhagen Data Center | `news-series` | `/static/media/blog/coreweave-22-5mw-atnorth-denmark-lease` |
| 2026-10-28 | `blog-georgia-senators-urge-epa-regulate-data-center-diesel` | Georgia Lawmakers Urge EPA to Curb Data Center Diesel Emissions | `news-series` | `/static/media/blog/georgia-senators-urge-epa-regulate-data-center-diesel` |
| 2026-10-28 | `blog-oracle-nvidia-vera-rubin-general-availability` | NVIDIA Vera Rubin NVL72 and Vera CPUs Reach General Availability on OCI | `news-series` | `/static/media/blog/oracle-nvidia-vera-rubin-general-availability` |
| 2026-10-29 | `blog-aep-30-percent-capex-hike-data-center-grid` | AEP Hikes Five-Year Grid Capex Plan 30% to $100B on Data Centers | `news-series` | `/static/media/blog/aep-30-percent-capex-hike-data-center-grid` |
| 2026-10-29 | `blog-microsoft-q3-earnings-25-year-data-center-life` | Microsoft Extends Data Center Lifespan to 25 Years as Azure Hits $33.2B | `news-series` | `/static/media/blog/microsoft-q3-earnings-25-year-data-center-life` |
| 2026-10-29 | `blog-naver-10bn-brookfield-nvidia-investment` | Naver Closes $10 Billion AI Infrastructure Deal With Brookfield and Nvidia | `news-series` | `/static/media/blog/naver-10bn-brookfield-nvidia-investment` |
| 2026-10-29 | `blog-uk-draft-national-policy-statement-data-centres` | UK Publishes Draft National Policy Statement for Data Centres | `news-series` | `/static/media/blog/uk-draft-national-policy-statement-data-centres` |
| 2026-10-30 | `blog-equinix-q3-2026-record-bookings-533m` | Equinix Posts Record $533M Quarterly Bookings and Raises Guidance Again | `news-series` | `/static/media/blog/equinix-q3-2026-record-bookings-533m` |
| 2026-10-30 | `blog-firstenergy-26-gw-data-center-pipeline` | FirstEnergy's Data Center Pipeline Climbs to 26 GW in Q3 2026 | `news-series` | `/static/media/blog/firstenergy-26-gw-data-center-pipeline` |
| 2026-10-31 | `blog-caiso-large-load-interconnection-rules` | CAISO Board Approves New Large-Load Rules for California Grid | `news-series` | `/static/media/blog/caiso-large-load-interconnection-rules` |
| 2026-11-02 | `blog-digital-realty-q3-2026-revenue-backlog` | Digital Realty Q3 Revenue Hits $1.9 Billion as Backlog Reaches $2.5B | `news-series` | `/static/media/blog/digital-realty-q3-2026-revenue-backlog` |
| 2026-11-02 | `blog-national-grid-teesside-3-2-gw-substation` | National Grid Buys Teesside Land for 3.2 GW AI Data Center Substation | `news-series` | `/static/media/blog/national-grid-teesside-3-2-gw-substation` |
| 2026-11-03 | `blog-alliant-energy-wisconsin-1-gw-data-center-contracts` | Alliant Energy Expects 1 GW More Data Center Deals in Six Months | `news-series` | `/static/media/blog/alliant-energy-wisconsin-1-gw-data-center-contracts` |
| 2026-11-03 | `blog-aramco-acquires-49-percent-stake-humain` | Saudi Aramco Acquires 49% Stake in Sovereign AI Firm Humain | `news-series` | `/static/media/blog/aramco-acquires-49-percent-stake-humain` |
| 2026-11-03 | `blog-hyperscalers-131bn-debt-equity-ai-buildout` | Big Four Hyperscalers Line Up Over $131B in Debt and Equity for AI | `news-series` | `/static/media/blog/hyperscalers-131bn-debt-equity-ai-buildout` |
| 2026-11-04 | `blog-chemours-faizeon-two-phase-liquid-cooling` | Chemours Launches Faizeon Two-Phase Fluids for AI Liquid Cooling | `news-series` | `/static/media/blog/chemours-faizeon-two-phase-liquid-cooling` |
| 2026-11-04 | `blog-midterm-ballot-backlash-voters-reject-data-centers` | Midterm Ballot Backlash: Voters Reject Data Centers Across Multiple States | `news-series` | `/static/media/blog/midterm-ballot-backlash-voters-reject-data-centers` |
| 2026-11-04 | `blog-pjm-revised-data-center-backstop-procurement` | PJM Revises Data Center Backstop Procurement After FERC Pushback | `news-series` | `/static/media/blog/pjm-revised-data-center-backstop-procurement` |
| 2026-11-06 | `blog-eaton-ac-to-dc-800v-data-center-migration` | Eaton Calls AC-to-DC Shift 'Real' as ABB and Schneider Bookings Surge | `news-series` | `/static/media/blog/eaton-ac-to-dc-800v-data-center-migration` |
| 2026-11-06 | `blog-us-hyperscale-projects-regulatory-friction-post-midterms` | Over Half of US Hyperscale Pipeline Faces Post-Midterm Friction | `news-series` | `/static/media/blog/us-hyperscale-projects-regulatory-friction-post-midterms` |
| 2026-11-12 | `blog-coreweave-3-66bn-revenue-capital-markets-volatility` | CoreWeave Revenue Surges to $3.66B as CEO Confronts Debt Concerns | `news-series` | `/static/media/blog/coreweave-3-66bn-revenue-capital-markets-volatility` |
| 2026-11-13 | `blog-amd-instinct-mi400-mi455x-helios-racks` | AMD Widens Instinct MI400 Lineup With MI450X and Helios Inference Claims | `news-series` | `/static/media/blog/amd-instinct-mi400-mi455x-helios-racks` |
| 2026-11-16 | `blog-blackstone-5bn-aws-joint-venture-majority-stake` | Blackstone's Public Data Center REIT Buys $5B Majority Stake in AWS JV | `news-series` | `/static/media/blog/blackstone-5bn-aws-joint-venture-majority-stake` |
| 2026-11-17 | `blog-macquarie-200mw-sydney-data-center-campus` | Macquarie Data Centres Files for AU$2B, 200 MW Campus in Sydney | `news-series` | `/static/media/blog/macquarie-200mw-sydney-data-center-campus` |
| 2026-11-17 | `blog-nvidia-rubin-hpc-gpu-sc26` | NVIDIA Unveils Rubin HPC GPU With 50,000+ CUDA Cores for Scientific AI | `news-series` | `/static/media/blog/nvidia-rubin-hpc-gpu-sc26` |
| 2026-11-17 | `blog-prologis-sues-trenton-ohio-after-voter-data-center-ban` | Prologis Sues Trenton, Ohio After Voters Pass 25 MW Data Center Ban | `news-series` | `/static/media/blog/prologis-sues-trenton-ohio-after-voter-data-center-ban` |
| 2026-11-18 | `blog-blue-owl-reit-acquires-virginia-gcdc-building` | Blue Owl REIT Pays $779.5M for First Building on Virginia GCDC Campus | `news-series` | `/static/media/blog/blue-owl-reit-acquires-virginia-gcdc-building` |
| 2026-11-18 | `blog-google-quaise-oregon-50mw-geothermal-ppa` | Google Signs 50 MW Superhot Geothermal PPA With Quaise in Oregon | `news-series` | `/static/media/blog/google-quaise-oregon-50mw-geothermal-ppa` |
| 2026-11-18 | `blog-grid-operators-file-large-load-reforms-ferc` | US Grid Operators File Sweeping Large-Load Reforms at FERC | `news-series` | `/static/media/blog/grid-operators-file-large-load-reforms-ferc` |
| 2026-11-18 | `blog-ireland-high-court-hears-data-center-energy-policy-challenge` | Ireland High Court Hears Climate Challenge to Data Center Policy | `news-series` | `/static/media/blog/ireland-high-court-hears-data-center-energy-policy-challenge` |
| 2026-11-18 | `blog-san-antonio-purple-pipe-reclaimed-water-limit` | San Antonio's Reclaimed 'Purple Pipe' Water System Nears Its Limit | `news-series` | `/static/media/blog/san-antonio-purple-pipe-reclaimed-water-limit` |
| 2026-11-19 | `blog-coolit-ecolab-3mw-cdu-sc26` | CoolIT and Ecolab Launch 3MW CDU With Continuous Coolant Monitoring | `news-series` | `/static/media/blog/coolit-ecolab-3mw-cdu-sc26` |
| 2026-11-19 | `blog-texas-tceq-resumes-data-center-air-permitting` | Texas Resumes Data Center Air Permitting After ERCOT Review | `news-series` | `/static/media/blog/texas-tceq-resumes-data-center-air-permitting` |
| 2026-11-20 | `blog-loudoun-county-pauses-new-data-center-applications` | Loudoun County Pauses New Data Center Applications for One Year | `news-series` | `/static/media/blog/loudoun-county-pauses-new-data-center-applications` |
| 2026-11-20 | `blog-pjm-12-month-grid-connection-proposal` | PJM Files 12-Month Grid Connection and 50 MW Ride-Through Plan | `news-series` | `/static/media/blog/pjm-12-month-grid-connection-proposal` |
| 2026-11-21 | `blog-lambda-nvidia-photonics-switches-qscale` | Lambda Deploys NVIDIA Photonics CPO Switches Across 10,000+ GPUs in Quebec | `news-series` | `/static/media/blog/lambda-nvidia-photonics-switches-qscale` |
| 2026-11-23 | `blog-oracle-secures-funding-openai-buildout` | Oracle Says November Capital Raise Fully Funds OpenAI Buildout Cycle | `news-series` | `/static/media/blog/oracle-secures-funding-openai-buildout` |
| 2026-11-24 | `blog-tva-1-7b-data-center-deal-large-load-tariff` | TVA Lands $1.7B Data Center Deal Under New Large-Load Tariff | `news-series` | `/static/media/blog/tva-1-7b-data-center-deal-large-load-tariff` |
| 2026-11-24 | `blog-virginia-judge-halts-google-botetourt-data-center` | Virginia Judge Halts Google Data Center Over Open-Meeting Breach | `news-series` | `/static/media/blog/virginia-judge-halts-google-botetourt-data-center` |
| 2026-11-25 | `blog-cheyenne-light-wyoming-microsoft-google-deals` | Cheyenne Light Lands Microsoft Deals Amid 5.5 GW Wyoming Boom | `news-series` | `/static/media/blog/cheyenne-light-wyoming-microsoft-google-deals` |
| 2026-11-25 | `blog-vantage-drops-trident-campus-after-aurora-moratorium` | Vantage Drops 500 MW Trident Campus After Aurora Moratorium | `news-series` | `/static/media/blog/vantage-drops-trident-campus-after-aurora-moratorium` |
| 2026-11-26 | `blog-vertiv-expands-800vdc-power-systems-ai` | Vertiv Expands 800 VDC Power Portfolio Across Rack, Pod, and Hall Levels | `news-series` | `/static/media/blog/vertiv-expands-800vdc-power-systems-ai` |
| 2026-11-30 | `blog-core-scientific-1bn-credit-agreement` | Core Scientific Closes $1.125B Bridge Credit Deal as It Exits Bitcoin | `news-series` | `/static/media/blog/core-scientific-1bn-credit-agreement` |
| 2026-11-30 | `blog-spp-22-8b-transmission-plan-colorado-expansion` | SPP Approves $22.8B Transmission Plan as Peak Load Eyes 90% Jump | `news-series` | `/static/media/blog/spp-22-8b-transmission-plan-colorado-expansion` |
| 2026-12-02 | `blog-aws-trainium3sr-graviton5-nitro-v7-reinvent` | AWS Unveils Trainium3SR, Graviton5, and Nitro v7 Custom Silicon | `news-series` | `/static/media/blog/aws-trainium3sr-graviton5-nitro-v7-reinvent` |
| 2026-12-03 | `blog-aws-launches-nvidia-vera-rubin-ultraservers` | AWS Launches NVIDIA Vera Rubin UltraServers and Details 50,000-Rack Weekly Pace | `news-series` | `/static/media/blog/aws-launches-nvidia-vera-rubin-ultraservers` |
| 2026-12-05 | `blog-aws-12-month-modular-data-center-build` | AWS Cuts Data Center Build Timeline From 30 Months to 12 Months | `news-series` | `/static/media/blog/aws-12-month-modular-data-center-build` |
| 2026-12-05 | `blog-baseten-3bn-series-g-ai-infrastructure` | AI Inference Platform Baseten Raises $3B Series G at $30B Valuation | `news-series` | `/static/media/blog/baseten-3bn-series-g-ai-infrastructure` |
| 2026-12-05 | `blog-texas-puc-el-paso-electric-500m-meta-gas-plant` | Texas PUC Approves El Paso Electric's $500M Gas Plant for Meta | `news-series` | `/static/media/blog/texas-puc-el-paso-electric-500m-meta-gas-plant` |
| 2026-12-10 | `blog-nscale-anyscale-talks-end-monarch-campus-paused` | Nscale Pauses West Virginia Monarch Campus as Anyscale Deal Ends | `news-series` | `/static/media/blog/nscale-anyscale-talks-end-monarch-campus-paused` |
| 2026-12-11 | `blog-ercot-texas-data-center-queue-audit` | ERCOT Audit Finds Most Planned Texas Data Centers Lack Customers | `news-series` | `/static/media/blog/ercot-texas-data-center-queue-audit` |
| 2026-12-11 | `blog-global-colocation-revenues-surpass-20bn-q3-2026` | Global Colocation Revenues Surpass $20B in Q3 2026 as Wholesale Surges | `news-series` | `/static/media/blog/global-colocation-revenues-surpass-20bn-q3-2026` |
| 2026-12-13 | `devjournal-01-global-catalogue-and-context` | From Zero to 3,634 Facilities: Building the ODC Matrix Global Catalogue | `development-journal` | `/static/media/blog/devjournal-01-global-catalogue-and-context` |
| 2026-12-14 | `blog-semianalysis-us-data-center-labor-modular` | SemiAnalysis: US Has Enough Data Center Workers, Just Not in the Right Places | `news-series` | `/static/media/blog/semianalysis-us-data-center-labor-modular` |
| 2026-12-14 | `devjournal-02-calculators-simulators-and-global-scale` | Inside the Facility: Calculators, Airflow Physics, 3D Campuses, and 14 Languages | `development-journal` | `/static/media/blog/devjournal-02-calculators-simulators-and-global-scale` |
| 2026-12-15 | `blog-digital-realty-1-4bn-north-america-apg-fund` | Digital Realty Closes $1.4B North America Fund With $600M APG Anchor | `news-series` | `/static/media/blog/digital-realty-1-4bn-north-america-apg-fund` |
| 2026-12-15 | `blog-oracle-completes-openai-abilene-stargate-campus` | Oracle Finishes OpenAI's Abilene Stargate Campus Ahead of Schedule | `news-series` | `/static/media/blog/oracle-completes-openai-abilene-stargate-campus` |
| 2026-12-17 | `blog-louisiana-psc-entergy-5-2-gw-meta-gas-plants` | Louisiana PSC Approves $16B Entergy Gas Build for Meta Campus | `news-series` | `/static/media/blog/louisiana-psc-entergy-5-2-gw-meta-gas-plants` |
| 2026-12-18 | `blog-amazon-cdm-smith-mississippi-reclaimed-water` | Amazon Taps CDM Smith for 100% Reclaimed-Water Cooling in Mississippi | `news-series` | `/static/media/blog/amazon-cdm-smith-mississippi-reclaimed-water` |
| 2026-12-18 | `blog-meta-claims-2026-data-center-buildout-target-met` | Meta Pushes Back on Delay Reports, Says 2026 Capacity Goal Is Met | `news-series` | `/static/media/blog/meta-claims-2026-data-center-buildout-target-met` |
| 2026-12-19 | `blog-colorado-puc-approves-xcel-data-center-tariff` | Colorado PUC Approves Xcel Large-Load Tariff for Data Centers | `news-series` | `/static/media/blog/colorado-puc-approves-xcel-data-center-tariff` |
| 2026-12-21 | `blog-ferc-approves-gas-pipeline-oracle-project-jupiter` | FERC Approves Gas Pipeline for Oracle's 2.5 GW Project Jupiter | `news-series` | `/static/media/blog/ferc-approves-gas-pipeline-oracle-project-jupiter` |
| 2026-12-22 | `blog-texas-approves-amazon-vistra-nuclear-colocation` | Texas Approves Amazon–Vistra 1.2 GW Comanche Peak Nuclear Deal | `news-series` | `/static/media/blog/texas-approves-amazon-vistra-nuclear-colocation` |
| 2026-12-23 | `blog-coreweave-140mw-ellisville-mississippi-campus` | CoreWeave Plans $6.1 Billion, 140 MW AI Campus in Ellisville, Mississippi | `news-series` | `/static/media/blog/coreweave-140mw-ellisville-mississippi-campus` |
| 2026-12-23 | `blog-johns-hopkins-us-grid-equipment-shortfall-2030` | Johns Hopkins Warns of Up to 30% US Grid-Equipment Shortfall by 2030 | `news-series` | `/static/media/blog/johns-hopkins-us-grid-equipment-shortfall-2030` |
| 2026-12-23 | `blog-sovereign-green-1-2gw-western-australia-campus` | Sovereign Green Compute Plans 1.2 GW Renewable Campus in Western Australia | `news-series` | `/static/media/blog/sovereign-green-1-2gw-western-australia-campus` |
| 2026-12-23 | `blog-uk-post-2030-grid-connection-pause-warning` | UK Weighs Pausing Post-2030 Grid Offers as Queue Hits 75.8 GW | `news-series` | `/static/media/blog/uk-post-2030-grid-connection-pause-warning` |
| 2026-12-24 | `blog-europe-eesc-data-center-waste-heat-recovery` | EESC and EHPA Push Europe to Recover Data Center Waste Heat at Scale | `news-series` | `/static/media/blog/europe-eesc-data-center-waste-heat-recovery` |
| 2026-12-25 | `blog-new-york-hochul-signs-data-center-moratorium-law` | Hochul Signs New York 36 MW Data Center Moratorium Law | `news-series` | `/static/media/blog/new-york-hochul-signs-data-center-moratorium-law` |
| 2026-12-28 | `blog-singapore-data-center-licensing-energy-commitments` | Singapore Moves to Enforce Data Center Energy Pledges via Licences | `news-series` | `/static/media/blog/singapore-data-center-licensing-energy-commitments` |
| 2026-12-29 | `blog-ls-electric-500m-bloom-switchgear-orders` | LS ELECTRIC Surpasses $500M in Switchgear Orders for Bloom Data Centers | `news-series` | `/static/media/blog/ls-electric-500m-bloom-switchgear-orders` |
| 2026-12-29 | `blog-njdep-vineland-data-center-generator-settlement` | NJDEP Finalizes $1.94M Vineland Data Center Generator Settlement | `news-series` | `/static/media/blog/njdep-vineland-data-center-generator-settlement` |
| 2026-12-29 | `devjournal-03-odc-matrix-rebrand-and-midnight` | Becoming ODC Matrix: The Midnight Design System and 3D Campus Studio | `development-journal` | `/static/media/blog/devjournal-03-odc-matrix-rebrand-and-midnight` |
| 2026-12-30 | `blog-germany-54-transmission-grid-connections-23-4-gw` | Germany Offers 54 Grid Connections Totaling 23.4 GW in First Round | `news-series` | `/static/media/blog/germany-54-transmission-grid-connections-23-4-gw` |
| 2026-12-30 | `blog-virginia-residents-file-rico-suit-against-vantage-turbines` | Virginia Residents File Federal RICO Suit Over Vantage Turbines | `news-series` | `/static/media/blog/virginia-residents-file-rico-suit-against-vantage-turbines` |
| 2026-12-30 | `devjournal-04-waves-3-to-9-intelligence-and-forum` | Waves 3 Through 9: Engineering Intelligence, Live Grid Pulse, and the Evidence Forum | `development-journal` | `/static/media/blog/devjournal-04-waves-3-to-9-intelligence-and-forum` |
| 2026-12-30 | `devjournal-05-conduit-convoy-circuit-and-rack-studio` | Conduit, CONVOY, Circuit, and Rack Studio: From Factory Floor to 48U Rack | `development-journal` | `/static/media/blog/devjournal-05-conduit-convoy-circuit-and-rack-studio` |
| 2026-12-30 | `devjournal-06-total-demolition-genesis-game-001-to-015` | Total Demolition: Building a 3D Destructible Data-Center Town in Three.js | `development-journal` | `/static/media/blog/devjournal-06-total-demolition-genesis-game-001-to-015` |
| 2026-12-31 | `blog-bring-your-own-power-deals` | Bring Your Own Power | `news-series` | `/static/media/blog/bring-your-own-power-deals` |
| 2026-12-31 | `blog-broadcom-marvell-optical-chip-1-6t-shortage` | 1.6T Optical Shortage Pushes Broadcom and Marvell DSP Waits Up to Two Years | `news-series` | `/static/media/blog/broadcom-marvell-optical-chip-1-6t-shortage` |
| 2026-12-31 | `blog-cooling-industry-consolidation` | Cooling Becomes a Deal Business | `news-series` | `/static/media/blog/cooling-industry-consolidation` |
| 2026-12-31 | `blog-germany-revises-data-center-energy-efficiency-act` | Germany Eases Data Center PUE and Renewable Rules Under Amended EnEfG | `news-series` | `/static/media/blog/germany-revises-data-center-energy-efficiency-act` |
| 2026-12-31 | `blog-local-rules-moratoriums-water-cooling` | Local Rules Tighten | `news-series` | `/static/media/blog/local-rules-moratoriums-water-cooling` |
| 2026-12-31 | `blog-morgan-county-indiana-wins-google-data-center-lawsuit` | Indiana Judge Sides With Morgan County in Google Data Center Suit | `news-series` | `/static/media/blog/morgan-county-indiana-wins-google-data-center-lawsuit` |
| 2026-12-31 | `blog-ohio-dewine-signs-data-center-reform-tax-law` | Ohio Governor Signs HB 176, Halving Data Center Tax Breaks | `news-series` | `/static/media/blog/ohio-dewine-signs-data-center-reform-tax-law` |
| 2026-12-31 | `blog-pjm-16-gw-capacity-shortfall` | PJM's 16.3 GW Capacity Shortfall | `news-series` | `/static/media/blog/pjm-16-gw-capacity-shortfall` |
| 2026-12-31 | `blog-texas-ai-data-center-powered-land-180-mw` | Beyond the Megawatt | `issue-01` | `/static/media/blog/texas-ai-data-center-powered-land-180-mw` |
| 2026-12-31 | `blog-virginia-senator-proposes-strict-data-center-regulation-package` | Virginia GOP Senator Proposes Strict Data Center Bill Package | `news-series` | `/static/media/blog/virginia-senator-proposes-strict-data-center-regulation-package` |
| 2026-12-31 | `blog-wisconsin-residents-sue-over-secret-data-center-ndas` | Wisconsin Residents Sue Over 16 Secret Data Center NDAs | `news-series` | `/static/media/blog/wisconsin-residents-sue-over-secret-data-center-ndas` |
| 2026-12-31 | `devjournal-07-journal-chip-gallery-and-resource-hubs` | Expanding the Knowledge Graph: ODC Matrix Journal, Chip Gallery, and Six Resource Hubs | `development-journal` | `/static/media/blog/devjournal-07-journal-chip-gallery-and-resource-hubs` |
| 2026-12-31 | `devjournal-08-total-demolition-rpg-and-open-world` | Total Demolition Goes Full-Scale: RPG Progression, Full Soundscape, and the 4x Map (GAME-016 to GAME-021) | `development-journal` | `/static/media/blog/devjournal-08-total-demolition-rpg-and-open-world` |
| 2026-12-31 | `devjournal-09-whats-next-game-022-and-2027-roadmap` | What’s Next for ODC Matrix: Controller Support, Campaign Chapters, Visual Upgrades, and the 2027 Roadmap | `development-journal` | `/static/media/blog/devjournal-09-whats-next-game-022-and-2027-roadmap` |
