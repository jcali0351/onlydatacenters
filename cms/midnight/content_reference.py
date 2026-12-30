"""Descriptive AI & data center content upgrades for institutional, reference, career, glossary, long-form & catalogue pages."""
import json
import re
from content_explorers import brief_block


def sub_once(page, pattern, repl, label):
    fn = repl if (callable(repl) or re.search(r"\\[1-9]", repl)) else (lambda _: repl)
    out, n = re.subn(pattern, fn, page, count=1)
    if n != 1:
        raise ValueError(f"Reference content anchor changed: {label}")
    return out


GLOSSARY_TERMS = [
    ("A", [
        ("Accelerator (AI chip)", "A specialized semiconductor engineered to execute parallel matrix and tensor arithmetic far faster and more energy-efficiently than a general-purpose CPU. NVIDIA GPUs, Google TPUs, AWS Trainium, and AMD Instinct chips are data-center AI accelerators."),
        ("AI data center campus", "A hyperscale industrial computing complex purpose-built around tens or hundreds of thousands of synchronized AI accelerators—typically featuring 80–135+ kW liquid-cooled server racks, optical InfiniBand or RoCE fabrics, and a dedicated 138–500 kV high-voltage substation."),
        ("Availability Zone (AZ)", "One or more discrete, fault-isolated data halls inside a cloud provider's metro region—equipped with independent utility feeds, UPS banks, cooling loops, and fiber paths—spaced close enough (under ~50 km) for synchronous low-latency replication."),
    ]),
    ("B", [
        ("Backup generator", "A 2.0 to 3.5 MW diesel or natural-gas engine-generator set that spins up and accepts critical data-hall load within 10 to 15 seconds of a utility grid blackout, supported by 24–72 hours of onsite fuel storage."),
        ("Bandwidth (HBM memory)", "The rate at which model weights and activations stream between stacked High-Bandwidth Memory and compute cores, measured in terabytes per second (TB/s)—often the primary speed bottleneck during LLM token generation."),
        ("Busway & rack PDU", "Overhead insulated copper or aluminum electrical busbars (typically 400V–480V three-phase) running above server rows that tap power down into dual A/B Rack Power Distribution Units (PDUs) or 48V DC power shelves."),
    ]),
    ("C", [
        ("Campus", "Multiple data center halls sited on one contiguous parcel sharing high-voltage utility substations, fiber meet-me vaults, security perimeters, and central mechanical infrastructure."),
        ("Carrier hotel", "A densely interconnected urban telecom and colocation building (such as 60 Hudson Street in NYC or One Wilshire in LA) where hundreds of fiber carriers, subsea cables, ISPs, and clouds physically cross-connect."),
        ("CDU (Coolant Distribution Unit)", "The pumped heat-exchange cabinet at the end of an AI server row that circulates clean, temperature- and pressure-regulated water/glycol coolant through GPU cold plates while isolating server loops from building chilled water."),
        ("Chiller & dry cooler", "Mechanical heat-rejection plants: chillers use refrigeration compressors to produce cold water year-round, while closed-loop dry coolers act like giant outdoor radiators to reject warm liquid-cooling heat without evaporating water."),
        ("Cold plate (direct-to-chip)", "A precision-machined copper microchannel block mounted directly atop an AI GPU, CPU, or switch die through which liquid coolant flows to capture 75%–85% of package heat."),
        ("Colocation (colo)", "A multi-tenant data center business model in which the operator provides physical floor cages or cabinets, redundant UPS/generator power, cooling, and carrier cross-connects while customers install their own servers or GPU racks."),
        ("Compute", "Measurable computational work (FLOPs) or the physical fleet of CPUs, GPUs, TPUs, and server clusters executing workloads."),
        ("Containment (hot & cold aisle)", "Physical doors, roof panels, and curtains that seal cold server-intake aisles apart from hot rear-exhaust aisles so conditioned supply air never mixes with 40 °C server exhaust."),
    ]),
    ("D", [
        ("Dark fiber", "Unlit optical fiber strands leased directly by hyperscalers, AI operators, or enterprises so they can install their own laser transceivers and Dense Wavelength Division Multiplexing (DWDM) gear for private terabit capacity."),
        ("Direct-to-chip liquid cooling", "The dominant thermal architecture for 60–135+ kW AI racks, piping warm water/glycol directly to cold plates on high-wattage accelerators while room air cools lower-power memory, storage, and power supplies."),
    ]),
    ("E", [
        ("Edge data center", "A compact 1–15 MW facility sited close to end users, 5G mobile cores, or industrial plants to keep round-trip network latency under a few milliseconds for streaming, gaming, telecom, and real-time AI inference."),
        ("Evaporative cooling tower", "Outdoor heat-rejection equipment that cools facility water toward the ambient wet-bulb temperature by evaporating a portion of the water flow—reducing electrical PUE while consuming water (higher WUE)."),
    ]),
    ("F", [
        ("FLOP & FLOP/s", "Floating-point operation: a single decimal addition or multiplication. Frontier AI training runs are measured in total FLOPs (~10²⁶–10²⁷), while AI chip speed is rated in teraFLOP/s (10¹²) or petaFLOP/s (10¹⁵) per second."),
        ("Foundation model", "A large neural network pretrained on broad internet-scale text, code, or multimodal data that can be adapted via post-training and prompting to reasoning, coding, search, translation, and agent workflows."),
    ]),
    ("G", [
        ("Gigawatt (GW)", "One billion watts (1,000 megawatts) of continuous electrical power—roughly the net output of a full-scale commercial nuclear reactor or the average demand of ~800,000 U.S. homes."),
        ("GPU (Graphics Processing Unit)", "A massively parallel processor containing thousands of arithmetic and Tensor Cores; originally designed for 3D rendering and now the primary workhorse accelerator of AI model training and inference."),
    ]),
    ("H", [
        ("H100-equivalent (H100e)", "Epoch AI's standardized unit of AI cluster computing power, normalizing diverse chip generations (H100, H200, B200, GB200, TPU, Trainium) to the dense tensor throughput of one NVIDIA H100 GPU."),
        ("HBM (High-Bandwidth Memory)", "3D vertical stacks of DRAM dies bonded onto a silicon interposer beside an AI GPU or TPU (HBM3, HBM3e, HBM4), delivering multi-terabyte-per-second memory bandwidth."),
        ("Hyperscale data center", "Massive cloud and AI computing campuses operated by platforms like AWS, Microsoft, Google, Meta, and Oracle—typically scaling from 50 MW to over 1 GW across standardized halls."),
    ]),
    ("I", [
        ("Immersion cooling", "Submerging entire server boards inside thermally conductive, electrically non-conductive dielectric liquid (either single-phase circulating oil or two-phase boiling fluorocarbon fluid)."),
        ("Inference (answering)", "Running a trained AI model in production to process prompts, generate tokens, synthesize images/video, or execute agent actions—distinct from building the model during training."),
        ("InfiniBand & RoCEv2", "Ultra-low-latency, lossless RDMA (Remote Direct Memory Access) optical and copper networking protocols (400G/800G/1.6T) linking tens of thousands of GPUs together during synchronized AI training."),
        ("Interconnection queue", "The multi-year utility and regional transmission organization (ISO/RTO) study and construction backlog that large generators and 100+ MW data centers must clear before drawing high-voltage grid power."),
        ("Internet Exchange Point (IXP)", "Physical Ethernet switching fabrics hosted inside carrier-neutral data centers where ISPs, CDNs, and cloud backbones peer and exchange internet traffic directly."),
    ]),
    ("L", [
        ("Latency", "Round-trip time delay (in milliseconds) for data packets to cross optical fiber and network switches; bounded physically by light speed in glass (~1 ms round-trip per 100 km)."),
        ("LLM (Large Language Model)", "A transformer-based neural network with billions or trillions of parameters trained to understand and generate human language, source code, and structured reasoning."),
    ]),
    ("M", [
        ("Meet-me room (MMR)", "The vaulted, heavily secured telecom room inside a colocation facility or carrier hotel where hundreds of network carriers terminate fiber trunks and patch physical cross-connects to tenants."),
        ("Megawatt (MW) & MWh", "One million watts of instantaneous power capacity (MW). Running 1 MW continuously for one hour consumes 1 megawatt-hour (MWh); over a full 8,760-hour year, 1 MW continuous equals 8,760 MWh."),
    ]),
    ("N", [
        ("N+1 and 2N redundancy", "Engineering resilience formulas: N is the equipment needed to run full load; N+1 adds one spare independent unit (e.g., 5 generators where 4 suffice); 2N duplicates the entire A and B power paths completely."),
        ("NVLink", "NVIDIA's ultra-high-bandwidth chip-to-chip interconnect linking 8 GPUs inside a server—or up to 72 GPUs across an entire liquid-cooled NVL72 rack—into one shared-memory accelerator domain."),
    ]),
    ("P", [
        ("Parameter", "An individual learned numerical weight inside a neural network; frontier models span tens of billions to multiple trillions of parameters stored in HBM during execution."),
        ("PPA (Power Purchase Agreement)", "A long-term bilateral contract in which a data center operator commits to buy electricity (and clean-energy attributes) from a wind, solar, nuclear, geothermal, hydro, or gas project."),
        ("PUE (Power Usage Effectiveness)", "Total facility electrical power divided by IT equipment power. A PUE of 1.15 means cooling, UPS losses, and distribution add 15% overhead atop server load; 1.00 is theoretical perfection."),
    ]),
    ("Q", [
        ("Quantization (FP16, FP8, FP4)", "Representing neural-network weights and activations with 16, 8, or 4 bits instead of 32 bits—shrinking HBM memory requirements and multiplying AI tensor throughput per watt."),
    ]),
    ("R", [
        ("Rack & Rack Unit (U)", "The standardized 19-inch-wide steel server cabinet (typically 42U to 48U tall, where 1U = 1.75 inches / 44.45 mm) housing compute trays, switches, busbars, and liquid-cooling manifolds."),
    ]),
    ("S", [
        ("Substation", "The fenced high-voltage electrical yard where utility transmission lines (69 kV to 500+ kV) pass through circuit breakers and large power transformers to step down into campus medium-voltage distribution."),
        ("Switchgear", "Metal-clad medium-voltage and low-voltage electrical panels housing high-amperage circuit breakers, protective relays, and busbars that route and isolate power safely across data halls."),
    ]),
    ("T", [
        ("Tier I–IV (Uptime Standard)", "Industry resilience classification from Tier I (single non-redundant path, 99.671%) and Tier II (redundant components) to Tier III (concurrently maintainable, 99.982%) and Tier IV (fault-tolerant 2N, 99.995%)."),
        ("Token", "The basic sub-word unit (~3–4 characters of English text, or an image/audio patch) ingested during prompt prefill and emitted step-by-step during autoregressive AI inference."),
        ("TPU (Tensor Processing Unit)", "Google's custom-designed systolic-array AI accelerator ASIC, deployed in liquid-cooled optically switched multi-rack pods across Google Cloud data centers for Gemini training and inference."),
        ("Training & training run", "The end-to-end pretraining and reinforcement-learning computation that optimizes a model's parameters across massive datasets inside a synchronized GPU or TPU cluster."),
    ]),
    ("U", [
        ("UPS (Uninterruptible Power Supply)", "High-capacity double-conversion power electronics paired with lithium-ion or VRLA battery strings that condition utility power and carry full megawatt hall load instantly until backup generators synchronize."),
    ]),
    ("W", [
        ("White space vs. gray space", "White space is the raised-floor or slab hall containing IT server racks and cold/hot aisles; gray space houses the supporting switchgear, UPS batteries, chillers, CDUs, and backup generators."),
        ("WUE (Water Usage Effectiveness)", "Onsite cooling water consumed divided by IT equipment energy, measured in liters per kilowatt-hour (L/kWh)—ranging from ~0.00 on closed-loop dry systems to >1.5 on evaporative cooling towers."),
    ]),
]


