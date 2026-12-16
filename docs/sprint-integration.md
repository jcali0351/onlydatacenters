# ODC sprint integration

Six draft workstreams are merged here. Nothing in this branch was published. `i18n/*.txt` was not edited. The dictionaries look up the English text, with a number replaced by `#`. Where a key exists, either the key or the English sentence can be added.

## Publish order

Do not run these from this sprint. When the work is ready to go live, in this order:

1. `python tools/build_pages.py`
2. `python tools/build_sitemaps.py`
3. The CMS installers, in a browser signed in to the CMS. `tools/cms-build.js` appends the `HOME` block and refreshes the homepage HTML. The other `tools/cms-*.js` installers refresh their own blocks and rewrite the shared header. `tools/cms-compare.js` is the one that replaces the compare-page lead. `tools/cms-sitemaps.js` uploads the sitemap set, including `robots.txt`.

None of these were run for this integration.

## New English strings

### Homepage (`sprint/odc-1-homepage`)

`t(key, english)` in `cms/home.js` returns the English. Singular forms are used when the count is 1. "Explore the map" is the existing button label.

| Key | English |
| --- | --- |
| `home.hero.lead` | A public catalogue of {total} data center sites in {countries} countries, and {ai} AI campuses tracked from public sources. |
| `home.paths.label` | Audience paths |
| `home.paths.kicker` | Or choose a path |
| `home.paths.lead` | Each path opens the pages for a narrower question. The catalogue is mapped, not verified. |
| `home.path.ai.aud` | AI campuses |
| `home.path.ai.title` | See the campuses |
| `home.path.ai.text` | The AI campuses Epoch AI tracks, with estimated power today and when they are finished. |
| `home.path.ai.one` | AI campus |
| `home.path.ai.many` | AI campuses |
| `home.path.ai.today` | estimated today |
| `home.path.ai.planned` | estimated when finished |
| `home.path.ai.link.campuses` | AI campuses |
| `home.path.ai.link.pipeline` | Pipeline |
| `home.path.ai.link.map` | On the map |
| `home.path.buy.aud` | Site selection |
| `home.path.buy.title` | Find and compare sites |
| `home.path.buy.text` | Search the catalogue by name, company or place, and compare records side by side. Only figures a public source reports are shown. |
| `home.path.buy.one` | site in the catalogue |
| `home.path.buy.many` | sites in the catalogue |
| `home.path.buy.link.map` | Map |
| `home.path.buy.link.dir` | Directory |
| `home.path.buy.link.compare` | Compare |
| `home.path.buy.link.companies` | Companies |
| `home.path.research.aud` | Research and reporting |
| `home.path.research.title` | Check the sources |
| `home.path.research.text` | How the catalogue is built, which companies run the mapped sites, and which AI campuses are under construction or expanding. |
| `home.path.research.of` | of |
| `home.path.research.named.one` | site has a name on the map |
| `home.path.research.named.many` | sites have a name on the map |
| `home.path.research.link.method` | Methodology |
| `home.path.research.link.dir` | Directory |
| `home.path.research.link.companies` | Companies |
| `home.path.research.link.pipeline` | Pipeline |
| `home.path.near.aud` | Near you |
| `home.path.near.title` | What's mapped nearby |
| `home.path.near.text` | For a U.S. ZIP code or city, see what is mapped nearby. Anywhere else, use the map or browse by country, state and county. |
| `home.path.near.one` | site mapped in the United States |
| `home.path.near.many` | sites mapped in the United States |
| `home.path.near.link.near` | What's near me |
| `home.path.near.link.places` | Places |
| `home.path.near.link.map` | Map |
| `home.fig.unavailable` | Catalogue figures could not be loaded right now. |
| `home.stats.power_today` | estimated power at AI campuses today |
| `home.stats.power_planned` | estimated power when the AI campuses are finished |
| `home.seo.description` | {total} data center sites in {countries} countries and {ai} AI campuses tracked from public sources, on one map. |

The hero and the meta description also use the singular words site, country, and campus when that count is 1.

### Directory and map search (`sprint/odc-2-directory-search`)

No keys. Existing labels kept so current dictionaries still match: Search, Name, company or place, Country, All countries, Company, All companies, Status, Any status, AI campuses only, and the status values that are actually in the catalogue.

New:

