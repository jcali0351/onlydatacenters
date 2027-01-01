# GAME-ASSET-FIDELITY-003 / KIT-002 inventory: network parts, real dimensions and recognisable features

Label: standards-network. Written 2027-01-01. Research only: nothing was modelled, no Blender process was started, no
file other than this one was written in the review folder.

All figures are millimetres unless a unit is given.

## 0. How to read this record

### 0.1 Kind of each figure

| Mark | Meaning |
|---|---|
| **S** | standard: printed in a standards body or multi-source agreement document that I opened and read (text or drawing) |
| **S\*** | standard figure, but read only through a body's slide deck, a maker manual or a secondary summary, because the controlling document could not be opened |
| **S-d** | derived by arithmetic from S figures (the sum is shown) |
| **V** | vendor-typical: from maker data sheets or maker drawings; a range is given where I have more than one maker |
| **V-img** | measured by me on a maker drawing image by pixel ratio against a dimension printed on the same image; good to about 0.5 mm |
| **C** | choice: not fixed by any source I could read; a value is proposed and the reason given |
| **NV** | not verified: remembered or seen only in a search-result summary; do not treat as measured |
| **(g)** | in the "must show" lists only: general knowledge of such hardware, not seen in a source I opened for this record |

### 0.2 How the sources were read

- Only the page-fetch and web-search tools were used. No software or asset was installed or downloaded by command. Where
  the page-fetch tool returned a PDF or a picture it kept a copy in the session's own tool-results folder; I read the text
  of those copies with the already-installed `pdftotext` and looked at the drawings with small standard-library Python
  scripts of my own (image extraction, line-work rendering, cropping and enlarging). The fax-coded drawings in S3 could
  not be decoded; for that document I used the table text and the one bezel drawing that was readable.
- The two cage maker drawings (V5, V6) were both text-extracted and rendered; the rendering shows their dimension text,
  so those figures were read on the drawing itself.
- In three older SNIA documents (SFF-8432, SFF-8433, INF-8074i) the text extraction shifts the table letters against the
  values. I matched values to their descriptions and cross-checked them against the drawings or against arithmetic
  (listed in section 9). Where a value could not be matched with confidence it is left out.
- Documents that could NOT be opened: the OCP NIC 3.0 Design Specification (every revision is over the 10 MB limit of the
  page-fetch tool), the QSFP-DD MSA hardware specification (the MSA site did not answer on repeated attempts at two
  times of day; third-party copies answered 401, 429 or were over the size limit), the PCI-SIG documents (members only),
  IEC 61754-20 and IEC 60603-7 (paid). Every figure that depends on one of these is marked S\*, V, C or NV.

### 0.3 Sources (key, what it is, URL)

Standards bodies and multi-source agreements:

| Key | Document | URL |
|---|---|---|
| S1 | SNIA SFF-8432 Rev 5.2a, SFP+ module and cage | https://members.snia.org/document/dl/25892 |
| S2 | SNIA SFF-8433 Rev 0.7, SFP+ ganged cage footprints and bezel openings | https://members.snia.org/document/dl/25893 |
| S3 | SNIA INF-8074i Rev 1.0, SFP transceiver agreement (module, cage, bezel) | https://members.snia.org/document/dl/26184 |
| S4 | SNIA SFF-8661 Rev 2.5, QSFP+ 4X module | https://members.snia.org/document/dl/25959 |
| S5 | SNIA SFF-8663 Rev 1.7, QSFP+ 28 Gb/s cage (style A) | https://members.snia.org/document/dl/25961 |
| S6 | SNIA SFF-8436 Rev 4.9, QSFP+ 4X 10 Gb/s | https://members.snia.org/document/dl/25896 |
| S7 | SNIA SFF-TA-1027 Rev 2.0, QSFP2 (QSFP112) cage, connector and module | https://members.snia.org/document/dl/48621 |
| S8 | SNIA SFF-TA-1002 Rev 1.6a, multi-lane card-edge connector (1C, 2C, 4C, 4C+) | https://members.snia.org/document/dl/27231 |
| S9 | OSFP MSA, OSFP Module Specification Rev 5.2 (17 April 2025) | https://www.osfpmsa.org/assets/pdf/OSFP_Module_Specification_Rev5_2.pdf |
| S10 | Open Compute Project site, OCP NIC 3.0 overview slide deck | https://www.opencompute.org/wp-content/uploads/2026/07/787cdb013edd96fd2709e8e278b870f053b3eab6.pdf |
| S11 | Open Compute Project, OCP NIC 3.0 design-experience slide deck | https://146a55aca6f00848c565-a7635525d40ac1c70300198708936b4e.ssl.cf1.rackcdn.com/images/fb07e5ce1dd954e51f7c0b080f106cc80e6a817f.pdf |
| S12 | Open Compute Project wiki, NIC page (lists specification revisions 1.5.0 and 1.6.0 and the 2D/3D drawing packages) | https://www.opencompute.org/wiki/Server/NIC |
| (not opened) | OCP NIC 3.0 Design Specification 1.6.0 | https://www.opencompute.org/documents/ocp-nic-3-0-r1v60-20250410a-tn-no-cb-pdf/ |
| (not opened) | QSFP-DD MSA hardware specification Rev 7.0 | http://www.qsfp-dd.com/wp-content/uploads/2023/09/QSFP-DD-Hardware-Rev7.0.pdf |

Makers and secondary sources (maker names appear here only to identify the source; none belongs on a model):

| Key | Document | URL |
|---|---|---|
| V1 | Adapter maker manual, OCP 3.0 cards (text, board drawings, bracket drawings) | https://networking-docs.nvidia.com/connectx7ocp3hw/specifications |
| V2 | Adapter maker manual, earlier OCP 3.0 cards (text, board and bracket drawings) | https://networking-docs.nvidia.com/connectx6dxocp3hw/Specifications |
| V3 | Adapter maker manual, tall OCP 3.0 card with one OSFP port | https://networking-docs.nvidia.com/connectx8ocphw/specifications |
| V4 | Trade press guide to OCP NIC 3.0 form factors | https://www.servethehome.com/ocp-nic-3-0-form-factors-quick-guide-intel-broadcom-nvidia-meta-inspur-dell-emc-hpe-lenovo-gigabyte-supermicro/ |
| V5 | Cage maker customer drawing, 1x4 through-bezel QSFP112 cage | https://sigma.octopart.com/170010667/technical_drawing/TE-Connectivity-2386164-1.pdf |
| V6 | Cage maker customer drawing, two-port QSFP112 cage | https://sigma.octopart.com/170010669/technical_drawing/TE-Connectivity-2386331-1.pdf |
| V7 | Connector maker white paper on next-generation I/O ports | https://www.te.com/content/dam/te-com/documents/datacomm/global/te-connectivity-system-challenges-of-next-gen-io.pdf |
| V8 | Module vendor data sheet, 400G QSFP-DD modules and cables | https://www.cisco.com/c/en/us/products/collateral/interfaces-modules/transceiver-modules/datasheet-c78-743172.html |
| V9 | Module vendor data sheet, QSFP-DD800 modules | https://www.cisco.com/c/en/us/products/collateral/interfaces-modules/transceiver-modules/qsfp-dd800-transceiver-modules-ds.html |
| V10 | Optics guide, form factor table (coherent optics) | https://networkingdocs.hpe.com/documentation/us/en/hardware/coherent-optics-cables-guide/optics-coherent/topics/topic-map/form-factors.html |
| V11 | Optics guide, 800G form factors | https://networkingdocs.hpe.com/documentation/us/en/hardware/800g-optics-cables-guide/optics/topics/concept/800g-form-factors.html |
| V12 | Wikipedia, Small Form-factor Pluggable | https://en.wikipedia.org/wiki/Small_Form-factor_Pluggable |
| V13 | Cable maker specification, 100G QSFP28 passive copper | https://networking-docs.nvidia.com/mcp1600e0xxxeyyspec/specifications |
| V14 | Cable maker specification and product brief, 400G QSFP-DD passive copper | https://networking-docs.nvidia.com/mcp1660w0xxeyy10/specifications and https://network.nvidia.com/pdf/prod_cables/PB_MCP1660-W0xxEyy_400GbE_QSFP-DD_DAC.pdf |
| V15 | Cable maker specification, 25G SFP28 passive copper | https://networking-docs.nvidia.com/mcp2m00a0xxeyyz/specifications |
| V16 | Second cable maker data sheet with mechanical drawing, 400G QSFP-DD passive copper | https://www.volex.com/media/qcwespzc/volex-400g-qsfp-dd-passive-dac-cable-data-sheet.pdf |
| V17 | Switch A product page, 1U 32 x QSFP-DD | https://www.supermicro.com/en/products/accessories/Networking/SSE-T7132SR.php |
| V18 | Switch B data sheet, 1U 32 x QSFP-DD | https://img-en.fs.com//file/datasheet/n9500-32d-data-center-switch-datasheet.pdf |
| V19 | Switch C data sheet, 1U 32 x QSFP-DD | https://www.cisco.com/c/en/us/products/collateral/switches/nexus-3000-series-switches/datasheet-c78-741557.html |
| V20 | Switch D product page, 1U 32 x QSFP-DD + 2 x SFP+ | https://www.planet.com.tw/en/product/dcs-7342-32d2x |
| V21 | Switch E product page (no dimensions; fans, supplies, airflow) | https://www.edge-core.com/product/dcs510/ |
| V22 | Switch F system overview (fans, supplies, airflow) | https://networkingdocs.hpe.com/documentation/us/en/hardware/qfx5220/topics/topic-map/qfx5220-system-overview.html |
| V23 | Wikipedia, PCI Express (card size and connector tables, citing the card electromechanical specification) | https://en.wikipedia.org/wiki/PCI_Express |
| V24 | Server maker wiki, size of add-in cards (cites the PCI-SIG low-profile change notice) | https://www.thomas-krenn.com/en/wiki/Size_specification_/_form_factor_of_additional_cards |
| V25 | Adapter data sheet, half-height half-length network card dimensions | https://docs.amd.com/r/en-US/ds1002-x3522/Dimensions |
| V26 | PCB design article, PCIe edge cards | https://resources.altium.com/p/pcb-design-and-pinout-pcie-edge-cards |
| V27 | Wikipedia, Modular connector (8P8C typical dimensions) | https://en.wikipedia.org/wiki/Modular_connector |
| V28 | Wikipedia, Optical fiber connector (LC) | https://en.wikipedia.org/wiki/Optical_fiber_connector |
| V29 | Connector maker reference drawing, LC duplex connector with clip | https://l-com.com/Images/Downloadables/2D/FOC-LCMMS09_2D.pdf |
| V30 | Connector maker handout, LC duplex and uniboot connectors | https://www.usconec.com/media/3refit3m/eliment-single-fiber_connectors-handout-pdf.pdf |
| V31 | Cable maker data sheet, Cat 6A 28 AWG patch cord | https://catalog.belden.com/techdata/EN/CAD9ZxyyzzzM_techdata.pdf |
| V32 | Stacked SFP cage product page (light pipes) | https://datasheet.octopart.com/2007492-5-TE-Connectivity-datasheet-177743955.pdf |

