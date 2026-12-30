"""Descriptive AI & data center content upgrades for index.html and the 12 data/tracker pages."""
import json
import re


def render_guide(kicker, heading, lead, cards, specs, links):
    card_html = "".join(
        '<article class="dc-pg-card"><h3>' + title + "</h3>"
        + "".join("<p>" + p + "</p>" for p in paras)
        + "</article>"
        for title, paras in cards
    )
    spec_html = (
        '<div class="mx-spec-row">'
        + "".join(f'<span class="mx-spec-pill"><b>{k}</b> {v}</span>' for k, v in specs)
        + "</div>"
        if specs else ""
    )
    link_html = (
        '<div class="dc-pg-links">'
        + "".join(f'<a href="{href}">{label} →</a>' for label, href in links)
        + "</div>"
    )
    plain_h = re.sub(r"<[^>]+>", "", heading)
    return (
        f'<section class="dc-page-guide" aria-label="{plain_h}">'
        f'<p class="mx-kicker">{kicker}</p>'
        f"<h2>{heading}</h2>"
        f'<p class="mx-guide-lead">{lead}</p>'
        f'<div class="dc-pg-grid">{card_html}</div>'
        f"{spec_html}{link_html}</section>"
    )


def upgrade_index(page, archive):
    totals = json.loads(archive.read("dc/summary.json"))
    sites = f'{totals["total"]:,}'
    countries = f'{len(totals["countries"]):,}'
    campuses = f'{totals["ai"]:,}'
    running = f'{totals["ai_power_mw"] / 1000:,.1f}'.removesuffix(".0")
    planned = f'{totals["ai_power_mw_planned"] / 1000:,.1f}'.removesuffix(".0")

    # 1. Live 3D globe deck
    globe_pat = re.compile(
        r'(<div class="dc-globe-head"><p class="dc-kicker">Live 3D globe</p><h2>Every data center on Earth</h2>)<p>[\s\S]*?</p>(<p class="dc-globe-links">[\s\S]*?</p></div>)',
    )
    globe_copy = (
        f"<p>Explore <strong>{sites} mapped data center facilities across {countries} countries</strong> on one interactive 3D globe—spanning "
        f"downtown carrier-hotel interconnection hubs, multi-tenant colocation data centers, hyperscale cloud availability zones, and "
        f"<strong>{campuses} frontier AI data center megacampuses</strong> ({running} GW energized today, {planned} GW planned) rendered in "
        "electric blue and scaled by electrical capacity. Spin the globe to trace coastal submarine-cable gateways and emerging gigawatt AI "
        "power corridors, zoom into high-density clusters, and click any facility pin to inspect its substation, power-plant, grid-carbon, and watershed profile.</p>"
    )
    page, n = globe_pat.subn(r"\1" + globe_copy + r"\2", page, count=1)
    if n != 1:
        raise ValueError("index.html globe deck changed; check upgrade_index()")

    # 2. Inside ODC Matrix 4 cards (runs after cards() in apply_theme.py)
    card_texts = {
        "areas.0.text": (
            f"<p>Inspect the <strong>{campuses} largest AI data center campuses on Earth</strong>—tracking {running} GW of active IT and cooling load "
            f"expanding toward {planned} GW of planned utility capacity, millions of NVIDIA H100-equivalent AI accelerators, direct-to-chip liquid cooling "
            "halls, dedicated 345–500 kV substations, multi-billion-dollar shell-and-GPU capital costs, and dated Sentinel-2 construction histories.</p>"
        ),
        "areas.1.text": (
            f"<p>Search, filter, and sort all <strong>{sites} colocation, hyperscale cloud, carrier-hotel, enterprise, and AI training data centers</strong> "
            "worldwide by operator, megawatt capacity, build status, or location. Every facility profile pairs OpenStreetMap building footprints with "
            "nearby high-voltage substations, power plants within 50 km, grid carbon intensity, and WRI Aqueduct water-stress scores.</p>"
        ),
        "areas.2.text": (
            f"<p>Drill down into data center markets across <strong>{countries} countries, all 50 U.S. states, and hundreds of counties</strong>—from "
            "low-latency fiber hubs like Northern Virginia, Frankfurt, London, Singapore, and Tokyo to rural gigawatt AI training corridors, complete "
            "with local operator share, industrial electricity rates, generation mixes, and active county rezoning proposals.</p>"
        ),
        "areas.3.text": (
            "<p>Understand the physical engineering behind artificial intelligence and cloud infrastructure: how frontier AI models are trained and served, "
            "how GPU and TPU accelerators drive 100+ kW liquid-cooled server racks, how PUE, WUE, and high-voltage grid interconnections work, plus "
            "interactive power calculators and every notable AI model since 1950.</p>"
        ),
    }
    for key, html_p in card_texts.items():
        pat = re.compile(r'(<div class="tw-col-text" data-edit="' + re.escape(key) + r'"[^>]*>)<p>[\s\S]*?</p>(</div>)')
        page, n = pat.subn(lambda m, h=html_p: m.group(1) + h + m.group(2), page, count=1)
        if n != 1:
            raise ValueError(f"index.html card {key} changed; check upgrade_index()")

    # 3. The latest live news & siting band
    latest_pat = re.compile(
        r'(<section class="band html-block"><div class="wrap">)<h2>The latest</h2><p>Approvals, votes, pauses, power deals and new projects, from today(?:&#39;|\')s headlines\. <a href="pipeline\.html">See what is being built →</a></p>',
    )
    latest_head = (
        r'\1<p class="mx-kicker">Daily AI infrastructure &amp; siting intelligence</p>'
        "<h2>The latest data center approvals, power deals &amp; grid headlines</h2>"
        "<p>Follow daily reporting across the global data center buildout: county planning-commission hearings, hyperscale AI campus approvals, "
        "local zoning moratoriums, multi-gigawatt nuclear, natural-gas, and renewable power purchase agreements (PPAs), transmission queue reforms, "
        'and municipal cooling-water permits. <a href="pipeline.html">Track energized &amp; planned GW in the Build Pipeline →</a> · '
        '<a href="projects.html">Browse proposed U.S. county projects →</a></p>'
    )
    page, n = latest_pat.subn(latest_head, page, count=1)
    if n != 1:
        raise ValueError("index.html 'The latest' band changed; check upgrade_index()")
    return page