- State or region
- All states
- All regions
- Company unknown (#)
- Remove this filter
- Clear all
- Clear filters
- Active filters
- No sites match these filters.
- Nothing in the catalogue has that name, company or place.
- # of # shown
- 0 sites
- 0 matching sites
- 1 site
- 1 matching site
- # sites
- # matching sites
- Showing # of # sites
- Showing # of # matching sites
- Unknown
- Sort by name
- Sort by company. Sites with no company stay at the bottom.
- Sort by place
- Sort by power, then floor area. Sites with neither stay at the bottom.
- Sort by status
- Largest known power first, then floor area
- Smallest known power first, then floor area
- Name, A to Z
- Name, Z to A
- Company, A to Z
- Company, Z to A
- Place, A to Z
- Place, Z to A
- Status, A to Z
- Status, Z to A

Explore and Command Center search, added on the same branch:

- Search these places
- Name or place
- Clear
- # frontier AI campuses on the map
- # places on the map
- , plus the main corridors between them
- # of # frontier AI campuses match
- # of # places match
- , plus a corridor that matches
- , plus corridors that match
- No frontier AI campus matches this search.
- No place matches this search.
- and # more
- Search sites
- No site matches this search.
- Company unknown
- Open the full list in the directory
- site
- sites

### Facility record trust (`sprint/odc-3-trust`)

No keys. Kind and source labels:

- Reported — Copied from the source
- Estimated — The source published this as an estimate, not a measurement
- Derived — Calculated on this page from source figures
- Modelled — A model of the surrounding area, not a measurement at this site
- Unknown — Not in the sources this record uses
- OpenStreetMap
- Epoch AI estimate
- Epoch AI
- Location data
- OpenStreetMap or Epoch AI

The specifications legend:

- Reported copied from the source. Estimated the source calls it an estimate. Derived calculated here. Modelled a model of the area. Unknown not in these sources. IT power, facility power and the utility connection are different things and are kept apart.

Record labels and correction copy:

- Where this record comes from
- Specifications
- Suggest a correction
- Suggest a correction for {name}
- Suggest a fix for {name}
- Something wrong or missing on {name}? Send a note about this record. The form opens with the name and id filled in. A source for the right figure helps.
- Something wrong or missing on {name}? The form opens with this record's name and id filled in. A source for the right figure helps.
- Record id
- What should change:
- Facility power today
- Facility power when finished
- facility power today, estimated
- planned, estimated
- power not in these sources
- sq ft, derived from the mapped outline
- footprint not mapped
- building mapped
- buildings mapped
- H100-equivalents today, estimated
- buildings not mapped
- to a {kv} kV substation, derived
- no substation mapped nearby
- power plants within 50 km
- power plants not mapped
- Catalogue built
- First mapped in OpenStreetMap
- Last edited in OpenStreetMap
- Newest Epoch AI note
- Electricity mix year
- County figures
- Location
- Nearby infrastructure
- fibre routes
- no open map of fibre in these sources
- none mapped nearby
- none mapped within 50 km
- Right now at the site
- Download report (PDF)

Citation (`cms/cite.js`):

- Catalogue data as of {date}
- Accessed {day}. Record id {id}
- The retrieval date is the day this citation is copied.
- The catalogue date is when the data files were built ({date}).
- Please also credit the underlying sources listed above (OpenStreetMap contributors, Epoch AI).

Energy estimate (`cms/facility.js`):

- Estimate the energy bill
- Starts from Epoch AI's estimate of this site's IT power. Change any number. Every result below is an estimate, not a measurement.
- Starts from Epoch AI's estimate of facility power, which includes cooling, not the servers alone. Change any number. Every result below is an estimate, not a measurement.
- This site's power is not in these sources, so these start from an example. Put in your own figures. Every result below is an estimate, not a measurement.

Epoch's own words confident, likely, and speculative are shown only on names where Epoch recorded them. There is no verification score.

Each specification, the freshness list, and the "why here" paragraphs also carry new English sentences in `cms/dc.js` `record()` and in `site_page()` in `tools/build_pages.py`. Those sentences name the source, say whether the figure is reported, estimated, derived, or modelled, and give the date the data carries. Missing fields say Unknown.

### Mobile and accessibility (`sprint/odc-4-mobile-a11y`)

No keys.

- Open menu
- Close menu
- Languages
- Scroll sideways for more columns
- Scrollable table
- Zoom in
- Zoom out
- Close

`More in {section}` and `Language: {name}` are already in the dictionaries.

### SEO (`sprint/odc-5-seo`)

No keys. The dictionaries look up the English, with a number replaced by `#`.

- Operators with a page here
- All companies
- Projects and news
- AI campus pipeline
- Proposed projects
- News
- Countries
- U.S. states
- U.S. counties
- Where (heading kept; the chips under it are now links)
- Every site (#)
- AI campuses
- Places
- Data center companies

### Shortlist (`sprint/odc-6-shortlist`)

CSV headers are data labels, not UI strings: `id`, `name`, `operator`, `location`, `status`, `status_basis`, `power_mw`, `power_mw_basis`, `power_mw_planned`, `power_mw_planned_basis`, `sources`, `record_url`, `correction_url`. Missing text in the CSV is `unknown`.

| Key | English |
| --- | --- |
| `shortlist.full` | The shortlist holds 4 facilities. Remove one to add another. |
| `shortlist.bar.label` | Shortlist |
| `shortlist.bar` | Shortlist |
| `shortlist.remove` | Remove |
| `shortlist.clear` | Clear |
| `shortlist.bar.yours` | Your shortlist |
| `shortlist.bar.compare` | Compare |
| `shortlist.bar.review` | Review |
| `shortlist.in` | In your shortlist |
| `shortlist.add` | Add to shortlist |
| `shortlist.unknown` | unknown |
| `shortlist.lead` | Add up to four facilities to a shortlist kept in this browser, then line them up here. The table shows the operator, the location, power where a figure is reported, the status and the sources. Anything this catalogue does not report is marked unknown. |
| `shortlist.empty` | Nothing is on the shortlist yet. |
| `shortlist.empty.how` | Open a facility from the |
| `shortlist.empty.dir` | directory |
| `shortlist.empty.the` | the |
| `shortlist.empty.map` | map |
| `shortlist.empty.or` | or the |
| `shortlist.empty.ai` | AI campuses |
| `shortlist.empty.press` | and press Add to shortlist. |
| `shortlist.loading` | Lining them up… |
| `shortlist.err` | The comparison could not be loaded right now. Please try again in a minute. |
| `shortlist.status.epoch` | Reported by Epoch AI. Not independently verified. |
| `shortlist.status.osm` | As mapped in OpenStreetMap. Not independently verified. |
| `shortlist.power.estimate` | Epoch AI estimate |
| `shortlist.power.unstated` | Reported, source not stated in this record |
| `shortlist.approx` | approximate |
| `shortlist.shared` | This is a shared comparison. It is not your shortlist until you save it. |
| `shortlist.save` | Save to my shortlist |
| `shortlist.saved` | These facilities are already on your shortlist. |
| `shortlist.needtwo` | Add another facility to compare them side by side. |
| `shortlist.trimmed` | A comparison shows the first four facilities in the link. |
| `shortlist.link` | Comparison link |
| `shortlist.copy` | Copy link |
| `shortlist.csv` | Export CSV |
| `shortlist.contact` | Contact |
| `shortlist.caption` | Comparison of shortlisted facilities |
| `shortlist.field.fact` | Fact |
| `shortlist.missing` | Not in the catalogue |
| `shortlist.field.operator` | Operator |
| `shortlist.field.location` | Location |
| `shortlist.field.status` | Status |
| `shortlist.field.power` | Power today |
| `shortlist.field.power.planned` | Power when finished |
| `shortlist.field.sources` | Sources |
| `shortlist.field.record` | Record |
| `shortlist.field.correction` | Correction |
| `shortlist.open` | Open record |
| `shortlist.correct` | Suggest a correction |
| `shortlist.copied` | Copied |
| `shortlist.note` | Operator, location and status are as mapped in OpenStreetMap, or as reported by Epoch AI for the campuses it tracks. Status is not independently verified by Only Data Centers. Power is shown only where the catalogue has a figure. Figures from Epoch AI are estimates. Unknown means this catalogue does not report the figure. Price, availability and capacity this catalogue does not contain are not shown. |

The remove name reuses `shortlist.remove` ("Remove") plus the facility name.

## Remaining gaps

- The header CTA still says "Find a data center" and goes to the directory. It is installer-owned chrome. Every `cms-*.js` installer rewrites that header, and it was left unchanged.
- `cms/home.js` and `cms/home.css` are not on the live template until `tools/cms-build.js` is run. The code that appends them as the `HOME` block is in that file. It was not run. The path links are in the index HTML the installer would write, so they show before the script is attached.
- No installer was run, and nothing was deployed. The live site is unchanged.
- `i18n/*.txt` was not edited. Every string above is still English only.
- Generated HTML under `data/pages/` is gitignored and was not rebuilt, because a full build downloads the live shell. The six renamed company files do not exist on the server until that build is uploaded. `data/site/pages.json` and the XML sitemaps in the repo match the generator.
- `data/news/news.json` was not rewritten. `tools/news.py` adds a `links` array on the next run. Headlines already link from the existing tags plus `pages.json`.
- Operators with a single site have no company page, so a market does not link their name. Their facilities stay in the site index.
- Proposed projects are anchors on `projects.html`, not separate sitemap URLs.
- News does not tag a story's country reliably (the country field is the publisher), so non-U.S. market pages do not link to the news feed.
- `placePage` keeps a title and meta description that the server already rendered, including the two Georgia pages. It still replaces the inside of `.dc-place`. Cross-links sit outside that element. A page with an empty title or description still gets the older non-unique text.
- On a place page the map is built with no filters, so extra directory filters do not move that map.
- A query under four letters matches the start of a token ("ash" matches Ashburn, "att" matches AT&T) and does not match the middle of a word. A state name matches as a phrase, so "virginia" does not match West Virginia unless the query also says "west".
- The company menu lists every operator in the catalogue.
- Compare is not in the main menu. The shortlist bar links to `compare.html`. The installer still rewrites the whole menu and was not run.
- The live compare-page lead still mentions cost and the grid until `tools/cms-compare.js` is run. Once `cms/compare.js` is installed, it replaces that lead itself.
- The shortlist holds four facilities. A fifth add returns false and the bar says the list is full.
- Power is only in the catalogue for Epoch AI campuses. Other facilities show unknown. A reported zero stays zero and is labeled an estimate. `points.json` power is not used, because that column stores planned-or-current and uses 0 for missing.
- The globe section still links to the map and the AI campuses further down the homepage.
- `summary.json` `operators` is the top 200, so the homepage shows no operator count. The pages do not list vacant capacity, prices, or a verification status.
- The same-operator list on a facility record, news items, and project cards do not get an Add to shortlist button. The facility record head already gets one from `dc:record`.