### 0.4 Axes and the live kit

KIT-001 (cms/cast/kit.js in this repository, built by tools/td_kit.py in the KIT-001 worktree) works in metres, +Y up,
front towards +Z, and keeps its numbers in millimetres. In the fit notes below I use the builder's own chassis frame:
**x** across (0 at the centre), **z** up from the bottom of the chassis' four units, **d** depth behind the plane where
the ears meet the rack rails. The KIT-001 numbers I rely on were read from those two files, not measured on a GLB.

---

## 1. OCP NIC 3.0 card (small form factor; tall and large for reference)

### 1a. Dimension record

Board outline and stack:

| Item | Value | Kind | Source |
|---|---|---|---|
| Small form factor (SFF) board, width x depth | 76.00 x 115.00, board tolerance +/- 0.13 | S\* | S10; V1 text and drawing; V2 |
| Large form factor (LFF) board | 139 x 115 | S\* | S10; V4 |
| Tall small form factor (TSFF) board | 76 x 115, taller component limit | S\* | V4; V1 |
| Board area | 8740 mm2 (SFF), 15985 mm2 (LFF) | S\* | S10 (equals 76 x 115 and 139 x 115) |
| Card-guide strip kept clear along each long edge | 2.75 each side | S\* | S10 |
| Usable component area | 70.5 x 109 (SFF), 133.5 x 109 (LFF): 5.5 off the width, 6 off the depth for the edge connector | S\* | S10 |
| Board thickness at the gold fingers | 1.57 +/- 0.13 (finger surface to finger surface) | S | S8 Fig 5-35 |
| Component height limit, primary (top) side | 11.5 (SFF, LFF); 14.2 (TSFF) | S\* | S10 figure labels; V4 |
| Component height limit, secondary (bottom) side | 2.0, and it has to hold an insulating sheet | S\* | S10 figure label; S11 (insulator on the back) |
| Whole card stack | 11.5 + 1.57 + 2.0 = 15.07 (SFF); 14.2 + 1.57 + 2.0 = 17.77 (TSFF) | S-d | matches the maker's "card height" 15.1 and 17.8 in V1 |
| Insulator thickness | 0.25 recommended, 0.127 alternative | NV | seen only in search quotes of third-party copies |
| Power class (context for the heat sink) | up to 80 W (SFF), 150 W (LFF) | S\* | S10 |
| Cooling tiers (context) | SFF: 15 W at 100 LFM and 23 W at 200 LFM with 35 C inlet; hot aisle 15 W at 200 LFM and 20 W at 300 LFM with 55 C | S\* | S10 |

Gold-finger edge (the card plugs into an SFF-TA-1002 connector):

| Item | Value | Kind | Source |
|---|---|---|---|
| Connector sizes and contact counts | 1C 56, 2C 84, 4C 140, 4C+ 168 contacts | S | S8 text |
| Which size on which card | SFF: one 4C+ (a 4C plus a 28-contact sideband block). LFF: a 4C+ and a second 4C. A shorter 2C+ variant exists | S\* | V4 |
| Contact pitch | 0.60 | S | S8 Fig 5-38, 5-39; S10 |
| Width of the 4C+ card tongue | 63.475 +/- 0.100 | S | S8 Fig 5-39 |
| Width of the 4C card tongue | 51.280 +/- 0.100 | S | S8 Fig 5-38 |
| Depth of the key slots that separate the tongue segments | 7.00 min from the card edge (three slots on a 4C+ edge, two on a 4C edge); the two end reliefs 6.00 min | S | S8 Fig 5-38, 5-39 |
| Key slot widths | 1.85 +/- 0.05 and 2.75 +/- 0.05 on a 4C edge; a 4C+ edge adds a third slot of 2.25 +/- 0.05 between the sideband block and the rest | S | S8 Fig 5-38, 5-39 |
| Place of the 1.85 key slot (the datum slot) on a 4C+ tongue | its centre line is 31.480 from the sideband end of the tongue and 31.995 from the other end, both reference figures (31.480 + 31.995 = 63.475) | S | S8 Fig 5-39, read on an enlarged picture |
| Lead-in chamfers on the segment corners | 45 deg +/- 5 deg, 0.75 +/- 0.13 | S | S8 Fig 5-38, 5-39 |
| Edge bevel, both faces | 30 deg +/- 5 deg, 0.62 +/- 0.13 | S | S8 Fig 5-35 |
| One gold pad | 0.38 +/- 0.05 wide; starts 0.88 +/- 0.13 (first-mate) or 1.28 +/- 0.13 (second-mate) from the card edge; ends 3.00 +0.23/-0.13 from the edge | S | S8 Fig 5-41 |
| Segments seen on a 4C+ card | four tongue segments divided by three slots | V-img | V1 board drawings |
| Place of the 63.475 tongue on the 76 mm edge | centred, 6.26 margin each side | C | the offset is in the OCP 2D drawing, which I could not open; centring is the neutral choice until it is read |

Faceplate (bracket) variants:

