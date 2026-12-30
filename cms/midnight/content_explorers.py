"""Descriptive AI & data center content upgrades for the 10 interactive explorer, visual, 3D & calculator pages."""
import re


def brief_block(kicker, heading, lead, cards, specs=(), links=(), cols=3):
    grid_cls = "mx-brief-grid mx-cols-2" if cols == 2 else "mx-brief-grid"
    card_html = "".join(
        '<article class="mx-brief-card"><h3>' + t + "</h3>"
        + "".join("<p>" + p + "</p>" for p in paras)
        + "</article>"
        for t, paras in cards
    )
    spec_html = (
        '<div class="mx-spec-row">'
        + "".join(f'<span class="mx-spec-pill"><b>{k}</b> {v}</span>' for k, v in specs)
        + "</div>"
        if specs else ""
    )
    link_html = (
        '<div class="mx-brief-links">'
        + "".join(f'<a href="{u}">{t} →</a>' for t, u in links)
        + "</div>"
        if links else ""
    )
    return (
        f'<section class="mx-brief">'
        f'<p class="mx-kicker">{kicker}</p>'
        f"<h2>{heading}</h2>"
        f'<p class="mx-brief-lead">{lead}</p>'
        f'<div class="{grid_cls}">{card_html}</div>'
        f"{spec_html}{link_html}</section>"
    )


def sub_once(page, pattern, repl, label):
    fn = repl if (callable(repl) or re.search(r"\\[1-9]", repl)) else (lambda _: repl)
    out, n = re.subn(pattern, fn, page, count=1)
    if n != 1:
        raise ValueError(f"Explorer content anchor changed: {label}")
    return out


