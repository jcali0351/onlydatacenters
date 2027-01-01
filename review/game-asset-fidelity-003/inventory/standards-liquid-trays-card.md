# Standards record: rack liquid cooling, drive trays, overhead cable trays, passive accelerator card

Wave GAME-ASSET-FIDELITY-003 / KIT-002, pre-modelling inventory. Label: `standards-liquid-trays-card`.
Research date: 2027-01-01. All lengths in millimetres unless a unit is written.

This is a research record only. Nothing was modelled, no Blender process was started, no git write
command was run, and the only file written in the repository is this one.

## 0. How to read this record

### 0.1 Kind of each figure

- **standard**: taken from a standards body's own published specification or reference drawing.
- **vendor-typical**: taken from one or more makers' sheets; a range is given where more than one was found.
- **choice**: not fixed by any source found; a value is proposed here and the reason is given.

### 0.2 How each figure was obtained (the letter after each source key)

- **T**: read by me from the specification text (PDF fetched, text extracted locally with `pdftotext`).
- **F**: read by me off a figure or drawing extracted from the PDF as an image (raster figures extracted,
  vector CAD pages rendered, with two small scripts of my own). Dimension letters were matched to the
  figure by eye.
- **W**: reported by the page-fetch tool from an HTML page I opened (the tool summarises the page; I did
  not see the raw page).
- **Q**: taken from a web search result summary only. The page itself was not opened, or could not be
  opened (HTTP 403/404, file too large, or empty). Lowest confidence. Treat as "not verified".
- **C**: computed by me from figures in this record; the arithmetic is shown.
- **K**: value of the live KIT-001 kit, read from `cms/cast/kit.js` and from `tools/td_kit.py` and
  `review/game-asset-fidelity-001/REPORT.md` on the KIT-001 branch.

### 0.3 Sources

| Key | Document | URL |
|---|---|---|
| S1 | OCP Universal Quick Disconnect design specification v2.0.0 (hand-mate UQD and blind-mate UQDB) | https://www.opencompute.org/wp-content/uploads/2026/10/OCP-Design-Spec_UQD_v2.0.0.pdf |
| S2 | OCP ORv3 Blind Mate Quick Connector specification Rev 1.0, 4 June 2024 | https://www.opencompute.org/documents/orv3-blind-mate-quick-connector-specification-rev01-04june2024-pdf |
| S3 | OCP blind-mate manifold (ORv3) 2D design reference drawing, 2024-03-25 | https://www.opencompute.org/documents/ocp-blind-mate-manifold-design-reference-2d-dwg-2024-03-25-pdf/ |
| S4 | OCP Large Quick Connector specification v2.0.0 | https://www.opencompute.org/documents/large-quick-connector-specification-version-2-0-0-final-pdf/ |
| S5 | Maker's spec sheet, rack manifold for 19 in cabinets (Spec-01461) | https://www.nvent.com/sites/default/files/acquiadam/assets/Spec-01461.pdf |
| S6 | Maker's guide specification, in-rack manifold (SL-71953) | https://www.vertiv.com/4a1a51/globalassets/shared/vertiv-in-rack-manifold-coolchip-1-phase-fluid-network-guide-specifications-sl-71953.pdf |
| S7 | Maker's user manual, in-rack manifold (SL-71200). Over the fetch size limit: not opened | https://www.vertiv.com/4a1a4f/globalassets/shared/vertiv-coolchip-fluid-network-in-rack-manifold-user-manual-sl-71200.pdf |
| S8 | Maker's datasheet, liquid cooling components | https://www.supermicro.com/solutions/datasheet_Liquid_Cooling_Components.pdf |
| S9 | Distributor article on quick disconnects in data centres | https://www.digikey.ca/fr/articles/learn-how-quick-disconnect-connectors-ensure-reliable-liquid-cooling-systems-in-ai-datacenters |
| S10 | Reseller page, 3/8 in data-centre coolant hose | https://www.jmesales.com/gates-3-8-in-data-master-data-center-coolant-hose/ |
| S11 | Hose maker's page for the same hose (HTTP 403 on fetch) | https://www.gates.com/us/en/fluid-power/industrial-hose/data-center-cooling.p.4217-110000-000003.v.42170036.html |
| S12 | Cold plate maker's listings, LGA 4677 class (maker page HTTP 403) | https://www.ekwb.com/shop/ek-pro-cpu-wb-4677-ni-acetal and https://computerlounge.co.nz/products/ekwb-ek-pro-cpu-wb-4677-rack-ni-acetal |
| S13 | Liquid cooler maker's page, LGA 4677 class (fetch returned an empty page) | https://www.asrock.com/CPU-Coolers/Liquid/WS%20XE%20360S/index.asp |
| S14 | SNIA SFF-8301 Rev 1.9, 3.5 in drive form factor | https://members.snia.org/document/dl/25862 |
| S15 | SNIA SFF-8200 suite Rev 3.3 including SFF-8201, 2.5 in drive form factor | https://members.snia.org/document/dl/25850 |
| S16 | SNIA SFF-TA-1006 Rev 2.0, E1.S | https://members.snia.org/document/dl/26956 |
| S17 | SNIA SFF-TA-1008 Rev 3.0a, E3 | https://members.snia.org/document/dl/26716 |
| S18 | Server maker's technical product specifications (carrier light pipes) | https://www.manualslib.com/manual/1343066/Intel-R1000wf.html?page=57 and https://www.manualslib.com/manual/1309358/Intel-H2000.html?page=47 |
| S19 | Maker's store page, 3.5 in hot-swap tray | https://store.supermicro.com/us_en/mcp-220-00094-0b.html |
| S20 | Maker's page, 5-bay 3.5 in hot-swap cage | https://www.supermicro.com/products/accessories/mobilerack/CSE-M35T-1.cfm?mlg=0 |
| S21 | Retail listing, 2.5/3.5 in hot-swap tray | https://www.newegg.com/icy-dock-mb453tray-2b/p/N82E16817994173 |
| S22 | Maker's datasheet, 2.5 to 3.5 in tray (not opened) | https://istarusa.com/assets/pdf/datasheet/T-35K25-SA_datasheet.pdf |
| S23 | Maker's technical datasheet, wire mesh tray 54 x 300 | https://products.niedax.de/media/leaflet/en/en/pdf_datasheets/NIEDAX-MTC-54-300-V-en.pdf |
| S24 | Maker's datasheets, other wire mesh trays (not opened) | https://products.niedax.de/media/leaflet/en/en/pdf_datasheets/NIEDAX-MTC-54-100-V-en.pdf and https://obo.global/products/heavy-mesh-cable-tray-sgr-105-a2-3000-500-105-6-459-6003631.html |
| S25 | Maker's wire mesh tray series page (opened; specification text not reachable) | https://www.legrand.us/wire-and-cable-management/cable-tray-and-reels/wire-mesh-trays/wire-mesh-cable-trays/p/series-wire-mesh-cf |
| S26 | University network specification, section 27 05 32, ladder rack | https://networkspec.caltech.edu/documents/18480/270532-2018-LadderRack.html |
| S27 | Ladder cable runway listings (not opened) | https://steinerelectric.com/Product/B-Line-SB1712FB-Ladder-Cable-Runway119-1-2-in-L-x-12-in-W1-1-2-in-H-Siderail9-in-Rung-SpacingSteel-264778 and https://www.stoneway.com/resources/B-Line/SB17T12YZ/Specification-Sheet.pdf |
| S28 | Cable runway maker's page (HTTP 404 on fetch) and a reseller listing (not opened) | https://chatsworth.com/Products/Cable-Pathway/Cable-Runway/Ladder-Rack and https://nassaunationalcable.com/products/telco-style-cable-runway-ladder-rack-cpi-11252-112 |
| S29 | Makers' catalogues quoting NEMA VE 1 ladder tray classes (not opened) | https://tnb.ca.abb.com/en/pdf-catalogues/cable-tray-systems/tnb-cable-tray/Steel_cable_tray.pdf and https://www.hubbell.com/wiringdevice-kellems/en/products/aluminum-ladder-tray-section-nema-ve1-9-rung-spacing-nema-load-class-12c-4-height-24-width-12-length/p/8844113 |
| S30 | Encyclopedia article, PCI Express, form factor section | https://en.wikipedia.org/wiki/PCI_Express |
| S31 | PCB design article on PCIe edge cards (not opened) | https://resources.altium.com/p/pcb-design-and-pinout-pcie-edge-cards |
| S32 | Maker's product brief, passive FHFL dual-slot accelerator, 300 W (PB-09976-001 v08) | https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/a40/NVIDIA%20A40%20Product%20Brief.pdf |
| S33 | Maker's product brief, passive FHFL dual-slot accelerator, 250 W (PB-08248-001 v01) | https://images.nvidia.com/content/tesla/pdf/NV-tesla-p100-pcie-PB-08248-001-v01.pdf |
| S34 | Maker's product brief, passive server card (not opened) | https://nvidia.cn/content/dam/en-zz/Solutions/design-visualization/quadro-product-literature/NVIDIA-Quadro-RTX-6000-PCIe-Server-Card-PB-FINAL-1219.pdf |
| S35 | Maker's data sheet DS962, passive dual-slot accelerator card, dimensions page | https://docs.amd.com/r/en-US/ds962-u200-u250/Dimensions |
| S36 | Server maker's wiki, form factor of add-in cards | https://www.thomas-krenn.com/en/wiki/Size_specification_/_form_factor_of_additional_cards |
| S37 | Bracket makers: datasheet (opened, no outline dimensions in it) and a parts listing (not opened) | https://www.atrenne.com/wp-content/uploads/AIS-DS-PCI-Brackets-811024A.pdf and https://www.datasheets.com/keystone-electronics/9203 |
| S38 | Connector maker: 16-position card power connector datasheet and 2x4 header page (not opened; one timed out) | https://www.molex.com/content/dam/molex/molex-dot-com/en_us/pdf/datasheets/987651-9552.pdf and https://www.molex.com/en-us/products/part-detail/39300080 |
| S39 | System builder's part listing, passive server card with the 16-position connector (not opened) | https://www.pugetsystems.com/parts/Accelerators/NVIDIA-RTX-PRO-4500-Blackwell-Server-Edition-32GB-PCI-E-16795 |