| Item | Value | Kind | Source |
|---|---|---|---|
| Pull tab variant (captive thumbscrew), overall width x height | 82.5 x 15.1 | V | V1 (two-port QSFP bracket), V2 (two-port SFP bracket): same figures on both |
| Internal lock variant, overall width x height | 71.80 x 15.0 | V | V1 (four-port SFP bracket) |
| Ejector latch variant | a lever at one end in place of the thumbscrew; the large form factor uses ejector latches | V (no dimension) | V4 |
| Bracket tolerance | +/- 0.25 | V | V1 |
| Two-port QSFP faceplate: each port opening | about 20.4 wide x 13.6 high | V-img | V1 bracket drawing |
| Two-port QSFP faceplate: distance between port centres | about 38.2 | V-img | V1 bracket drawing |
| Two-port QSFP faceplate: first opening starts | about 7.1 from the pull-tab end | V-img | V1 bracket drawing |
| Two-port QSFP faceplate: thumbscrew centre | about 79.8 from the pull-tab end | V-img | V1 bracket drawing |
| Four-port SFP faceplate: the single wide opening | about 59.7 x 11.0 (the standard cut-out for a 1x4 SFP cage is 58.2 x 10.40, see 3a) | V-img | V1 bracket drawing; S2 |
| Gap between the faceplate's inner face and the board's front edge | 3.5 (SFP cages) to 4.5 (OSFP cage) | S (for the cages) | S3 Fig 5 (3.5 +/- 0.3); S9 Fig 5-23 (4.50) |
| Faceplate sheet thickness | 1.0 | C | the cage standards allow a bezel of 0.8 to 2.6 (S6, S3); 1.0 is a common sheet gauge |
| Spring fingers | along the top, the bottom and both ends | S\* | S10; V1 drawings show 10 to 13 fingers a row |

Ports and cooling:

| Item | Value | Kind | Source |
|---|---|---|---|
| Port sets on the small form factor | 2 x QSFP, 4 x SFP or 4 x RJ45; makers also ship 1 x QSFP, 2 x SFP, 2 x RJ45 | S\* / V | S10; S11; V2 |
| Tall card | one OSFP port in a riding-heat-sink cage, internal-lock bracket | V | V3 |
| Two-port QSFP card: cages | two separate 1x1 cages, each with its own clipped finned heat sink | V-img | V1 board drawing |
| Four-port SFP card: cage | one ganged 1x4 cage with a perforated top | V-img | V1 board drawing |
| Main chip package | about 24 to 29 square | V-img | V1 board drawings |
| Heat sink fixing holes round the chip | four, in a rectangle of about 37 x 56 | V-img | V1 board drawing |
| Chip heat sink | footprint 45 x 45, fins 0.6 thick on 1.8 pitch, top surface 11.3 above the board | C | no source gives the sink itself; it has to stay under the 11.5 limit and inside the four holes |
| Link and activity lights | two small round holes per port with tiny legends | V-img | V1 bracket drawing |
| Light colours | green link, amber activity | C | the OCP rule is in the specification I could not open |

### 1b. Must show (small form factor card)

1. Board 76 x 115 with a dark solder mask, rounded front corners and a small notch in each long edge towards the rear.
2. Rear edge cut into four gold-finger tongue segments by three deep U-shaped slots; gold pads on both faces at 0.6 pitch.
3. A narrow first segment (the 28-contact sideband block) at one end of the tongue; the other three are wider.
4. Bevelled tongue edge and 45-degree lead-ins on every segment corner.
5. Bare strips 2.75 wide along both long edges where the card rides in the chassis guides.
6. Thin plated-steel faceplate 15.1 high that wraps the front, with a row of spring fingers along its top edge and another along its bottom edge.
7. Pull tab variant: one knurled captive thumbscrew with a cross recess in an ear at one end, which takes the faceplate to 82.5 wide; a dark block at the other end, which I read as the pull tab.
8. Ejector latch variant: a pivoting lever at the end in place of the thumbscrew.
9. Internal lock variant: no fastener on the outside, a small sprung latch at each end, faceplate only 71.8 wide.
10. Port openings: two QSFP openings about 38 apart, or one wide opening for a four-port SFP cage.
11. Blocks of small square vent holes: a 2 x 4 block between two QSFP ports and a 2 x 3 block beside the thumbscrew; three square holes a side on the internal-lock faceplate.
12. Two small round light holes per port with tiny generic legends (link, activity, port number).
13. Bright stamped-metal cages that overhang the board's front edge, each mouth ringed with spring fingers; round vent holes in the top of a ganged SFP cage.
14. Finned aluminium riding heat sinks clipped over the QSFP cages by spring clips.
15. Main chip near the middle with four fixing holes round it; on it a finned aluminium heat sink held by four sprung screws (g: the drawings show the chip and the holes, not the sink); nothing on the top side higher than 11.5 above the board (14.2 on the tall card).
16. A thin insulating sheet over the underside (translucent: g).
17. Two screws that fix the faceplate at the front corners of the board.
18. A generic label with a bar code and lines of small text on a heat sink or cage top; no maker's name, logo or approval mark (g).

### 1c. What a simpler distance version can drop

Key slots (one gold strip is enough), pad detail, spring-finger rows (a serrated strip or a normal map), vent holes and
light holes (texture and emissive dots), cage perforation, heat-sink clips, the insulator, small surface parts and the
label text. Keep the silhouette: board, cage blocks, one heat-sink block, faceplate with dark port openings, and the
thumbscrew knob or lever, because that tells the three variants apart.

### 1d. Fit to KIT-001, and conflicts

- The live EIA chassis (body 438 x 174 x 800, wall 1.2, rear panel inner face at d = 796.8, outer face at d = 798) has
  two placeholder rear I/O boxes at x -200 to -170 and x -160 to -140, z 12 to 28. One small form factor bay replaces
  both: faceplate opening x -208 to -132 (76 wide; the pull-tab faceplate needs 82.5, so x -208 to -125.5), z 12 to 27.1.
  That puts the card's board from z 14.0 to 15.57, just above the plane of the chassis main board top (z 14), and its
  tallest parts at z 27.1.
- Room: the GPU boards sit at z 40 to 42 above this zone, so 12.9 clear remains over the card. The left inner wall is
  at x -217.8, 9.8 from the bay. The supplies start at x 130. The GPU rear openings start at z 58. No clash found on paper.
- Depth: the card runs from about d 793 back to d 678. The KIT-001 main board ends at d 480, so the card's connector is
  about 198 behind it. A real chassis bridges this with a riser board or a cable. KIT-002 needs a small carrier board
  with a 4C+ connector at about d 672 to 690 and a visually plausible cable, or a longer main board. This is an
  assumption to settle with the kit owner.
- A second bay fits beside the first at x -126 to -50 (6 web). ORv3 chassis: its single placeholder is at x -262 to
  -252; a bay at x -262 to -186, z 12 to 27.1 clears the inner wall at x -265.5.
- Conflicts: (1) the live chassis has no anchor for a card bay; KIT-002 has to add one (for example snap_ocp1 on the
  rear panel plane) in its own chassis revision or as an add-on bay part, since the KIT-001 files are not ours to change.
  (2) The space under the GPU boards at the rear is also where cooling manifolds may be routed; the liquid-cooling
  inventory should be checked against x -208 to -125.5, z 12 to 27.1, d 678 to 798. (3) A QSFP module in the card sticks
  out up to 20 past the faceplate and an OSFP module about 30; see 5a for the cable room behind the rack.

---

## 2. PCI Express low-profile network card (reference)

### 2a. Dimension record

| Item | Value | Kind | Source |
|---|---|---|---|
| Low-profile card height | 68.90 max | S\* | V23, V25, V26 (all citing the PCI Express card electromechanical specification) |
| Low-profile card height in the older PCI low-profile change notice | 64.41 (2.536 in) | S\* | V24 |
| Half-length card | 167.65 max | S\* | V23, V25, V26 |
| Full-length and three-quarter-length cards | 312.00 and 254.00 | S\* | V23 |
| Full-height card (KIT-001 GPU) | 111.15 | S\* | V23; cms/cast/kit.js |
| Low-profile bracket height | 79.2 (3.118 in) | S\* | V24 |
| Full-height bracket height | 120 (4.725 in) | S\* | V24; cms/cast/kit.js |
| Bracket width | 18.42 | NV | remembered from the bracket drawing; no readable source found |
| Single-slot thickness envelope | 18.71 | S\* | V23 |
| Slot pitch | 20.32 | S\* | V23, V26; cms/cast/kit.js |
| Board thickness | 1.57 (62 mil) | V | V26 |
| Edge finger pitch | 1.0 | S\* | V26 |
| Slot connector length and contacts | x1 25 (36), x4 39 (64), x8 56 (98), x16 89 (164) | S\* | V23 |
| Short lengths named MD1 and MD2 | 119.91 and 167.64 | NV | search-result summary of a test-equipment maker's note; the page itself would not open |
| Example network card | 167.65 long, 68.90 high, 18.3 thick over its parts, without bracket | V | V25 |
| Height limits for parts on the two faces | 14.47 and 2.67 | NV | remembered; no readable source found |
| Ports on a low-profile bracket | two QSFP28 side by side at 22.75 pitch (42.75 over the two cut-outs), or up to four SFP28 in one ganged cage (58.2 cut-out) | C | the usable face of the 79.2 bracket is not given in a source I read; both sets are shorter than the bracket; see 3a and 3b for the cut-outs |