def build_glossary_html():
    letters = [ltr for ltr, _ in GLOSSARY_TERMS]
    nav = '<p class="ai-gloss-nav">' + "".join(f'<a href="#g-{l}">{l}</a>' for l in letters) + "</p>"
    items = []
    for ltr, entries in GLOSSARY_TERMS:
        for idx, (term, desc) in enumerate(entries):
            id_attr = f' id="g-{ltr}"' if idx == 0 else ""
            items.append(f"<dt{id_attr}>{term}</dt><dd>{desc}</dd>")
    return (
        '<section class="band html-block"><div class="wrap">'
        '<p class="dc-kicker">The AI hub · Reference</p>'
        "<h1>Glossary</h1>"
        '<p class="dc-lead">Clear, engineering-accurate definitions for every data center, high-voltage power grid, liquid-cooling, fiber-optic, and artificial intelligence hardware term used across ODC Matrix—from AI accelerators and Coolant Distribution Units (CDUs) to PUE, NVLink, substations, and WUE.</p>'
        + nav
        + '<dl class="ai-gloss">' + "".join(items) + "</dl>"
        + '<p><a href="ai-hub.html">← Back to the AI hub</a> · <a href="inside.html">Explore Inside a data center →</a></p>'
        "</div></section>"
    )


def upgrade_reference(name, page, archive):
    if name == "about.html":
        totals = json.loads(archive.read("dc/summary.json"))
        sites = f'{totals["total"]:,}'
        countries = f'{len(totals["countries"]):,}'
        campuses = f'{totals["ai"]:,}'
        running = f'{totals["ai_power_mw"] / 1000:,.1f}'.removesuffix(".0")
        planned = f'{totals["ai_power_mw_planned"] / 1000:,.1f}'.removesuffix(".0")
        body = (
            '<section class="band html-block"><div class="wrap">'
            '<p class="dc-kicker">About the project</p>'
            "<h1>About ODC Matrix</h1>"
            f'<p class="dc-lead"><strong>ODC Matrix</strong> is an open global intelligence platform, public dataset, and 3D engineering studio mapping the physical infrastructure where the internet, cloud computing, and artificial intelligence run. We bring together <strong>{sites} mapped data center facilities across {countries} countries</strong> and <strong>{campuses} frontier AI megacampuses</strong> ({running} GW operating today, {planned} GW planned) with their surrounding high-voltage electrical grids, watersheds, satellite build histories, SEC capital filings, and daily county siting news—cited transparently to primary public sources.</p>'
            "<h2>What is inside ODC Matrix</h2>"
            "<ul>"
            f'<li><strong>Global colocation, cloud &amp; enterprise catalogue ({sites} sites in {countries} countries):</strong> built from volunteer-mapped OpenStreetMap facility polygons and nodes, consolidating multi-building complexes within 300 meters under a shared operator into unified campus profiles. Explore via the <a href="map.html">interactive world map</a>, <a href="directory.html">sortable directory</a>, or <a href="places.html">regional country, state, and county guides</a>.</li>'
            f'<li><strong>Frontier AI data center megacampuses ({campuses} superclusters):</strong> audited facility-by-facility from Epoch AI\'s open database using satellite passes, air and building permits, utility filings, and corporate disclosures—tracking active vs. planned megawatts, NVIDIA H100-equivalent GPU/TPU capacity, capital cost, cooling water, and dated construction milestones on <a href="ai.html">The AI Campuses</a> and <a href="pipeline.html">Build Pipeline</a>.</li>'
            '<li><strong>Grid, watershed &amp; orbital context:</strong> every facility profile connects building footprints to nearby 60–500+ kV transmission substations, 50 km power-plant generation capacity, Ember and U.S. EIA low-carbon electricity mixes and industrial ¢/kWh tariffs, WRI Aqueduct 4.0 river-basin water stress, live wet-bulb cooling weather, and <a href="satellite.html">European Sentinel-2 satellite time-lapses</a>.</li>'
            '<li><strong>3D Campus Studio, simulators &amp; explainers:</strong> step inside our procedural <a href="campus-3d.html">3D Campus Builder</a> and <a href="studio/index.html">Arcade &amp; Engineer Studio</a> to size substations, chillers, and liquid-cooled AI racks, run 11 <a href="calculators.html">engineering calculators</a>, or read plain-English technical guides in <a href="ai-hub.html">The AI Hub</a>.</li>'
            "</ul>"
            "<h2>How to read a facility record</h2>"
            "<p>ODC Matrix strictly separates <b>IT equipment load</b> (electricity reaching servers and GPUs), <b>total facility power</b> (IT load multiplied by Power Usage Effectiveness, PUE, including cooling and electrical losses), and <b>utility substation capacity</b>. AI computing capacity is normalized into <b>H100-equivalents (H100e)</b>—the dense tensor throughput of one NVIDIA H100 accelerator—and carries Epoch AI's explicit confidence ratings (<i>confirmed</i>, <i>likely</i>, or <i>speculative</i>). Mapped building footprints measure roof outlines in OpenStreetMap rather than total parcel acreage, and undisclosed fields always state <i>Not in our sources</i> rather than guessing. Full details live on our <a href=\"methodology.html\">methodology</a> and <a href=\"sources.html\">credits &amp; licences</a> pages.</p>"
            "<h2>Our editorial &amp; open-data approach</h2>"
            "<p>Hyperscale cloud and AI data centers underpin modern software, scientific computing, and digital commerce while simultaneously placing historic new demands on regional electric grids, transmission queues, municipal water basins, and rural land use. Our mission is to give engineers, utilities, investors, journalists, local officials, neighbors, and students the same verifiable physical facts—free of paywalls, login walls, or industry sponsorship—and let anyone download the underlying CSV and GeoJSON files on <a href=\"data.html\">Open Data</a> or <a href=\"contact.html\">submit a source-backed correction</a>.</p>"
            "<h2>Independence &amp; non-affiliation</h2>"
            "<p>ODC Matrix is an independent public reference project built by <a href=\"https://tenshisystems.com/\" target=\"_blank\" rel=\"noopener\">Tenshi Systems</a>. It has no commercial affiliation with, and receives no funding from, any data center developer, colocation REIT, hyperscale cloud provider, semiconductor manufacturer, electric utility, Epoch AI, or OpenStreetMap.</p>"
            "</div></section>"
        )
        return sub_once(page, r'<section class="band html-block"><div class="wrap"><h1>About ODC Matrix</h1>[\s\S]*?</div></section>', body, "about.html")

    if name == "methodology.html":
        totals = json.loads(archive.read("dc/summary.json"))
        sites = f'{totals["total"]:,}'
        countries = f'{len(totals["countries"]):,}'
        campuses = f'{totals["ai"]:,}'
        inner = (
            '<p class="dc-kicker">About the data · Reproducible pipeline</p>'
            "<h1>How ODC Matrix is built</h1>"
            '<p class="dc-lead">Every facility coordinate, megawatt rating, H100-equivalent GPU estimate, substation distance, and grid-carbon benchmark on ODC Matrix is compiled programmatically from open, auditable public datasets—with direct source links on every record and zero undisclosed guesswork.</p>'
            "<h2>What is in the catalogue</h2>"
            "<ul>"
            f"<li><b>{sites} data center sites across {countries} countries (OpenStreetMap ODbL):</b> our spatial compiler extracts every polygon, way, relation, and node tagged <code>telecom=data_center</code> or <code>building=data_center</code> worldwide. Because hyperscale campuses contain multiple adjacent server halls, individual mapped structures sitting within <b>300 meters</b> that share a normalized operator name (or carry unnamed auxiliary hall geometry) are clustered into a single unified campus record with summed roof area (m² / sq ft) and building count.</li>"
            f"<li><b>{campuses} frontier AI data center campuses (Epoch AI CC BY 4.0):</b> we integrate Epoch AI's audited database of large-scale AI supercomputing complexes, including active and master-planned facility power (MW/GW), IT power, NVIDIA H100-equivalent compute capacity, chip models, capital expenditure (2025 USD, shell + silicon), water estimates, owners, tenants, EPC builders, and dated construction timelines. Each Epoch AI campus is spatially matched to its underlying OpenStreetMap parcel when operator/owner and coordinates align within <b>3 kilometers</b>; unmapped or undisclosed rural parcels stand as dedicated AI records flagged <i>approximate</i> at town or county centroid precision.</li>"
            "<li><b>Hyperscale &amp; colocation operator fleets + SEC EDGAR capex:</b> operator names across 119 countries are normalized across spelling variants and scripts into canonical company profiles, paired with rolling four-quarter property-and-equipment capital expenditures pulled directly from SEC Form 10-K and 10-Q XBRL filings.</li>"
            "</ul>"
            "<h2>Context for each site</h2>"
            "<ul>"
            "<li><b>High-voltage substations &amp; power plants (OpenStreetMap):</b> great-circle haversine spatial joins link every data center to its nearest mapped transmission substation rated <b>60 kV or higher</b> (plus count of 60 kV+ and 230 kV+ substations within 10 km) and aggregate all mapped utility power plants of <b>1 MW or greater within 50 km</b> by fuel source. Straight-line proximity describes regional grid infrastructure, not confirmed electrical interconnection.</li>"
            "<li><b>Regional electricity generation mix, carbon &amp; tariffs:</b> national low-carbon electricity shares (nuclear, hydro, wind, solar, bioenergy) and gCO₂/kWh carbon intensity come from <b>Ember</b> (via Our World in Data); U.S. state generation mixes and average residential, commercial, and industrial ¢/kWh electricity prices come from the <b>U.S. Energy Information Administration (EIA)</b> Electric Power Monthly.</li>"
            "<li><b>Watershed stress &amp; county demographics:</b> point-in-basin spatial joins assign baseline water stress, projected 2050 water stress, drought risk, and riverine flood risk from the World Resources Institute's <b>Aqueduct 4.0</b> hydrological atlas, alongside U.S. Census Bureau <b>American Community Survey (ACS)</b> 5-year county population, median household income, and poverty benchmarks.</li>"
            "<li><b>Live wet-bulb weather &amp; grid telemetry:</b> opening any facility page fetches real-time ambient dry-bulb temperature, relative humidity, calculated Stull wet-bulb free-cooling regime, and wind speed from <b>Open-Meteo</b> (plus live Great Britain grid carbon intensity from NESO).</li>"
            "</ul>"
            "<h2>How often it changes</h2>"
            "<ul>"
            "<li><b>Global siting news &amp; U.S. county proposals:</b> refreshed automatically <b>twice daily</b> from GDELT publisher indexes, classified across ten regulatory, power, water, and construction topics, and deduplicated into county project logs.</li>"
            "<li><b>Facility catalogue, Epoch AI timelines &amp; SEC capex:</b> rebuilt regularly from upstream releases; every facility, market, and operator page displays its exact build timestamp, and downloadable CSV/GeoJSON bundles regenerate in lockstep.</li>"
            "<li><b>Client-side weather &amp; thermodynamic mode:</b> queried live in the visitor's browser whenever a facility profile opens.</li>"
            "</ul>"
            "<h2>Confidence &amp; known coverage limits</h2>"
            "<p>Public data center intelligence has two inherent asymmetries we surface candidly rather than paper over. First, <b>OpenStreetMap is volunteer-mapped, not ground-inspected</b>: dense markets in North America, Western Europe, and Japan are mapped down to individual chiller yards, whereas emerging markets or unmarked enterprise facilities may be undercounted until local contributors trace them. Second, commercial colocation and enterprise operators rarely disclose building megawatts or PUE publicly; therefore, verified MW/GW, GPU counts, and capex appear primarily on frontier AI campuses audited by Epoch AI through satellite measurement of cooling arrays, substation transformers, and permit filings (labeled <b>confirmed</b>, <b>likely</b>, or <b>speculative</b>).</p>"
            "<h2>What we deliberately exclude</h2>"
            "<p>We never scrape proprietary commercial directories or republish datasets whose terms restrict open redistribution (such as PeeringDB or commercial real-estate broker feeds), we never fabricate synthetic PUE/MW numbers to fill blank cells, and we never assign a confidential tenant or hyperscale owner to an NDA shell project without a cited public filing or credible journalistic source.</p>"
            "<h2>Submitting corrections &amp; primary sources</h2>"
            '<p>Spotted an outdated status, merged campus, newly energized substation, or missing data center? Send the page URL and a public source link (permit docket, utility filing, press release, or aerial coordinate) via our <a href="contact.html">contact &amp; corrections form</a>. Direct edits contributed to OpenStreetMap also flow automatically into subsequent catalogue builds.</p>'
            '<p class="dc-small">Open licenses: spatial facility catalogue © OpenStreetMap contributors (<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a>); frontier AI data centers, models &amp; hardware © Epoch AI (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>); watershed risk © WRI Aqueduct 4.0 (CC BY 4.0); national electricity © Ember / OWID (CC BY 4.0); U.S. EIA, SEC EDGAR &amp; Census Bureau data in the public domain. Full attribution on <a href="sources.html">Credits &amp; licences</a>.</p>'
        )
        return sub_once(page, r'(<div class="ai-read">)[\s\S]*?(</div></div></section>)', lambda m: m.group(1) + inner + m.group(2), "methodology.html")

    if name == "sources.html":
        extra = brief_block(
            "Open licensing & reuse guide",
            "How researchers, journalists, utilities, and educators can cite and reuse these datasets",
            "ODC Matrix is engineered specifically around open-license and public-domain primary sources so you can cite figures in academic papers, regulatory filings, newsroom graphics, and classroom labs without proprietary NDA restrictions.",
            [
                ("ODbL 1.0 spatial catalogue", [
                    "Global data center coordinates, building footprints, and mapped substation/power-plant proximities derive from OpenStreetMap under the Open Database License (ODbL 1.0).",
                    "You are free to map, analyze, and publish works from it provided you credit OpenStreetMap contributors and share adapted public databases under ODbL.",
                ]),
                ("CC BY 4.0 AI & climate intelligence", [
                    "Frontier AI campus megawatts, H100-equivalent accelerator counts, model FLOP curves, hardware specs (Epoch AI), global electricity mixes (Ember / Our World in Data), and river-basin water stress (WRI Aqueduct 4.0) carry Creative Commons Attribution 4.0 licenses.",
                    "Always cite the originating research institution alongside ODC Matrix when republishing charts or CSV extracts.",
                ]),
                ("Public-domain U.S. federal records", [
                    "Corporate capital-expenditure series (SEC EDGAR 10-K/10-Q), state electricity generation and ¢/kWh tariffs (U.S. EIA), county demographics (U.S. Census ACS), and USGS aerial tiles are U.S. public-domain records.",
                    "European Sentinel-2 satellite imagery is provided courtesy of Copernicus / ESA.",
                ]),
            ],
            [("ODbL 1.0", "OpenStreetMap spatial records"), ("CC BY 4.0", "Epoch AI, Ember & WRI Aqueduct"), ("Public domain", "SEC EDGAR, U.S. EIA & Census"), ("MIT / OFL", "Leaflet, Three.js & open typography")],
            [("Download CSV & GeoJSON datasets", "data.html"), ("Read build methodology", "methodology.html"), ("Terms of use", "terms.html"), ("Report an attribution update", "contact.html")],
        )
        page = sub_once(
            page,
            r"<p class=\"dc-lead\">[\s\S]*?</p>",
            '<p class="dc-lead">Every facility coordinate, gigawatt AI campus estimate, high-voltage substation overlay, electricity tariff, watershed score, and orbital time-lapse on ODC Matrix traces directly to an open-license or public-domain dataset. Review the full upstream attributions below, read our <a href="methodology.html">build methodology</a>, or download clean CSV and GeoJSON bundles on <a href="data.html">Open Data</a>.</p>',
            "sources.html lead",
        )
        return sub_once(page, r"(<p>Spotted a missing or outdated source\?[\s\S]*?</p>)", lambda m: m.group(1) + extra, "sources.html footer")

    if name == "data.html":
        page = sub_once(
            page,
            r"<p class=\"dc-lead\">[\s\S]*?</p>",
            '<p class="dc-lead">Download the complete open datasets powering ODC Matrix—including all <strong>3,634 mapped global colocation, cloud, carrier-hotel, enterprise, and AI data center sites</strong> (CSV &amp; GIS-ready GeoJSON), the <strong>101 frontier AI megacampuses</strong> with active/planned megawatts and H100-equivalent GPU fleets, and quarterly <strong>SEC EDGAR hyperscale capital expenditure</strong>—or generate a zero-dependency interactive map embed filtered to any country, U.S. state, county, or operator.</p>',
            "data.html lead",
        )
        extra = brief_block(
            "Dataset schemas & GIS integration",
            "Working with ODC Matrix CSV, GeoJSON, and live map embeds",
            "Our bulk downloads are formatted for immediate ingestion into Python/Pandas, R, QGIS, ArcGIS, DuckDB, PostGIS, and newsroom visualization pipelines.",
            [
                ("Spatial GIS & grid planning (GeoJSON / CSV)", [
                    "Both data-centers.csv and data-centers.geojson carry WGS84 (EPSG:4326) latitude/longitude coordinates, ISO-2 country codes, U.S. state and county FIPS-aligned names, mapped roof footprint (m²), build status, AI-campus flag, and direct OpenStreetMap element IDs.",
                    "Records flagged approximate (~) represent announced rural AI or hyperscale projects placed at municipal centroids pending public parcel geometry.",
                ]),
                ("Frontier AI & SEC capex analysis", [
                    "ai-campuses.csv provides facility-level active MW, planned ceiling MW, H100-equivalent compute, chip architectures, 2025-USD capital cost estimates, cooling water (MGD), owners, users, builders, and utility energy partners from Epoch AI.",
                    "company-capital-spending.csv tracks fiscal-year and quarterly GAAP property-and-equipment additions from SEC 10-K/10-Q filings across leading public cloud and colocation operators.",
                ]),
                ("Responsive iframe map embeds", [
                    "The map embed builder above outputs a lightweight, self-contained HTML iframe pointing to embed/map.html—pre-filtered to the entire world, a single country, a U.S. state or county, or one company's fleet.",
                    "Embedded pins link straight back to full facility profiles with zero tracking cookies inside the map frame.",
                ]),
            ],
            [("EPSG:4326", "WGS84 GIS GeoJSON projection"), ("UTF-8 CSV", "clean tabular schema"), ("ODbL + CC BY 4.0", "open research & newsroom reuse"), ("Zero-script iframe", "drop-in regional map embed")],
            [("Catalogue methodology", "methodology.html"), ("Credits & licences", "sources.html"), ("Interactive world map", "map.html"), ("Frontier AI campuses", "ai.html")],
        )
        return sub_once(page, r"(</ul>)(</div></section>)", lambda m: m.group(1) + extra + m.group(2), "data.html footer")

    if name == "contact.html":
        top_band = (
            '<section class="band html-block"><div class="wrap">'
            '<p class="dc-kicker">Public corrections &amp; dataset inquiries</p>'
            "<h1>Contact and corrections</h1>"
            '<p class="dc-lead">Help keep the open data center and AI infrastructure atlas accurate: report a missing colocation, cloud, or AI data center campus, submit an updated megawatt, operator, cooling, or construction-status correction backed by a public filing, share a utility or county zoning docket, or ask a technical question about our methodology and open datasets.</p>'
            '<p class="dc-small"> updating an existing facility? Include its profile URL from the <a href="directory.html">data center directory</a> or its <code>ODC-</code> facility ID. For dataset licenses and bulk CSV/GeoJSON exports, see <a href="sources.html">credits &amp; licences</a>, <a href="methodology.html">methodology</a>, and <a href="data.html">open data</a>.</p>'
            "</div></section>"
        )
        bottom_band = (
            '<section class="band html-block"><div class="wrap">'
            + brief_block(
                "Verification checklist",
                "What helps us verify a new data center, AI campus, or record update fastest",
                "Every update to ODC Matrix is checked against primary public documentation before publication so researchers, journalists, and planners can trust the audit trail.",
                [
                    ("1. Exact location or parcel reference", [
                        "Share the street address, county parcel ID, decimal latitude/longitude coordinates, or existing OpenStreetMap way/node URL—noting whether the building shell is operating, under active construction, or proposed.",
                    ]),
                    ("2. Operator, owner & workload class", [
                        "Clarify whether the facility is a multi-tenant colocation site, hyperscale cloud region, carrier hotel, enterprise hall, or high-density AI training/inference cluster—and distinguish the real-estate landlord from the compute tenant if both are public.",
                    ]),
                    ("3. Citable primary public source", [
                        "Include links to county planning-commission agendas, air-quality backup generator permits, utility interconnection filings, SEC disclosures, or official operator press releases so we can cite the source directly on the facility page.",
                    ]),
                ],
                [("1 business day", "typical editorial reply"), ("Public sources only", "no confidential NDA leaks"), ("OSM + Epoch AI", "upstream sync workflow")],
                [("Browse the directory", "directory.html"), ("How ODC Matrix is built", "methodology.html"), ("Download open data", "data.html")],
            )
            + "</div></section>"
        )
        page = sub_once(page, r'<section class="band html-block"><div class="wrap"><h1>Contact and corrections</h1>[\s\S]*?</div></section>', top_band, "contact.html top")
        return sub_once(page, r'(</form></div></section>)', lambda m: m.group(1) + bottom_band, "contact.html bottom")

    if name == "privacy.html":
        body = (
            '<section class="band html-block"><div class="wrap">'
            '<p class="dc-kicker">Site governance · Zero accounts, zero ad networks</p>'
            "<h1>Privacy</h1>"
            '<p class="dc-lead">ODC Matrix requires no user accounts, sells no subscriptions, runs no behavioral advertising networks, and keeps interactive lookups like ZIP-code radius searches and 3D Campus Studio saves strictly inside your own browser. We measure aggregate site traffic with Google Analytics and load open map tiles, satellite imagery, and live weather from public data providers as described below.</p>'
            "<h2>Visitor statistics</h2>"
            '<p>Google Analytics, loaded through Google Tag Manager, records aggregate interaction metrics: the facility, regional, or explainer pages you open, scroll depth, on-site directory searches, outbound source clicks, CSV/GeoJSON dataset downloads, video tour plays, and whether the contact form was initiated or submitted—alongside coarse browser, device-type, referrer, and approximate city/region metadata. It sets first-party <code>_ga</code> cookies that can persist for up to two years. Read <a href="https://policies.google.com/technologies/partner-sites" rel="noopener" target="_blank">how Google uses information from sites that use its services</a>.</p>'
            '<p>To opt out completely, block cookies for <code>odcmatrix.com</code> in your browser settings, use content-blocking extensions, or install <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener" target="_blank">Google\'s browser opt-out add-on</a>. Every map, directory filter, calculator, and 3D engineering tool on ODC Matrix functions identically without analytics cookies.</p>'
            "<h2>Messages you send</h2>"
            '<p>Submissions sent voluntarily through our <a href="contact.html">contact &amp; corrections form</a> deliver directly to the ODC Matrix editorial inbox. Your name and email address are used solely to verify submitted data-center corrections and reply to your inquiry—never added to marketing lists or shared with third parties.</p>'
            "<h2>Saved in your own browser</h2>"
            "<p>Your interface language preference, your four-site comparison shortlist, your ZIP-code radius lookups on What's Near Me (matched locally against U.S. Census files downloaded to your browser), and your saved hall designs and campaign progress in the 3D Campus Studio live exclusively in your browser's <code>localStorage</code>. None of that state is transmitted to our servers, and clearing site data in your browser erases it immediately.</p>"
            "<h2>Services that load as you browse</h2>"
            "<p>Certain interactive views fetch open data or imagery directly from external public services, which receive standard HTTP request headers (including your IP address) just like any web request: base map tiles from OpenStreetMap, orthoimagery and Sentinel-2 satellite layers from the U.S. Geological Survey (USGS) and EOX, freely licensed facility photography from Wikimedia Commons, live site dry-bulb and wet-bulb weather from Open-Meteo, Great Britain electricity carbon intensity from the NESO Carbon Intensity API, twice-daily siting news JSON feeds hosted on GitHub, and the interactive homepage 3D globe hosted on tenshisystems.com.</p>"
            "<h2>Questions</h2>"
            '<p>Reach the maintainers anytime via the <a href="contact.html">contact form</a>. Data licensing, attribution rules, and research disclaimers are detailed on our <a href="terms.html">terms of use</a> and <a href="sources.html">credits &amp; licences</a> pages.</p>'
            "</div></section>"
        )
        return sub_once(page, r'<section class="band html-block"><div class="wrap"><h1>Privacy</h1>[\s\S]*?</div></section>', body, "privacy.html")

    if name == "terms.html":
        body = (
            '<section class="band html-block"><div class="wrap">'
            '<p class="dc-kicker">Site governance · Open data &amp; research disclaimers</p>'
            "<h1>Terms</h1>"
            '<p class="dc-lead">ODC Matrix is published free of charge on an "as-is" and "as-available" basis for public information, journalism, academic research, infrastructure education, and community planning.</p>'
            "<h2>Accuracy, estimates &amp; non-reliance notice</h2>"
            "<p>Data center coordinates, building footprints, operational statuses, active and planned megawatt capacities, NVIDIA H100-equivalent AI accelerator counts, cooling water usage, capital costs, and nearby substation or power-plant metrics are compiled from open community and research sources—primarily OpenStreetMap, Epoch AI, the U.S. Energy Information Administration, Ember, WRI Aqueduct, SEC EDGAR, and GDELT-indexed news coverage. Figures frequently represent modelled estimates, volunteer aerial mapping, or master-planned ceilings that resize, delay, or cancel over time.</p>"
            "<p>Nothing on ODC Matrix constitutes professional electrical or mechanical engineering advice, utility interconnection assurance, legal land-use counsel, or investment/securities advice. Always verify primary regulatory filings, utility tariffs, and SEC disclosures directly before making engineering, real-estate, policy, or financial decisions.</p>"
            "<h2>Open data licensing &amp; attribution</h2>"
            '<p>We encourage wide reuse of our compiled datasets under their respective upstream open licenses: the global data center spatial catalogue is made available under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">Open Database License (ODbL 1.0)</a>, and frontier AI campus, model, and hardware tables from Epoch AI are available under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons Attribution 4.0 (CC BY 4.0)</a>. Original ODC Matrix editorial explainers, 3D Campus Studio software, graphics, and brand assets remain © ODC Matrix / Tenshi Systems. Review complete attribution requirements on <a href="sources.html">Credits &amp; licences</a>, download bulk files on <a href="data.html">Open Data</a>, and read our <a href="privacy.html">Privacy Policy</a>.</p>'
            "<h2>Trademarks &amp; third-party names</h2>"
            '<p>Company, cloud, colocation, and hardware names (including Amazon Web Services, Google, Microsoft, Meta, Oracle, NVIDIA, AMD, Equinix, Digital Realty, and others) appear strictly for factual identification of data center operators, owners, and semiconductor specifications. ODC Matrix is independent and unaffiliated with any listed operator. Questions or takedown/correction requests may be sent via our <a href="contact.html">contact form</a>.</p>'
            "</div></section>"
        )
        return sub_once(page, r'<section class="band html-block"><div class="wrap"><h1>Terms</h1>[\s\S]*?</div></section>', body, "terms.html")

    if name == "careers.html":
        page = sub_once(
            page,
            r"<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"dc-jobs\">)",
            '<p class="dc-lead">Contrary to tech-industry stereotypes, almost nobody working inside a physical cloud or AI data center writes application software. '
            "Keeping 100-megawatt to gigawatt server campuses running at 99.99%+ uptime requires critical-facilities engineers, medium- and high-voltage electricians, "
            "liquid-cooling and chiller mechanics, high-count optical fiber splicers, hardware rack technicians, NOC network engineers, and thousands of union "
            r"construction tradespeople. Explore the core roles, daily shift realities, and entry pathways below.</p>\1",
            "careers.html lead",
        )
        extra = brief_block(
            "AI era skills & training pathways",
            "How gigawatt AI liquid cooling and high-voltage campuses are reshaping data center careers",
            "The shift from 8 kW air-cooled enterprise server rooms to 120+ kW liquid-cooled AI megacampuses has created acute national shortages across electrical, hydronic-cooling, and optical-cabling trades.",
            [
                ("Direct-to-chip liquid cooling & CDU hydronics", [
                    "Technicians who understand closed-loop water chemistry, micro-filtration (preventing clog inside 50-micron GPU cold-plate channels), sanitary stainless-steel piping, leak-detection telemetry, and Coolant Distribution Unit (CDU) commissioning command rapidly rising premiums.",
                    "Naval nuclear propulsion veterans, maritime engine-room mechanics, industrial chiller technicians, and process-plant operators transition smoothly into critical-facilities teams.",
                ]),
                ("Medium-voltage switching & BMS/EPMS automation", [
                    "Operating 13.8–34.5 kV campus rings, 345 kV substation interfaces, lithium-ion UPS banks, and automated generator paralleling switchgear requires rigorous Lockout/Tagout (LOTO), NFPA 70E arc-flash discipline, and Method of Procedure (MOP) adherence.",
                    "Familiarity with Building Management Systems (BMS) and Electrical Power Monitoring Systems (EPMS) bridges hands-on trade licenses into senior chief-engineer tracks.",
                ]),
                ("800G optical fabrics & community-college pipelines", [
                    "Inside an AI training hall, a single 72-GPU rack cluster connects thousands of single-mode and multi-fiber push-on (MPO/MTP) optical trunks for 400G/800G InfiniBand and RoCEv2 fabrics—making clean fiber inspection, splicing, and GPU tray diagnostics essential.",
                    "Community colleges across Virginia, Texas, Ohio, Arizona, Georgia, Washington, and the Midwest now co-design 12-to-24-week paid internships and associate certificates directly with hyperscale and colocation employers.",
                ]),
            ],
            [("24/7 × 12-hr", "typical Panama shift rotation"), ("MOP / SOP", "zero-downtime switching discipline"), ("NFPA 70E + EPA 608", "core electrical & HVAC credentials"), ("3D Engineer Mode", "practice rack & cooling ops here")],
            [("Practice shifts in 3D Studio", "studio/index.html"), ("Inside an AI data center", "inside.html"), ("Field guide to hall equipment", "field-guide.html"), ("Data center glossary", "glossary.html")],
        )
        return sub_once(
            page,
            r'(<p>See how it all fits together in <a href="inside\.html">Inside a data center</a>[\s\S]*?</p>)',
            lambda m: m.group(1) + extra,
            "careers.html footer",
        )

    if name == "glossary.html":
        return sub_once(
            page,
            r'<section class="band html-block"><div class="wrap"><p class="dc-kicker">The AI hub · Reference</p><h1>Glossary</h1>[\s\S]*?</div></section>',
            build_glossary_html(),
            "glossary.html",
        )

    if name == "companies.html":
        page = sub_once(
            page,
            r'(<header class="dc-head"><p class="dc-kicker">Directory</p><h1>Data center companies</h1><p class="dc-lead">)(\d+) companies that run two or more of the sites in our catalogue, from the cloud giants to local operators\.(</p></header>)',
            r"\1<strong>\2 hyperscale cloud platforms, global colocation REITs, GPU neoclouds, telecom carriers, and regional operators</strong> running two or more mapped data center campuses in our global catalogue—paired with rolling four-quarter SEC EDGAR infrastructure capital expenditures and active siting coverage.\3",
            "companies.html lead",
        )
        page = sub_once(
            page,
            r'(<section class="dc-co-race"><h2>The spending race</h2><p>)What the public companies behind the biggest data center fleets spent on buildings and equipment over their last four reported quarters: (\$[\d.,]+ billion) between them\. Most of it is data centers, servers and AI chips\.(</p>)',
            r"\1Combined four-quarter property-and-equipment capital expenditure across the public companies building the world's largest cloud, colocation, and AI data center fleets: <strong>\2</strong> over their latest four reported quarters—overwhelmingly directed into powered data halls, 345 kV electrical yards, liquid-cooling plants, custom optical networks, and millions of AI accelerators.\3",
            "companies.html spending race",
        )
        extra = brief_block(
            "Industry market structure",
            "How hyperscalers, colocation REITs, and AI neoclouds divide the physical stack",
            "Modern AI and cloud infrastructure rarely sits on a single balance sheet: a hyperscale lab may train a model on GPUs leased from a neocloud inside a powered shell owned by a colocation REIT.",
            [
                ("Hyperscale cloud & frontier AI builders", [
                    "Amazon Web Services, Microsoft, Google, Meta, and Oracle design, own, and operate multi-hundred-megawatt regional cloud campuses and gigawatt AI training complexes—while also leasing wholesale halls in capacity-constrained metros.",
                ]),
                ("Retail & wholesale colocation operators", [
                    "Global colocation providers led by Equinix, Digital Realty, NTT, QTS, CyrusOne, Vantage, Aligned, and Switch build carrier-neutral interconnection hubs and 50–500 MW build-to-suit powered campuses leased on 10-to-15-year megawatt contracts.",
                ]),
                ("Specialized GPU neoclouds & sovereign fleets", [
                    "AI-native cloud operators such as CoreWeave—alongside sovereign AI partnerships in the Middle East, Europe, and Asia—deploy ultra-dense liquid-cooled NVIDIA GPU clusters inside high-power colocation and retrofitted industrial sites.",
                ]),
            ],
            [("SEC 10-K / 10-Q", "audited GAAP capex filings"), ("2+ mapped sites", "operator inclusion threshold"), ("Owner ≠ Tenant", "colocation lease separation")],
            [("Who owns the AI compute", "compute.html"), ("All 101 frontier AI campuses", "ai.html"), ("Full site directory", "directory.html"), ("Daily operator news", "news.html")],
        )
        return sub_once(
            page,
            r'(<p class="dc-small dc-updated">)',
            lambda m: extra + m.group(1),
            "companies.html footer",
        )

    if name == "history.html":
        page = sub_once(
            page,
            r'(<p class="dc-kicker">The AI hub · History</p><h1>A history of data centers, the cloud and AI</h1><p class="dc-lead">)[\s\S]*?(</p>)',
            r"\1Today's liquid-cooled, gigawatt-scale AI data center megacampuses are the convergence of an eighty-year physical engineering story that began with ENIAC's 150-kilowatt room of glowing vacuum tubes in 1946. Three distinct technological lineages run through every decade below—and have now fused into a single heavy industry: <strong>the mission-critical electrical and cooling buildings that house computers</strong>, <strong>the packet-switched optical networks and carrier hotels that link them</strong>, and <strong>the exponential scaling of neural-network AI compute</strong>.\2",
            "history.html lead",
        )
        extra = brief_block(
            "Eight decades in four physical shifts",
            "How computing density jumped ten-thousand-fold from vacuum-tube rooms to AI factories",
            "Across every era on the timeline above, breakthroughs in silicon packaging immediately forced a redesign of building power distribution, cooling media, and geographic siting.",
            [
                ("1946–1997: Machine rooms & raised floors", [
                    "From 150 kW vacuum-tube calculators to chilled-water IBM System/360 mainframes and corporate Unix rooms, computing lived inside institutional basements and raised-floor plenums serving single enterprises.",
                ]),
                ("1998–2020: Carrier hotels & warehouse cloud", [
                    "Commercialization of the internet and hyperscale cloud (Google, AWS, Azure) standardized 10–50 MW multi-hall campuses around cheap commodity x86 racks, hot/cold aisle air economizers, and global fiber backbones.",
                ]),
                ("2022–2026+: Gigawatt liquid-cooled AI campuses", [
                    "Transformer scaling laws pushed single cabinets from 8 kW of air-cooled web CPUs to 120+ kW rack-scale NVLink GPU domains—turning data centers into gigawatt electrical and liquid-cooling infrastructure projects.",
                ]),
            ],
            [("1946: 150 kW", "ENIAC vacuum-tube hall"), ("2006: Cloud era", "AWS EC2 & S3 launch"), ("2012: AlexNet", "GPU deep-learning inflection"), ("2026: 1–2.8 GW", "single-site frontier AI campuses")],
            [("AI models FLOP timeline", "models.html"), ("Frontier AI campuses", "ai.html"), ("The data center debate", "debate.html"), ("Field guide: racks then & now", "field-guide.html")],
        )
        return sub_once(
            page,
            r'(<p class="ai-note"><b>See it in numbers:</b>)',
            lambda m: extra + m.group(1),
            "history.html synthesis",
        )

    if name == "debate.html":
        page = sub_once(
            page,
            r'(<p class="dc-kicker">The AI hub · The debate</p><h1>The data center debate</h1><p class="dc-lead">)[\s\S]*?(</p>)',
            r"\1Few categories of industrial infrastructure have moved from quiet commercial zoning into the center of national energy, water, tax, and land-use politics as rapidly as hyperscale cloud and AI data centers. Here is the full, evidence-cited case for and against gigawatt data center construction—defined precisely, laid out side by side across grid electricity, residential power bills, cooling watersheds, local tax abatements, diesel air permits, and acoustic setbacks.\2",
            "debate.html lead",
        )
        extra = brief_block(
            "2026 policy & regulatory synthesis",
            "How states, utilities, and counties are rewriting the rules for gigawatt AI campuses",
            "Across public utility commissions and county boards, permitting is shifting away from unconditional yes-or-no battles toward enforceable technical conditions.",
            [
                ("Ring-fenced large-load utility tariffs", [
                    "Regulators in PJM, ERCOT, MISO, and state PUCs increasingly mandate minimum 75%–85% demand ratchets, multi-decade contracts, and upfront transmission collateral so household ratepayers never absorb stranded grid costs.",
                ]),
                ("Zero-water-evaporation & clean-backup rules", [
                    "Water-stressed municipalities in the Southwest, Midwest, and Europe now condition zoning approval on closed-loop dry or direct-to-chip liquid cooling (near-zero WUE) and Tier 4 low-emission or battery/gas backup systems.",
                ]),
                ("Transparent fiscal & acoustic covenants", [
                    "Modern host-community agreements tie any sales-tax incentive to verified capital outlays, enforce 45–50 dBA nighttime property-line noise caps, and preserve agricultural buffers outside designated industrial power corridors.",
                ]),
            ],
            [("Large-load tariffs", "ratepayer cost-isolation rules"), ("Closed-loop WUE ~0", "dry/liquid cooling mandates"), ("45–50 dBA night", "property-line acoustic standard")],
            [("Proposed U.S. county projects", "projects.html"), ("Noise & district heat reuse", "neighbors.html"), ("What's near me (ZIP lookup)", "near.html"), ("Daily siting & moratorium news", "news.html")],
        )
        return sub_once(
            page,
            r'(<p class="dc-small">Sources:)',
            lambda m: extra + m.group(1),
            "debate.html synthesis",
        )

    return page