The PCI-SIG Card Electromechanical specification itself is members-only and was not read. Card outline
limits below come from public summaries (S30, S31, S35, S36) and from two makers' dimension drawings
(S32, S33). Copies of the CEM specification found on third-party sites were not used.

### 0.4 KIT-001 conventions used for the fit notes (K)

Loaded model in metres, +Y up, front faces +Z, so a depth d behind the front plane is z = -d. In the
notes below "x" is across the rack, "depth" is the distance behind the front plane, "z" is height in
the builder's own millimetre coordinates.

- `rack-eia`: 600 x 1200 x 2000, 42 U at 44.45, first unit at z 66.55, rail face at depth 100, rear rail
  face at depth 836.6, opening 450.85. Four 50 x 50 corner posts (x 250..300 each side, depth 0..50 and
  1150..1200). Power strip at the rear left: x -245..-195, depth 1080..1130, z 200..1800.
- `rack-orv3`: 600 x 1068 x 2286, 44 OU at 48, first unit at z 87, bay 538, busbar contact plane at
  depth 800 (bars x 4..14 each side of centre, depth 800..826, plastic back to 834, cross braces at
  depth 834..874).
- `chassis-4u-eia`: body 438 x 174 x 800, wall 1.2, front plate at depth -2, rear panel outer face at
  depth 798 in its own coordinates (rack depth 898 when its ears sit on the rail face at depth 100).
  `chassis-4u-orv3`: body 533.4 x 174 x 770, front at depth 0, rear panel outer face at depth 770,
  inner face at 768.8.
- Front drive carriers: 4 columns at 105 pitch, 2 rows (z 10 and 40, so 30 pitch). Face 103 x 26,
  standing 4 proud of the chassis front. Coloured tab 16 x 10 at the right of each face. Drive cage box
  behind them to depth 168, z up to 70.
- Main board top at z 14. CPU sinks: base 100 (x) x 110 (depth 300..410) x 8 (z 14..22), fins to z 74,
  centres at x 105 each side (EIA) or 130 (ORv3). DIMMs start 58 from a CPU centre.
- GPU board at z 40..42, slot connector z 42..53, card seat datum at z 53. Eight double-width positions
  at 40.64 pitch. Rear panel opening per card: 36 wide, z 58..169.5. Bracket lip at z 164.5..167.
- `gpu-fhfl`: length 267, height 111.15 with contacts, contacts 8.25, thickness 39, bracket 120 tall
  placed from 6 below the seat to 114 above it, tab 11.43 deep, power connector box 18 (across the
  thickness) x 16 (high) at the far end. Measured clear card length 386.8 (EIA) and 358.8 (ORv3).

---

## 1. Liquid cooling in the rack

### 1.1 Vertical manifold, 21 in Open Rack (blind-mate), reference drawing S3

The drawing shows the "right" manifold seen from the rack rear; the "left" one is its mirror. One is
supply and one is return. Values in brackets on the drawing are marked as recommended and may vary.

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Tube section, width (square tube) | 50.8; also the maximum assembly width | standard | S3 F |
| Depth, rack interface plane (datum A) to rear face | 56 +/-0.5; 56 is also the maximum assembly depth | standard | S3 F |
| End flange thickness | 8 +/-0.5 | standard | S3 F |
| Overall length | 2164.88 +/-1 | standard | S3 F |
| Maximum to end of tube | (1984.41) | standard (recommended) | S3 F |
| Upper mounting holes above datum D | 2153.88 | standard | S3 F |
| End chamfers | 2 x 45 degrees | standard | S3 F |
| Ports per manifold | 24, in 12 pairs | standard (reference; note on the drawing allows another pitch) | S3 F |
| Port thread | 3/4-16 UNF-2B O-ring boss port per ISO 11926-1 | standard | S3 F |
| Port spot face | diameter 30 ref, recessed 6 from datum A | standard | S3 F |
| Port position across the tube | on the tube centreline (25.4 from either side; drawn as 10.95 + 14.45) | standard | S3 F |
| Spacing inside a pair | 66 | standard (reference) | S3 F |
| Pair pitch | 144 = 3 OU | standard (reference) | S3 F |
| First port above datum D | 230.41 | standard (reference) | S3 F |
| Port 13 above datum D | 1142.41, one extra 48 step across the cross brace at OU23 | standard (reference) | S3 F |
| Rack unit marks above datum D | OU1 bottom 3.91, OU2 51.91, OU23 1059.91, OU44 2067.91; 48 typical | standard | S3 F |
| All 24 port heights above datum D | 230.41 + 144k and 296.41 + 144k for k = 0..5; 1142.41 + 144k and 1208.41 + 144k for k = 0..5; last port 1928.41 | computed | C from S3 |
| Port 1 relative to the units | 226.50 above OU1 bottom = 34.5 above OU5 bottom; port 2 is 4.5 above OU7 bottom | computed | C from S3 |
| Fixing stud | M12 x 25 at (1091.91), at the OU23 cross brace; interface zone 55 wide | standard | S3 F |
| Bottom fixing zone | 55 x 43.8 with 2 obround holes 15 x 9 at 17.88 and 31.88 | standard | S3 F |
| Top fixing zone | 28 x 50.8 with 2 obround holes 14 x 9 | standard | S3 F |
| Lift handle threads | 2 x M12 at (131.2) and (2015.38), optional | standard | S3 F |
| Bottom relief for the levelling-foot tool | (99.88) minimum clearance, (54.88), (17), (120 degrees), R6 | standard (recommended) | S3 F |
| Inlet or outlet | at the upper or the lower end: 90 degree swivel elbow with a large quick connector socket, or a 1 in hose-barb adapter; optional air purge vent | standard (options) | S3 F |

The manifold may be delivered with the blind-mate sockets of section 1.4 already screwed into the ports.

### 1.2 Vertical manifold, 19 in rack (hand-mate jumpers)