def upgrade_explorer(name, page):
    if name == "learn-cloud.html":
        page = sub_once(
            page,
            r"<h1>How the cloud physically works</h1><p class=\"dc-lead\">[\s\S]*?</p><div class=\"dc-cloudwalk\"></div><p>Next:[\s\S]*?</p>",
            "<h1>How the cloud physically works</h1>"
            '<p class="dc-lead">“The cloud” is not in the sky—it is an industrial network of physical colocation carrier hotels, '
            "hyperscale data centers, subsea optical cables, metro dark-fiber rings, and high-density server halls. Trace a single photo upload or "
            "AI prompt from your phone's 5G radio antenna through Internet Exchange Points (IXPs) to the NVMe flash drives and GPU inference racks "
            "where it is processed and replicated, watching speed-of-light milliseconds accumulate at every hop.</p>"
            '<div class="dc-cloudwalk"></div>'
            + brief_block(
                "End-to-end physical network architecture",
                "From cell tower and carrier hotel to hyperscale availability zone",
                "Every cloud request and real-time AI inference token traverses four distinct layers of physical telecom and data center infrastructure in under a tenth of a second.",
                [
                    ("1. Radio edge & metro dark fiber", [
                        "Your phone transmits encrypted packets over 5G or Wi-Fi spectrum to a nearby cell-site baseband unit or home fiber terminal (ONT). From the base of the tower, single-mode glass fiber carries laser pulses into metropolitan collector rings.",
                        "Light travels through silica optical fiber at roughly 200,000 km/s—about two-thirds its speed in a vacuum—imposing a hard physical latency floor of ~1 millisecond of round-trip delay for every 100 kilometers of cable route.",
                    ]),
                    ("2. Carrier hotels & Internet Exchange Points", [
                        "Metro fiber converges on downtown carrier-hotel data centers (such as 60 Hudson Street in New York, One Wilshire in Los Angeles, Equinix Ashburn, or DE-CIX Frankfurt) where hundreds of broadband ISPs, subsea cables, and cloud backbones physically cross-connect inside secured meet-me rooms.",
                        "High-capacity optical routers hand packets directly onto a hyperscale cloud provider's private Dense Wavelength Division Multiplexing (DWDM) backbone—or across armored submarine fiber-optic cables resting on the ocean floor.",
                    ]),
                    ("3. Availability zones, storage quorum & AI racks", [
                        "Inside a regional hyperscale cloud campus, requests hit load balancers and split across multiple physically isolated data halls (Availability Zones) fed by independent utility substations and backup diesel generators.",
                        "Uploaded files are erasure-coded across redundant NVMe SSD storage racks so an entire building can lose power without losing a byte, while AI prompts route to liquid-cooled GPU or TPU inference clusters that stream tokens back across the same fiber path.",
                    ]),
                ],
                [("~200,000 km/s", "speed of light in glass fiber"), ("~1 ms / 100 km", "round-trip optical latency floor"), ("3+ AZs", "redundant halls per cloud region"), ("DWDM", "multi-wavelength subsea & long-haul fiber")],
                [("Inside an AI data center", "inside.html"), ("What runs here? (workloads & cables)", "what-runs-here.html"), ("Speed-of-light latency calculator", "calculators.html"), ("Data center glossary", "glossary.html")],
            ),
            "learn-cloud.html",
        )
        return page

    if name == "remarkable.html":
        page = sub_once(
            page,
            r"<h1>Remarkable data centers</h1><p class=\"dc-lead\">[\s\S]*?</p><div class=\"dc-remarkable\"></div><p class=\"dc-small\">[\s\S]*?</p>",
            "<h1>Remarkable data centers</h1>"
            '<p class="dc-lead">Most modern hyperscale and AI data centers are windowless precast-concrete industrial halls sited along suburban '
            "highway corridors or rural 345 kV transmission lines. These facilities break the mold: production server clusters running inside Cold War "
            "nuclear granite bunkers, subterranean limestone and iron mines, Art Deco Manhattan telegraph skyscrapers, deconsecrated stone chapels, "
            "Nordic paper mills cooled by Baltic seawater, and pressurized subsea capsules on the ocean floor.</p>"
            '<div class="dc-remarkable"></div>'
            + brief_block(
                "Extreme siting & thermal engineering",
                "Why engineers build data centers underground, underwater, and inside historic landmarks",
                "Unusual data center architecture is rarely decorative: geology, natural water temperatures, blast protection, and century-old telecom rights-of-way solve real engineering problems in cooling efficiency, security, and network latency.",
                [
                    ("Subterranean mines & bedrock bunkers", [
                        "Deep limestone quarries, retired Norwegian fjord munitions tunnels, and Swedish civil-defense granite caverns provide natural electromagnetic shielding, physical security, and year-round ambient rock temperatures near 10–14 °C.",
                        "Stable underground thermal mass lowers mechanical chiller loads and power usage effectiveness (PUE), making cavern facilities prized for sovereign archives, banking disaster recovery, and high-security colocation.",
                    ]),
                    ("Historic carrier hotels & urban landmarks", [
                        "Buildings like 60 Hudson Street in Lower Manhattan began in the 1930s as Western Union telegraph hubs with reinforced floor slabs and municipal conduit vaults radiating beneath city streets.",
                        "Because fiber-optic carriers followed those exact underground duct rights-of-way decades later, historic telecom towers evolved into the world's densest low-latency interconnection and financial-exchange data centers.",
                    ]),
                    ("Seawater cooling, district heat & subsea vessels", [
                        "Converting coastal industrial sites—like Google's Hamina paper mill in Finland—lets operators pump cold deep-water seawater through titanium plate heat exchangers while exporting warm server water into municipal district heating.",
                        "Experimental subsea pressure vessels (such as Microsoft's Project Natick off Orkney) tested factory-sealed, nitrogen-filled server tubes cooled passively by ocean currents with lower hardware failure rates than air-breathing halls.",
                    ]),
                ],
                [("10–14 °C", "typical deep subterranean rock temp"), ("PUE ~1.07–1.15", "seawater & fjord free cooling"), ("Meet-me rooms", "historic urban carrier hotels"), ("District heat", "server waste-heat recovery")],
                [("Noise & district heat reuse", "neighbors.html"), ("Cooling & water explained", "learn-cooling.html"), ("World data center map", "map.html"), ("Suggest a remarkable site", "contact.html")],
            ),
            "remarkable.html",
        )
        return page

    if name == "near.html":
        page = sub_once(
            page,
            r"<h1>What data centers are near me\?</h1><p class=\"dc-lead\">[\s\S]*?</p><div class=\"dc-nearme\"></div><p class=\"dc-small\">[\s\S]*?</p>",
            "<h1>What data centers are near me?</h1>"
            '<p class="dc-lead">Enter any U.S. ZIP code, town, or city to generate an instant local data center and AI infrastructure briefing: '
            "every mapped colocation facility, cloud hall, telecom hub, and frontier AI megacampus within your chosen radius, who operates them, "
            "what is under construction, active county rezoning proposals in local news, nearby high-voltage substations, and your state's electricity "
            "generation mix and industrial rates—ready to print as a clean one-page reference for a council hearing, newsroom, or classroom.</p>"
            '<div class="dc-nearme"></div>'
            '<p class="dc-small">Privacy-first lookup: your ZIP code or city is matched locally in your browser against U.S. Census Bureau gazetteer files and never transmitted to a server. Covers all 50 U.S. states; outside the United States, explore the <a href="map.html">global interactive map</a> or <a href="places.html">country profiles</a>.</p>'
            + brief_block(
                "Local siting & community guide",
                "How to interpret data centers and proposed AI campuses near your community",
                "Not every data center near a town has the same electrical footprint, acoustic profile, water demand, or local tax impact. Distinguishing a 5 MW regional colocation building from a 500 MW hyperscale AI training campus is the first step in reading local filings.",
                [
                    ("Retail colocation vs. hyperscale & AI campuses", [
                        "Smaller urban and suburban facilities (1–20 MW) typically serve regional hospitals, banks, telecom carriers, and cloud edge caches; they occupy a single commercial parcel and draw power from standard distribution feeders.",
                        "Hyperscale cloud regions and frontier AI training campuses (100 MW to 1+ GW) span hundreds of acres with multiple 200,000+ sq ft data halls, dedicated 138–500 kV utility substations, dozens of backup diesel generators, and high-density liquid or evaporative cooling plants.",
                    ]),
                    ("Checking grid, tariff & watershed baselines", [
                        "Each local briefing pairs nearby facilities with your state's U.S. Energy Information Administration (EIA) generation mix, carbon intensity, and residential versus industrial electricity prices (¢/kWh).",
                        "When evaluating a newly proposed project, ask utilities and county planners whether interconnection upgrades are isolated inside a dedicated large-load tariff—protecting household ratepayers—and whether cooling relies on closed-loop dry/liquid loops or municipal potable water.",
                    ]),
                    ("Verifying early-stage county zoning proposals", [
                        "Proposed projects surfaced below the radius map come from daily local journalism tracking planning-commission dockets, NDA code-named development entities, tax-abatement hearings, and moratorium votes.",
                        "If an existing facility near your neighborhood is missing from OpenStreetMap or has changed operator, open its record or send us a public permit or parcel link to update the open catalogue.",
                    ]),
                ],
                [("100% browser-local", "U.S. Census ZIP geocoding"), ("1–20 MW vs. 100+ MW", "metro edge vs. hyperscale AI"), ("EIA state tariffs", "residential & industrial ¢/kWh"), ("Printable brief", "1-page council & classroom sheet")],
                [("Proposed U.S. county projects", "projects.html"), ("Noise & district heat guide", "neighbors.html"), ("The data center debate", "debate.html"), ("Field guide: what you see from the road", "field-guide.html")],
            ),
            "near.html",
        )
        return page

    if name == "field-guide.html":
        page = sub_once(
            page,
            r"<h1>Field guide to data centers</h1>[\s\S]*?<p>More on what happens inside:[\s\S]*?</p>",
            "<h1>Field guide to data centers</h1>"
            '<p class="dc-lead">Data centers seldom wear large corporate signs, yet their electrical, mechanical, and fiber-optic hardware makes them '
            "unmistakable once you know where to look. Use this visual spotter's guide to identify what you can see from the public perimeter—from "
            "high-voltage substation dead-end towers, N+1 backup diesel generator yards, and evaporative cooling plumes to dual-entry fiber vaults—and "
            "then step inside the hall to see how a standard 42U server cabinet evolved into a 120-kilowatt liquid-cooled AI supercomputing rack.</p>"
            "<h2>Outside: what you can see from the road</h2>"
            "<p>Walk or drive past a modern cloud or AI data center campus and nearly all visible machinery outside the concrete shell serves one of three missions: stepping utility electricity down from transmission voltage, guaranteeing instant backup power if the grid trips, or rejecting tens of megawatts of server waste heat to the atmosphere.</p>"
            '<div class="dc-fieldguide"></div>'
            "<h2>Inside: one rack, then and now</h2>"
            "<p>Inside the white space, servers slide onto standardized 19-inch mounting rails measured in rack units (<strong>1U = 1.75 inches</strong>), typically inside a 42U to 48U steel cabinet. While the outer cabinet dimensions barely changed over twenty years, the silicon, copper busbars, optical transceivers, and liquid-cooling manifolds packed inside have transformed completely—jumping from 4–8 kW of air-cooled web servers to <strong>100–130+ kW rack-scale AI accelerators</strong>.</p>"
            '<div class="dc-racks"></div>'
            + brief_block(
                "Perimeter-to-rack identification reference",
                "Three physical clues that reveal a facility's workload and cooling generation",
                "Even from outside the security fence, external mechanical and electrical equipment reliably indicates a facility's approximate megawatt scale and whether it was engineered for traditional cloud colocation or high-density AI clusters.",
                [
                    ("Substation voltage & generator count", [
                        "An on-parcel switchyard with tall lattice dead-end structures, oil-filled step-down transformers, and dual high-voltage utility lines signals a 50 MW to multi-hundred-megawatt hyperscale or AI campus rather than a distribution-fed enterprise room.",
                        "Counting exterior generator enclosures offers a quick capacity rule of thumb: modern data-center diesel and natural-gas gensets typically rate at 2.0 to 3.25 MW each (with N+1 or 2N spares), placing a 20-generator yard around 35–50 MW of critical load.",
                    ]),
                    ("Evaporative plumes vs. closed-loop dry coolers", [
                        "Visible white vapor plumes rising on crisp winter mornings indicate open evaporative cooling towers shedding heat by evaporating water—lowering electrical PUE while consuming municipal or reclaimed water.",
                        "Long banks of flat or V-bank radiator fans without vapor plumes point to closed-loop air-cooled chillers or adiabatic dry coolers, paired increasingly with indoor Coolant Distribution Units (CDUs) feeding direct-to-chip cold plates on AI GPUs.",
                    ]),
                    ("Dual-path fiber manholes & security setbacks", [
                        "Look along the right-of-way at opposite corners of the parcel for color-coded telecom handholes and concrete fiber vaults: Tier III+ and hyperscale campuses bring long-haul dark fiber in from at least two geographically diverse street routes so a single backhoe strike never isolates the hall.",
                        "K-rated anti-ram fencing, bermed setbacks, biometric mantraps, and windowless precast concrete tilt-up panels protect both physical servers and multi-hundred-million-dollar GPU clusters inside.",
                    ]),
                ],
                [("1U = 1.75 in", "42U–48U standard rack height"), ("2.0–3.25 MW", "typical backup generator rating"), ("5 kW → 120+ kW", "cloud air rack to liquid AI rack"), ("Dual fiber vaults", "diverse carrier entry paths")],
                [("Inside a data center (interactive)", "inside.html"), ("3D Campus Studio & rack builder", "campus-3d.html"), ("Cooling & water explained", "learn-cooling.html"), ("AI chips, explained", "learn-chips.html")],
            ),
            "field-guide.html",
        )
        return page

    if name == "satellite.html":
        page = sub_once(
            page,
            r"<h1>AI campuses from space</h1>[\s\S]*?<div class=\"dc-satgallery\"></div>",
            "<h1>AI campuses from space</h1>"
            '<p class="dc-lead">Watch the world\'s largest gigawatt-class AI data center campuses rise out of cropland, pine forest, industrial brownfields, '
            "and desert scrub through multi-year orbital time-lapses. Every sequence is assembled from cloud-free passes of the European Space Agency's "
            "<strong>Sentinel-2 multispectral satellites</strong>—tracking real physical construction from initial mass grading to energized data halls "
            "and high-voltage switchyards.</p>"
            "<p>Each frame locks onto an identical <strong>4.4 km × 4.4 km ground window</strong> centered on the AI campus with a calibrated 1-kilometer scale bar, so you can compare multi-building footprints across Texas, Ohio, Indiana, Louisiana, Oklahoma, Virginia, Arizona, and international corridors on one true physical scale. At 10-meter spatial resolution per pixel, individual vehicles disappear, while 200,000-square-foot tilt-up server halls, bright white TPO roofs, rooftop chiller yards, 345–500 kV substation bays, stormwater retention ponds, and adjacent solar fields stand out sharply. Press play on any campus card or scrub the timeline slider year by year.</p>"
            '<div class="dc-satgallery"></div>'
            + brief_block(
                "Orbital verification guide",
                "How analysts read AI data center construction progress in Sentinel-2 satellite imagery",
                "Open satellite imagery provides an independent physical audit on corporate AI press releases—revealing whether an announced gigawatt project is still untouched farmland, actively pouring foundations, or energizing mechanical yards.",
                [
                    ("Stage 1: Mass grading, haul roads & retention basins", [
                        "Hyperscale AI builds begin by stripping topsoil and laser-grading 200 to 1,500+ acres into level pads—turning green vegetation or dark soil into high-albedo tan earthworks visible from orbit within weeks of groundbreaking.",
                        "Engineered stormwater detention ponds, perimeter berming, and temporary concrete batch plants appear around the parcel edges before vertical steel erection starts.",
                    ]),
                    ("Stage 2: Precast data halls & bright white roofs", [
                        "Modern AI data halls rise rapidly using precast concrete tilt-up wall panels and structural steel trusses, often arranged in parallel 40–100 MW building bars (‘finger’ or courtyard layouts) that can be replicated phase after phase.",
                        "Once roofed with reflective white thermoplastic polyolefin (TPO) membranes, mechanical penthouses or side-yard equipment pads fill in with dark linear rows of chillers, dry coolers, and backup generator enclosures.",
                    ]),
                    ("Stage 3: 345–500 kV switchyards & energized phases", [
                        "A data hall shell cannot train a single AI model until its high-voltage utility substation energizes. Look for crushed-gravel switchyards with metallic transformer bays tied directly into cleared transmission line rights-of-way.",
                        "Disappearance of contractor laydown yards, paved employee parking, landscaped berms, and successive mirror-image hall expansions confirm transition from MEP commissioning into live GPU cluster operation.",
                    ]),
                ],
                [("10 m / pixel", "ESA Sentinel-2 optical resolution"), ("4.4 × 4.4 km", "standardized ground window"), ("6–12 mo cadence", "cloud-free multi-year passes"), ("Epoch AI + ESA", "independent construction audit")],
                [("All 101 frontier AI campuses", "ai.html"), ("GW build pipeline", "pipeline.html"), ("3D Campus Studio", "campus-3d.html"), ("Catalogue methodology", "methodology.html")],
            ),
            "satellite.html",
        )
        return page

    if name == "neighbors.html":
        page = sub_once(
            page,
            r"<h1>Noise and heat</h1>[\s\S]*?<p>Looking at a specific site\?[\s\S]*?</p>",
            "<h1>Noise and heat</h1>"
            '<p class="dc-lead">Two concrete engineering questions come up at almost every neighborhood meeting when a hyperscale cloud or AI data center '
            "is proposed nearby: <strong>how loud will the cooling fans, transformers, and backup diesel generators actually be at surrounding homes</strong>, "
            "and <strong>why is hundreds of megawatts of server exhaust heat vented into the sky instead of warming nearby buildings</strong>? Explore the "
            "interactive acoustic physics and real-world district-heating deployments below.</p>"
            "<h2>How far does the noise carry?</h2>"
            "<p>A data center produces two distinct acoustic profiles: continuous 24/7 broadband and tonal hum from rooftop chillers, dry-cooler fan arrays, and high-voltage step-down transformers, plus louder intermittent bursts when backup diesel or natural-gas generators run scheduled monthly maintenance and load-bank readiness tests. Select an equipment source, mitigation wall, and setback distance to model sound-pressure falloff in decibels (dBA).</p>"
            '<div class="dc-noise"></div>'
            "<h2>Where data center heat warms towns</h2>"
            "<p>By conservation of energy, virtually 100% of the megawatts entering an AI or cloud data center exits as low-grade thermal energy. While legacy air-cooled halls exhaust lukewarm 28–35 °C air that is costly to transport, modern direct-to-chip liquid-cooled AI racks produce 45–60 °C warm water loops well suited to industrial heat pumps, municipal district-heating pipes, greenhouses, public pools, and aquaculture.</p>"
            '<div class="dc-heatreuse"></div>'
            + brief_block(
                "Community acoustics & thermal recovery briefing",
                "Mitigating data center noise and capturing megawatt waste heat in practice",
                "Both acoustic impact and waste-heat recovery are governed by site layout and local ordinance design long before concrete is poured—making early engineering standards critical for host municipalities.",
                [
                    ("Inverse-square falloff, low-frequency hum & berms", [
                        "In open air, sound pressure drops by roughly 6 dB every time distance from a point source doubles—meaning setback distance between mechanical yards and residential property lines is the single most effective noise control.",
                        "Because low-frequency fan and transformer hum (60–120 Hz) bends over thin fences and feels more intrusive at night when background traffic fades, best-practice ordinances specify nighttime property-line limits (e.g., 45–55 dBA and dBC low-frequency caps), acoustic louvers, variable-speed EC fans, and earthen berms facing inward.",
                    ]),
                    ("Backup generator testing schedules & enclosures", [
                        "To guarantee hospital-grade uptime during storms or grid trips, operators exercise backup generators for 15–60 minutes once or twice a month, plus periodic full-load bank tests.",
                        "Hospital-grade exhaust mufflers, sound-attenuated Level 2/3 enclosures, Tier 4 emissions catalysts, and zoning conditions restricting routine tests to weekday daytime hours prevent unexpected nighttime disturbances.",
                    ]),
                    ("Why liquid-cooled AI campuses unlock district heating", [
                        "Nordic hubs across Finland, Sweden, and Denmark already route tens of megawatts of hyperscale server heat into citywide insulated hot-water grids—offsetting fossil heating boilers across tens of thousands of apartments.",
                        "Heat reuse succeeds where two conditions meet: liquid-cooled server loops delivering higher return temperatures and an adjacent heat customer—a municipal district-heating network, hospital campus, food processor, or commercial greenhouse—within a few kilometers.",
                    ]),
                ],
                [("-6 dB / 2× dist", "open-air point acoustic falloff"), ("45–60 °C", "liquid-cooled AI water return"), ("Daytime windows", "generator test zoning standard"), ("Near-100%", "IT electricity turned into heat")],
                [("What data centers are near me?", "near.html"), ("Proposed U.S. county projects", "projects.html"), ("The data center debate", "debate.html"), ("Cooling & water explained", "learn-cooling.html")],
            ),
            "neighbors.html",
        )
        return page

    if name == "campus-3d.html":
        page = sub_once(
            page,
            r"<p class=\"dc-lead\">[\s\S]*?</p>(<div class=\"mx-studio-entry\">)",
            '<p class="dc-lead">Engineer a live 3D hyperscale or frontier AI data center campus from high-voltage grid intake down to individual '
            "server racks. Configure critical IT megawatts, data-hall count, evaporative versus closed-loop liquid cooling, and ambient climate to watch "
            "the 3D campus dynamically scale its tilt-up halls, rooftop chiller plants and vapor plumes, redundant 2.75 MW backup generator yards, and "
            "345 kV utility substation—then click inside any hall to inspect racks, rails, cooling manifolds, and overhead busways, or launch full "
            r"missions in <strong>ODC Matrix Studio</strong>.</p>\1",
            "campus-3d.html lead",
        )
        page = sub_once(
            page,
            r"<p class=\"dc-small\">Everything here is drawn by code[\s\S]*?</p>",
            '<p class="dc-small">Procedural engineering model built from representative 2026 hyperscale design rules (~2.75 MW per backup diesel generator with N+1 redundancy, hall mechanical yards scaled to thermal rejection, and real-time PUE and daily cooling-water balances across evaporative, hybrid, dry-cooler, and direct-to-chip liquid architectures). Clicking <b>Build it in 3D</b> from any Epoch AI campus profile preloads that facility\'s planned megawatt capacity.</p>'
            + brief_block(
                "3D Campus Studio engineering guide",
                "How power, cooling, rack density, and redundancy scale inside the 3D builder",
                "Every structure generated on the 3D parcel—and every cabinet inside the white space—follows the physical ratios that govern real 50 MW to 1+ GW cloud and AI data centers.",
                [
                    ("Substation, PUE & redundant generator blocks", [
                        "Dialing up campus IT load scales total grid draw by the active Power Usage Effectiveness (PUE): a 200 MW AI cluster operating at 1.18 PUE pulls 236 MW from the high-voltage transmission substation.",
                        "The exterior electrical yard automatically provisions 2.75 MW backup generator enclosures with N+1 spares, medium-voltage transformers, and UPS blocks sized to carry both IT servers and critical mechanical pumps through a utility outage.",
                    ]),
                    ("Evaporative towers vs. closed-loop liquid cooling", [
                        "Switching between evaporative cooling towers, air-cooled chillers, and direct-to-chip liquid cooling recalculates electrical overhead and daily water consumption (WUE) under your selected ambient temperature and humidity.",
                        "Evaporative plants trim compressor electricity in hot, dry weather at the cost of visible plumes and millions of gallons of water, whereas closed-loop dry coolers and indoor Coolant Distribution Units (CDUs) cut operational water draw near zero.",
                    ]),
                    ("Inside the hall: racks, Arcade & Engineer Mode", [
                        "Click any data hall to step onto the white-space floor where cold and hot aisles separate intake airflow from server exhaust, overhead 400V busways feed dual A/B rack PDUs, and fiber trays link AI clusters.",
                        "For deeper interactive play, open Arcade Mode above to run a multi-chapter data-center district campaign, or enter Engineer Mode to design rack layouts, balance thermal budgets, and export classroom cooling studies.",
                    ]),
                ],
                [("~2.75 MW", "per N+1 backup generator unit"), ("PUE × IT MW", "live utility grid draw"), ("Air vs. CDU liquid", "real-time water & kW trade-off"), ("Arcade + Engineer", "full 3D Studio modes")],
                [("Launch ODC Matrix Studio", "studio/index.html"), ("Inside a data center", "inside.html"), ("Engineering calculators", "calculators.html"), ("Frontier AI campuses", "ai.html")],
            ),
            "campus-3d.html footer",
        )
        return page

    if name == "what-runs-here.html":
        page = sub_once(
            page,
            r"<h1>What runs here\?</h1>[\s\S]*?<p>The line is blurring:[\s\S]*?</p>",
            "<h1>What runs here?</h1>"
            '<p class="dc-lead">Every digital service you touch—from real-time AI chatbots, foundation-model training, and cloud SaaS to 4K video '
            "streaming, multiplayer gaming, and microsecond stock-market matching engines—runs inside a specific class of data center sited for its "
            "exact balance of fiber latency, network peering, and bulk electrical power. Select a workload below to light up the global facilities and "
            "subsea fiber cables that physically carry it.</p>"
            '<div class="dc-whatruns"></div>'
            "<h2>AI model training campuses vs. low-latency AI inference hubs</h2>"
            "<p>Artificial intelligence relies on two fundamentally different facility footprints—one governed by gigawatt power availability and chip-to-chip optical fabric inside a single site, and the other governed by speed-of-light fiber proximity to end users and enterprise clouds.</p>"
            '<div class="dc-tablewrap"><table class="dc-tvi"><thead><tr><th>Engineering dimension</th><th>Frontier AI Training Campuses</th><th>AI Inference &amp; Metro Cloud Sites</th></tr></thead><tbody>'
            "<tr><th>Primary workload</th><td>Pretraining and post-training foundation &amp; reasoning models: one massive synchronized job running weeks to months</td><td>Serving live user prompts, API calls, coding agents, search &amp; voice: billions of concurrent token streams 24/7</td></tr>"
            "<tr><th>Optimal geography</th><td>Bulk power corridors (rural Texas, Louisiana, Wisconsin, Ohio, Indiana, Oklahoma, Nordics) near 345–500 kV lines, nuclear, gas, hydro, or wind</td><td>Tier-1 &amp; Tier-2 metro cloud regions and carrier-hotel edges (Ashburn, Dallas, Silicon Valley, Frankfurt, London, Tokyo, Singapore)</td></tr>"
            "<tr><th>Electrical scale</th><td>100 MW to 2.8+ GW on one contiguous campus with 80–130+ kW liquid-cooled racks</td><td>Distributed across dozens of 5 MW to 150 MW availability zones and regional edge nodes</td></tr>"
            "<tr><th>User latency budget</th><td>Latency-insensitive to end users (50–150 ms away is irrelevant during offline training runs)</td><td>Latency-critical: time-to-first-token (TTFT) and interactive voice/agent loops target 15–80 ms network round-trip</td></tr>"
            "<tr><th>Network topology</th><td>Ultra-dense internal east–west fabric (NVLink, 400G/800G InfiniBand &amp; RoCEv2 linking 10k–100k+ GPUs)</td><td>Rich north–south external peering across Internet Exchange Points (IXPs), enterprise private links, and subsea cables</td></tr>"
            "</tbody></table></div>"
            "<p>In 2026, this boundary is actively converging: long-horizon chain-of-thought reasoning, batch synthetic data generation, and offline agent tasks increasingly run on gigawatt training clusters during off-peak hours, while real-time conversational AI anchors metro cloud expansions. Explore our <a href=\"ai.html\">101 frontier AI campuses</a> or test round-trip fiber physics in the <a href=\"calculators.html\">speed-of-light latency calculator</a>.</p>"
            + brief_block(
                "Workload-to-facility taxonomy",
                "Why financial trading, video streaming, cloud regions, and AI don't share the same building",
                "Matching software workloads to physical real estate comes down to three economic trade-offs: millisecond fiber distance, carrier interconnection density, and cost per kilowatt-hour of power.",
                [
                    ("Microsecond proximity & carrier hotels", [
                        "Financial exchanges, payment rails, and internet backbone peering cluster inside urban carrier hotels and exchange campuses (like New Jersey/NY, Chicago, Slough/London, and Tokyo) where hundreds of fiber networks cross-connect within meters.",
                        "Space and power cost far more per kilowatt downtown, so tenants deploy compact, high-value routing, trading, and network-edge racks rather than bulk storage or batch compute.",
                    ]),
                    ("Content caches (CDNs) & metro cloud AZs", [
                        "Streaming 4K video, live sports, game servers, and SaaS databases run inside regional cloud Availability Zones (spaced 10–50 km apart for fault isolation) and ISP edge caches embedded inside hundreds of cities.",
                        "Caching popular video streams locally avoids hauling duplicate terabits across transoceanic subsea cables every evening during peak viewing hours.",
                    ]),
                    ("Batch supercomputing & frontier AI factories", [
                        "Scientific simulation, offline rendering, and frontier LLM pretraining consume sustained megawatts for weeks without human keystrokes waiting on every millisecond.",
                        "Freed from urban latency constraints, these workloads migrate directly to available 345–500 kV transmission capacity, abundant land, and low-cost low-carbon or firm generation.",
                    ]),
                ],
                [("< 5 ms", "metro IXP & financial edge"), ("15–50 ms", "regional cloud & real-time AI"), ("400G/800G", "internal AI cluster optical fabric"), ("Subsea DWDM", "intercontinental cloud backbone")],
                [("How the cloud physically works", "learn-cloud.html"), ("Training vs. answering explained", "learn-answering.html"), ("Frontier AI campuses", "ai.html"), ("Global data center map", "map.html")],
            ),
            "what-runs-here.html",
        )
        return page

    if name == "inside.html":
        page = sub_once(
            page,
            r"<h1>Inside a data center</h1>[\s\S]*?<div class=\"dc-flow\"></div>",
            "<h1>Inside a data center</h1>"
            '<p class="dc-lead">Trace the complete electrical and thermal chain of a modern hyperscale cloud and AI data center—following high-voltage '
            "alternating current from the 345 kV utility transmission substation through medium-voltage switchgear, static UPS battery strings, dual A/B "
            "busways, and liquid-cooled GPU racks, then following every megawatt of waste heat back out through cold plates, Coolant Distribution Units "
            "(CDUs), chillers, and cooling towers. Test live fault-tolerance failures, paint hot/cold aisle airflow, and audit where 100 MW actually goes.</p>"
            "<h2>The anatomy of an AI data center</h2>"
            "<p>Ten physical engineering stages arranged in the exact sequence electricity enters and thermal energy exits an AI data center. Select any component in the diagram—and toggle between a plain-English overview and a critical-facilities engineer's specification view—to see how utility power becomes floating-point AI compute.</p>"
            '<div class="dc-anatomy"></div>'
            "<h2>Fail it yourself: how sites stay up</h2>"
            "<p>Mission-critical cloud and Tier III/IV data centers feed every server cabinet down two physically isolated electrical pathways—Side A and Side B—backed by instant battery ride-through and automated diesel or gas generator start sequences. Trip utility feeders, UPS modules, generators, or rack PDUs below to test concurrent maintainability and see exactly what it takes to cause an outage.</p>"
            '<div class="dc-failsim"></div>'
            "<h2>Move the air: hot and cold aisles</h2>"
            "<p>Every watt consumed by CPUs, GPUs, memory, and optical transceivers turns immediately into heat; if hot exhaust air recirculates back into server front intakes, silicon throttles within seconds. Paint racks across the hall floor and compare open rows against cold-aisle and hot-aisle containment to see how airflow management—and now direct-to-chip liquid loops—prevent thermal runaway.</p>"
            '<div class="dc-airflow"></div>'
            "<h2>Where 100 megawatts goes</h2>"
            "<p>Not every megawatt pulled across the utility revenue meter reaches AI accelerators: step-down transformers, UPS AC/DC/AC conversion, server power supplies, air-handling fans, coolant pumps, and mechanical chillers all take an overhead cut measured by Power Usage Effectiveness (PUE). Adjust facility scale and cooling architecture below to trace the energy balance.</p>"
            '<div class="dc-flow"></div>'
            + brief_block(
                "Critical facilities engineering synthesis",
                "How high-density AI clusters changed data-hall electrical and cooling design",
                "Moving from 8 kW cloud cabinets to 120+ kW rack-scale AI systems reengineered every room between the utility substation fence and the server motherboard.",
                [
                    ("Substation to 400V/48V rack power chain", [
                        "Bulk electricity arrives at 115–500 kV, steps down to 13.8–34.5 kV medium-voltage distribution rings, and drops again to 480V/415V three-phase inside electrical rooms lined with lithium-ion or VRLA static UPS banks.",
                        "Inside high-density AI racks, overhead busways feed 415V AC into high-efficiency rectifier shelves that deliver 48V–54V DC across heavy copper busbars straight to eight-GPU trays or 72-GPU NVLink spine cabinets—minimizing resistive I²R losses.",
                    ]),
                    ("Synchronous AI load swings & grid stability", [
                        "Unlike web traffic that rises and falls smoothly across millions of independent requests, a 50,000-GPU AI training job starts, checkpoints, and pauses in microsecond lockstep—swinging tens of megawatts in seconds.",
                        "Modern AI campuses pair fast-responding UPS battery energy storage, grid-forming inverters, and specialized utility protection relays to absorb rapid ramp rates without disturbing regional transmission voltage.",
                    ]),
                    ("Hybrid liquid-to-chip + air hall cooling", [
                        "Even in a direct-to-chip liquid-cooled AI rack where microchannel copper cold plates capture 75%–85% of GPU and CPU heat into warm water/glycol loops via a CDU, the remaining 15%–25% (DIMMs, NICs, SSDs, power shelves) still rejects to air.",
                        "Modern AI halls therefore run hybrid thermal loops: rear-door heat exchangers or contained hot aisles handle residual air heat while facility water loops carry the primary megawatt load out to dry coolers, chillers, or cooling towers.",
                    ]),
                ],
                [("115–500 kV → 48V DC", "4-stage voltage step-down"), ("10–15 sec", "UPS ride-through to generator sync"), ("75%–85%", "heat captured by GPU cold plates"), ("PUE 1.10–1.25", "modern liquid/economizer halls")],
                [("Field guide to exterior & rack gear", "field-guide.html"), ("3D Campus Studio", "campus-3d.html"), ("Power & the grid explained", "learn-power.html"), ("Cooling & water explained", "learn-cooling.html"), ("Engineering calculators", "calculators.html")],
            ),
            "inside.html",
        )
        return page

    if name == "calculators.html":
        replacements = [
            (
                r"<p class=\"dc-lead\">[\s\S]*?</p>",
                '<p class="dc-lead">Model the real electrical, thermal, silicon, network, financial, and carbon physics of colocation halls, hyperscale cloud buildings, and gigawatt AI training clusters across eleven transparent engineering calculators. Size GPU clusters and HBM memory for large language models, compute monthly colocation power bills and PUE overhead, compare Uptime Tier I–IV redundancy, estimate annual facility MWh, cooling water (WUE), diesel fuel reserves, and 2026 shell-plus-silicon build capex—with every formula and assumption stated openly.</p>',
            ),
            (
                r"<h2>Colocation power and cost</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-colo\"></div>)",
                r"<h2>Colocation power and cost</h2><p>Calculate critical IT load, total metered facility draw, cooling and electrical PUE overhead, and monthly/annual electricity charges from rack count, per-rack kW utilization, building Power Usage Effectiveness (PUE), and local ¢/kWh tariff.</p>\1",
            ),
            (
                r"<h2>GPU cluster sizer</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-gpu\"></div>)",
                r"<h2>GPU cluster sizer</h2><p>Estimate the High-Bandwidth Memory (HBM) footprint across FP16/BF16, FP8, or INT4 quantization—plus total GPUs, 8-GPU nodes, high-density server racks, and IT kilowatts required for AI inference serving versus full optimizer-state training.</p>\1",
            ),
            (
                r"<h2>Uptime tiers and redundancy</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-tiers\"></div>)",
                r"<h2>Uptime tiers and redundancy</h2><p>Compare Uptime Institute Tier I through Tier IV availability guarantees (99.671% to 99.995%), allowable annual downtime minutes, concurrent maintainability, and how N, N+1, 2N, and 2(N+1) UPS and generator topologies scale equipment counts.</p>\1",
            ),
            (
                r"<h2>The speed of light: how fast can data travel\?</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-latency\"></div>)",
                r"<h2>The speed of light: how fast can data travel?</h2><p>Select any two global internet and cloud hubs to compare great-circle vacuum light speed against silica optical-fiber propagation (~200,000 km/s) and real-world routing, subsea cable pathing, and switching overhead—showing why AI inference stays near metro users.</p>\1",
            ),
            (
                r"<h2>What your AI use draws</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-prompt\"></div>)",
                r"<h2>What your AI use draws</h2><p>Translate daily chatbot prompts and AI queries into yearly watt-hours of electricity and milliliters of cooling water using published per-prompt inference measurements from Google Gemini (0.24 Wh) and OpenAI ChatGPT (0.34 Wh), benchmarked against household appliances.</p>\1",
            ),
            (
                r"<h2>A whole facility: power, water and carbon</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-facility\"></div>)",
                r"<h2>A whole facility: power, water and carbon</h2><p>Project annual megawatt-hours (MWh), utility power spend, onsite cooling-water consumption via Water Usage Effectiveness (WUE in L/kWh), household equivalents, and Scope 2 CO₂ emissions across clean, average, and fossil-heavy electricity grids.</p>\1",
            ),
            (
                r"<h2>Racks, density and floor space</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-racks\"></div>)",
                r"<h2>Racks, density and floor space</h2><p>Convert a target IT megawatt capacity into total server cabinets, white-space square footage, and cooling regime across 6–10 kW enterprise air racks, 20–35 kW contained cloud racks, and 80–130+ kW direct-to-chip liquid-cooled AI racks.</p>\1",
            ),
            (
                r"<h2>Heat and cooling</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-cooling\"></div>)",
                r"<h2>Heat and cooling</h2><p>Convert critical server megawatts directly into thermal rejection (BTU/hr and refrigeration tons), required chiller plant capacity, cubic feet per minute (CFM) of cold-aisle airflow, or gallons per minute (GPM) of chilled-water and CDU liquid-cooling flow.</p>\1",
            ),
            (
                r"<h2>What it costs to build</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-build\"></div>)",
                r"<h2>What it costs to build</h2><p>Model capital expenditure per megawatt across powered shell, electrical switchgear/UPS/generators, and mechanical cooling plants using 2026 construction benchmarks—then add AI accelerator and optical-fabric hardware capex to see all-in frontier AI campus budgets.</p>\1",
            ),
            (
                r"<h2>Training an AI model</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-training\"></div>)",
                r"<h2>Training an AI model</h2><p>Apply transformer pretraining scaling laws (FLOP ≈ 6 × parameters × training tokens) and realistic cluster Model FLOPs Utilization (MFU) to calculate total FLOPs, GPU-hours, wall-clock cluster days, cloud compute cost, and megawatt-hours of electricity.</p>\1",
            ),
            (
                r"<h2>Backup generators</h2><p>[\s\S]*?</p>(<div class=\"dc-calc-generators\"></div>)",
                r"<h2>Backup generators</h2><p>Size an emergency diesel generator yard (unit count under N+1 or 2N redundancy, hourly fuel burn rate, and bulk belly-tank storage in gallons/liters for 24-to-72-hour autonomous grid-outage runtime) from total critical facility load.</p>\1"
                + brief_block(
                    "2026 engineering reference ranges",
                    "Typical benchmark assumptions for cloud, colocation, and AI data centers",
                    "Use these empirical industry ranges when stress-testing scenarios in the calculators above or auditing announced hyperscale and AI campus filings.",
                    [
                        ("PUE & WUE efficiency benchmarks", [
                            "Global existing-fleet average Power Usage Effectiveness hovers near 1.50–1.56 (Uptime Institute surveys), modern hyperscale air-economized campuses achieve 1.12–1.25, and direct-to-chip liquid-cooled AI halls routinely target 1.08–1.18.",
                            "Direct onsite Water Usage Effectiveness (WUE) spans ~0.00–0.05 L/kWh for closed-loop dry coolers and chillers up to 1.2–2.2 L/kWh for open evaporative cooling towers in hot, dry summer conditions.",
                        ]),
                        ("Rack power density & cooling breakpoints", [
                            "Enterprise and retail colocation cabinets average 5–12 kW/rack; modern cloud compute halls run 15–35 kW/rack with hot-aisle containment; rear-door heat exchangers bridge 35–60 kW/rack;",
                            "and synchronized 8-GPU to 72-GPU AI training and reasoning racks draw 60–135+ kW/rack, requiring direct-to-chip cold plates and Coolant Distribution Units (CDUs).",
                        ]),
                        ("Capital cost & backup generation rules", [
                            "Turnkey 2026 data-center shell plus MEP electrical/cooling plant construction typically ranges from $9M to $15M per IT megawatt depending on redundancy tier, seismic zone, and union labor market.",
                            "Populating an AI hall with frontier GPUs, HBM memory, and 400G/800G optical switches adds $25M–$35M+ per MW—and refreshes on a 3-to-5-year silicon depreciation cycle inside a 25-year building shell.",
                        ]),
                    ],
                    [("8,760 hrs/yr", "continuous megawatt-to-MWh factor"), ("1 MW = 284.3 tons", "direct server heat-rejection ratio"), ("~70 gal/hr/MW", "full-load diesel burn estimate"), ("6 · N · D", "dense LLM training FLOP rule")],
                    [("Inside a data center", "inside.html"), ("Power & the grid", "learn-power.html"), ("Cooling & water", "learn-cooling.html"), ("AI chips database", "chips.html"), ("3D Campus Studio", "campus-3d.html")],
                ),
            ),
        ]
        for pat, rep in replacements:
            page, n = re.subn(pat, rep, page, count=1)
            if n != 1:
                raise ValueError(f"calculators.html replacement failed for {pat[:45]}")
        return page

    return page