TRACKER_UPGRADES = {
    "map.html": {
        "lead_old": r"(<h1[^>]*>The data center map</h1>)<p>[\s\S]*?</p>(<div class=\"dc-map\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Explore every mapped colocation facility, hyperscale cloud region, carrier-hotel internet exchange, '
            "enterprise server hall, and frontier AI data center megacampus on one interactive global infrastructure map. Filter across "
            "<strong>3,634 data center sites in 119 countries</strong> by operator, country, or construction status, isolate power-scaled "
            "AI training clusters, and overlay nearby high-voltage transmission substations, utility-scale power plants, and river-basin "
            r"water-stress layers to see why digital compute concentrates along specific electrical and fiber corridors.</p>\2"
        ),
        "guide": (
            "Spatial infrastructure guide",
            "Reading the global data center map and grid overlays",
            "Modern data center siting is governed by physical geography: long-haul fiber-optic trunk intersections, available 115–500 kV transmission capacity, industrial electricity tariffs, ambient wet-bulb temperatures, and watershed resilience. Use the map layers together to distinguish low-latency metro cloud hubs from gigawatt-scale AI training campuses.",
            [
                ("Power-scaled AI megacampuses vs. metro pins", [
                    "Standard OpenStreetMap colocation, telecom, and enterprise data centers appear as uniform markers so dense metropolitan clusters like Ashburn, Silicon Valley, London, Frankfurt, Dublin, and Tokyo remain legible at regional zoom.",
                    "Frontier AI data center campuses tracked by Epoch AI render as glowing electric-blue circles scaled by planned megawatt and gigawatt capacity—immediately surfacing 250 MW to 2.8 GW GPU training complexes built for synchronized generative AI workloads.",
                ]),
                ("High-voltage substations & generation corridors", [
                    "Activating the power-grid overlays displays mapped transmission substations (60 kV through 500+ kV) and utility power plants of 1 MW or larger within 50 kilometers of catalogued data centers—the physical infrastructure corridors feeding high-density server halls.",
                    "Proximity illustrates regional generation mix—nuclear, combined-cycle natural gas, hydro, wind, and solar—though straight-line distance on the map does not imply a direct behind-the-meter interconnection or dedicated power purchase agreement.",
                ]),
                ("Watershed stress & open-data coverage", [
                    "The water layer applies World Resources Institute (WRI) Aqueduct 4.0 river-basin scores—from low to extremely high baseline water stress—highlighting arid and constrained watersheds where evaporative cooling towers face tightening municipal scrutiny.",
                    "Because baseline facility pins draw from volunteer-mapped OpenStreetMap geometry while frontier AI clusters come from Epoch AI satellite and permit verification, sparse regions can reflect lighter public mapping rather than zero enterprise IT rooms.",
                ]),
            ],
            [("3,634", "mapped data center sites"), ("101", "power-scaled AI campuses"), ("60–500+ kV", "substation corridor layer"), ("WRI 4.0", "river-basin water stress")],
            [("What's near me", "near.html"), ("AI campuses from space", "satellite.html"), ("What runs here?", "what-runs-here.html"), ("Compare sites", "compare.html"), ("Open data & GeoJSON", "data.html")],
        ),
    },
    "command.html": {
        "cmd_intro": (
            '<div class="mx-cmd-intro">'
            "<p><strong>Live global data center &amp; AI infrastructure telemetry:</strong> the Command Center unifies our <strong>3,634-site global data center catalogue</strong>, "
            "<strong>101 frontier AI training and inference megacampuses</strong> (21.0 GW operating today, 53.9 GW at full planned buildout), forward 12-month megawatt energization schedules, "
            "national and state power-grid carbon intensity, operator fleet rankings, and twice-daily local siting, power-deal, and zoning moratorium news on a single operational screen.</p>"
            "</div>"
        ),
        "guide": (
            "Operational dashboard briefing",
            "How to read the live data center & AI Command Center",
            "The Command Center synthesizes structural infrastructure datasets that move on multi-year construction cycles with regulatory and permitting signals that shift daily across U.S. counties and international power markets.",
            [
                ("Global colocation, cloud & AI baseline", [
                    "Top-line KPIs combine volunteer-mapped OpenStreetMap colocation, carrier-hotel, cloud, and enterprise data centers across 119 countries with Epoch AI's audited frontier AI megacampuses—where single sites pack tens or hundreds of thousands of H100-equivalent GPUs and custom AI accelerators.",
                    "Map markers differentiate operating data centers, sites actively under construction or expansion, power-scaled AI compute hubs, and newly proposed U.S. county data center developments reported in local press.",
                ]),
                ("Forward GW pipeline & grid carbon intensity", [
                    "The upcoming-capacity panel extracts dated megawatt step-ups from Epoch AI's construction timelines over the next 12 months—capturing phased data-hall energizations as high-voltage transformers, switchgear, and liquid-cooling loops come online.",
                    "National comparison tables pair each country's mapped facility count and planned AI gigawatts with Ember and U.S. EIA low-carbon electricity share (nuclear, hydro, wind, and solar) and average grid carbon intensity in grams of CO₂ per kWh.",
                ]),
                ("Real-time permitting, power & moratorium signals", [
                    "Twice daily, our news pipeline classifies global data center reporting indexed via GDELT into actionable categories: county rezoning approvals, public hearings, resident opposition, moratoriums, gigawatt utility power contracts, and cooling-water debates.",
                    "Every headline links directly to its original publisher, allowing analysts, utilities, and policymakers to trace how local grid bottlenecks and land-use votes affect projected AI capacity.",
                ]),
            ],
            [("119", "countries tracked"), ("21.0 → 53.9 GW", "operating to planned AI load"), ("2× daily", "GDELT siting news refresh"), ("Ember + EIA", "grid carbon & generation mix")],
            [("Interactive world map", "map.html"), ("GW build pipeline", "pipeline.html"), ("Proposed U.S. projects", "projects.html"), ("Engineering calculators", "calculators.html"), ("Open data downloads", "data.html")],
        ),
    },
    "directory.html": {
        "lead_old": r"(<h1[^>]*>The data center directory</h1>)<p>[\s\S]*?</p>(<div class=\"dc-dir\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Search, filter, and audit all <strong>3,634 mapped data center facilities worldwide</strong> in one sortable engineering directory—covering '
            "multi-tenant colocation data centers, hyperscale cloud campuses, carrier-hotel fiber exchanges, enterprise server facilities, and "
            "<strong>101 gigawatt-class frontier AI data centers</strong>. Filter by country, operator, operational status, or AI-campus designation, "
            "and open any facility record for its building footprint, H100-equivalent AI compute, nearest high-voltage substation, 50 km power-plant capacity, "
            r"regional grid mix, and river-basin water risk.</p>\2"
        ),
        "guide": (
            "Catalogue architecture & taxonomy",
            "What is inside the global data center directory",
            "No single government or industry registry lists every data center on Earth. ODC Matrix builds an open, reproducible facility index by merging spatial building footprints from OpenStreetMap with facility-level AI compute, power, and capital-cost intelligence from Epoch AI.",
            [
                ("Five distinct data center architectures", [
                    "Records span five physical classes of digital infrastructure: downtown carrier hotels and Internet Exchange Points (IXPs), retail and wholesale colocation halls leased by the cabinet or megawatt, hyperscale cloud availability zones, private enterprise/government data centers, and dedicated AI training megacampuses.",
                    "Adjacent halls within 300 meters operated by the same company are consolidated into a single campus entry so multi-building hyperscale complexes are counted accurately rather than inflating raw building totals.",
                ]),
                ("Facility specs paired with grid & water physics", [
                    "Every facility profile separates what is directly mapped on the parcel—building count, ground footprint in square meters and square feet, operator, coordinates, and build status—from surrounding regional infrastructure.",
                    "Spatial joins connect each site to its nearest 60–500+ kV transmission substation, aggregate utility generation capacity within 50 km, state (EIA) or national (Ember) electricity mixes and industrial ¢/kWh rates, WRI Aqueduct 4.0 water stress, and live Open-Meteo wet-bulb cooling conditions.",
                ]),
                ("Benchmarking, exports & public-source verification", [
                    "Click '+ Compare' on up to four directory records to evaluate power capacity, AI chips, footprint, grid carbon, and water stress side by side, or launch a campus directly in our 3D Campus Studio.",
                    "Every profile cites its underlying OpenStreetMap element IDs and Epoch AI primary filings—never guessing undisclosed PUE or utility MVA—and full CSV and GeoJSON tables are freely downloadable under open licenses.",
                ]),
            ],
            [("300 m", "multi-hall campus merge radius"), ("50 km", "power-plant & grid radius"), ("ODbL + CC BY 4.0", "open data licensing"), ("4-site", "side-by-side comparison tool")],
            [("Compare data centers", "compare.html"), ("World map", "map.html"), ("Companies & capex", "companies.html"), ("CSV & GeoJSON downloads", "data.html"), ("Methodology", "methodology.html"), ("Submit a correction", "contact.html")],
        ),
    },
    "ai.html": {
        "lead_old": r"(<h1[^>]*>The AI campuses</h1>)<p>[\s\S]*?</p>(<div class=\"dc-ai\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Track the <strong>101 largest artificial intelligence data center campuses on Earth</strong>, audited by '
            '<a href="https://epoch.ai/data/ai-data-centers" target="_blank" rel="noopener">Epoch AI</a> through commercial and Sentinel-2 satellite imagery, '
            "environmental and electrical building permits, utility interconnection dockets, and SEC disclosures. Compare active megawatts versus full planned "
            "gigawatt capacity, NVIDIA H100-equivalent GPU and custom AI accelerator fleets, direct-to-chip liquid-cooling scale, hyperscale owners and "
            r"neocloud tenants, and multi-billion-dollar facility-plus-silicon capital expenditure.</p>\2"
        ),
        "guide": (
            "Frontier AI infrastructure guide",
            "Understanding gigawatt-scale frontier AI data center campuses",
            "Training and serving frontier foundation and reasoning models has created a fundamentally new class of industrial facility—shifting data center architecture from 10–30 MW air-cooled cloud halls to 200 MW–2.8 GW liquid-cooled AI supercomputing complexes.",
            [
                ("Why frontier AI training demands single-site gigawatts", [
                    "Pretraining a frontier large language or multimodal AI model requires tens or hundreds of thousands of GPUs or TPUs exchanging terabytes of gradient updates per second over low-latency NVLink, InfiniBand, or RoCEv2 optical fabrics.",
                    "Because speed-of-light fiber latency across distant metros degrades synchronous collective communication, operators pack 80–130+ kW liquid-cooled racks side by side on one campus—requiring dedicated 345–500 kV utility substations, closed-loop coolant distribution units (CDUs), and gigawatt generation deals.",
                ]),
                ("Epoch AI verification & confidence tiers", [
                    "Each campus entry reports active facility power (MW running today), master-planned ceiling power (MW/GW when finished), estimated H100-equivalent AI compute, chip models (H100, H200, B200, GB200, TPU, Trainium), builders, and energy partners.",
                    "Epoch AI assigns explicit confidence ratings—confirmed, likely, or speculative—by cross-checking corporate announcements against visible rooftop chillers, substation bays, concrete pad dimensions in satellite passes, and air-quality generator permits.",
                ]),
                ("Powered-shell construction vs. AI silicon capex", [
                    "AI data center headlines often blend real-estate shell spending with short-lived semiconductor hardware. Industry 2026 benchmarks place core powered-shell, electrical redundancy, and liquid-cooling plant construction around $10M–$15M per megawatt.",
                    "Outfitting those halls with leading-edge AI server racks, high-bandwidth memory (HBM), and optical networking switches typically adds $25M–$35M+ per megawatt—meaning silicon and networking represent roughly two-thirds of a frontier AI campus's total capital cost.",
                ]),
            ],
            [("100 MW – 2.82 GW", "frontier campus power range"), ("80–130+ kW", "liquid-cooled AI rack density"), ("$35M–$50M/MW", "all-in shell + AI GPU capex"), ("H100e", "normalized AI compute unit")],
            [("3D Campus Studio", "campus-3d.html"), ("AI campuses from space", "satellite.html"), ("GW build pipeline", "pipeline.html"), ("How AI is trained", "learn-training.html"), ("Cooling & water", "learn-cooling.html")],
        ),
    },
    "pipeline.html": {
        "lead_old": r"(<h1[^>]*>The data center pipeline</h1>)<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"dc-pipeline\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Follow the multi-year construction and energization timeline of the global AI data center buildout: every frontier AI campus '
            "currently under construction, phased expansion, or master-planned permitting, charted by quarter and megawatts due online. See where "
            "high-voltage utility interconnections, liquid-cooled data halls, and GPU clusters are scheduled to energize—and cross-check projected "
            r'dates against county zoning votes, grid delays, and moratoriums in <a href="news.html">daily data center news</a>.</p>\2'
        ),
        "guide": (
            "Capacity delivery & grid critical path",
            "From announced AI megacampus to energized megawatts",
            "Announcing a gigawatt AI data center takes a press release; energizing one requires synchronizing land entitlement, high-voltage transmission upgrades, long-lead electrical equipment, and phased server-hall commissioning.",
            [
                ("The four-stage physical critical path", [
                    "Every major AI and hyperscale data center progresses through four bottlenecks: (1) parcel assembly, environmental review, and county industrial rezoning; (2) transmission interconnection studies and 345/500 kV power-transformer procurement, which now stretch 3 to 7 years in congested ISO/RTO queues;",
                    "(3) tilt-up concrete shell erection, medium-voltage switchgear, UPS, chiller, and backup generator installation (12–24 months); and (4) phased liquid-cooling CDU commissioning, optical fiber cabling, and AI rack bring-up.",
                ]),
                ("Energized phases vs. master-plan ceiling GW", [
                    "Operators routinely announce multi-gigawatt, decade-long master plans while energizing initial 100–250 MW buildings first as utility substation bays and generation capacity become available.",
                    "Our pipeline timeline separates active, energized facility megawatts from dated future step-ups in Epoch AI's construction database so analysts can distinguish near-term 12-to-24-month capacity additions from long-horizon site ceilings.",
                ]),
                ("Monitoring schedule slip & regulatory friction", [
                    "Projected completion quarters represent best-estimate schedules derived from permits, satellite progress, and company filings—not guaranteed utility delivery dates.",
                    "Supply-chain backlogs in high-voltage breakers and gas turbines, municipal water limits, or county rezoning moratoriums regularly shift timelines; pair this pipeline view with Proposed U.S. Projects and daily news alerts to track execution risk.",
                ]),
            ],
            [("3–7 yrs", "typical HV grid queue"), ("12–24 mos", "data hall shell & MEP build"), ("Phased MW", "quarterly step-up tracking"), ("345–500 kV", "bulk transmission intake")],
            [("Proposed U.S. projects", "projects.html"), ("Daily data center news", "news.html"), ("Power & the grid", "learn-power.html"), ("AI campuses", "ai.html"), ("Facility calculators", "calculators.html")],
        ),
    },
    "projects.html": {
        "lead_old": r"(<h1[^>]*>Proposed data center projects</h1>)<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"dc-projects\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Monitor early-stage hyperscale, colocation, and AI data center proposals across the United States, organized county by county '
            "from daily local journalism and public-record reporting. Track where developers are filing rezoning applications, negotiating property-tax "
            "abatements and municipal water agreements, facing resident opposition or temporary county moratoriums, and securing approvals—complete with "
            r"named operators, reported megawatts, acreage, dollar investment, and source headlines.</p>\2"
        ),
        "guide": (
            "U.S. county siting & entitlement tracker",
            "How proposed U.S. data center projects are compiled and verified",
            "Long before a hyperscale or AI data center appears on satellite maps or breaks ground, its footprint surfaces in county planning dockets, utility integrated resource plans, and municipal council hearings.",
            [
                ("Early-warning public-record & local news signals", [
                    "Our daily tracker aggregates local reporting on planning-commission filings, agricultural-to-industrial rezonings, NDA-shielded 'Project' shell entities, state sales- and property-tax abatement votes, municipal water/wastewater allocations, and county data center ordinances.",
                    "Each county entry groups related articles over time so readers can follow a proposal from initial land option and public hearing through approval, redesign, litigation, or moratorium.",
                ]),
                ("Headline-reported ceilings vs. built capacity", [
                    "Dollar investments, megawatt loads, and parcel acreages shown here reflect figures cited in published news reports and developer applications at the time of filing.",
                    "In practice, speculative developer land-banking is widespread: competing sites often bid for the same tenant or utility queue slot, and approved campuses routinely scale down, convert from evaporative to closed-loop cooling, or build out in smaller multi-year phases.",
                ]),
                ("Tools for residents, planners & journalists", [
                    "To evaluate a proposed facility in context, enter the town or ZIP code in What's Near Me to inspect already-operating data centers, nearby high-voltage substations, and state grid mix.",
                    "Pair local project dockets with our acoustic attenuation and heat-reuse models on Noise & Heat and our balanced policy framework on The Data Center Debate.",
                ]),
            ],
            [("Daily", "automated U.S. county updates"), ("8 statuses", "proposed, hearing, approved, paused…"), ("County-level", "acreage, MW & capex signals"), ("Direct links", "original local journalism")],
            [("What's near me (ZIP lookup)", "near.html"), ("Noise & heat guide", "neighbors.html"), ("The data center debate", "debate.html"), ("Data center news", "news.html"), ("Where data centers go", "learn-siting.html")],
        ),
    },
    "news.html": {
        "lead_old": r"(<h1[^>]*>Data center news</h1>)<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"dc-news\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Real-time global journalism and regulatory coverage across the data center, cloud, and AI infrastructure industry—refreshed '
            "twice daily and classified by operational theme: zoning approvals, council votes and public hearings, community opposition, permitting pauses "
            "and moratoriums, gigawatt utility power deals, nuclear and renewable PPAs, cooling-water policy, and newly announced AI campuses. Filter "
            r"instantly by topic, U.S. state, or hyperscale and colocation operator.</p>\2"
        ),
        "guide": (
            "News indexing & research workflow",
            "How global data center & AI infrastructure news is organized",
            "Tracking data center expansion requires following both global hyperscale capital announcements and hyper-local county zoning boards, public utility commissions, and regional transmission operators.",
            [
                ("Automated siting & energy topic taxonomy", [
                    "Twice every day, our pipeline queries the GDELT global news index and classifies data center coverage across ten infrastructure categories—separating greenlit builds and openings from contested hearings, noise/land opposition, ordinances and moratoriums, grid power agreements, and watershed scrutiny.",
                    "Topic filters let you isolate systemic bottlenecks—such as utility large-load tariff reforms or municipal closed-loop cooling mandates—across dozens of jurisdictions at once.",
                ]),
                ("Filtering by U.S. state & operator fleet", [
                    "State and company facets connect breaking headlines directly to regional markets (such as Virginia, Texas, Georgia, Ohio, Illinois, Arizona, Wisconsin, and Indiana) and major operators including AWS, Google, Microsoft, Meta, Oracle, CoreWeave, Equinix, Digital Realty, and QTS.",
                    "Company-tagged headlines also surface automatically on each operator's dedicated fleet profile page alongside its SEC capital-expenditure history and mapped facilities.",
                ]),
                ("Cross-checking headlines against primary filings", [
                    "Automated classification relies on publisher headlines and metadata, and Every entry links straight to the reporting outlet without paywall framing or rewriting.",
                    "Before citing project megawatts, job counts, or tax figures in formal research, cross-check news reports against Epoch AI campus records, official county planning dockets, state PUC filings, and SEC 10-K/10-Q disclosures.",
                ]),
            ],
            [("2× daily", "automated GDELT refresh"), ("10 topics", "approvals, power, water, pauses…"), ("50 states", "regional permitting filters"), ("Operator tags", "linked to fleet profiles")],
            [("Proposed U.S. projects", "projects.html"), ("GW build pipeline", "pipeline.html"), ("Live Command Center", "command.html"), ("Companies & capex", "companies.html"), ("The data center debate", "debate.html")],
        ),
    },
    "places.html": {
        "lead_old": r"(<h1[^>]*>Data centers by place</h1>)<p>[\s\S]*?</p>(<div class=\"dc-places\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Browse the geographic distribution of global digital and AI infrastructure across <strong>119 countries, every U.S. state, '
            "and the highest-density U.S. data center counties</strong>. Select any market to inspect its complete facility map, colocation and hyperscale "
            "operator rankings, active and planned frontier AI megacampuses, state or national power-grid generation mix, industrial electricity rates, "
            r"and local demographics.</p>\2"
        ),
        "guide": (
            "Regional market geography",
            "Why data centers and AI clusters concentrate in specific geographies",
            "Global data center geography is shaped by two distinct physical forces: millisecond network latency to dense population and financial centers, and access to affordable, scalable, low-carbon or firm gigawatt electricity.",
            [
                ("Tier-1 metro interconnection & cloud hubs", [
                    "Historic markets—led by Northern Virginia's Loudoun and Prince William counties, Dallas–Fort Worth, Silicon Valley, Chicago, Frankfurt, London, Amsterdam, Paris, Dublin, Singapore/Johor, and Tokyo—grew at the crossroads of long-haul dark fiber, subsea cable landings, and carrier-neutral Internet Exchange Points.",
                    "These low-latency metro clusters remain essential for cloud availability zones, financial trading, content delivery, SaaS, and real-time AI inference serving hundreds of millions of daily users.",
                ]),
                ("Emerging gigawatt AI training power corridors", [
                    "As urban transmission substations hit multi-year queue limits and industrial land prices surge, 200 MW to 2+ GW AI model-training campuses are expanding rapidly into power-rich heartland and Nordic corridors.",
                    "States and regions such as Texas, Louisiana, Wisconsin, Indiana, Ohio, Oklahoma, Iowa, Wyoming, and Sweden/Finland offer contiguous 500–2,000 acre parcels, 345–500 kV bulk transmission backbones, natural-gas, nuclear, hydro, or wind generation, and cooler free-cooling climates.",
                ]),
                ("What every country, state & county profile includes", [
                    "Each regional page generated in ODC Matrix pairs an interactive Leaflet facility map and searchable site directory with top colocation and cloud operator counts and planned AI campus megawatts.",
                    "Where official statistics exist, profiles integrate Ember or U.S. EIA low-carbon generation breakdowns, average residential/commercial/industrial ¢/kWh power tariffs, and U.S. Census county population and household-income benchmarks.",
                ]),
            ],
            [("119", "country market pages"), ("50 + DC/PR", "U.S. state & territory profiles"), ("County drilldowns", "Loudoun, Maricopa, Santa Clara…"), ("Grid + Census", "power mix, tariffs & demographics")],
            [("Where data centers go, and why", "learn-siting.html"), ("What's near me", "near.html"), ("Proposed county projects", "projects.html"), ("Noise & heat reuse", "neighbors.html"), ("World map", "map.html")],
        ),
    },
    "compare.html": {
        "lead_old": r"(<h1[^>]*>Compare data centers side by side</h1>)<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"dc-compare\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Benchmark up to four colocation facilities, hyperscale cloud campuses, or gigawatt AI training megacampuses side by side. '
            "Add any facility across ODC Matrix using its <strong>+ Compare</strong> button—or load one of our curated matchups below—to evaluate operator, "
            "build status, active and planned megawatts, H100-equivalent AI compute, capital cost, building footprint, nearest high-voltage substation, "
            r"50 km power-plant capacity, regional grid carbon share, and river-basin water stress on one normalized table.</p>\2"
        ),
        "guide": (
            "Engineering comparison methodology",
            "How to interpret side-by-side data center & AI campus benchmarks fairly",
            "Comparing a downtown carrier hotel against a rural gigawatt AI training campus—or evaluating two hyperscale builds across different electricity markets—requires keeping power definitions, spatial boundaries, and regional grid baselines distinct.",
            [
                ("IT server load vs. total facility power (PUE)", [
                    "Critical IT power measures electricity delivered straight to server racks, GPUs, storage, and switches, whereas total facility power adds chiller plants, pumps, fans, UPS conversion, and transformer losses (Facility Power = IT Power × PUE).",
                    "Verified MW/GW, H100-equivalent chip counts, and billion-dollar capex figures appear for frontier AI campuses audited by Epoch AI; a dash (—) on standard OpenStreetMap colocation or enterprise sites means undisclosed in open sources, never zero megawatts.",
                ]),
                ("Mapped building roof footprint vs. campus acreage", [
                    "Footprint values (reported in square feet and square meters) measure the summed polygon outlines of data halls mapped in OpenStreetMap rather than total fenced parcel acreage, stormwater basins, substation switchyards, or unbuilt expansion pads.",
                    "Because modern liquid-cooled AI halls pack 80–130+ kW per rack—ten times legacy air-cooled colocation density—a compact single-story hall can draw far more electricity than a much larger older warehouse.",
                ]),
                ("State/national grid averages vs. bilateral PPAs", [
                    "Low-carbon electricity percentages, dominant generation fuels, and industrial ¢/kWh prices reflect official U.S. state (EIA) or country (Ember) grid averages around each facility.",
                    "Individual hyperscale operators frequently contract dedicated nuclear, solar, wind, hydro, or natural-gas capacity through bilateral Power Purchase Agreements (PPAs) or on-site generation that differ from regional grid averages.",
                ]),
            ],
            [("IT MW × PUE", "facility electrical draw"), ("m² / sq ft", "mapped hall roof footprint"), ("EIA + Ember", "regional grid carbon & ¢/kWh"), ("WRI Aqueduct", "watershed stress baseline")],
            [("Catalogue methodology", "methodology.html"), ("Power & PUE calculators", "calculators.html"), ("Power & the grid", "learn-power.html"), ("All AI campuses", "ai.html"), ("Open data CSVs", "data.html")],
        ),
    },
    "models.html": {
        "lead_old": r"(<h1[^>]*>AI models</h1>)<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"ai-models\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Explore <strong>3,700+ notable artificial intelligence models since 1950</strong> tracked by Epoch AI—charted by pretraining '
            "computation (FLOP), parameter count, training dataset scale, hardware cluster, and estimated training cost. The steep exponential climb since "
            "the 2012 deep-learning breakthrough (~4.9× more frontier training compute per year) is the direct mathematical driver behind today's "
            r"100-megawatt to multi-gigawatt liquid-cooled AI data centers.</p>\2"
        ),
        "guide": (
            "Scaling laws & physical infrastructure",
            "How AI model training compute translates into megawatts and data halls",
            "Every order-of-magnitude jump on the floating-point operations (FLOP) chart corresponds to a physical leap in silicon count, high-bandwidth memory, optical interconnect density, electrical switchgear, and heat rejection.",
            [
                ("From parameters and tokens to GPU-months (6ND)", [
                    "For dense transformer foundation models, pretraining compute scales approximately as C ≈ 6 × N × D, where N is model parameters and D is training tokens—turning trillion-parameter, multi-trillion-token runs into ~10²⁶–10²⁷ FLOP.",
                    "Dividing total FLOP by achieved per-chip throughput (accounting for 35%–55% Model FLOPs Utilization across network and memory bottlenecks) determines the exact thousands of GPU-months and megawatt-hours of continuous electricity required.",
                ]),
                ("Why frontier runs require single-campus superclusters", [
                    "Since 2010, frontier AI training compute has compounded roughly 4× to 5× per year—outpacing Moore's Law per-watt silicon gains and forcing clusters to scale from dozens of GPUs to 100,000+ synchronized accelerators.",
                    "Because tensor, pipeline, and data parallelism synchronize weights across every step, frontier runs concentrate inside single ultra-dense campuses wired with NVLink, InfiniBand, or custom optical fabrics and cooled by direct-to-chip cold plates.",
                ]),
                ("Post-training, reasoning & global inference load", [
                    "Pretraining is now only half the equation: reinforcement learning for step-by-step chain-of-thought reasoning, synthetic data generation, and multimodal post-training add substantial compute after the base run completes.",
                    "Once deployed, serving billions of daily user queries, coding agents, and reasoning chains drives continuous 24/7 inference demand across both metro cloud availability zones and gigawatt AI campuses.",
                ]),
            ],
            [("~4.9× / yr", "frontier training compute growth"), ("C ≈ 6·N·D", "transformer pretraining FLOPs"), ("10²⁶+ FLOP", "frontier AI model scale"), ("Epoch AI", "CC BY 4.0 open model database")],
            [("How AI is trained", "learn-training.html"), ("Training vs. inference", "learn-answering.html"), ("Energy of one AI answer", "learn-energy-per-answer.html"), ("AI training calculator", "calculators.html"), ("Frontier AI campuses", "ai.html")],
        ),
    },
    "chips.html": {
        "lead_old": r"(<h1[^>]*>AI chips</h1>)<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"ai-chips\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Compare the specialized AI accelerators—GPUs, TPUs, and custom cloud ASICs from NVIDIA, AMD, Google, Amazon, Meta, Microsoft, '
            "Intel, and Huawei—that power modern AI training clusters and inference data centers. Inspect tensor throughput (FP16/BF16/FP8/FP4 TFLOP/s), "
            "high-bandwidth memory (HBM) capacity and TB/s bandwidth, chip-to-chip interconnect speed, thermal design power (TDP in watts), and launch "
            r'pricing, or read <a href="learn-chips.html">AI chips, explained</a> for a plain-English engineering walkthrough.</p>\2'
        ),
        "guide": (
            "Silicon-to-data-hall engineering",
            "Four AI accelerator specifications that dictate data center design",
            "Data center architecture now starts at the semiconductor package: when an AI accelerator's thermal envelope rises from 400 W to 1,200+ W and 72 GPUs join into one rack-scale NVLink domain, the entire electrical and mechanical plant around it must be redesigned.",
            [
                ("Low-precision tensor throughput (BF16 / FP8 / FP4)", [
                    "Modern AI accelerators dedicate most of their die area to systolic arrays and Tensor Cores optimized for dense matrix multiplication at 16-bit (BF16/FP16), 8-bit (FP8), and 4-bit (FP4) numerical precision.",
                    "Compute per watt determines how many H100-equivalents an operator can deploy inside a constrained 100 MW or 500 MW utility interconnection—making silicon energy efficiency directly proportional to campus AI output.",
                ]),
                ("High-Bandwidth Memory (HBM3e / HBM4) & the memory wall", [
                    "Large language model inference is overwhelmingly memory-bandwidth bound: generating every single output token requires streaming hundreds of gigabytes of model weights from stacked HBM into compute cores.",
                    "Total HBM capacity per rack sets the largest model that fits without slow cross-rack sharding, while multi-TB/s HBM bandwidth and NVLink/ICI interconnect speeds govern tokens-per-second latency.",
                ]),
                ("Chip TDP, 120 kW racks & direct-to-chip liquid cooling", [
                    "As individual accelerator packages climb from 700 W (NVIDIA H100) to 1,000–1,400+ W (Blackwell B200/GB200 and next-generation rubin-class racks), an integrated 36- or 72-GPU cabinet draws 80 kW to 130+ kW in a single 2-foot-wide footprint.",
                    "Above roughly 35–45 kW per rack, chilled room air cannot remove heat fast enough without prohibitive fan power, forcing operators to deploy direct-to-chip microchannel cold plates, in-row or perimeter Coolant Distribution Units (CDUs), and rear-door heat exchangers.",
                ]),
            ],
            [("700–1,400+ W", "per-accelerator thermal envelope"), ("HBM3e / HBM4", "stacked 3D memory bandwidth"), ("72 GPUs / rack", "copper/optical rack-scale domain"), ("35–45 kW+", "air-to-liquid cooling threshold")],
            [("AI chips, explained", "learn-chips.html"), ("Who owns the AI compute", "compute.html"), ("Inside an AI data center", "inside.html"), ("Field guide to racks", "field-guide.html"), ("3D Campus Studio", "campus-3d.html")],
        ),
    },
    "compute.html": {
        "lead_old": r"(<h1[^>]*>Who owns the AI compute</h1>)<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"ai-compute\"></div>)",
        "lead_new": (
            r'\1<p class="dc-lead">Examine the global distribution and concentration of artificial intelligence computing power—tracking how many millions of '
            "NVIDIA H100-equivalent AI accelerators are owned or operated by hyperscale cloud providers, frontier AI labs, and GPU neoclouds, how quarterly "
            "data-center chip shipments break down across silicon designers, and how advanced AI hardware flows across national borders and energized "
            r"data center corridors.</p>\2"
        ),
        "guide": (
            "Global AI compute concentration",
            "How global AI accelerator fleets, shipments & host markets are measured",
            "Tracking global AI compute requires reconciling three separate layers of the supply chain: semiconductor fab and packaging output, corporate balance-sheet ownership, and the physical jurisdictions where high-voltage data halls energize those chips.",
            [
                ("Normalizing heterogeneous fleets into H100-equivalents", [
                    "Hyperscalers and AI labs run mixed fleets spanning NVIDIA Hopper (H100/H200) and Blackwell (B200/GB200) GPUs, Google TPUs, AWS Trainium/Inferentia, AMD Instinct accelerators, and custom inference silicon.",
                    "Epoch AI normalizes diverse chips into NVIDIA H100-equivalents (H100e) based on dense tensor compute performance so total fleet capacity, power draw, and capital stock can be compared on one consistent physical scale.",
                ]),
                ("Foundry, CoWoS packaging, HBM & grid bottlenecks", [
                    "Deployed AI compute is gated simultaneously upstream and downstream: upstream by TSMC leading-edge wafer allocation, CoWoS 2.5D advanced packaging capacity, and SK Hynix/Micron/Samsung HBM memory stacks;",
                    "downstream by whether data center operators have energized 345 kV substation transformers, backup generation, and liquid-cooled white space ready to plug racks in upon delivery.",
                ]),
                ("Legal ownership vs. colocation hosting & export rules", [
                    "The company that owns or trains on an AI cluster is often distinct from the landlord operating the physical building: hyperscalers and AI labs lease gigawatts of build-to-suit capacity from wholesale colocation REITs and specialized GPU neoclouds like CoreWeave.",
                    "Meanwhile, U.S. export controls, sovereign AI initiatives across Europe, the Gulf, and Asia, and regional electricity pricing determine which countries physically host frontier compute clusters.",
                ]),
            ],
            [("H100e", "standardized fleet compute metric"), ("TSMC + HBM", "upstream silicon bottleneck"), ("HV grid + CDU", "downstream hall bottleneck"), ("Epoch AI", "open shipment & ownership data")],
            [("Frontier AI campuses", "ai.html"), ("Companies & SEC capex", "companies.html"), ("AI chip specs", "chips.html"), ("AI models curve", "models.html"), ("GW build pipeline", "pipeline.html")],
        ),
    },
}


