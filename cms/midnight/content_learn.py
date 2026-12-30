"""Descriptive AI & data center content upgrades for ai-hub.html and all 8 learn-*.html explainers.

Preserves 100% of data/site/photos.json <h2> anchors, .dc-fig interactive mounts, and .ai-next navigation blocks.
"""
import re
from content_explorers import brief_block


def replace_main_read(page, new_inner, label):
    """Replace contents of <div class="ai-read">...</div> cleanly while preserving single <h1> and photos.json <h2> anchors."""
    out, n = re.subn(
        r'(<div class="ai-read">)[\s\S]*?(</div></div></section>)',
        lambda m: m.group(1) + new_inner + m.group(2),
        page,
        count=1,
    )
    if n != 1:
        raise ValueError(f"Learn page structure changed: {label}")
    return out


LEARN_PAGES = {
    "learn-data-centers.html": (
        '<p class="dc-kicker">The AI hub · Explainer</p>'
        "<h1>What is a data center?</h1>"
        '<p class="dc-lead">A data center is a specialized industrial facility engineered to house, power, cool, network, and physically protect '
        "thousands of high-density server computers running non-stop, 24 hours a day, 365 days a year. Every search query, cloud application, bank transfer, "
        "streaming movie, mobile message, and generative AI response physically executes inside one.</p>"
        "<h2>What is inside</h2>"
        "<p>At the heart of every data center are the <b>data halls</b> (often called the <i>white space</i>): secure, windowless rooms arranged in long, disciplined rows of <b>server racks</b>. Each 42U-to-48U steel cabinet holds stacked compute servers, AI accelerator trays, NVMe flash and hard-disk storage arrays, and top-of-rack optical network switches. Overhead cable trays carry power busways and miles of single-mode fiber-optic strands tying every cabinet into a single high-speed switching fabric and out to carrier meet-me rooms at the building perimeter.</p>"
        "<p>Surrounding those server halls is an equally large mechanical and electrical plant (the <i>gray space</i>) built purely to guarantee uninterrupted electricity and heat removal: medium-voltage switchgear rooms, uninterruptible power supply (UPS) battery galleries, exterior diesel or natural-gas backup generator yards, chilled-water pumps, Coolant Distribution Units (CDUs), rooftop air chillers or cooling towers, clean-agent fire suppression, and multi-layer biometric security. On hyperscale cloud and AI campuses, half a dozen or more of these halls sit side by side around a dedicated high-voltage utility substation.</p>"
        "<h2>How power gets to the chips</h2>"
        '<div class="dc-fig fig-power"></div>'
        "<p>Electricity enters a large campus from regional transmission lines (115 kV to 500 kV) and steps down in stages through substation transformers, medium-voltage switchgear (13.8–34.5 kV), and 480V/415V room distribution down to 48V DC server power shelves and sub-1-volt silicon cores. Inline <b>Uninterruptible Power Supplies (UPS)</b> backed by lithium-ion or VRLA battery banks filter grid sags and carry the entire megawatt load instantly during a utility blackout—bridging the 10 to 15 seconds required for multi-megawatt backup diesel or gas generators to spin up, synchronize, and take over without a single server rebooting.</p>"
        "<p>Facility resilience is benchmarked on the Uptime Institute's <b>Tier I through Tier IV</b> standard: from single-path enterprise server rooms (Tier I) and redundant-component halls (Tier II) to concurrently maintainable facilities where every pipe, breaker, and UPS can be serviced live without downtime (Tier III, 99.982% availability) and fully fault-tolerant, dual-active 2N plants built to survive any single catastrophic equipment failure automatically (Tier IV, 99.995%).</p>"
        "<h2>The kinds of data centers</h2>"
        "<ul>"
        "<li><b>Enterprise &amp; on-premises data centers</b> are owned and operated by a single institution—a hospital network, Clearinghouse bank, airline, manufacturer, or national lab—to run latency-sensitive, regulated, or proprietary core workloads.</li>"
        "<li><b>Colocation data centers &amp; carrier hotels</b> lease physical floor cages, locked server cabinets, megawatt power feeds, cooling, and cross-connects to hundreds of businesses, telecom carriers, and cloud nodes under one roof. Global colocation operators such as <a href=\"equinix-data-centers.html\">Equinix</a> and Digital Realty anchor the internet's major metro peering exchanges.</li>"
        "<li><b>Hyperscale cloud data centers</b> are massive multi-building campuses engineered by cloud providers—Amazon Web Services, Microsoft Azure, Google Cloud, Meta, and Oracle—to operate hundreds of thousands of homogeneous servers as unified regional availability zones.</li>"
        "<li><b>Frontier AI data center campuses</b> are the newest heavy-industry class: purpose-built supercomputing complexes packing tens or hundreds of thousands of GPUs and custom AI accelerators at 80–130+ kW per rack, cooled by direct-to-chip liquid loops and fed by dedicated 345–500 kV substations or gigawatt power agreements. Explore <a href=\"ai.html\">all 101 frontier AI campuses</a>.</li>"
        "</ul>"
        "<h2>How much electricity they use</h2>"
        "<p>Because servers and cooling plants run continuously around the clock, data centers represent one of the fastest-growing electrical loads on modern grids. The International Energy Agency (IEA) estimates that data centers consumed roughly <b>415 terawatt-hours (TWh)</b> of electricity globally in 2024—about 1.5% of world electricity demand—and projects consumption to more than double to roughly 945 TWh by 2030, led by accelerated AI servers.</p>"
        "<p>Growth is sharpest in concentrated national hubs. In the United States, Lawrence Berkeley National Laboratory (LBNL) calculated that data centers drew 176 TWh in 2023 (<b>4.4% of total U.S. electricity</b>) and projected demand to reach between <b>6.7% and 12% of U.S. power by 2028</b> depending on AI accelerator shipments and utilization—concentrating intensely in states like Virginia, Texas, Georgia, Illinois, Ohio, and Arizona.</p>"
        '<p class="ai-note"><b>On the map:</b> Loudoun County in Northern Virginia (“Data Center Alley”) hosts the densest concentration of cloud and colocation halls on Earth. <a href="data-centers-in-loudoun-county-virginia.html">Explore Loudoun County\'s mapped data centers</a>.</p>'
        '<p class="dc-small">Sources: International Energy Agency, <a href="https://www.iea.org/reports/energy-and-ai" target="_blank" rel="noopener">Energy and AI</a> (2025); Lawrence Berkeley National Laboratory, <a href="https://eta.lbl.gov/publications/2024-lbnl-data-center-energy-usage-report" target="_blank" rel="noopener">2024 United States Data Center Energy Usage Report</a>; Uptime Institute, Tier Standard: Topology.</p>'
        '<h2>Keep reading</h2><div class="ai-next"><a href="learn-training.html"><small>Explainer</small>How AI is trained</a><a href="learn-answering.html"><small>Explainer</small>Training vs. answering</a><a href="ai-hub.html"><small>Back to</small>The AI hub</a></div>'
    ),
    "learn-training.html": (
        '<p class="dc-kicker">The AI hub · Explainer</p>'
        "<h1>How AI is trained</h1>"
        '<p class="dc-lead">Training is the industrial manufacturing phase of artificial intelligence: exposing a blank neural network to trillions of '
        "tokens of text, source code, scientific data, images, audio, and video while adjusting billions or trillions of internal numerical weights until "
        "it models language, reasoning, and perception. Frontier AI training runs are the single largest synchronized supercomputing workloads humanity has ever built.</p>"
        "<h2>Learning by predicting</h2>"
        "<p>A modern foundation or large language model (LLM) consists of billions or trillions of adjustable numerical weights called <b>parameters</b>, organized across deep transformer layers. During self-supervised pretraining, the cluster feeds millions of passages into the network, masks upcoming tokens (word fragments), computes the mathematical error (<i>loss</i>) between the model's prediction and the true text, and propagates gradients backward through every layer to nudge billions of parameters toward higher accuracy.</p>"
        "<p>Repeated across 10 trillion to 30+ trillion tokens of text, code, mathematics, and multimodal data, next-token prediction forces the neural network to compress syntax, factual knowledge, causal structure, and multi-step problem-solving representations inside its weights—before post-training stages apply supervised instruction tuning and reinforcement learning for verifiable chain-of-thought reasoning.</p>"
        '<div class="dc-fig fig-train"></div>'
        "<h2>Why it takes a data center</h2>"
        "<p>Training computation is counted in <b>FLOP</b>—individual floating-point arithmetic operations. When AlexNet ignited the modern deep-learning revolution on two consumer GPUs in 2012, its entire training run consumed roughly 5×10<sup>17</sup> FLOP. Today's largest frontier AI models tracked by Epoch AI consume roughly <b>9×10<sup>26</sup> FLOP</b>—nearly two billion times more arithmetic. Since 2018, frontier AI training compute has compounded by roughly <b>4.9× per year</b>.</p>"
        "<p>No individual chip could finish such a calculation in centuries, so engineers shard a single training run across <b>30,000 to 100,000+ AI accelerators</b> operating in lockstep via data, tensor, and pipeline parallelism. At the end of every training step—several times per second—thousands of GPUs must exchange gigabytes of parameter gradients simultaneously (all-reduce collective communication). That tight synchronization explains why frontier training cannot easily scatter across small server rooms: racks must sit meters apart inside one ultra-dense AI data center campus wired with 400G/800G InfiniBand or RoCE optical networks, NVLink copper backplanes, direct-to-chip liquid cooling, and dedicated 100+ MW high-voltage substations. Epoch AI estimates that xAI's Grok 3, for example, trained across roughly 80,000 NVIDIA H100-class GPUs drawing ~110 MW continuously for about three months.</p>"
        "<h2>What it costs</h2>"
        "<p>Amortizing specialized AI accelerator hardware, optical switching fabrics, data-hall lease or depreciation, systems engineering staff, and tens of thousands of megawatt-hours of electricity pushes frontier training runs into the hundreds of millions of dollars—with Epoch AI estimating the costliest completed runs near <b>$390 million+</b> and next-generation gigawatt runs crossing $1 billion in dedicated cluster capital.</p>"
        "<p>Nor does computation stop when pretraining finishes. Frontier labs now spend massive ongoing GPU budgets on <b>reinforcement learning (RL) post-training</b>, synthetic reasoning-trace generation, multimodal alignment, safety red-teaming, and distillation into smaller, faster inference models—keeping training megacampuses running near 24/7 capacity year-round.</p>"
        '<p class="ai-note"><b>Explore the data:</b> chart every notable AI model since 1950 by FLOPs, parameters, hardware cluster, and training cost on <a href="models.html">AI models</a>, or size your own run in the <a href="calculators.html">AI training calculator</a>.</p>'
        '<p class="dc-small">Sources: Epoch AI, <a href="https://epoch.ai/data/ai-models" target="_blank" rel="noopener">Notable AI Models database</a> (CC BY 4.0) and training-cost analyses; individual model FLOP and hardware figures reflect Epoch AI estimates where undisclosed.</p>'
        '<h2>Keep reading</h2><div class="ai-next"><a href="learn-answering.html"><small>Explainer</small>Training vs. answering</a><a href="learn-chips.html"><small>Explainer</small>AI chips, explained</a><a href="ai-hub.html"><small>Back to</small>The AI hub</a></div>'
    ),
    "learn-answering.html": (
        '<p class="dc-kicker">The AI hub · Explainer</p>'
        "<h1>Training vs. answering</h1>"
        '<p class="dc-lead">Every AI data center fleet splits its silicon and megawatts across two distinct computational workloads: <b>training</b>, '
        "which builds and refines a neural network's weights, and <b>answering—known in engineering as AI inference</b>—which executes that finished "
        "model billions of times per day whenever a person, enterprise app, or autonomous software agent sends a request.</p>"
        "<h2>Two very different jobs</h2>"
        "<p>Training is one monolithic batch supercomputing campaign: tens of thousands of GPUs locked onto a single model for months, optimizing total floating-point throughput regardless of whether the campus sits in rural Texas or Northern Sweden. Inference is live production service: millions of concurrent, unpredictable user requests arriving every minute, each expecting its first words back in fractions of a second.</p>"
        "<p>Inside the GPU rack, language-model inference unfolds in two physical phases. First comes <b>prefill</b>, a compute-intensive burst that reads your entire prompt or uploaded document in parallel and populates a short-term memory structure called the <i>KV cache</i>. Next comes <b>autoregressive decode</b>, generating the reply one <b>token</b> (roughly three-quarters of an English word) at a time—streaming hundreds of gigabytes of model weights out of High-Bandwidth Memory (HBM) on every single step.</p>"
        '<div class="dc-fig fig-train"></div>'
        "<h2>Why answering is growing faster</h2>"
        "<p>Early chatbots emitted short 150-token replies in a second or two, making single-query inference look cheap next to giant pretraining runs. Three shifts have turned AI inference into the fastest-growing driver of global data center electricity and GPU demand:</p>"
        "<ul>"
        "<li><b>Test-time reasoning models:</b> modern reasoning systems generate thousands of internal chain-of-thought verification tokens—searching code paths, checking math, and critiquing drafts—before displaying a final answer, multiplying compute per query 10× to 100×.</li>"
        "<li><b>Autonomous agents &amp; long context:</b> coding, research, and enterprise workflow agents run multi-turn tool loops over 100,000-token codebases and documents continuously in the background without waiting for human typing.</li>"
        "<li><b>Multimodal video, voice &amp; global scale:</b> real-time conversational audio, high-resolution image synthesis, and diffusion video generation require orders of magnitude more FLOPs per request across billions of daily users.</li>"
        "</ul>"
        "<h2>Where answers are made</h2>"
        "<p>Because fiber-optic light adds ~1 millisecond of round-trip delay per 100 km, interactive inference (voice assistants, search, copilot autocomplete, customer-facing APIs) clusters inside <b>hyperscale cloud availability zones and metro colocation hubs</b> near major population centers—such as Northern Virginia, Dallas, Silicon Valley, Chicago, London, Frankfurt, Singapore, and Tokyo—while compact quantized models run directly on smartphone and laptop NPUs.</p>"
        "<p>Latency-tolerant inference—overnight batch document processing, deep-research agents, synthetic training-data generation, and long reasoning tasks—increasingly runs inside the same rural <b>gigawatt AI campuses</b> built for training. Because the same NVIDIA, Google TPU, or AWS Trainium racks can switch between training and batch inference in software, operators dynamically rebalance fleets across day-and-night demand peaks.</p>"
        '<p class="ai-note"><b>How much electricity does a single prompt actually draw?</b> Read <a href="learn-energy-per-answer.html">the energy of one AI answer</a>, or compare facility footprints on <a href="what-runs-here.html">What runs here?</a>.</p>'
        '<h2>Keep reading</h2><div class="ai-next"><a href="learn-chips.html"><small>Explainer</small>AI chips, explained</a><a href="learn-power.html"><small>Explainer</small>Power and the grid</a><a href="ai-hub.html"><small>Back to</small>The AI hub</a></div>'
    ),
    "learn-chips.html": (
        '<p class="dc-kicker">The AI hub · Explainer</p>'
        "<h1>AI chips, explained</h1>"
        '<p class="dc-lead">Modern artificial intelligence runs on specialized semiconductor accelerators engineered to execute one mathematical '
        "operation—multiplying massive matrices and tensors of low-precision numbers—at quadrillions of operations per second while moving terabytes of "
        "data per second across 3D-stacked memory and optical rack interconnects.</p>"
        "<h2>GPUs, TPUs and other accelerators</h2>"
        "<p>A traditional server <b>CPU</b> (Central Processing Unit) devotes large portions of its silicon die to branch prediction, deep caches, and complex sequential control logic so it can juggle operating systems, databases, and web requests rapidly. A <b>GPU</b> (Graphics Processing Unit), originally invented to shade millions of 3D video-game pixels simultaneously, packs thousands of compact parallel arithmetic cores and specialized <b>Tensor Cores</b> across its die—matching the exact matrix-multiplication workload of deep neural networks.</p>"
        "<p>NVIDIA's data-center GPUs (Hopper H100/H200, Blackwell B200/GB200, and Rubin-generation architectures) anchor the majority of global AI compute today, alongside AMD's Instinct MI300/MI350 series. At the same time, hyperscale cloud operators deploy custom AI ASICs tailored to their own data halls: Google's liquid-cooled <b>TPUs</b> (Tensor Processing Units), Amazon's <b>Trainium</b> and <b>Inferentia</b>, Microsoft's Maia, and Meta's MTIA. Nearly all frontier AI accelerators rely on leading-edge 3 nm–4 nm lithography and CoWoS 2.5D silicon-interposer packaging manufactured by TSMC, paired with High-Bandwidth Memory from SK Hynix, Micron, and Samsung.</p>"
        "<h2>What the numbers mean</h2>"
        "<ul>"
        "<li><b>TFLOP/s &amp; PFLOP/s (throughput):</b> trillions (10<sup>12</sup>) or quadrillions (10<sup>15</sup>) of floating-point operations per second. An NVIDIA H100 delivers ~990 TFLOP/s of dense 16-bit tensor math (~1,979 TFLOP/s in FP8), while Blackwell B200 chips more than double dense compute per package.</li>"
        "<li><b>Numerical precision (BF16, FP8, FP4):</b> neural networks rarely need 64-bit scientific precision. Training and inference increasingly quantize weights and activations into 16-bit (BF16), 8-bit (FP8), or 4-bit (FP4) formats—doubling effective arithmetic throughput and cutting memory traffic in half with each step down.</li>"
        "<li><b>HBM capacity &amp; memory bandwidth:</b> large models must reside in 3D-stacked <b>High-Bandwidth Memory (HBM3e / HBM4)</b> bonded micrometers from the compute die. With 80 GB to 288+ GB per chip streaming at 3.3 to 8+ TB/s, HBM capacity and bandwidth—not raw FLOPs—frequently set the hard speed limit on LLM token generation.</li>"
        "<li><b>Thermal Design Power (TDP):</b> every watt drawn by an AI accelerator turns directly into concentrated heat on a postage-stamp-sized silicon die. Data-center chip TDPs have climbed from 300–400 W (A100) to 700 W (H100) and <b>1,000 W to 1,400+ W</b> on current multi-die packages—running continuously day and night.</li>"
        "</ul>"
        "<h2>The H100-equivalent</h2>"
        "<p>Because frontier AI data centers mix multiple generations of GPUs, TPUs, and custom cloud accelerators, Epoch AI standardizes cluster capacity into <b>NVIDIA H100-equivalents (H100e)</b>—measuring how many H100 GPUs would deliver the same dense tensor training or inference throughput. A megacampus rated at <b>500,000 H100e</b> might physically house 500,000 H100s, ~200,000 higher-throughput Blackwell GPUs, or an equivalent pod fleet of Google TPUs.</p>"
        "<h2>From chip to rack</h2>"
        "<p>Historically, eight GPUs sat inside one 6U–8U air-cooled chassis (~10 kW), and four chassis filled a ~40 kW cabinet. Modern rack-scale architectures (such as NVIDIA GB200 NVL72 or Google TPU v5p/Trillium pods) wire <b>36 to 72 accelerators inside a single rack</b> over ultra-fast copper NVLink backplanes or optical circuit switches so the entire cabinet behaves as one unified giant GPU with terabytes of shared HBM.</p>"
        "<p>Packing 72 kilowatt-class chips, CPUs, switches, and 48V DC power shelves into one two-foot-wide footprint pushes a single server cabinet to <b>100–135+ kilowatts</b>—three to four times what room air conditioning can cool economically—driving the industry-wide transition to direct-to-chip liquid cold plates and Coolant Distribution Units (CDUs).</p>"
        '<div class="dc-fig fig-rack"></div>'
        '<p class="ai-note"><b>Explore the hardware data:</b> compare every accelerator specification on <a href="chips.html">AI chips</a>, see corporate and national fleets on <a href="compute.html">Who owns the AI compute</a>, or size a model cluster in the <a href="calculators.html">GPU cluster calculator</a>.</p>'
        '<p class="dc-small">Sources: Epoch AI, <a href="https://epoch.ai/data/machine-learning-hardware" target="_blank" rel="noopener">Machine Learning Hardware database</a> (CC BY 4.0); vendor architectural whitepapers and datasheets.</p>'
        '<h2>Keep reading</h2><div class="ai-next"><a href="learn-power.html"><small>Explainer</small>Power and the grid</a><a href="learn-cooling.html"><small>Explainer</small>Cooling and water</a><a href="ai-hub.html"><small>Back to</small>The AI hub</a></div>'
    ),
    "learn-power.html": (
        '<p class="dc-kicker">The AI hub · Explainer</p>'
        "<h1>Power and the grid</h1>"
        '<p class="dc-lead">High-voltage electrical capacity—not land, fiber, or even semiconductor supply—has become the #1 physical bottleneck governing '
        "where and how fast cloud and AI data centers can be built. Here is how critical IT megawatts, Power Usage Effectiveness (PUE), utility "
        "interconnection queues, and large-load power tariffs actually work.</p>"
        "<h2>Watts and watt-hours</h2>"
        "<p>A <b>megawatt (MW)</b> measures instantaneous electrical demand—one million watts flowing at a given second—whereas a <b>megawatt-hour (MWh)</b> measures cumulative energy consumed over time (1 MW sustained for one hour). Because data centers operate as flat, high-load-factor industrial facilities running 8,760 hours a year, utilities size grid connections around peak megawatts: a 100 MW data center operating near 85% average utilization consumes roughly <b>745,000 MWh annually</b> (up to 876,000 MWh at 100% nameplate load).</p>"
        "<p>A <b>gigawatt (GW)</b> equals 1,000 megawatts—roughly the continuous net output of a full-scale commercial nuclear reactor or two large combined-cycle natural-gas turbines, and equivalent to the average electrical draw of roughly <b>800,000 U.S. households</b> (at the EIA average of ~10,800 kWh/year, or 1.23 kW per home). Over twenty frontier AI campuses tracked on ODC Matrix now plan single-site loads of 1 GW or more.</p>"
        '<div class="dc-fig fig-scale"></div>'
        "<h2>PUE: how much goes to the computers</h2>"
        "<p><b>Power Usage Effectiveness (PUE)</b> is the ratio of total facility electricity entering from the utility substation divided by the critical IT electricity reaching servers, GPUs, storage, and network switches. At a PUE of <b>1.50</b>, every 1.00 MW of computing requires an extra 0.50 MW for chillers, cooling-tower fans, CDU pumps, UPS battery conversion, step-down transformers, and hall lighting.</p>"
        "<p>While Uptime Institute global fleet surveys report an industry-wide average near 1.50–1.56 (weighed down by older small enterprise and urban facilities), modern hyperscale cloud and direct-to-chip liquid-cooled AI campuses routinely achieve annual PUEs between <b>1.08 and 1.20</b> by eliminating chilled-air fan losses and using warm-water free cooling.</p>"
        "<h2>Getting connected</h2>"
        "<p>When an AI developer requests 300 MW to 1,500 MW on a single parcel, the local distribution grid cannot deliver it; the campus requires a dedicated <b>230 kV, 345 kV, or 500 kV transmission substation</b>, redundant high-voltage lines, long-lead large power transformers (often facing 2-to-4-year manufacturing backlogs), and regional generation adequacy studies. In major grid markets like PJM, ERCOT, MISO, Dublin, and Frankfurt, large-load interconnection queues now stretch <b>3 to 7+ years</b>.</p>"
        "<p>To unlock faster megawatts without destabilizing regional grids, operators are pursuing four parallel energy strategies: (1) contracting gigawatts of new utility-scale solar, wind, geothermal, and 4-hour battery energy storage systems (BESS) via Power Purchase Agreements; (2) signing multi-decade deals to uprate, extend, or restart existing nuclear units and fund Small Modular Reactors (SMRs); (3) installing on-site or behind-the-meter natural-gas aeroderivative turbines and fuel cells for bridge or firm baseload power; and (4) testing flexible workload curtailment during extreme winter or summer grid peaks.</p>"
        "<h2>Who pays for the grid</h2>"
        "<p>Constructing billions of dollars of 500 kV transmission upgrades and peaking generation for data centers raises an urgent regulatory question: what happens to household and small-business electric bills if projected AI load arrives slowly—or if wholesale capacity auction prices spike across the region? Public utility commissions across Ohio, Virginia, Indiana, Texas, Oregon, and Georgia are rapidly adopting dedicated <b>large-load data center tariffs</b> requiring minimum 75%–85% take-or-pay demand charges, 10-to-15-year contract commitments, upfront collateral for substation builds, and clean-transition riders so residential ratepayers do not subsidize speculative grid extensions.</p>"
        '<p class="dc-small">Sources: Uptime Institute, Global Data Center Survey; U.S. Energy Information Administration (Electric Power Monthly &amp; Residential Energy Consumption Survey); IEA, <i>Energy and AI</i> (2025); state PUC large-load tariff dockets.</p>'
        '<h2>Keep reading</h2><div class="ai-next"><a href="learn-cooling.html"><small>Explainer</small>Cooling and water</a><a href="learn-energy-per-answer.html"><small>Explainer</small>The energy of one AI answer</a><a href="ai-hub.html"><small>Back to</small>The AI hub</a></div>'
    ),
    "learn-cooling.html": (
        '<p class="dc-kicker">The AI hub · Explainer</p>'
        "<h1>Cooling and water</h1>"
        '<p class="dc-lead">By the first law of thermodynamics, virtually every watt of electricity consumed inside a server CPU, AI GPU, HBM memory stack, '
        "or optical transceiver turns immediately into heat. Carrying tens or hundreds of megawatts of heat safely out of the building—without wasting "
        "electricity or straining stressed municipal watersheds—defines modern AI data center mechanical engineering.</p>"
        '<div class="dc-fig fig-cooling"></div>'
        "<h2>Air, liquid and immersion</h2>"
        "<p>Inside the server hall, cooling starts at the silicon package. For decades, data centers relied strictly on <b>air cooling</b>: computer-room air handlers (CRAHs) or fan walls push 18–27 °C conditioned air into contained cold aisles, fans pull that air across copper-finned server heatsinks, and contained hot aisles duct warm 35–42 °C exhaust back to cooling coils. Air cooling works cleanly from 5 kW up to roughly 30–40 kW per rack.</p>"
        "<p>Frontier AI racks packing 36 to 72 kilowatt-class GPUs draw <b>80 kW to 135+ kW per cabinet</b>, crossing the physical heat-flux ceiling of forced air. Because water carries roughly <b>3,500 times more heat per unit volume than air</b>, new AI halls route treated water/propylene-glycol mixtures through precision <b>direct-to-chip microchannel cold plates</b> bolted straight onto GPUs, CPUs, and switches, circulated by in-row or perimeter <b>Coolant Distribution Units (CDUs)</b> that isolate server fluid from building chilled-water pipes. A smaller set of ultra-dense deployments submerges entire server motherboards inside dielectric baths via <b>single-phase or two-phase immersion cooling</b>.</p>"
        "<h2>When water is used</h2>"
        "<p>Capturing heat off the chips into an indoor liquid loop is only step one; the campus mechanical plant still has to reject that heat to the outside atmosphere, and that outdoor heat-rejection choice determines whether a data center consumes water:</p>"
        "<ul>"
        "<li><b>Evaporative cooling towers &amp; adiabatic media:</b> evaporate water outdoors to reject heat against the ambient <i>wet-bulb temperature</i> rather than dry-bulb air temperature. Evaporation cuts mechanical compressor electricity sharply—delivering low PUE in hot, dry deserts like Arizona or Nevada—but permanently consumes millions of gallons of water per year plus blowdown discharge to local sewers.</li>"
        "<li><b>Closed-loop air-cooled chillers &amp; dry coolers:</b> seal water/glycol permanently inside closed radiator coils, operating like a giant automobile radiator. Closed-loop systems consume <b>near-zero ongoing cooling water</b> after initial fill, trading slightly higher fan and chiller electricity on the hottest summer afternoons for watershed protection.</li>"
        "</ul>"
        "<p>Engineers track onsite water efficiency via <b>Water Usage Effectiveness (WUE)</b>, measured in liters of water consumed per kilowatt-hour of IT compute (L/kWh). Direct WUE spans <b>0.00 L/kWh</b> on closed-loop dry systems to ~0.3–1.8+ L/kWh on evaporative plants. A facility's total watershed footprint also includes indirect <i>offsite</i> water evaporated or withdrawn at thermoelectric nuclear, coal, and gas power plants supplying its grid electricity.</p>"
        "<h2>Designs that use less</h2>"
        "<p>Rising rack temperatures inside liquid-cooled AI servers paradoxically make zero-water cooling <i>easier</i>: when GPU cold plates return coolant at 45–55 °C instead of chilled 12–18 °C air-cooling water, simple closed-loop outdoor dry coolers can dump heat directly to 35 °C summer air without running energy-hungry refrigerant compressors or evaporating a drop of municipal water.</p>"
        "<p>Major operators—including Microsoft's next-generation zero-water-evaporation AI hall design, closed-loop AWS and Meta configurations, and reclaimed industrial wastewater partnerships—are shifting rapidly away from potable water evaporation in stressed basins, while Nordic and European operators pipe warm CDU return loops directly into municipal district heating networks.</p>"
        '<p class="ai-note"><b>On the map:</b> every facility profile on ODC Matrix displays its river-basin WRI Aqueduct 4.0 water-stress rating, plus Epoch AI\'s million-gallon-per-day estimates where reported. <a href="ai.html">Inspect the AI campuses</a> or model WUE in our <a href="calculators.html">facility water &amp; power calculator</a>.</p>'
        '<h2>Keep reading</h2><div class="ai-next"><a href="learn-energy-per-answer.html"><small>Explainer</small>The energy of one AI answer</a><a href="learn-siting.html"><small>Explainer</small>Where data centers go, and why</a><a href="ai-hub.html"><small>Back to</small>The AI hub</a></div>'
    ),
    "learn-energy-per-answer.html": (
        '<p class="dc-kicker">The AI hub · Explainer</p>'
        "<h1>The energy of one AI answer</h1>"
        '<p class="dc-lead">How much electricity and cooling water does a data center actually consume when you send one prompt to a frontier AI model? '
        "For years, viral estimates guessed wildly using outdated hardware numbers; in 2025, major AI operators began publishing direct production fleet "
        "telemetry—revealing that a single short text answer is tiny, while reasoning, video, and global volume drive gigawatt demand.</p>"
        "<h2>What the companies have said</h2>"
        "<ul>"
        "<li><b>Google (August 2025 technical paper):</b> across production Gemini apps, a median text prompt consumed <b>0.24 watt-hours (Wh)</b> of total electricity—counting active AI accelerators (TPUs/GPUs), host CPUs and RAM, idle provisioned capacity reserve, and data-center cooling/PUE overhead—alongside <b>0.26 milliliters of cooling water</b> (roughly five drops) and ~0.03 grams of CO₂e. Google reported that median per-prompt energy dropped <b>33× over twelve months</b> via model quantization, speculative decoding, Mixture-of-Experts (MoE) routing, and newer TPU generations.</li>"
        "<li><b>OpenAI (June 2025 disclosure):</b> CEO Sam Altman stated that an average ChatGPT query draws roughly <b>0.34 watt-hours</b> of electricity and about 0.000085 gallons (~0.32 milliliters, or one-fifteenth of a teaspoon) of water.</li>"
        "</ul>"
        '<div class="dc-fig fig-energy"></div>'
        "<h2>Putting it in perspective</h2>"
        "<p>In everyday household units, <b>0.24 to 0.34 watt-hours</b> equals running a 1,000-watt kitchen microwave for roughly <b>one second</b>, lighting a 10-watt LED bulb for a minute and a half, or fully charging a modern smartphone (~15 Wh battery) across roughly 45 to 60 standard text prompts. Bringing a single one-liter electric kettle to a boil (~100 Wh) uses as much electricity as ~300 to 400 median chatbot text answers.</p>"
        "<h2>Why the total still matters</h2>"
        "<p>If one median text reply draws less than a third of a watt-hour, why are hyperscalers and AI labs racing to build 500 MW and 2 GW data center campuses? Four physical multipliers bridge the gap between a cheap median prompt and tens of gigawatts of new grid load:</p>"
        "<ul>"
        "<li><b>Heavy tail of reasoning, long context &amp; agents:</b> a 'median' short Q&amp;A prompt hides massive variance. Deep chain-of-thought reasoning queries emit 5,000 to 30,000+ internal thinking tokens over 100,000-token codebases or PDFs, consuming <b>10× to 100× more watt-hours</b> than a quick reply.</li>"
        "<li><b>Image, audio &amp; video generation:</b> synthesizing a multi-second high-definition AI video clip requires orders of magnitude more diffusion FLOPs—often dozens to hundreds of watt-hours per generation.</li>"
        "<li><b>Jevons paradox &amp; ubiquitous background volume:</b> as per-token inference drops in cost and embeds automatically into every web search, IDE keystroke, customer call, medical transcription, and background software agent, daily request counts scale into the tens of billions.</li>"
        "<li><b>Continuous frontier pretraining &amp; RL runs:</b> training successor foundation models adds dedicated 100+ MW superclusters running 24/7 on top of live serving fleets.</li>"
        "</ul>"
        '<p class="dc-small">Sources: Google Cloud Infrastructure, <a href="https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference" target="_blank" rel="noopener">Measuring the environmental impact of AI inference</a> (August 2025); Sam Altman, <a href="https://blog.samaltman.com/the-gentle-singularity" target="_blank" rel="noopener">The Gentle Singularity</a> (June 2025); independent academic benchmarks (Luccioni et al., Epoch AI) emphasize that long-context reasoning and video models draw substantially higher Wh per task than median text chat. Test your own daily workload in our <a href="calculators.html">AI prompt energy calculator</a>.</p>'
        '<h2>Keep reading</h2><div class="ai-next"><a href="learn-siting.html"><small>Explainer</small>Where data centers go, and why</a><a href="learn-data-centers.html"><small>Explainer</small>What is a data center?</a><a href="ai-hub.html"><small>Back to</small>The AI hub</a></div>'
    ),
    "learn-siting.html": (
        '<p class="dc-kicker">The AI hub · Explainer</p>'
        "<h1>Where data centers go, and why</h1>"
        '<p class="dc-lead">Why do multi-billion-dollar data centers cluster tightly inside a few suburban counties like Northern Virginia, Phoenix, '
        "Dallas, Dublin, and Frankfurt—while brand-new gigawatt AI megacampuses suddenly break ground in cornfields across Wisconsin, Indiana, Louisiana, "
        "and Ohio? Site selection comes down to an unforgiving checklist of physics, grid queues, fiber, and local law.</p>"
        '<div class="dc-fig fig-siting"></div>'
        "<h2>What a site needs</h2>"
        "<p>Site-selection engineers evaluate hundreds of parcels against six hard physical and regulatory gates—any single failure can kill a project:</p>"
        "<ul>"
        "<li><b>Energizable high-voltage power (time-to-power):</b> proximity to 138 kV, 345 kV, or 500 kV transmission corridors with spare thermal transfer capacity and an electric utility able to deliver hundreds of megawatts within 24–48 months rather than a 7-year queue.</li>"
        "<li><b>Diverse long-haul dark fiber:</b> multiple physically separated fiber-optic trunk routes linking the parcel back to major Internet Exchange Points (IXPs) and cloud availability zones—staying under ~5–15 ms for metro cloud/inference hubs, or high-bandwidth long-haul waves for AI training sites.</li>"
        "<li><b>Contiguous, hazard-screened acreage:</b> 50 to 1,500+ flat, buildable acres outside 100/500-year FEMA floodplains, active seismic faults, commercial flight paths, and chemical rail hazards, already zoned (or rezonable) for heavy industrial or technology use.</li>"
        "<li><b>Climate, water &amp; environmental permits:</b> cool ambient temperatures for free-cooling hours, sustainable non-potable water rights (or space/power for closed-loop dry coolers), and clean air-quality permit headroom for backup diesel or natural-gas generators.</li>"
        "<li><b>Skilled MEP construction &amp; operations workforce:</b> access to thousands of union/licensed high-voltage electricians, pipefitters, ironworkers, fiber splicers, and 24/7 critical-facilities technicians.</li>"
        "<li><b>Predictable tax &amp; permitting rules:</b> sales-and-use tax exemptions on short-lived server/GPU equipment—which otherwise gets taxed repeatedly on 3-to-4-year hardware refreshes—paired with clear municipal noise and setback ordinances.</li>"
        "</ul>"
        "<h2>What a data center brings</h2>"
        "<p>Erecting a multi-hundred-megawatt hyperscale or AI campus mobilizes <b>1,000 to 3,500+ skilled construction tradespeople</b> continuously over three to six years of phased hall builds. Once commissioned, permanent onsite headcount shifts to a smaller, high-wage technical team—typically <b>50 to 250 full-time critical-facilities engineers, HVAC/liquid-cooling specialists, IT technicians, and security staff</b> per campus, plus contracted regional maintenance vendors.</p>"
        "<p>For host counties and school districts, the defining economic benefit is <b>net fiscal revenue per municipal service dollar</b>: data centers concentrate billions of dollars of taxable real estate and business personal property onto one parcel while adding virtually zero school-age traffic, commuter rush-hour congestion, or police/EMS calls. In Loudoun County, Virginia, data center taxes contribute roughly a third of the entire county operating budget—lowering residential property-tax rates—though net fiscal gains depend heavily on how much revenue state or county tax-abatement packages waive upfront.</p>"
        "<h2>What a community weighs</h2>"
        "<p>Rapid gigawatt siting has also sparked serious local pushback and temporary moratoriums across dozens of U.S. counties and European metros. Residents, farmers, utilities, and environmental advocates weigh concrete trade-offs: potential upward pressure on regional electricity capacity prices if utility tariffs lack ring-fenced cost recovery; municipal potable water consumption when evaporative cooling is proposed in drought-prone basins; 24/7 low-frequency fan/transformer hum and visual bulk near homes; new high-voltage overhead transmission towers crossing private land; and conversion of prime agricultural or conservation acreage.</p>"
        "<p>Well-structured modern approvals resolve those conflicts directly in binding development agreements: mandating <b>closed-loop zero-water-evaporation cooling</b>, ring-fenced large-load utility tariffs, strict 45–50 dBA nighttime property-line acoustic limits, deep landscaped berms, brownfield or industrial-park siting, and community benefit funds supporting local workforce colleges and grid weatherization.</p>"
        '<p class="ai-note"><b>Explore siting across the map:</b> browse facilities <a href="places.html">by country, U.S. state, and county</a>, track active council dockets on <a href="projects.html">Proposed U.S. projects</a>, and weigh both sides in full on <a href="debate.html">The data center debate</a>.</p>'
        '<h2>Keep reading</h2><div class="ai-next"><a href="learn-data-centers.html"><small>Explainer</small>What is a data center?</a><a href="learn-training.html"><small>Explainer</small>How AI is trained</a><a href="ai-hub.html"><small>Back to</small>The AI hub</a></div>'
    ),
}