No standards body fixes this part. What makers publish:

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Tube section | 38 x 38 (1.50 x 1.50 in) square stainless tube | vendor-typical (one maker); 38 to 50.8 square if the Open Rack tube is taken as the upper end | S5 T, S3 F |
| Tube material and finish | stainless steel, passivated, bare metal; sanitary 304 tube with smooth bore in a second maker's text | vendor-typical | S5 T, S6 T |
| Port thread | O-ring boss size 6 (9/16-18 UNF), friction-drilled into the tube wall | vendor-typical | S5 T |
| Ports on a 42 U manifold | 36 (one maker), 42 (another maker) | vendor-typical, range 36..42 | S5 Q, S7 Q |
| Port pitch | not published in the pages read | not verified | - |
| Port pitch, proposed | 44.45, one port per unit at the unit's mid height, 42 ports | choice: one port per unit is the only pitch that serves gear of any height, and a 42-port product exists | C |
| Tube length for 42 U, proposed | 1880 (42 x 44.45 = 1866.9 plus about 6.5 each end for the caps) | choice | C |
| Feed hose at one end | 914 long (36 in), ending in a dry-break ball-valve coupling | vendor-typical | S5 T |
| Jumper hoses to the gear | 305, 457, 610 long (12, 18, 24 in) | vendor-typical | S5 T |
| Hose whips fixed to the ports (variant without jumpers) | 457 long (18 in) | vendor-typical | S5 T |
| Feed at top or at bottom | both allowed for | vendor-typical | S6 T |
| Air vent | at every possible highest point | vendor-typical | S6 T |
| Drain | at every possible lowest point | vendor-typical | S6 T |
| Fixing | keyhole buttons on the tube, the same brackets as vertical rack power strips; painted mild-steel brackets | vendor-typical | S5 T, S6 T |
| Design pressure | at least 100 psi (6.9 bar); fluid 20 to 70 C | vendor-typical | S6 T |
| Shipping size of a 42-port manifold pair | 392 x 2381 x 194; dry weight 34.41 kg | vendor-typical | S7 Q |
| Rack unit heights offered | 42 U, 48 U, 52 U vertical; 1 U horizontal | vendor-typical | S8 T |

Colour convention:

| Statement | Kind | Source |
|---|---|---|
| Hand-mate couplings carry colour identification, red and blue at minimum. The text does not say which colour is supply | standard | S1 T |
| Large connector has a feature for an optional coloured ring, red or blue | standard | S4 T |
| Couplings carry blue or red indicators to tell supply from return | vendor-typical | S6 T |
| Blue = cold supply, red = warm return (rings on the couplings) | vendor-typical | S9 W |
| Proposed: bare stainless tubes; blue ring and blue dust cap on every supply coupling, red on every return coupling; a blue and a red band near the top of each tube | choice | - |

### 1.3 Quick disconnects, OCP UQD (hand-mate) and UQDB (blind-mate), S1

Sizes 02 / 04 / 06 / 08. Nominal bores 3.18 / 6.35 / 9.53 / 12.7 (1/8, 1/4, 3/8, 1/2 in) per S9 W.
Dimension letters are those of the specification's own tables and figures.

Table 1, hand-mate socket (the half with the locking sleeve, on the hose):

| Letter | Meaning (as I read the figure) | 02 | 04 | 06 | 08 | Kind | Source |
|---|---|---|---|---|---|---|---|
| A | entry bore diameter, minimum | 11.25 | 15.65 | 18.85 | 22.05 | standard | S1 T+F |
| B | seal bore diameter, +/-0.025 | 6.71 | 11.15 | 14.38 | 17.56 | standard | S1 T+F |
| C | valve stem diameter, +/-0.025 | 3.63 | 7.14 | 9.45 to 9.65 | 10.73 to 11.07 | standard | S1 T+F |
| E | min to max | 12.8 to 13.7 | 16.6 to 18.1 | 17.3 to 18.8 | 18.5 to 20.0 | standard | S1 T |
| F | +/-0.10 | 3.3 | 4.7 | 5.4 | 6.6 | standard | S1 T |
| Smax | valve stroke, reference | 8.0 | 11.7 | 14.5 | 17.3 | standard | S1 T |
| CC | maximum outside diameter keep-in, latch included | 21.0 | 26.0 | 30.0 | 37.0 | standard | S1 T |
| DD | maximum body length keep-in, hose barb excluded | 50.0 | 60.0 | 65.0 | 75.0 | standard | S1 T |
| - | entry cone | 35 +/-0.5 degrees | same | same | same | standard | S1 T |

An asymmetric latch is allowed to exceed CC.

Table 2, hand-mate plug (the nose half, screwed into the manifold or the gear; lengths from the tip):

| Letter | Meaning (as I read the figure) | 02 | 04 | 06 | 08 | Kind | Source |
|---|---|---|---|---|---|---|---|
| G | collar diameter, 2 places, +/-0.025 | 11.0 | 15.4 | 18.6 | 21.8 | standard | S1 T+F |
| H | nose diameter, +/-0.025 | 6.65 | 11.07 | 14.30 | 17.48 | standard | S1 T+F |
| J | tip to hex face, minimum | 21.0 | 29.0 | 32.5 | 36.5 | standard | S1 T+F |
| L | tip bore diameter | 3.73 | 7.24 | 9.75 | 11.17 | standard | S1 T |
| M | min to max | 2.4 to 3.0 | 3.0 to 3.8 | 3.5 to 4.8 | 3.8 to 5.8 | standard | S1 T |
| N | +/-0.1 | 15.5 | 21.5 | 25.0 | 29.0 | standard | S1 T |
| P | +/-0.06 | 14.8 | 20.7 | 24.2 | 28.2 | standard | S1 T |
| Q | +/-0.3 | 19.4 | 26.5 | 30.0 | 34.0 | standard | S1 T |
| R | latch groove diameter, maximum | 6.8 | 11.2 | 14.2 | 17.4 | standard | S1 T+F |
| AA | +/-0.10 | 14.10 | 19.20 | 22.67 | 26.69 | standard | S1 T |
| BB | tip to port-seat face, +/-0.10 | 27.0 | 35.4 | 38.9 | 42.9 | standard | S1 T+F |
| GG | maximum diameter at the hex | 16.5 | 19.8 | 25.5 | 30.0 | standard | S1 T |
| HH | tip chamfer | 0.50 | 0.85 | 0.85 | 0.85 | standard | S1 T |
| JJ | tip chamfer angle | 15 degrees | 10 degrees | 10 degrees | 10 degrees | standard | S1 T |

Table 3, blind-mate socket:

| Letter | Meaning (as I read the figure) | 02 | 04 | 06 | 08 | Kind | Source |
|---|---|---|---|---|---|---|---|
| B, C | as Table 1 | | | | | standard | S1 T |
| T | reference | 4.81 | 5.20 | 4.95 | 4.76 | standard | S1 T |
| U | cone mouth diameter, +/-0.1 | 11.2 | 16.0 | 19.0 | 22.0 | standard | S1 T+F |
| V | +/-0.3 | 7.11 | 8.90 | 9.35 | 10.36 | standard | S1 T |
| FF | front face to port seat, +/-0.1 | 23.62 | 28.50 | 31.75 | 35.56 | standard | S1 T+F |
| KK | minimum | 15.5 | 19.5 | 24.5 | 26.5 | standard | S1 T |
| MM | +/-0.15 | 18.0 | 22.9 | 26.1 | 29.9 | standard | S1 T |
| NN | +/-0.2 | 15.2 | 20.0 | 25.2 | 27.5 | standard | S1 T |
| PP | minimum | 5.3 | 6.7 | 8.3 | 9.0 | standard | S1 T |
| QQ | body diameter, +/-0.15 | 17.5 | 22.3 | 27.5 | 29.8 | standard | S1 T+F |
| RR | flange diameter | 17.5 | 22.3 | 27.5 | 33.0 | standard | S1 T+F |
| - | entry cone | 25 +/-0.5 degrees | same | same | same | standard | S1 T |

Table 4, blind-mate plug:

| Letter | Meaning (as I read the figure) | 02 | 04 | 06 | 08 | Kind | Source |
|---|---|---|---|---|---|---|---|
| H, L, M | as Table 2 | | | | | standard | S1 T |
| K | +/-0.3 | 11.0 | 16.1 | 19.6 | 23.6 | standard | S1 T |
| X | +/-0.1 | 27.0 | 35.4 | 38.9 | 42.9 | standard | S1 T |
| Y | +/-0.3 | 14.50 | 19.60 | 23.10 | 27.10 | standard | S1 T |
| W | body diameter, +/-0.15 | 21.4 | 25.4 | 28.4 | 31.4 | standard | S1 T+F |
| SA | radial self-alignment | 1.00 (+0.30 / -0.00) | same | same | same | standard | S1 T |
| - | lead-in cone | 150 degrees minimum | same | same | same | standard | S1 T |

Panel-to-panel connected length (figure 4 of S1), minimum / nominal / maximum:

| Pair | 02 | 04 | 06 | 08 | Kind | Source |
|---|---|---|---|---|---|---|
| hand-mate plug with blind-mate socket | 35.85 / 36.30 / 36.75 | 43.6 / 44.1 / 44.5 | 47.1 / 47.6 / 48.0 | 51.1 / 51.6 / 52.0 | standard | S1 T |
| blind-mate plug with blind-mate socket | 35.6 / 36.1 / 36.6 | 43.8 / 44.3 / 44.8 | 47.1 / 47.6 / 48.1 | 50.9 / 51.4 / 51.9 | standard | S1 T |

Terminations (table 5 of S1) and ratings (table 6):

| Item | 02 | 04 | 06 | 08 | Kind | Source |
|---|---|---|---|---|---|---|
| Plug stud thread (ISO 11926-3 O-ring boss) | 7/16-20 | 9/16-18 | 3/4-16 | 7/8-14 | standard | S1 T |
| Recommended hex across flats, hand-mate plug | 14 | 17 | 22 | 27 | standard | S1 T |
| Recommended hex across flats, blind-mate plug | 19 | 24 | 27 | 30 | standard | S1 T |
| Blind-mate socket stud thread | 9/16-18 | 3/4-16 | 7/8-14 | 1-1/16-12 | standard | S1 T |
| Hex across flats, blind-mate socket | 16 | 20 | 25 | 27 | standard | S1 T |
| Hose barb of the hand-mate socket, hose inside diameter | 1/4 in (6.35) | 3/8 in (9.53) | 1/2 in (12.7) | 5/8 in (15.9) | standard | S1 T |
| Rated flow, L/min | 2.27 | 6.44 | 11.36 | 17.79 | standard | S1 T |

All sizes: maximum operating pressure 6.89 bar, minimum burst 20.68 bar, 5 to 65 C, 5000 coupling
cycles (S1 T). Plug tip and cone in stainless steel (S1 T). Each half carries a size marking that stays
visible when unmated, and protective caps are recommended (S1 T). On our models the marking is a
generic engraved size code with no maker's name.

Shapes, from the figures of S1 (F): the plug is a nose, a conical collar, a latch groove, a hex and a
threaded stud with an O-ring. The hand-mate socket is a cylinder with a sliding locking sleeve and a
barbed tail. The blind-mate socket is a short cylinder with a cone mouth, a flange or groove and a stud.
The blind-mate plug has a fatter body that holds the floating alignment mechanism.