def upgrade_tracker(name, page):
    cfg = TRACKER_UPGRADES[name]
    if name == "command.html":
        # Add crawlable static intro above .dc-cc (keeps single <h1> inside .dc-cc / hydrated .cc-top)
        page_new, n1 = re.subn(
            r'(<div class="dc-cc">)',
            cfg["cmd_intro"] + r"\1",
            page,
            count=1,
        )
        if n1 != 1:
            raise ValueError("command.html .dc-cc mount changed")
        page = page_new
        # Also upgrade fallback <p> inside static .dc-cc
        page = re.sub(
            r"(<h1>The data center industry, live</h1>)<p>[\s\S]*?</p>",
            r"\1<p>Live global data center &amp; AI infrastructure telemetry: 3,634 mapped sites, 101 frontier AI megacampuses, forward GW energizations, grid carbon, and daily siting news on one screen.</p>",
            page,
            count=1,
        )
    else:
        page, n1 = re.subn(cfg["lead_old"], cfg["lead_new"], page, count=1)
        if n1 != 1:
            raise ValueError(f"{name} lead paragraph changed; check TRACKER_UPGRADES")

    guide_html = render_guide(*cfg["guide"])
    page, n2 = re.subn(
        r'<section class="dc-page-guide"[\s\S]*?</section>',
        lambda _: guide_html,
        page,
        count=1,
    )
    if n2 != 1:
        raise ValueError(f"{name} .dc-page-guide section missing or changed")
    return page