def upgrade_ai_hub(page):
    lead_new = (
        '<p class="dc-lead">Artificial intelligence is physical heavy industry: every foundation model, reasoning agent, and cloud API runs inside '
        "megawatt halls of GPU and TPU accelerators fed by high-voltage substations, backup generator yards, optical fiber fabrics, and direct-to-chip "
        "liquid-cooling loops. Use this hub to master how AI data centers work in clear, rigorous engineering language—from pretraining FLOPs, inference "
        "tokens, HBM memory walls, and single-prompt watt-hours to PUE, watershed WUE, grid interconnection queues, and county siting—backed at every "
        "step by open datasets you can filter and audit yourself.</p>"
    )
    page, n = re.subn(r"<p class=\"dc-lead\">[\s\S]*?</p>", lambda _: lead_new, page, count=1)
    if n != 1:
        raise ValueError("ai-hub.html lead changed")

    hub_cards = {
        "learn-data-centers.html": "Inside the buildings where the internet, cloud, and AI run: white-space server racks, 345 kV-to-48V power chains, Tier I–IV redundancy, colocation vs. hyperscale campuses, and global TWh demand.",
        "learn-training.html": "How foundation models learn across trillions of tokens—and why ~4.9× annual FLOP growth forces 30,000–100,000+ synchronized GPUs into single liquid-cooled megacampuses.",
        "learn-answering.html": "Prefill vs. autoregressive token decoding, why chain-of-thought reasoning and multimodal AI agents are multiplying inference electricity, and metro vs. rural campus placement.",
        "learn-chips.html": "NVIDIA GPUs, Google TPUs, and cloud ASICs: BF16/FP8/FP4 tensor throughput, 3D-stacked HBM memory bandwidth walls, 1,200 W thermal envelopes, H100-equivalents, and 120 kW NVL72 racks.",
        "learn-power.html": "MW vs. MWh, Power Usage Effectiveness (PUE), 3–7 year high-voltage utility interconnection queues, nuclear/gas/renewable PPAs, and large-load ratepayer tariff protections.",
        "learn-cooling.html": "Why forced air hits a wall above ~40 kW/rack: direct-to-chip cold plates, Coolant Distribution Units (CDUs), evaporative cooling towers vs. zero-water dry coolers, and WUE.",
        "learn-energy-per-answer.html": "Published production prompt telemetry from Google Gemini (0.24 Wh) and OpenAI ChatGPT (0.34 Wh), everyday appliance comparisons, and why reasoning and global volume still need gigawatts.",
        "learn-siting.html": "The six physical gates of site selection—time-to-power, dark fiber, flood/seismic land, climate, trades, and tax rules—plus construction jobs, county property taxes, and community trade-offs.",
        "history.html": "Eighty years of computing infrastructure: from ENIAC's 150 kW vacuum-tube room, IBM mainframes, and ARPANET carrier hotels to warehouse-scale cloud regions and gigawatt AI factories.",
        "debate.html": "A balanced, evidence-cited analysis of the case for and against gigawatt data center construction across electric bills, grid reliability, water basins, tax abatements, noise, and land use.",
        "glossary.html": "Plain-English engineering definitions for every data center, electrical-grid, cooling, fiber, and AI hardware term used across ODC Matrix—from accelerator and CDU to UPS and WUE.",
        "models.html": "3,725+ notable AI models since 1950 charted by training FLOPs, parameters, hardware clusters, and dollar cost—illustrating the ~4.91×/year frontier compute curve.",
        "chips.html": "Every major AI accelerator compared by FP16/FP8 tensor TFLOP/s, HBM capacity and TB/s bandwidth, package wattage (TDP), interconnect speed, and launch price.",
        "compute.html": "Global AI compute ownership in H100-equivalents across Google, Microsoft, Meta, AWS, xAI, OpenAI, and neoclouds, plus designer shipments and international chip flows.",
        "ai.html": "All 101 frontier AI data center megacampuses worldwide—with active and planned megawatts, H100-equivalent GPU fleets, owners, capital cost, and dated build histories.",
    }
    for href, desc in hub_cards.items():
        pat = re.compile(r'(<a href="' + re.escape(href) + r'">[\s\S]*?<span>)[\s\S]*?(</span></a>)')
        page, n = pat.subn(lambda m, d=desc: m.group(1) + d + m.group(2), page, count=1)
        if n != 1:
            raise ValueError(f"ai-hub.html card {href} changed")

    extra = brief_block(
        "Interactive tools & simulators",
        "Hands-on ways to test AI data center physics beyond the reading guides",
        "Pair the explainers and Epoch AI charts above with our interactive engineering simulations and live infrastructure trackers.",
        [
            ("Step inside a 100 MW AI hall", [
                "Trace 10 stages from utility substation to GPU cold plate, trip redundant A/B UPS and generator feeds in our failure simulator, and test hot/cold aisle containment on Inside a Data Center.",
            ]),
            ("Run 11 transparent calculators", [
                "Size HBM memory and racks for custom LLM parameter counts, calculate monthly colocation PUE power bills, compare Tier I–IV uptime, and estimate model-training MWh on Calculators.",
            ]),
            ("Build & operate in 3D Studio", [
                "Generate a megawatt AI campus from live power and cooling inputs in the 3D Campus Builder, or enter Arcade and Engineer Mode to rack servers, wire power rails, and balance hall cooling.",
            ]),
        ],
        [("11 calculators", "GPU, PUE, WUE, capex & latency"), ("4 simulators", "anatomy, 2N failure, airflow & MW flow"), ("3D Studio", "campus builder, Arcade & Engineer")],
        [("Inside a data center", "inside.html"), ("Engineering calculators", "calculators.html"), ("3D Campus Studio", "campus-3d.html"), ("Field guide", "field-guide.html"), ("Careers in data centers", "careers.html")],
    )
    page, n = re.subn(
        r'(<p class="dc-small">The data pages use[\s\S]*?</p>)',
        lambda m: m.group(1) + extra,
        page,
        count=1,
    )
    if n != 1:
        raise ValueError("ai-hub.html footer note changed")
    return page


def upgrade_learn(name, page):
    if name == "ai-hub.html":
        return upgrade_ai_hub(page)
    return replace_main_read(page, LEARN_PAGES[name], name)