def upgrade_catalogue(name, page):
    """Append non-destructive, data-center & AI infrastructure context outside .dc-record/.dc-place/.dc-company so dc.js hydration preserves it."""
    if '<p class="dc-small dc-updated">' not in page:
        return page

    if name.startswith("data-center-"):
        is_ai = '<p class="dc-kicker">AI campus' in page
        if is_ai:
            note = (
                '<section class="mx-cat-note" aria-label="About frontier AI campus metrics">'
                "<h2>Reading this frontier AI data center campus profile</h2>"
                "<p>This facility is one of the global <strong>frontier artificial intelligence megacampuses</strong> audited from Epoch AI and OpenStreetMap public records. "
                "<strong>Facility power (MW / GW)</strong> reflects total electrical demand including cooling and UPS distribution losses (PUE), whereas <strong>IT power</strong> measures electricity reaching AI server racks directly; "
                "<strong>H100-equivalents (H100e)</strong> normalize heterogeneous GPU, TPU, and custom AI accelerator fleets to the dense tensor compute of one NVIDIA H100 chip.</p>"
                "<p>Substation voltages (60–500+ kV) and 50 km power-plant totals show surrounding transmission and generation infrastructure rather than confirmed private interconnections, and WRI Aqueduct 4.0 scores measure river-basin water stress. "
                "Line this campus up against three others in Compare, or launch its planned megawatt load directly inside our 3D Campus Studio.</p>"
                '<div class="mx-brief-links"><a href="ai.html">All 101 AI campuses →</a><a href="compare.html">Compare sites side by side →</a><a href="campus-3d.html">3D Campus Studio →</a><a href="calculators.html">Power &amp; GPU calculators →</a><a href="methodology.html">Methodology →</a></div>'
                "</section>"
            )
        else:
            note = (
                '<section class="mx-cat-note" aria-label="About data center profile metrics">'
                "<h2>Reading this data center infrastructure profile</h2>"
                "<p>This facility profile combines spatial building geometry mapped in <strong>OpenStreetMap</strong>—covering colocation data centers, carrier-hotel interconnection hubs, hyperscale cloud availability zones, and enterprise server halls—with surrounding electrical-grid and watershed telemetry. "
                "Mapped footprints measure building roof outlines (m² / sq ft) rather than total parcel acreage, and commercial colocation or enterprise megawatt capacities appear as <em>Not in our sources</em> unless verified in open public filings.</p>"
                "<p>Nearby 60–500+ kV transmission substations, 50 km utility power plants, Ember/EIA grid carbon intensity, WRI Aqueduct 4.0 river-basin water stress, and live Open-Meteo wet-bulb cooling regimes describe the local operating environment around the site.</p>"
                '<div class="mx-brief-links"><a href="directory.html">Global data center directory →</a><a href="compare.html">Compare up to 4 sites →</a><a href="inside.html">Inside an AI &amp; cloud data center →</a><a href="methodology.html">Methodology →</a></div>'
                "</section>"
            )
        return page.replace('<p class="dc-small dc-updated">', note + '<p class="dc-small dc-updated">', 1)

    if name.startswith("data-centers-in-"):
        note = (
            '<section class="mx-cat-note" aria-label="About regional data center market data">'
            "<h2>How regional data center &amp; AI capacity is tracked here</h2>"
            "<p>This regional infrastructure guide aggregates every mapped colocation facility, carrier-neutral internet exchange, hyperscale cloud campus, enterprise server hall, and <strong>frontier AI data center megacampus</strong> within this jurisdiction. "
            "Adjacent halls within 300 meters operated by the same company are consolidated into a single campus record so multi-building cloud and AI complexes are counted accurately.</p>"
            "<p>Electricity generation mixes, low-carbon shares, and ¢/kWh industrial power tariffs reflect state (U.S. EIA) or national (Ember) grid baselines rather than bilateral operator Power Purchase Agreements (PPAs). Cross-check active local rezoning hearings, utility dockets, and moratoriums in our daily trackers below.</p>"
            '<div class="mx-brief-links"><a href="places.html">All countries, states &amp; counties →</a><a href="near.html">ZIP-code radius lookup →</a><a href="projects.html">Proposed U.S. projects →</a><a href="learn-siting.html">Where data centers go, and why →</a></div>'
            "</section>"
        )
        return page.replace('<p class="dc-small dc-updated">', note + '<p class="dc-small dc-updated">', 1)

    if name.endswith("-data-centers.html") and name != "learn-data-centers.html":
        note = (
            '<section class="mx-cat-note" aria-label="About operator fleet tracking">'
            "<h2>How operator data center fleets &amp; AI compute are compiled</h2>"
            "<p>Operator profiles group every facility mapped under this company's name in OpenStreetMap alongside any <strong>frontier AI training and inference megacampuses</strong> attributed to the company as owner or compute tenant by Epoch AI. "
            "In cloud and AI infrastructure, physical ownership and silicon tenancy frequently split: hyperscalers and AI labs operate wholly owned campuses while also leasing megawatts inside wholesale colocation halls that remain tagged under the colocation landlord.</p>"
            "<p>Where the parent company reports public GAAP financials to the U.S. SEC (Form 10-K and 10-Q), capital-expenditure charts reflect whole-company property-and-equipment additions excluding finance leases.</p>"
            '<div class="mx-brief-links"><a href="companies.html">All companies &amp; capex rankings →</a><a href="compute.html">Who owns the AI compute →</a><a href="ai.html">Frontier AI campuses →</a><a href="news.html">Operator siting news →</a></div>'
            "</section>"
        )
        return page.replace('<p class="dc-small dc-updated">', note + '<p class="dc-small dc-updated">', 1)

    return page