### 1.4 Blind-mate quick connector for the Open Rack manifold, S2

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Socket (on the manifold): seating plane to cone mouth | 75 +/-0.13 | standard | S2 F |
| Socket cone mouth | diameter 32 (+0.25 / -0.64), included angle 96 +/-2 degrees | standard | S2 F |
| Socket body tube | diameter 20 +/-0.3 | standard | S2 F |
| Socket hex | 22 (0 / -0.3) across flats, 25.4 (0 / -1.5) across corners, at least 12 long inside the first 20 | standard | S2 F |
| Socket stud | 3/4-16, ISO 11926-3, with O-ring | standard | S2 T |
| Socket inside | stem diameter 7.05, bore 15.15 | standard | S2 F |
| Socket mass and torque | 193 g maximum; 40 N m | standard | S2 T |
| Plug (in the gear's rear panel): cup behind the panel | diameter 40 +/-0.13, 22.1 +/-0.3 deep | standard | S2 F |
| Plug boss and thread | boss diameter 35 with flats at 33.2; M33 x 1.0; projects 6.4 through the panel; panel nut 4.5 high | standard | S2 F |
| Panel cut-out | diameter 35.5 +/-0.15 with flats at 33.65 +/-0.15; panel 1.5 thick +/-10 percent | standard | S2 F |
| Plug floating body | tip diameter 12 +/-0.03, then 15 +/-0.03 from 24.4 to at least 49.4 from the tip; 160 degree taper | standard | S2 F |
| Plug overall | 115.1 reference; 96.3 +/-0.3 to the barb shoulder; barb diameter 14 +/-0.2 | standard | S2 F |
| Plug protrusion from the panel inner face | 67.7 free, 63.2 pushed in; barb end behind the panel 47.4 free, 51.9 pushed in; push-in travel 4.5 | standard | S2 F |
| Plug mass and torque | 189 g maximum; panel nut 25 N m | standard | S2 T |
| Float | radial 5 maximum, angular 2.74 degrees maximum | standard | S2 T |
| Mate distance, socket seating plane to panel inner face | 87.4 nominal, working range 82.9 to 93.4 | standard | S2 T+F |
| Ratings | 3.45 bar, 9 L/min, fluid to 60 C | standard | S2 T |
| Tube on the plug barb | convoluted PTFE, inside diameter 9.53 (3/8 in); cuff outside diameter 11.2; convolution outside diameter 14.5 maximum; 5 +/-1 convolutions per inch; smooth cuffs 25.4 +/-3.2 long at both ends; reference length 356 +/-19 (14 in) of which 305 convoluted; pushed on without a clamp | standard | S2 T+F |

Dust caps on both halves (S2 T). The renders in S2 show blue-anodised-looking parts; the colour is not
a requirement of the text.

### 1.5 Feed connector of a manifold, OCP large quick connector, S4

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Hose size served | 25.4 inside diameter (1 in) | standard | S4 T |
| Mating thread | stub ACME 2 in - 4 (50.8 nominal diameter, 6.35 pitch), blunt-start threads; the plug carries the rotating threaded sleeve | standard | S4 T |
| End termination, both halves | G1 (BSPP 1 in) female thread | standard | S4 T |
| Outside diameter and hex of the termination | left to the maker | choice | S4 T |
| Marking and colour | each half marked as plug or socket; feature for an optional red or blue ring | standard | S4 T |

No overall envelope for this connector was found in the text read. Proposed body for the model: 60
diameter x 95 long per half with a knurled sleeve (choice, not verified).

### 1.6 Hoses

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Jumper hose, 3/8 in class: inside diameter | 9.5 (0.375 in) | vendor-typical | S10 W |
| Same hose: outside diameter | 15.5 (0.61 in) | vendor-typical | S10 W |
| Same hose: minimum bend radius | 31.75 (1.25 in) on the reseller page; 76 (3 in) in the maker's listing | vendor-typical, sources disagree | S10 W, S11 Q |
| Bend radius rule in a maker's guide specification | not more than 8 x inside diameter (76 for a 9.5 hose) | vendor-typical | S6 T |
| Same hose: construction | peroxide-cured EPDM tube, synthetic fibre braid, flame-resistant EPDM cover | vendor-typical | S10 W, S6 T |
| Same hose: pressure | working 300 psi; burst 1200 psi (reseller) or 1600 psi (maker's listing) | vendor-typical, sources disagree | S10 W, S11 Q |
| Same hose: temperature | -40 to 100 C | vendor-typical | S10 W |
| Sizes in that hose family | 7/32, 1/4, 3/8, 1/2, 3/4, 1 in inside diameter (5.6, 6.35, 9.5, 12.7, 19.1, 25.4) | vendor-typical | S10 W |
| Hose sizes paired with UQD 02/04/06/08 | 6.35, 9.53, 12.7, 15.9 inside diameter | standard | S1 T |
| Hose clamps | stepless ear clamps, stainless | vendor-typical | S5 T |
| Facility hose kit | 31.75 inside diameter (1.25 in); 1, 2, 3 or 5 m long; cam-lock ends with ball valve; 10 bar | vendor-typical | S8 T |
| Hose colour | not stated in any page read | not verified | - |
| Proposed for the model | black matt hose 9.5 / 15.5, bends drawn at 76 centreline radius or more | choice: the larger published radius satisfies both sources | C |

### 1.7 Cold plate with two hose tails

No standards body's dimension record for a cold plate was found in the pages read. The Open Compute
cold-plate pages list requirement documents, but none was opened.

| Dimension | mm | Kind | Source |
|---|---|---|---|
| CPU cold plate outline, LGA 4677 class | 118 x 78 | vendor-typical (two makers agree) | S12 Q, S13 Q |
| CPU cold plate height | 22.2 (one maker), 25.2 (another) | vendor-typical, range 22.2..25.2 | S12 Q, S13 Q |
| Mass | 532 g | vendor-typical | S12 Q |
| Ports, tower and workstation style | 3 x G1/4 on the top face | vendor-typical | S12 Q |
| Ports, 1 U rack style | 4 x G1/8 on the sides, two used and two plugged | vendor-typical | S12 Q |
| Materials | nickel-plated copper base, acetal (black) or stainless top | vendor-typical | S12 Q |
| Socket hole pattern and keep-out | not found in a public source in this session | not verified | - |
| Proposed CPU plate for the model | 118 (along depth) x 78 (across) x 23, four captive spring screws at the corners of a steel frame, two side ports at the rear short edge, 90 degree barbed elbows, two tails of 6.35 inside / 9.5 outside diameter | choice | C |
| Proposed GPU plate for the model | 90 x 90 x 12 copper plate on the processor, two tails 6.35 / 9.5 leaving at the far end of the card | choice, nothing published was found | C |

### 1.8 Must show (close-up), described generically

1. Two vertical square stainless tubes at the rack rear, brushed, one supply and one return.
2. A row of threaded ports on each tube, each with a machined flat spot face around it.
3. Welded end caps, with a visible weld bead all round.
4. A small automatic air vent at the top end of each tube.
5. A drain valve or drain plug at the bottom end of each tube.
6. The feed elbow at one end, swivelling, with a large threaded-sleeve coupling or a barbed adapter.
7. Keyhole buttons or obround fixing holes and the brackets that hold the tube to the rack.
8. A blue ring or cap on every supply coupling, a red one on every return coupling.
9. Hand-mate socket: knurled or grooved locking sleeve, conical mouth, barbed tail under an ear clamp.
10. Hand-mate plug: nose, conical collar, latch groove, hex, O-ring at the stud.
11. Blind-mate plug in the gear's rear panel: large cup, panel nut with flats, floating tip.
12. Blind-mate socket on the manifold: long tube with a wide cone mouth and a hex at its root.
13. Dust caps on every unmated coupling, hanging on a short tether.
14. Black matt EPDM jumper hoses with a faint braid texture, in gentle bends, never kinked.
15. Convoluted translucent-white tube on the blind-mate plug inside the gear.
16. Cold plate: nickel-grey base, black or steel top, four spring screws, two elbows with tails.
17. A generic engraved size code on each coupling; a plain data label on the manifold. No maker's name.
18. A drip tray or leak-sensor rope under the manifold ends (vendor-typical, S8 lists leak and level sensors).

### 1.9 What a distance version can drop

Spot faces, weld beads, knurling, O-rings, tethers, clamps, braid texture, hose convolutions, engraved
codes and the inner shapes of couplings. Keep: the two tubes with their true section and length, one
coloured block per port pair at the true pitch, the feed elbows, and hoses as plain tubes or, furthest
out, as one card per chassis. Cold plates become flat boxes with two stubs.

### 1.10 Fit to KIT-001 and conflicts

- 19 in rack: the side zone between the rear rail (depth 836.6) and the rear corner post (depth 1150)
  is free on the right (x 225..296). The power strip holds the same zone on the left. Proposed: both
  tubes on the right, centres at x 262, depth 1010 (supply) and 1070 (return), bottom at z 60, ports
  facing the rack centre (choice). A chassis rear panel stands at rack depth 898, so a jumper runs 110
  to 170 back and up to 400 across: the 305 to 610 jumper lengths of S5 cover it.
- 19 in chassis rear panel: free area for two hand-mate couplings is about x -130..+120, z 8..38, below
  the card openings (z 58 and up) and clear of the supplies (x 130..203.5). A size 04 plug (hex 17,
  collar 15.4) fits; its hose tails (15.5 outside) pass under the GPU board (z below 40).
- Conflict: the blind-mate plug of S2 needs a 35.5 cut-out and a 40 cup. It does not fit in the 30 high
  free strip of the 19 in chassis. Use hand-mate couplings there.
- Open Rack: the manifold of S3 is 2164.88 long. With OU1 bottom at z 87, datum D is at z 83.09 and the
  top end at z 2247.97, inside the 2286 rack (C). Port 1 is at z 313.5 (C).
- Conflict: the reference port pattern repeats every 3 OU (144), the KIT-001 chassis is 4 OU (192).
  A stack of 4 OU chassis does not meet the reference ports at a constant height. The drawing allows
  another pitch, so a 192 pitch is a choice to be made when modelling.
- Conflict to check: with the chassis rear panel inner face at depth 768.8, the manifold spot face must
  be at depth 856.2 nominal (768.8 + 87.4, C), inside 851.7..862.2 for the working range. KIT-001 cross
  braces stand at depth 834..874 and the busbar at 800..834. The sockets (75 long, so from 781.2 to
  856.2) must pass beside the busbar, and the tubes meet the braces.
- Not verified: the sideways position of the two manifolds relative to the busbar, and which side is
  supply. The drawing read does not give them; the rack frame specification was not read.
- CPU cold plate 118 x 78 x 23 on the KIT-001 CPU position: 78 across fits inside the 100 wide sink base
  and clears the DIMMs (first at 56.5 from centre, plate edge at 39). 118 along depth overhangs the 110
  deep base by 4 at each end; nothing stands there. Top at z 37, far below the cover.

---

## 2. Drive trays

### 2.1 The 3.5 in drive itself, S14

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Width A3 | 101.60 +/-0.25 | standard | S14 T |
| Length A2 | 147.00 maximum | standard | S14 T |
| Height A1 | 26.10 maximum (other heights in the standard: 17.80 and 42.00 maximum) | standard | S14 T |
| Bottom holes, across | 95.25 apart (A4), 3.18 from the side (A5) | standard | S14 T |
| Bottom holes, along | first pair 41.28 +/-0.50 from the connector end (A7), next 44.45 further (A6) or 76.20 further (A13) | standard | S14 T |
| Side holes | first 28.50 +/-0.50 from the connector end (A8), second 101.60 further (A9), both 6.35 above the bottom (A10) | standard | S14 T |
| Threads | 6-32 UNC; screw engagement 2.39 minimum, 3.56 maximum; 4 to 6 bottom holes, 2 per side | standard | S14 T |

### 2.2 The 3.5 in hot-swap carrier

No standard fixes the carrier, and no maker's outline drawing was found in the pages read.

| Dimension | mm | Kind | Source |
|---|---|---|---|
| A retail-listed tray, overall | 157 x 112.4 x 26.6, about 136 g | vendor-typical (one product) | S21 W |
| A 2.5 to 3.5 in adapter tray | 101.1 x 24.9 x 132.1 | vendor-typical | S22 Q |
| A 5-bay cage, outside | 127 high x 147 wide x 195 deep; 147 / 5 = 29.4 per drive | vendor-typical | S20 W, C |
| Tray pitch across the drive thickness | 28 to 30 | vendor-typical (derived from the cage above) | C |
| Indicators | two light pipes built into the carrier bring the backplane lights to the front: green for activity, amber for status | vendor-typical | S18 W |
| Fixing of the drive | 4 screws; hot-swap; black plastic and zinc-plated steel | vendor-typical | S19 W |
| Proposed carrier width | 104.0 = 101.6 + 2 x 1.2 steel side rails | choice: fits the 105 column pitch with 1.0 to spare | C |
| Proposed bezel | 103 wide x 27.5 high x 19 deep, of which 4 stand proud of the chassis front | choice: a 26.10 drive cannot sit behind a 26 face; 27.5 leaves 2.5 between rows at 30 pitch | C |
| Proposed rails | 1.2 steel, 20 high, 150 long, two 6-32 holes each at 6.35 above the drive's bottom, 28.5 and 130.1 from the connector end | choice, holes placed to S14 | C from S14 |
| Proposed lever | full-width lever 88 x 14 hinged at the left, sprung open about 25 degrees when released | choice | C |
| Proposed latch | release button 16 x 10 at the right end, coloured (blue on the 19 in chassis, green on the Open Rack one, as KIT-001) | choice, keeps the KIT-001 tab | K |
| Proposed light pipes | two clear windows 2 x 4, 6 apart, at the lower right corner of the bezel | choice | C |
| Proposed vent pattern | hexagonal holes 3.2 across flats at 4.0 pitch over the bezel field behind the lever, about 45 percent open | choice | C |

Carrier length check (C): bezel 19 + drive 147 + backplane connector zone 8 = 174, which is the space
from 6 in front of the chassis plane to the rear of the KIT-001 drive cage at depth 168.

### 2.3 For reference: 2.5 in drive, S15

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Width A4 | 69.85 +/-0.25 | standard | S15 T |
| Length A6 | 100.45 maximum (100.50 overall with the connector) | standard | S15 T |
| Heights A1 | 5.00, 7.00, 8.47, 9.50, 10.50, 12.70, 15.00, 17.00, 19.05 | standard | S15 T |
| Side holes | M3, 3.00 above the bottom, at 14.00 and 90.60 from the connector end | standard | S15 T |
| Bottom holes | 4.07 from the side, 61.72 apart, at 14.00 and 90.60 from the connector end | standard | S15 T |

The revision read is 3.3 (2016). A revision 3.4 (2018) is listed at https://members.snia.org/document/dl/25851 and was not read.

### 2.4 For reference: E1.S, S16

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Bare module | 31.5 +/-0.2 wide x 111.49 +/-0.15 long x 5.9 thick (reference) | standard | S16 T |
| With heat spreader | 8.01 thick (reference) | standard | S16 T |
| With enclosure | 33.75 +/-0.25 wide x 118.75 +/-0.55 long; 9.5 +/-0.35 thick (symmetric), 15 or 25 (+0.35 / -0.60) thick (asymmetric) | standard | S16 T |
| Indicators | one green, one amber | standard | S16 T |

### 2.5 For reference: E3, S17

| Dimension | mm | Kind | Source |
|---|---|---|---|
| E3.S | 76 wide x 112.75 long x 7.5 thick | standard | S17 T |
| E3.S 2T | 76 x 112.75 x 16.8 | standard | S17 T |
| E3.L | 76 x 142.2 x 7.5 | standard | S17 T |
| E3.L 2T | 76 x 142.2 x 16.8 | standard | S17 T |
| Indicator aperture | diameter 1.8 +/-0.2 | standard | S17 T |

### 2.6 Must show (close-up)

1. Bezel with a perforated field of small hexagonal or slotted vents.
2. Full-width lever with a finger pull, hinged at one end.
3. Coloured release button at the other end (the KIT-001 tab).
4. Two small light-pipe windows, one lit green, one amber or dark.
5. The hinge pin and the cam tooth of the lever that bites the cage edge.
6. Thin steel side rails with two countersunk screws each.
7. The drive body visible through the vents: cast top cover, label area as a plain pale rectangle.
8. A 1.5 to 2.5 gap around each bezel, with the cage edges showing in it.
9. Spring fingers for shielding along the bezel's top and side edges.
10. A bay number beside each carrier on the chassis, as plain digits.
11. A generic capacity label area on the lever, blank or with plain digits only.
12. At the back of a pulled carrier: the drive's connector edge and the open rail ends.

### 2.7 What a distance version can drop

Vents (a darker inset panel stands for them), hinge, cam, screws, shielding fingers, rails, the drive
behind. Keep: bezel outline at the true pitch, the lever as one raised bar, the coloured button, and
the two lights as emissive dots. Furthest out, the KIT-001 face box is enough.

### 2.8 Fit to KIT-001 and conflicts

- KIT-001 shows 8 faces, 103 x 26, at 105 x 30 pitch. The column pitch accepts a real drive: 101.6
  drive plus two 1.2 rails is 104.0.
- Conflict: the 26 high face is lower than the 26.10 maximum drive and lower than any real bezel.
  Proposed 27.5 high bezel on the same centre (row centres at z 24 and 54).
- The 168 deep cage takes a 147 drive with 19 of bezel and 8 of connector zone (C above).
- The retail-listed tray (112.4 wide) is wider than the 105 pitch: that product belongs to a cage with
  wider spacing. It is not a reason to change the pitch.

---

## 3. Overhead cable trays of a data hall (for a later wave)

### 3.1 Wire-basket (wire mesh) tray

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Nominal inside size of the tray read in full | 54 high x 300 wide | vendor-typical | S23 T |
| Outside size of the same tray | 60.52 high x 318.70 wide | vendor-typical | S23 T |
| Delivery length | 3000 (3032 over the welded end connector) | vendor-typical | S23 T |
| Wire diameter, lengthwise and crosswise | 4.82 | vendor-typical | S23 T |
| Lengthwise wire spacing in the bottom | 50 | vendor-typical | S23 T |
| Crosswise wire spacing | 100 | vendor-typical | S23 T |
| Shape | U section, spot-welded steel wires | vendor-typical | S23 T |
| Finish | electro-galvanised, blue-passivated (bright silver with a faint blue cast) | vendor-typical | S23 T |
| Weight | 2.03 kg per metre | vendor-typical | S23 T |
| Load test standard named on the sheet | IEC 61537 | standard (named, not read) | S23 T |
| Narrow tray | 54 x 100 inside; 58.9 x 115.6 outside; 3026 long | vendor-typical | S24 Q |
| Deep light tray | 105 x 100 inside, wires 3.9, spacing 50 | vendor-typical | S24 Q |
| Heavy tray | 105 high x 500 wide x 3000 long, wire 6 | vendor-typical | S24 Q |
| Side heights on the market | 54 to 55 and 105 (two makers); 30 and 150 also exist (from memory, not verified) | vendor-typical | S24 Q, S25 Q |
| Widths on the market | 50 to 600 | vendor-typical | S25 Q |
| Wire diameter range | 3.9 to 6 | vendor-typical | S23 T, S24 Q |
| Proposed for the data hall | 105 deep x 500 wide for data cables above the rack rows; 54 x 300 for the fibre run beside it; mesh 50 x 100; wire 5; 3 m sections | choice | C |

### 3.2 Ladder rack, telecom style (cable runway)

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Side stringer | rectangular steel tube 9.5 wide x 38.1 high (3/8 x 1-1/2 in), wall 1.65 (0.065 in) | vendor-typical (a university specification and two makers agree) | S26 W, S28 Q |
| Rung | rectangular steel tube 25.4 wide x 12.7 high (1 x 1/2 in), wall 1.65; one maker lists wall 1.5 | vendor-typical | S26 W, S27 Q |
| Rung spacing | 228.6 centres (9 in); 203 clear between rungs | vendor-typical | S26 W, S27 Q |
| First rung from the end | 108 (4-1/4 in) | vendor-typical | S26 W |
| Rungs per section | 13 | vendor-typical | S26 W |
| Section length | 2959 (9 ft 8-1/2 in) in one listing; 3035 (9 ft 11-1/2 in, also written 119-1/2 in) in two others | vendor-typical, sources disagree | S28 Q, S27 Q |
| Width example | 305 (12 in); one maker's series has 9 widths | vendor-typical | S27 Q, S28 Q |
| Finish | grey powder coat in the specification read; black is also sold | vendor-typical | S26 W, S27 Q |
| Clearance above rack and cabinet tops | 76 minimum (3 in) | vendor-typical | S26 W |
| Clearance above the runway, and between tiers | 305 (12 in) | vendor-typical | S26 W |
| Support spacing | 1524 maximum (5 ft), and within 610 of every splice, junction or change of level | vendor-typical | S26 W |
| Horizontal 90 degree bend | 381 inside radius (15 in), 5 rungs | vendor-typical | S26 W |
| Vertical 90 degree bends | 317.5 outside radius (12-1/2 in), 3 rungs | vendor-typical | S26 W |
| Cable drop radius | 76 minimum (3 in) | vendor-typical | S26 W |
| Bonding | green insulated copper jumper (6 AWG) across every splice, two-hole lugs | vendor-typical | S26 W |

Section length check (C): 13 rungs at 228.6 with 108 at each end give 12 x 228.6 + 2 x 108 = 2959.2,
which matches the shorter of the two published lengths.

### 3.3 Ladder cable tray for power (NEMA VE 1 classes)

The standard itself is sold and was not read. Figures below are makers' catalogue values quoted in
search summaries only.

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Side rail height | 76 to 178 (3 to 7 in); 102, 127, 152 common | vendor-typical | S29 Q |
| Rung spacing | 102, 152, 229 or 305 (4, 6, 9, 12 in) | vendor-typical | S29 Q |
| Width | 152 to 914 (6 to 36 in), up to 1067 (42 in) | vendor-typical | S29 Q |
| Inside width | 38 less than the overall width | vendor-typical | S29 Q |
| Section length | 3658 and 7315 (12 and 24 ft) | vendor-typical | S29 Q |
| Load classes | letter A, B, C = 50, 75, 100 lb per ft; the number is the span in ft (12A, 12B, 12C, 20C) | standard (as quoted by makers) | S29 Q |
| Example product | aluminium, 102 high, 610 wide, 3658 long, rungs at 229, class 12C | vendor-typical | S29 Q |

### 3.4 Must show (close-up)

1. Wire mesh: round wires welded in a 50 x 100 grid, bent up into a U.
2. A top wire welded along each side edge, with the cross wires ending flush under it (no sharp tails).
3. Section joints every 3 m with small bolted splice plates or a welded spring connector.
4. Bright zinc finish with small weld marks at each crossing.
5. Threaded rods from the slab and a trapeze bar or a centre hanger under the tray.
6. Ladder rack: two flat side stringers and flat rungs, welded, with a satin powder coat.
7. Butt splices with two bolts each side; a green bonding jumper across each splice.
8. Triangular wall brackets or rack-top stand-off kits holding the ladder 76 or more above the racks.
9. Radius drop-outs ("waterfalls") where cables leave the tray down into a rack.
10. Cable bundles laid in loose parallel rows, tied every 300 or so with hook-and-loop straps.
11. Colour-coded bundles: for example blue and yellow data cables apart from black power cables.
12. Corner pieces: swept horizontal bends and T junctions, never square butt corners.
13. End caps or rubber protectors on cut stringer ends.
14. Plain route labels on the tray side as blank coloured tags. No maker's name.

### 3.5 What a distance version can drop

Individual wires (a flat alpha-tested mesh texture on a U-shaped shell), weld marks, bolts, bonding
jumpers, straps, rods beyond one per support. Keep: the true width, depth and height above the racks,
support spacing, and cable fill as one extruded bundle shape.

### 3.6 Fit to KIT-001

Nothing in KIT-001 is overhead. For the later wave: the 19 in rack is 2000 high and 600 wide, the Open
Rack 2286 high. With 76 clearance the underside of a ladder starts at 2076 above the 19 in rack floor
line, or 2362 above the Open Rack. A 500 or 610 wide tray centred on a 600 wide rack row fits without
overhang problems. No conflict.

---

## 4. Passively cooled full-height, full-length, double-width accelerator card

### 4.1 Outline limits (public summaries of the card specification)

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Standard (full) height, bottom of the edge fingers to the top edge | 111.15 | standard (as summarised) | S30 W, S32 F, S33 F |
| Same, in one maker's data sheet | 111.28 maximum (4.381 in) | vendor-typical, disagrees by 0.13 | S35 W |
| Low-profile height | 68.90 | standard (as summarised) | S30 W |
| Full length | 312.00 | standard (as summarised) | S30 W, S31 Q |
| Three-quarter length | 254.00 | standard (as summarised) | S30 W |
| Half length | 167.65 | standard (as summarised) | S30 W, S31 Q |
| Width of a single-slot card | 18.71 | standard (as summarised) | S30 W |
| Width of a dual-slot card | 39.04 (1.54 in) | standard (as summarised) | S30 W, S35 W |
| Width of a triple-slot card | 59.36 | standard (as summarised) | S30 W |
| Slot pitch | 20.32 | standard (as summarised) | S31 Q, K |
| Full-height bracket, overall height | 120 (4.725 in) | standard (as summarised) | S36 W |
| Single bracket width | 18.42 (0.725 in) | vendor-typical | S37 Q |
| Bracket sheet thickness | 0.81 (one bracket maker); 0.90 from the drawing of S32 (268.60 - 267.70) | vendor-typical, range 0.81..0.90 | S37 Q, C from S32 |
| Low-profile bracket height | 79.2 | standard (as summarised) | S36 W |
| Key notch | a "fixed 57.15" from the notch is quoted in the encyclopedia article; I could not confirm which two features it joins | not verified | S30 W |

Not found in any public page read: the exact component-side height limit, the solder-side limit, the
bracket's tab depth and screw-notch geometry, and the bracket's hole pattern to the board. KIT-001 uses
11.43 for the tab depth; that figure was not re-checked here.

### 4.2 Two makers' drawings of real passive cards of this class

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Product length without the bracket | 267.70 (300 W card); 266.70 (250 W card, "10.5 inch") | vendor-typical, range 266.70..267.70 | S32 F, S33 F |
| Product length with the bracket | 268.60 | vendor-typical | S32 F |
| Height | 111.15 on both drawings | vendor-typical | S32 F, S33 F |
| Top of the bracket's bent tab above the bottom of the edge fingers | 104.86 | vendor-typical | S32 F (checked on an enlarged crop) |
| So the tab lies below the card's top edge by | 6.29 (111.15 - 104.86) | computed | C |
| So the bracket's lower tip lies below the bottom of the fingers by | about 15.2 (120.02 - 104.86, taking 120 for the bracket) | computed | C |
| Bracket outer face to the key notch of the edge connector | 59.05 | vendor-typical | S32 F |
| Key notch to the step behind the retention hook | 81.88 reference | vendor-typical | S32 F |
| Raised trapezoid tab in the lower edge behind the hook | 19.50 reference long at its base, flanks at 120 degrees | vendor-typical | S32 F |
| Lower body edge behind the connector, above the bottom of the fingers | 13.25; a second edge 3.55 (reference) higher, so 16.80 | vendor-typical; which edge is board and which is shroud is not labelled | S32 F |
| Clearance to keep above the top edge for a bridge connector | 2.5 or more | vendor-typical | S32 T |
| Clearance to keep behind the board's rear surface | 2.67 or more | vendor-typical | S32 T |
| Card plus straight extender | 312 | vendor-typical | S32 T, S33 T |
| Card plus long offset extender | 339 | vendor-typical | S32 T, S33 T |
| Mass of the board | 990 g (300 W card), 1177 g (250 W card), bracket and extender excluded | vendor-typical | S32 T, S33 T |
| Mass of the bracket with screws | 20 g; 21 g | vendor-typical | S32 T, S33 T |
| Mass of the extenders | straight 32 g or 42 g; long offset 48 g or 52 g | vendor-typical | S32 T, S33 T |
| Board power | 250 W and 300 W | vendor-typical | S33 T, S32 T |
| Cooling | passive; the heat sink takes air in either direction along the card | vendor-typical | S32 T, S33 T |
| Air needed, fully ducted through the heat sink | 12 to 37 cubic feet per minute for inlet air of 30 to 50 C | vendor-typical | S33 T |
| A third card of the class | 4.376 in x 10.5 in (111.15 x 266.7), dual slot, passive, 250 W | vendor-typical | S34 Q |
| Another maker's passive dual-slot card | 236 long (three-quarter length), 39.04 thick | vendor-typical | S35 W |

### 4.3 Power connector

| Dimension | mm | Kind | Source |
|---|---|---|---|
| Type on both cards read | one 8-position (2 x 4) processor-power connector | vendor-typical | S32 T, S33 T |
| Position | on the far ("east") edge, the end away from the bracket; the plug goes in along the card's length | vendor-typical | S32 T, S33 T+F |
| Position in the end view | in the upper corner, hard against the component side of the board, its 4-position side upright; centre roughly 25 to 30 below the top edge | vendor-typical, scaled off a figure, +/-3 | S33 F |
| Contact pitch of that connector family | 4.20, two rows | vendor-typical | S38 Q |
| Header body, proposed | 9.6 (across the card thickness) x 18.0 (upright) x 12.8 (deep), natural nylon, latch ramp on the outer wide face | choice; sizes from memory of the connector family's drawings, not verified in this session | C |
| Cable plug moulding shown in an adapter drawing | 21.1 x 12.6 face, 20.1 + 9.9 long | vendor-typical | S32 F |
| Alternative on newer passive server cards | one 16-position connector: 12 power contacts at 3.00 pitch in two rows plus 4 small signal contacts | vendor-typical | S38 Q, S39 Q |
| Power delivered | 75 W (6-position), 150 W (8-position), up to 600 W (16-position) | standard (as summarised) | S30 W |
| Header body of the 16-position type | not found | not verified | - |

### 4.4 Heat sink, shroud, backplate, extender: usual features

Nothing here is fixed by a standard; all of it is read off the two makers' figures (S32 F, S33 F) or is
a proposal.

| Item | mm | Kind | Source |
|---|---|---|---|
| Fins | thin plates standing on the base, running the full length of the card, seen edge-on as a stack of lines at each open end | vendor-typical | S33 F |
| Fin pitch, proposed | 2.0, fins 0.3 thick, about 42 fins over 85 of height | choice; the end view shows on the order of 30 to 45 fins, not counted exactly | C from S33 F |
| Shroud | a cover over the component side, open at both ends, with chamfered long edges and a recessed centre panel held by 4 screws with bosses | vendor-typical | S33 F |
| Extender fixing | three holes in a vertical row in the far end plate, under the power connector | vendor-typical | S33 F |
| Straight extender | an L-shaped plate with a long guide tongue that reaches the chassis card guide at 312 | vendor-typical | S32 F+T |
| Long offset extender | a wider curved plate with two obround slots, reaching 339 | vendor-typical | S32 F+T |
| Backplate, proposed | 1.5 aluminium plate over the whole solder side, inside the 2.67 clearance | choice | C, S32 T |
| Bracket vents, proposed | a double-width bracket with a full field of hexagonal holes (3.2 across flats, 4.0 pitch), or the five 26 x 12 slots of KIT-001 | choice: a compute card with no display outputs uses the whole bracket as an air outlet | K, C |

### 4.5 Must show (close-up)

1. Double-width bracket in bright nickel-plated steel, perforated over most of its face.
2. The bracket's bent top tab with two screw notches, one per slot.
3. Two tapered tongues at the bracket's lower end.
4. A long plain shroud with chamfered edges and a recessed centre panel.
5. Both ends open: the fin stack visible end-on as dozens of thin parallel plates.
6. The copper or nickel base and flattened heat pipes glimpsed under the fins at the ends.
7. Four shroud screws in raised bosses.
8. A full backplate on the solder side, matt dark, with a few countersunk screws and a spring-screw cross behind the processor.
9. The board edge as a thin green or black line between shroud and backplate along the top.
10. Gold edge fingers in two groups with the key notch between them.
11. The retention hook ("hockey stick") at the end of the finger row.
12. The power header at the far end, upper corner, with its latch ramp.
13. Three extender holes in the far end plate, and optionally the straight extender fitted.
14. A capped bridge connector on the top edge near the bracket end.
15. A plain rectangular data label with a barcode block on the backplate. No maker's name, no logo, no certification marks.
16. A small status light near the bracket end of the top edge (proposed; not seen in the figures).

### 4.6 What a distance version can drop

Individual fins (a ribbed normal map or a flat dark inset at each open end), perforations in the
bracket (alpha-tested texture or a darker panel), screws, heat pipes, finger detail (one gold strip),
the hook, the label, the extender holes. Keep: the true envelope 267 x 111.15 x 39, the bracket with
its tab, the open ends reading as dark, the power connector as a pale block, the backplate as a
separate colour.

### 4.7 Fit to KIT-001 and conflicts

- Length: KIT-001 267 lies between the two makers' 266.70 and 267.70. No conflict.
- Height 111.15 and thickness 39 against 39.04: no conflict. Pitch 40.64 = 2 x 20.32: no conflict.
- Clear card length 386.8 (19 in chassis) and 358.8 (Open Rack chassis) takes the card with either
  extender (312 or 339).
- Conflict, bracket height on the card: the maker's drawing puts the top of the bent tab 104.86 above
  the bottom of the fingers. With KIT-001's 8.25 finger depth that is 96.6 above the seat datum (C).
  KIT-001 places the tab 114 above the seat, and the chassis lip at z 167 to match. KIT-001 is
  therefore about 17.4 higher than the drawing, and its bracket stands above the card's top edge
  (102.9 above the seat), where the drawing has the tab 6.29 below the top edge. The 8.25 finger depth
  is KIT-001's own figure and was not re-checked; the 6.29 does not depend on it.
- Consequence: a card modelled true to the drawing will not meet the KIT-001 chassis lip or sit
  centred in its rear openings (z 58..169.5). Either the new card keeps the KIT-001 bracket position
  (a choice that gives up accuracy), or a new chassis rear panel is part of KIT-002.
- Conflict, power connector: KIT-001 draws it 18 across the thickness and 16 high. The figure shows it
  upright, about 10 across and 18 high.
- Conflict, lower edge: the drawing has the lower body edge 13.25 above the bottom of the fingers, that
  is 5.0 above the seat datum if the fingers are 8.25 deep. Check the KIT-001 shroud's lower edge when
  modelling.
- Airflow: the chassis fan wall blows along the card length, which is what a passive card needs. No conflict.

---

## 5. Where sources disagree

1. Minimum bend radius of the 3/8 in EPDM data-centre hose: 31.75 (reseller page S10) against 76
   (maker's listing, S11, search summary only). A maker's guide specification (S6) gives "not more than
   8 x inside diameter", which is 76. Burst pressure: 1200 psi (S10) against 1600 psi (S11).
2. Full card height: 111.15 (S30, S32, S33) against 111.28 maximum (S35).
3. Passive card body length: 266.70 (S33) against 267.70 (S32). KIT-001 uses 267.
4. Full length: 312.00 (S30, S31); a web page quoted in a search summary gives 312.3; S36 rounds to 311.
5. Ladder rack section length: 2959 (S28 reseller, and my rung arithmetic from S26) against 3035 (S27, S28 maker).
6. Ladder rack rung wall: 1.65 (S26, S28) against 1.5 (S27).
7. Ports on a 42 U manifold: 36 (S5) against 42 (S7). Both from search summaries.
8. Manifold tube section: 38 square (S5, 19 in racks) against 50.8 square (S3, Open Rack). Different
   rack systems, so both stand.
9. CPU cold plate height: 22.2 (S12) against 25.2 (S13), same 118 x 78 outline.
10. Colour: the OCP texts (S1, S4) require or allow red and blue marks but do not assign them; makers'
    and distributors' pages (S6, S9) assign blue to supply and red to return.
11. KIT-001 against the makers' drawing on the bracket tab height (section 4.7). This is a disagreement
    between the live kit and a source, not between two sources.

## 6. Not verified

- The PCI-SIG card specification was not read. Component-side and solder-side height limits, bracket
  tab depth (KIT-001's 11.43), screw notches, bracket-to-board holes and the 8.25 finger depth are not
  confirmed by any public page read here.
- The meaning of the 13.25 and 3.55 edges on the card drawing (board or shroud).
- The fin count and pitch of the passive heat sink (estimated from a small figure).
- Header body sizes of the 8-position and 16-position power connectors.
- Everything marked Q: taken from search summaries, pages not opened. That covers S7, S11, S12, S13,
  S22, S24, S27, S28, S29, S31, S34, S37 (listing), S38, S39.
- Port pitch, port count and end-fitting sizes of 19 in rack manifolds. The drawing pages of S5 use a
  font whose digits were lost in text extraction; only its words were recovered. The jumper lengths
  305, 457 and 610 of S5 stand in a table set in a letter-shifted font, which I decoded with one fixed
  shift; the 914 and the whip's 457 are in plain text.
- Sideways position of the Open Rack manifolds, which side is supply, and how the manifold clears the
  busbar and cross braces. The rack frame specification and the blind-mate manifold specification text
  were not read; only the 2D reference drawing was.
- Overall envelope of the large quick connector.
- Hose colour, and hose sizes other than 3/8 in (outside diameters and bend radii).
- Cold plate socket hole patterns and any GPU cold plate dimensions.
- Outline of any maker's 3.5 in carrier: lever, latch, light-pipe and vent dimensions in section 2.2 are
  proposals.
- Wire mesh side heights of 30 and 150 (from memory).
- NEMA VE 1 and IEC 61537 themselves (sold standards, not read).
- SFF-8201 revision 3.4 (revision 3.3 was read).
- Dimension letters E, F, M, N, P, Q, AA, T, V, KK, MM, NN, PP, K, X, Y of the UQD tables: the values
  are from the specification's tables, but I did not record what each of these letters measures.

## 7. What was done

- Web searches and page fetches only; PDFs were read with `pdftotext` and with two small scripts of my
  own that extract raster figures and render vector pages. No software was installed.
- KIT-001 values were read from `cms/cast/kit.js`, `tools/td_kit.py` and the KIT-001 report, read-only.
- No file outside this one was written in any repository folder. No Blender process was started. No
  git command that changes anything was run.
- At the end of the work `git status` in the KIT-002 worktree showed a second untracked folder,
  `tools/td_kit2/`. It is not mine and was not opened or changed.