### 2b. Must show

Only items 1 and 4 rest on sources read for this record; the rest is general knowledge of such cards (g).

1. Board 167.65 x 68.90 with a dark solder mask.
2. Bottom-edge gold fingers in two groups divided by one key notch, with a small hooked tail at the far end of a x16 edge (g).
3. L-shaped plated-steel bracket with a bent tab at the top and one screw slot in the tab (g).
4. Two bracket lengths for the same board: 79.2 (low profile) and 120 (full height); makers ship both.
5. Port cages passing through the bracket: two QSFP28 or up to four SFP28 (g).
6. Two small light holes per port on the bracket (g).
7. Finned aluminium heat sink over the main chip, held by four push pins or sprung screws (g).
8. Riding heat sinks or a shared plate over QSFP cages on hotter cards (g).
9. Small vent slots or holes in the bracket round the ports (g).
10. Generic label with a bar code and text lines on the back of the board; no maker's name, logo or approval mark (g).

### 2c. What a simpler distance version can drop

Finger detail, the key notch, bracket vents, light holes, small surface parts, label text. Keep board, bracket with its
tab, cage blocks and one heat-sink block.

### 2d. Fit to KIT-001, and conflicts

- KIT-001 has full-height positions only: eight two-slot positions at 40.64 pitch, rear openings 36 wide from z 58 to
  169.5, bracket 120. A low-profile bracket (79.2) cannot bolt into those openings. The card fits only in its
  full-height-bracket form, taking one slot (20.32) of a two-slot position.
- Conflict: `seat()` in cms/cast/kit.js refuses anything whose kit_kind is not "gpu". A network card needs that kind,
  or the helper needs a new kind. This is a decision for the kit owner; I changed nothing.
- No low-profile slot row exists in the 4U chassis. Unless KIT-002 adds a 1U or 2U chassis, this card stays a reference.

---

## 3. Pluggable modules and their cages

### 3a. SFP28 (mechanically the same as SFP and SFP+)

Module:

| Item | Value | Kind | Source |
|---|---|---|---|
| Body width | 13.55 +/- 0.25 | S | S1 Table 4-3 |
| Body width in the older agreement | 13.4 +/- 0.1 at the rear, 13.7 +/- 0.1 at the nose | S | S3 Table 1 |
| Body height | 8.55 +/- 0.15 | S | S1 Table 4-3 |
| Body height in the older agreement | 8.5 +/- 0.1 rear, 8.6 +/- 0.1 front | S | S3 Table 1 |
| Overall length | 56.5 | S | S3 Table 1; V12 |
| Positive stop to the rear of the module | 47.50 +/- 0.20 | S | S1 Table 4-3 |
| Part outside the cage: length | 10.00 max recommended; other lengths allowed by application | S | S1 Table 4-3 |
| Part outside the cage: width | 14.00 max | S | S1 Table 4-3 |
| Part outside the cage: above the top / below the bottom | 2.10 max / 1.40 +/- 0.50 | S | S1 Table 4-3 |
| Colour of the exposed part | black or beige for multi-mode, blue for single-mode | S | S1 |

Cage and bezel:

| Item | Value | Kind | Source |
|---|---|---|---|
| Cage mouth | 14.00 +/- 0.10 wide x 8.95 +/- 0.15 high, corner radius 0.35 max | S | S1 Table 4-3 |
| Width over the spring fingers | 14.55 ref | S | S1 Table 4-3 |
| Cage depth behind the faceplate | 49 | C | the module's stop-to-rear length is 47.50 (S1) and the cage table of S3 shows 48.8, but that table's letters did not extract cleanly, so I do not mark it S |
| Bezel opening for one cage | 15.25 +/- 0.1 wide x 10.4 +/- 0.1 high | S | S3 Fig 5 |
| Smallest pitch between single cages | 16.25 +/- 0.1 | S | S3 Fig 5 and text |
| Bezel thickness | 1.7 +/- 0.9 (so 0.8 to 2.6) | S | S3 Fig 5 |
| Bottom of the opening relative to the board top | 0.4 +/- 0.1 below | S | S3 Fig 5 |
| Back of the bezel to the board's front edge | 3.5 +/- 0.3 | S | S3 Fig 5 |
| Ganged cage: port pitch | 14.25 | S | S2 Table 4-1 |
| Ganged cage: cut-out width | N x 14.25 + 1.2: 29.7 (1x2), 58.2 (1x4), 86.7 (1x6), each +/- 0.10 | S | S2 Table 4-1 |
| Ganged cage: cut-out height | 10.40 +/- 0.10 | S | S2 Table 4-1 |
| Ganged cage: bottom of the cut-out to the board top | 0.19 +/- 0.10 | S | S2 Table 4-1 |
| Pitch between neighbouring ganged cut-outs | at least 31.00 / 59.50 / 88.00 (spring type) or 34.25 / 62.75 / 91.25 (gasket type) for 1x2 / 1x4 / 1x6 | S | S2 Table 4-1 |
| Two rows, one on each face of the board | needs a board 3.0 thick | S | S3 text |
| Stacked 2xN cage: distance between the two rows | not found | NV | no readable source; maker stacked cages carry light pipes with triangular indicators (V32) |

### 3b. QSFP28 and QSFP112

Module:

| Item | Value | Kind | Source |
|---|---|---|---|
| Body width x height | 18.35 +/- 0.10 x 8.50 +/- 0.10 | S | S4 Fig 5-1; S7 Fig 5-10 |
| Length inside the cage | 52.4 ref; 48.2 min from the shoulder to the hard stop | S | S4; S7 |
| Part outside the cage: length | 20 max (Type 1); 35 max (Type 2, in S7) | S | S4; S7 |
| Part outside the cage: width | 19 max | S | S4 |
| Part outside the cage: height | 13.5 ref overall: 3.4 max above the body top (with the bail's travel) and 1.6 max below | S | S4; S7 |
| Nose heat-sink types | Type 2A 3.4 max above, 13.5 ref overall; Type 2B 5.1 max above, 15.2 ref overall | S | S7 Fig 5-11 |
| Overall length | 72.4 max (52.4 + 20) | S-d | S4; the same figure is given in V12 |
| Edge card | 16.40 ref wide (16.42 +/- 0.08 in S7), 1.00 thick, 38 pads of 0.60 on 0.80 pitch | S | S4; S7 |
| Flat cooling area on top | at least 32 x 13 | S | S4 |
| Colour of the exposed part | beige 850 nm, blue 1310 nm, white 1550 nm | S | S6 section 5.5 |
| Pull tab | drawn as a flat loop, no dimension given | S | S7 |

Cage and bezel:

| Item | Value | Kind | Source |
|---|---|---|---|
| 1x1 cage mouth | 18.65 +/- 0.1 wide x 8.8 +0.2/-0.1 high | S | S7 Fig 5-6 |
| 1x1 cage mouth on a maker drawing | 18.75 +/- 0.1 x 8.9 +/- 0.1 | V | V5, V6 |
| 1x1 cage outer width | 19.00 ref at the front, 19.25 ref over the body, spring fingers not counted | S | S7 Fig 5-6 |
| 1x1 cage height above the board | 9.7 ref | S | S7 Fig 5-6; V5, V6 |
| 1x1 cage depth | 48.00 +/- 0.20 front to hard stop plus 13.90 ref behind it, about 61.9 | S | S7 Fig 5-6; V5 and V6 print 61.9 |
| Opening in the cage top for a riding heat sink | 40.20 max x 14.00 max | S | S7; V6 shows the 14.00 width. Closed-top cages have a field of small vent holes instead (V5) |
| Spring finger stand-out | 1.60 max | S | S7 |
| 1x1 board connector | 8.00 max high, 12.50 max deep, 18.50 max wide; card slot 16.60 +/- 0.10 wide with its centre 3.50 +/- 0.10 above the board | S | S7 Fig 5-3 |
| Stacked 2x1 cage | 27.02 +/- 0.20 high (28 max), 73.7 max deep with its back cover, 19 / 19.25 ref wide, two mouths of 18.65 x 8.80 with a vented web between them | S | S7 Fig 5-8 |
| Stacked 2x1 connector | 25.50 max high, 25.00 max deep; slot centres 3.5 +/- 0.1 and 21.0 +/- 0.1 above the board | S | S7 Fig 5-4 |
| Distance between the two ports of a stacked cage | 21.0 - 3.5 = 17.5 | S-d | S7 Fig 5-4 |
| Bezel opening, one QSFP28 cage, spring-finger or gasket type | 20.0 +/- 0.1 wide x 10.15 +/- 0.10 high, corner radius 0.3 max | S | S5 Fig 5-4 |
| Bezel opening, cage that stops behind the bezel | 19.5 +/- 0.1 x 9.7 +/- 0.2 | S | S5 Fig 5-4 |
| Smallest pitch between single cages | 21.0 +/- 0.1 (spring finger), 23.0 +/- 0.1 (gasket; last digit read from a small picture), 22.5 +/- 0.1 (behind the bezel) | S | S5 Fig 5-4 |
| Pitch between 1x1 cut-outs in the newer document | 22.75 ref | S (informative appendix) | S7 Fig A-1 |
| Bezel opening for a stacked 2x1 cage | 20.0 +/- 0.1 x 27.83 +/- 0.1, web between cut-outs 1.5 min, pitch 22.75 ref | S (informative appendix) | S7 Fig A-3 |
| Bottom of the cut-out to the board top | 0.15 +/- 0.1 | S | S5 Fig 5-4; S7 Fig A-1 |
| Back of the bezel to the cage datum | 43.0 +/- 0.3 (43.3 +/- 0.3 on the maker drawings) | S / V | S5 Fig 5-4; V5, V6 |
| Bezel thickness | 0.8 to 2.6 | S | S6 section 5.6 |
| Ganged 1xN cage: port pitch | 19.0 | V | V5 (1x4), V6 (two-port) |
| Ganged 1x4 cage | 76.25 wide without springs (78.2 with); cut-out 77 +/- 0.1 x 10.15 +/- 0.1; next cut-out at least 79.75 away | V | V5 |
| Ganged two-port cage | 38.25 wide without springs (40.20 with); cut-out 39.00 +/- 0.10 x 10.15 +/- 0.10, corner radius 0.30 max; next cut-out at least 47.50 away, centre to centre | V | V6 |
| Ganged cage heights | 9.7 above the board for the cage body, 11.35 at the sprung mouth, 11.96 overall with pins | V | V5, V6 |
| Cage materials | stainless steel cage, nickel-plated copper-alloy spring fingers | V | V5, V6 |
| Two rows, one on each face of the board | each cut-out 0.15 from its board face, so row pitch = 10.45 + board thickness; board at least 2.20 (V5) or 3.00 (V6), giving 12.65 to 13.45 | V, S-d | V5, V6 |
| Force of a riding heat sink on the module | 25 N or more recommended | S | S7 |

### 3c. QSFP-DD

The controlling agreement could not be opened, so nothing here is marked S.

| Item | Value | Kind | Source |
|---|---|---|---|
| Body width x height | 18.35 +/- 0.1 x 8.50 +/- 0.1 (one data sheet rounds to 18.4 x 8.5) | V | V16 drawing; V8 |
| Length | 78.3 or 93.3 (printed as the module size with pull tab) | V | V8, V9 |
| Length of a copper cable's plug body | 86.56 +/- 0.15 | V | V16 drawing |
| Length in several general guides | 89.4 | NV | search summaries; V10 prints 18.35 x 8.5 x 89.4 on its QSFP28 row |
| Length with the pull handle | 118 max for Type 1 | NV | search quote of an older revision of the agreement |
| Types | Type 1 like QSFP28; Type 2 longer outside the faceplate; 2A and 2B add a nose heat sink, 2B the taller one. Use the QSFP112 figures of 3b (20 / 35 outside; 3.4 / 5.1 above) until the agreement is read | C | S7 for the stand-in figures; the type names are in search quotes only |
| Contacts | 76, in two rows on each face of the edge card | V | V16 drawing (pin numbers run to 76) |
| What fits the cage | QSFP+, QSFP28 and QSFP56 modules also fit a QSFP-DD cage; an OSFP does not | V | V7, V11 |
| Module weight | 100 g max; copper cable assemblies 250 to 800 g | V | V8, V9 |
| Ports across a 1U faceplate | up to 18 side by side, two rows high | V | V7 |
| Cage, bezel opening, pitch | use the QSFP112 figures of 3b: 1x1 cut-out 20.0 x 10.15; stacked cut-out 20.0 x 27.83 with ports 17.5 apart; ganged pitch 19.0; separate-cage pitch 22.75 | C | same body cross-section and the cage takes QSFP modules; the maker drawings V5 and V6 (titled QSFP112) carry a note that they mate with modules made to the QSFP-DD agreement. To be checked against the agreement |
| Pull tab colour | varies by product: tan, brown, yellow or orange for copper lengths; beige, grey, blue, green, red, purple for optics | V | V8, V9 |
| Latch forces on a copper plug | holds at least 125 N, goes in with at most 90 N | V | V16 |

### 3d. OSFP

| Item | Value | Kind | Source |
|---|---|---|---|
| Body width | 22.58 +/- 0.10 (22.93 max in the front envelope) | S | S9 Fig 3-2 |
| Body height inside the cage | 13.00 +0.10/-0.20 | S | S9 Fig 3-2 |
| Overall length | 100.40 max (Type 1); 116.40 max (Type 2 and Type 3) | S | S9 Fig 3-2, 3-3 |
| Section inside the cage | 69.8 min, so about 30.6 stays outside | S, S-d | S9 Fig 3-2 |
| Front below the body bottom | up to 1.60 | S | S9 Fig 3-2 |
| Type 3 front above the body top | 3.60 max; Type 3 is not for stacked cages | S | S9 Fig 3-3 |
| Corner radius | 0.50 min | S | S9 Fig 3-2 |
| Heat sink | built into the module top as fins, closed or open on top | S | S9 |
| Riding-heat-sink variant | 9.5 high without heat sink; its own cage, stop and bezel; not interchangeable | S | S9 section 8, Table 12-1; V11 |
| 1x1 cage inside | 22.88 +/- 0.10 x 13.30 +/- 0.10 | S | S9 Fig 5-4, 5-5 |
| 1x1 cage outside | 23.48 +/- 0.20 wide without spring fingers, 13.90 +/- 0.15 high at the front (14.65 above the board), 91.0 deep, floor 1.00 +/- 0.10 | S | S9 Fig 5-4, 5-5 |
| Bezel opening, one port | 24.28 +/- 0.10 x 14.70 +/- 0.10, corner radius 0.62 max | S | S9 Fig 5-23 |
| Bottom of the opening to the board | 0.35 +/- 0.10; board edge 4.50 behind the bezel | S | S9 Fig 5-23 |
| Side-by-side port pitch | 23.23 | S | S9 section 5.7 |
| Cut-out for 1x2 and 1x4 | 47.51 and 93.97 +/- 0.10 wide, 14.70 high | S | S9 |
| Stacked 2x1: distance between the two ports | 14.90 +/- 0.10, or 19.9 with a riding heat sink between | S | S9 |
| Stacked 2x1 bezel opening (14.9 type) | 24.28 +/- 0.10 x 29.60 +/- 0.10 | S | S9 |
| Pull tab | reference length 139.1 from the stop feature at the rear of the module to the tab tip, which puts the tip roughly 40 to 45 in front of the nose | S (informative), S-d | S9 Appendix B |
| Colour code | black copper; grey active optical cable; beige 850 nm; yellow 1310 nm to 500 m; green to 2 km; blue to 10 km; red to 40 km; white 1550 nm to 80 km | S | S9 Table 3-3 |

### 3e. Port pitch on a faceplate, in one table

| Type | Cut-out for one port | Separate cages, side by side | Ganged cage, side by side | Two rows |
|---|---|---|---|---|
| SFP28 | 15.25 x 10.4 (S3) | 16.25 min (S3) | 14.25; cut-out N x 14.25 + 1.2 wide, 10.40 high (S2) | stacked cage: not found (NV); one row on each board face needs a 3.0 board (S3) |
| QSFP28 / QSFP112 | 20.0 x 10.15 (S5, S7) | 21.0 min spring type, 22.5 or 23.0 other types (S5); 22.75 ref (S7) | 19.0 (V5, V6) | stacked 2x1: 17.5 between ports, cut-out 20.0 x 27.83 (S7); one row on each face: 10.45 + board thickness (V5, V6) |
| QSFP-DD | as QSFP, by choice (3c) | as QSFP, by choice | as QSFP, by choice | as QSFP, by choice |
| OSFP | 24.28 x 14.70 (S9) | not given | 23.23 (S9) | 14.90, or 19.9 with a heat sink between (S9) |

### 3f. Must show (modules and cages)

1. Module body: a die-cast zinc or aluminium box, matt silver-grey (material and colour: g), with the exact cross-section of its type (13.55 x 8.55, 18.35 x 8.50 or 22.58 x 13.00).
2. A slightly larger nose that stays outside the cage (about 10 for SFP, up to 20 for QSFP, about 30 for OSFP).
3. Gold-fingered edge card showing at the rear: one row of pads a face on SFP and QSFP, two rows a face on QSFP-DD.
4. A latch release: a wire bail on older SFP modules, a flat plastic pull tab on the others, lying along the cable side.
5. Pull tab or bail colour by type: beige, blue, white, yellow, green, red, grey or black (3b, 3d).
6. Optical modules: a two-hole LC receptacle or a wide flat multi-fibre receptacle in the nose, with a small dust plug when empty.
7. OSFP only: fins machined into the module's own top.
8. QSFP Type 2A and 2B: a small finned block on top of the nose.
9. A label on the top or bottom face: generic product lines, a bar code, a serial number; no maker's name, logo or approval mark.
10. Cage: thin bright stamped sheet (stainless or nickel-silver) with a pattern of small round vent holes and press-fit pins underneath.
11. A ring of copper-alloy spring fingers round the cage mouth, touching the faceplate cut-out.
12. A rectangular opening in the cage top with a finned heat sink held down by a spring clip (QSFP and OSFP cages on hot ports).
13. Ganged cages: one wide cut-out with thin dividers between ports. Stacked cages: a vented web between the upper and lower port.
14. Light pipes ending as small triangles between or beside the ports on stacked cages.
15. A sprung dust flap or a loose dust plug in an empty port.

Distance version can drop: edge card pads, vent holes, spring fingers, labels, the latch detail and the heat-sink fins.
Keep the body box, the coloured pull tab and the dark cage mouth.

### 3g. Fit to KIT-001

Modules do not meet the live kit directly; they seat in the cages of the card (part 1) and of the switch (part 4).
Proposed pivots (C): module origin on the plane of the faceplate's outer face, at the centre of the bottom of the body
cross-section, insertion along -Z; each cage gets a snap anchor at the same place. With the card bay of 1d, a QSFP
nose reaches d 818 and an OSFP nose about d 828 behind the chassis rear panel at d 798.

---

## 4. 1U top-of-rack Ethernet switch, 32 x QSFP-DD, for a 19-inch rack

### 4a. Dimension record

| Item | Value | Kind | Source |
|---|---|---|---|
| Height | 43.1 to 44.4 (43.1, 44, 44, 44.4) | V | V18, V17, V20, V19 |
| One rack unit | 44.45 | S\* | cms/cast/kit.js (citing EIA-310-D / IEC 60297-3-100) |
| Body width | 433 to 440 (433, 438.4, 439.1, 440) | V | V17, V18, V19, V20 |
| Depth | 536 to 645 (536, 600, 630, 645.1) | V | V18, V17, V20, V19 |
| Weight | 11.1 to 14.2 kg | V | V18, V17, V19, V20 |
| Front panel with ears | 482.6 wide; hole centres 465.12 apart; holes at 6.35, 22.225 and 38.1 up the unit | S\* | cms/cast/kit.js (same standard) |
| Main ports | 32 x QSFP-DD, numbered 1 to 32, each usable as one 400G port or split into four | V | V17, V18, V19, V20, V21 |
| Extra small ports | two SFP or SFP+ numbered 33 and 34 on two switches; one has a single SFP+ management port; one product page lists none | V | V19, V20; V18; V17 |
| Management ports | one RJ45 serial console, one RJ45 Ethernet management, one USB type A | V | V17, V18, V19, V20 |
| Fan modules | six hot-swap modules, five needed and one spare (5+1), on four switches; two pages say 6+1, that is seven | V | V18, V19, V21, V22; V17, V20 |
| Power supplies | two, hot-swap, load-sharing, 1300 to 1500 W each, AC 100 to 240 V; DC versions exist | V | V21, V19; V17, V18, V20 for the count |
| Airflow | sold as port-side intake or port-side exhaust; coloured handles on fans and supplies show the direction (blue for port-side exhaust on one maker) | V | V19, V17, V21, V22 |
| Power draw | 626 W typical, 1240 to 1300 W maximum | V | V19, V17, V18 |
| Lights | system status, locator beacon, supply and fan status, and link/activity per port: green for 400G, amber for a lower speed on one maker | V | V19, V20 |
| Rack fixing | a 19-inch rack-mount kit, with slide rails included or sold separately; one maker also lists 21-inch racks | V | V17, V18, V20 |
| Port grid | 2 rows x 16 columns of stacked cages; column pitch 22.75, ports 17.5 apart in a column; one cut-out 20.0 x 27.83 per column; first-to-last column centres 341.25 | C | figures from 3b and 3c; 16 x 22.75 = 364 leaves 69 to 76 of the face for the management cluster. A tighter, real alternative is 19.0 pitch (304 wide) |
| Limit on columns | 18 side by side in 1U | V | V7 |
| Management cluster | at one end of the face: two RJ45 jacks side by side on 16.0 pitch, one USB type A (opening about 13 x 6), two SFP cages at 16.25 pitch, a pin-hole reset, four status lights | C | port kinds from the data sheets; positions are not given in any text I could read |
| Rear | two supply bays of 73.5 x 40 at one side and six fan modules of 40 x 40 on 41 pitch beside them (147 + 246 = 393 of the 433 to 440 width) | C | re-uses the KIT-001 supply size (73.5 wide, 38 high on 40 pitch, 185 deep) so one supply model serves both; real switch supplies differ by maker |
| Body sheet | 1.2 steel, as the KIT-001 chassis | C | consistency with the kit |
| Depth to model | 600 | C | middle of the 536 to 645 range |

### 4b. Must show

I read data sheet text only, no drawing or photograph of a switch. Counts, port kinds, lights and handle colours come
from that text; shapes and positions marked (g) are general knowledge of such switches.

1. A 1U steel box, 433 to 440 wide, painted or plated dark grey or black (colour: g), with a removable top cover and cover screws (g).
2. Two L-shaped ears on the port side, flush with the front face, each with rack holes on the unit pattern and three or four small countersunk screws into the body side (g).
3. Thirty-two QSFP-DD ports across the face in two rows of sixteen (count from the data sheets; two rows: g and V7): sixteen tall cut-outs, each holding an upper and a lower port with a vented web between.
4. Ports often set in groups of four columns with a slightly wider gap between groups (g).
5. Small white port numbers 1 to 32 printed above and below the rows, with tiny triangles pointing to the upper and the lower port (numbers from the data sheets; print and triangles: g).
6. One or two small lights per port between the rows (light pipes), green or amber.
7. Two small SFP ports numbered 33 and 34 at one end.
8. Two RJ45 jacks (serial console and management), each with two tiny lights in its corners, and one USB type A socket.
9. A group of system lights (status, locator, fan, supply) and a pin-hole reset (reset: g).
10. A pull-out tag or a flat label area with a generic serial number and bar code; no maker's name, logo or approval mark (g).
11. A field of small round or hexagonal vent holes round and between the ports (g).
12. Rear: six fan modules side by side, each with a finger grille or honeycomb over a 40 mm fan (g), a coloured handle or thumb latch and a small status light.
13. Rear: two slide-in supplies, each with a mains inlet and a small fan grille (g), a release lever in the same colour as the fan handles, and a status light.
14. The handle colour is the same on every fan and supply of one switch: it marks the airflow direction.
15. A ground stud with two holes on the rear or the side (g).
16. Slide rails or rear support brackets that reach the far posts.
17. Cables in use: thick black copper cables with coloured pull tabs in most ports, looping to the servers below.

### 4c. What a simpler distance version can drop

Individual port cut-outs (two dark bands with a bright web), port numbers, vent holes, per-port lights (a sparse row of
emissive dots), cover screws, ear screws, the management cluster detail (one dark block), fan grilles (texture) and
supply inlets. Keep the 1U box, the ears, the two port bands, the coloured rear handles and the cable bundle.

### 4d. Fit to KIT-001, and conflicts

- Width: 433 to 440 passes the EIA rack's 450.85 opening; the 482.6 panel and the 465.12 hole centres match the rails.
  Height fits one unit. The unit anchors are snap_u01 to snap_u42 at z = 66.55 + (n - 1) x 44.45; U42 runs from 1889.0
  to 1933.45 inside the 2000 frame.
- Depth: the rack's front and rear rail faces are 736.6 apart. A 536 to 645 switch ends 91.5 to 200.6 short of the far
  rails, so it needs the rail kit or rear brackets as a modelled part.
- Direction: a top-of-rack switch is usually mounted with its ports towards the rear of the rack, where the servers'
  network ports are. The KIT-001 chassis rear panel is at d 798, which is 61.4 behind the rear rail plane. A switch with
  its ears on the rear rails has its port face 61.4 in front of those panels.
- Conflict 1: the rack has unit anchors on the front rail plane only, plus one snap_rear. Mounting on the rear rails
  needs rear unit anchors, or a rule that derives them from snap_uNN with a half turn and the 736.6 rail depth.
- Conflict 2: `refusal()` in cms/cast/kit.js accepts only kit_kind "chassis". A switch either carries that kind (with
  kit_units 1, kit_standard "EIA-310" and a mount anchor at the centre bottom of its unit on the ear plane, as the
  chassis does) or the helper learns a new kind.
- Conflict 3: the ORv3 rack has a 538 bay and no square-hole rails; `refusal()` rejects EIA gear there. A 19-inch
  switch in that rack needs an adapter shelf part. One maker lists 21-inch mounting, so this is real practice.
- Supplies: the proposed 73.5 x 40 bays match the KIT-001 supply (73.5 wide, 38 high, 185 deep), so the same supply
  model can be shared. If the look of a narrower switch supply is wanted, it is a new part.
- Proposed anchors (C): snap_mount; snap_port01 to snap_port32 at the cage mouths; snap_sfp33, snap_sfp34; snap_mgmt,
  snap_console, snap_usb; snap_psu1, snap_psu2; snap_fan1 to snap_fan6; snap_rail_l, snap_rail_r.

---

## 5. Cables

### 5a. Direct-attach copper cable

| Item | Value | Kind | Source |
|---|---|---|---|
| Plug body | the module envelope of its type: SFP28 13.55 x 8.55 x 56.5; QSFP28 18.35 x 8.50 x 72.4 max; QSFP-DD 18.35 x 8.50 x 86.56; OSFP 22.58 x 13.00 x 100.40 max | S / V | S1, S3, S4, S9; V16 for the QSFP-DD plug |
| Cable diameter, 25G SFP28 | 30 AWG 4.5 +/- 0.2; 26 AWG 5.8 +0.3/-1.0 | V | V15 |
| Cable diameter, 100G QSFP28 | 30 AWG 7.1 +/- 0.35; 26 AWG 9.4 +/- 0.4 | V | V13 |
| Cable diameter, 400G QSFP-DD | 30 AWG 7.1 +/- 0.35 to 9.0; 28 AWG 10.4; 26 AWG 9.4 +/- 0.4 to 11.6 | V | V14; V16 |
| Smallest bend | one bend away from the plug: 5 x diameter; repeated bends or close to the plug: 10 x diameter | V | V13, V14 |
| Smallest bend, worked values | SFP28 21 / 45 (30 AWG) and 29 / 58 (26 AWG); QSFP28 and QSFP-DD 35.5 / 71 (30 AWG) and 47 / 94 (26 AWG) | V | V15, V13, V14 |
| Lengths | 0.5 to 3 m; thin gauge to 1.5 or 2 m, thick gauge for 2 to 3 m | V | V14, V16 |
| Jacket | black low-smoke jacket, or a black braided mesh | V | V13; V16 |
| Conductors | twin-axial pairs: 16 pairs in a 400G cable | V | V16 |
| Label | one wrap label on the cable about 150 +/- 10 from the plug; a small label on each plug | V | V16 drawing |
| Pull tab | a flat plastic loop lying back along the cable; OSFP reference length 139.1 from the rear stop | V; S (informative) | V16 drawing; S9 Appendix B |
| Pull tab reach beyond the plug nose | 45 | C | derived from the OSFP reference; other types give no figure |
| Weight | 250 to 800 g per assembly | V | V8 |
| Latch forces | holds 125 N or more, goes in with 90 N or less | V | V16 |

Must show: (1) a module-shaped metal plug at each end with no optical receptacle; (2) a short black strain-relief
overmould where the cable leaves the plug (g); (3) a thick round black cable, clearly thicker than a network patch cord;
(4) a coloured flat pull tab; (5) a gold-fingered edge card at the plug's rear; (6) a wrap label near each end
with generic text and a bar code (white: g); (7) gentle curves only, never tighter than ten diameters at the plug;
(8) breakout versions: one large plug fanning into two or four thinner legs with small plugs; (9) a hook-and-loop tie
where cables bundle (g).
Distance version can drop: labels, edge card, overmould detail; keep the plug box, the tab colour and the thick cable.

Fit to KIT-001: the EIA rack is 1200 deep with its front rail face 100 back, so the chassis rear panel is 898 from the
rack front and 302 from the rear of the frame. A plug nose (20) plus a ten-diameter bend of a 7.1 cable (71) plus the
cable itself needs about 100, so the room is enough; a 26 AWG cable (94 to 116 bend) needs about 125 to 150. From a card in
U1 to a switch in U42 the run is about 1.8 m of height plus slack, so the lowest servers need 2.5 to 3 m cables in
the thick gauge, and the upper ones 1 to 1.5 m in the thin gauge. Cables are non-operational: spline tubes between
port anchors, with the bend limit as the modelling rule.

### 5b. LC duplex fibre patch cord

| Item | Value | Kind | Source |
|---|---|---|---|
| Ferrule diameter | 1.25 | S\* | V28 (citing IEC 61754-20); V30 |
| Distance between the two ferrules | 6.25 (a "mini" form at 5.25 exists) | V | V29, V30 |
| Duplex connector, overall length with a short boot | 39.0 | V (reference drawing) | V29 |
| Duplex connector, width over the clip | 13.3 | V (reference drawing) | V29 |
| Boot section behind the clip | 19.2 | V (reference drawing) | V29 |
| Plug height envelope | 7.85 max above the ferrule axis (latch included) and 3.65 max below: 11.5 in all | S | S9 Fig 14-30 |
| Cable | 1.6, 2.0 or 3.0 jacket; two-fibre zip cord or one round cable on a uniboot plug | V | V30 |
| Jacket and plug colours | single-mode: yellow jacket, blue plugs (green for angled polish); multi-mode OM3/OM4: aqua jacket, beige or aqua plugs; OM5: lime | C | common practice; only the green angled-polish rule is in a source I read (V28) |
| Smallest bend | 30 | C | ten times a 3.0 jacket; no source read gives a figure |
| Pitch of two duplex LC ports in one module | 11.35 for the "mini" pair shown in the OSFP document | S | S9 Fig 14-28 |

Must show: (1) two small square plastic plug bodies side by side, 6.25 apart; (2) a ferrule tip 1.25 across in each
(white ceramic: g); (3) a sprung latch arm on each plug, or one shared thumb latch on a uniboot plug; (4) a clip joining
the two plugs, marked A and B; (5) ribbed strain-relief boots; (6) a thin cord, far thinner than a copper cable, in
yellow or aqua (colours: g); (7) plug colour by fibre type (g); (8) dust caps on unused ends; (9) a small printed
legend along the jacket, generic text (g).
Distance version can drop: ferrules, latch arms, clip letters, boot ribs, jacket print; keep two small coloured blocks
and the thin coloured cord.

Fit to KIT-001: plugs into the LC receptacle of an optical module in a card or switch port; no direct contact with a
live kit part. The thin cords share the 302 mm space behind the chassis with the copper cables.

### 5c. RJ45 management cord

| Item | Value | Kind | Source |
|---|---|---|---|
| Plug (8 positions, 8 contacts) | 11.68 wide x 8.00 high x 22.48 long, typical | V | V27 |
| Contact pitch | 1.02 (0.040 in) | S\* | V27 (citing IEC 60603-7 and ANSI/TIA-1096-A) |
| Height of the part that enters the jack | 6.60 | S\* | V27 |
| Cable diameter, 28 AWG Cat 6A | 4.8 (one maker); 4.7 +/- 0.2 on another | V; NV for the second | V31; search summary |
| Cable diameter, 26 AWG Cat 6A | 5.0 to 5.8 | NV | search summaries of three makers' sheets |
| Smallest bend | four diameters on a slim cord (18.8), eight or more on thicker or shielded cords; one maker gives 26 | NV | search summaries |
| Plug and boot | clear polycarbonate plug, gold-plated contact blades, snagless boot over the latch | V | V31 |
| Jack opening in a faceplate | 12.0 wide x 8.5 high with a latch notch 6.5 wide x 1.7 deep, in a shielded jack face of 16.0 x 13.5 | C | sized to clear the 11.68 x 8.00 plug and its latch; no standard read |
| Cord colour | blue or grey for management, any solid colour | C | free choice; colour-coding by role is site practice |

Must show: (1) a clear plastic plug with eight gold blades showing through; (2) the coloured pair ends visible inside
the clear plug (g); (3) one sprung latch tab; (4) a soft boot hooding the tab; (5) a round cord about 5 to 6 thick;
(6) the jack: a square metal-shielded opening with a latch notch (g); (7) two tiny lights in the jack's corners, green
and amber (the management port's speed and link lights are in V20; their place in the corners: g); (8) a small
generic legend on the jacket (g).
Distance version can drop: blades, pair ends, latch tab, jacket print; keep the boot block and the cord.

Fit to KIT-001: runs from the switch's management jack (part 4) to a management switch or to the server's management
port. The live chassis has no management jack of its own; the card bay of 1d could carry one on a four-RJ45 card.

---

## 6. Disagreements between sources

1. **QSFP28 length.** 72.4 max (S4: 52.4 in the cage plus 20 outside; V12 gives 72.4) against 89.4 printed on the
   QSFP28 row of V10. The 89.4 figure is the one general guides give for QSFP-DD, so V10's row is probably misplaced.
2. **QSFP-DD length.** 78.3 or 93.3 (V8, V9, printed as the size with pull tab), 86.56 +/- 0.15 (V16, copper plug body),
   89.4 (general guides), 118 max with handle (search quote). The agreement itself was not read; none of these is settled.
3. **Pitch between single QSFP cages.** 21.0 min for a spring-finger cage (S5) against 22.75 ref (S7 appendix) and
   22.5 / 23.0 for other cage types (S5); 19.0 inside a ganged cage (V5, V6). All are valid for their own case.
4. **QSFP cage mouth.** 18.65 +/- 0.1 x 8.8 +0.2/-0.1 (S7) against 18.75 +/- 0.1 x 8.9 +/- 0.1 on the maker drawings (V5, V6).
5. **Bezel to cage datum.** 43.0 +/- 0.3 (S5) against 43.3 +/- 0.3 (V5, V6).
6. **Pitch between ganged QSFP cut-outs.** The 1x4 drawing asks for 79.75 min for a 77 cut-out (2.75 web); the two-port
   drawing asks for 47.50 min for a 39 cut-out (8.5 web). I could not find the reason; it may come from the rear pins.
7. **SFP body size.** 13.55 +/- 0.25 x 8.55 +/- 0.15 (S1) against 13.4 / 13.7 x 8.5 / 8.6 (S3, the older agreement).
8. **SFP cut-out to board.** 0.4 +/- 0.1 below the board top for a single cage (S3) against 0.19 +/- 0.10 for ganged cages (S2).
9. **OCP card height.** 11.5 and 14.2 (S10, V4) against 15.1 and 17.8 (V1). Not a real conflict: the first pair is the
   limit above the board, the second the whole stack (section 1a shows the sum).
10. **OCP faceplate width.** 82.5 (pull tab, V1 and V2), 71.8 (internal lock, V1), on a 76 board. Three true widths.
11. **Low-profile card height.** 68.90 (PCI Express, V23, V25, V26) against 64.41 (older PCI low-profile notice, V24).
    Length 167.65 against 167.64 in the same pair.
12. **Switch fan count.** 5+1 (V18, V19, V21, V22) against 6+1 (V17 page, V20). For switch A the product page says
    6+1 while a search summary of its own data sheet said 5+1.
13. **Copper cable diameter for the same gauge.** 400G 30 AWG: 7.1 (V14) against 9.0 (V16). 26 AWG: 9.4 against 11.6.
14. **Large form factor status.** One secondary guide says the large form factor is dropped in the current revision
    of the OCP specification; the decks and the trade guide still list it. Not resolved (specification not read).

## 7. Not verified

- The OCP NIC 3.0 Design Specification itself. Open items that depend on it: faceplate critical dimensions for each
  variant, every ejector-latch dimension, the place of the tongue on the 76 edge, the light rules and colours, the
  label rules, the port-count table, the insulator thickness (0.25 / 0.127), and the status of the large form factor.
- The QSFP-DD agreement: module lengths by type, cage, bezel opening, stacked and ganged pitch, pull handle, colour code.
- The distance between rows of a stacked SFP cage.
- PCI Express: bracket width 18.42, component height limits 14.47 / 2.67, the MD1 and MD2 lengths, every bracket hole.
- LC: jacket and plug colours by fibre type, bend radius; IEC 61754-20 was not read.
- RJ45: jack opening, bend radius, 26 AWG diameters; IEC 60603-7 was not read.
- The switch: the place of each port, light and module on the front and rear, the ear geometry, the supply and fan
  module sizes. Only data sheet text was read; no photograph or drawing was examined.
- The last digit of the 23.0 pitch in S5 (small picture).
- Values marked V-img (read by pixel ratio) are good to about 0.5 mm only.
- The KIT-001 numbers come from cms/cast/kit.js and the builder script as read; no GLB was opened or measured in this step.
- Nothing in this record has been tried in Blender or in the game.

## 8. Sources that could not be reached

OCP specification PDFs (over the fetch tool's 10 MB limit, three revisions); the QSFP-DD MSA site (no answer); third-party
copies of both (401, 402, 403, 429, or host not found); two distributor sites and two cage makers' drawing hosts (403,
expired certificate, or no answer); one test-equipment maker's note on low-profile cards (certificate error); one fibre
maker's patch cord sheet (404); two switch makers' data sheets (404 and a page that would not load).

## 9. Checks run on the figures

| Check | Result |
|---|---|
| 76 x 115 and 139 x 115 against the printed board areas | 8740 and 15985: agree (S10) |
| 76 - 2 x 2.75 and 115 - 6 against the printed usable area | 70.5 and 109: agree (S10) |
| 11.5 + 1.57 + 2.0 and 14.2 + 1.57 + 2.0 against the maker's card heights | 15.07 and 17.77 against 15.1 and 17.8: agree |
| SFP ganged cut-out widths against N x 14.25 + 1.2 | 29.7, 58.2, 86.7: agree (S2) |
| Width of the four-port SFP opening measured on the bracket image against the standard cut-out | 59.7 measured against 58.2: within the image error plus clearance |
| QSFP opening measured on the bracket image against the standard cut-out width | 20.4 measured against 20.0: agree |
| 52.4 + 20 against the QSFP overall length | 72.4: agree (S4, V12) |
| QSFP cage depth 48.00 + 13.90 against the maker drawings | 61.9: agree (S7, V5, V6) |
| Ganged QSFP cage width against N x 19 + 0.25, cut-out against N x 19 + 1 | 76.25 and 77 for four ports, 38.25 and 39 for two: agree (V5, V6) |
| OSFP 1x2 and 1x4 cut-outs against 24.28 + (N - 1) x 23.23 | 47.51 and 93.97: agree (S9) |
| Copper cable bend values against 5 x and 10 x the diameter | 35.5 / 71 for 7.1 and 47 / 94 for 9.4: agree (V13, V14) |
| U42 inside the rack | 66.55 + 41 x 44.45 = 1889.0, top 1933.45, under 2000 (cms/cast/kit.js) |
| Chassis rear against the rear rail plane | 798 - 736.6 = 61.4 (cms/cast/kit.js) |
