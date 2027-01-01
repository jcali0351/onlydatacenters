# KIT-002 inventory: memory module, processor heat sink, fan module

Wave GAME-ASSET-FIDELITY-003 / KIT-002. Research record for three parts to be modelled to measure:
a DDR5 registered memory module with its socket, an air-cooled server processor heat sink, and a
hot-swap 80 x 80 x 38 mm fan module. All lengths are millimetres.

This is a research record only. Nothing was modelled, and no file of KIT-001 was touched.

## How to read this record

Every figure carries a kind and a source tag.

| Kind | Meaning |
|---|---|
| standard | Fixed by a standards body or by the platform owner's mechanical definition. Where I could only read it in a maker's drawing that reproduces the standard, the row says so. |
| vendor-typical | Differs from maker to maker. The range found is given. |
| choice | Not fixed anywhere I could read. A value is proposed, with the reason. |

How each figure was obtained:

| Mark | Meaning |
|---|---|
| D | Read as a printed dimension on a drawing (page rendered at high resolution and read by eye, or taken from the PDF text layer). |
| T | Read in the text or a table of the document. |
| P | Scaled by me from a drawing or photo, using a printed dimension in the same view as the ruler. Good to about 1 mm, no better. |
| N | Search-result snippet only. The page itself was not opened. Treat as not verified. |
| C | Computed by me from other figures in this record. |
| K | Read in the KIT-001 builder, `tools/td_kit.py` on the game-asset-fidelity-001 branch. |

Limits that apply to the whole record:

- **No standards document was opened.** JEDEC MO-329 (module outline) and SO-023 (socket outline) are
  behind a login; the Intel and AMD thermal-mechanical guides for these sockets are not public. The
  "standard" rows for memory come from three makers' drawings that reproduce the outline and agree with
  each other. The "standard" rows for heat sink mounting come from the socket maker's customer drawings.
- **Keep-in volumes for the heat sinks were not obtained.** The socket drawings point to platform-owner
  files (numbers 609848 and 642858) that are not public.
- Three heat sink data sheets carry a confidentiality stamp on their drawing page although the maker
  publishes the PDFs on its shop. Only figures are used from them, and each is marked.
- Maker and product names appear here only to identify sources. **No maker's name, logo or certification
  mark goes on a model.** Markings are described generically in the "must show" lists.
- Several hosts did not answer or refused (listed at the end). Nothing was installed or downloaded as
  software; documents were read through the page-fetch tool.

## KIT-001 frame and the places these parts go

Read in `tools/td_kit.py` (K). The builder's frame is: X to the right, D going back from the **mount
plane** (the plane of the rack ears), Z up from the **bottom of the four rack units**. In the exported
glb this becomes metres, +Y up, front facing +Z.

| Item (EIA chassis, `kit-chassis-4u-eia.glb`) | Value (K) |
|---|---|
| Body | 438 wide, 174 tall, 800 long; wall 1.2 |
| Body front face | D = -2.0 (2 mm in front of the mount plane) |
| Floor top / cover underside | Z = 3.1 / Z = 174.7 (171.6 clear) |
| Inside half width | 217.8 |
| Drive cage ends | D = 168, top Z = 70 |
| Fan wall | 5 columns x 2 rows of 80 x 80 x 38 boxes. X ranges -212..-132, -126..-46, -40..40, 46..126, 132..212 (pitch 86, gaps 6). Rows Z 6..86 and 90..170 (gap 4). D 180..218. Each face has a disc of radius 35 and a hub disc of radius 12. |
| Main board | X -203.8..203.8, D 230..480, Z 12..14. Board top Z = 14. |
| Processor heat sinks | Centres X = -105 and +105 (ORv3 chassis: -130 and +130). Base X c-50..c+50, D 300..410, Z 14..22. Six fins 3 thick at 18.6 pitch, Z 22..74. Envelope 100 x 110 x 60 above the board. |
| Memory | Per processor, five each side at X = c +/- (58 + 7.5 i), i = 0..4. Each a slab 3 thick, D 288..421 (133 long), Z 14..45 (31 tall). EIA centres: +/-17, 24.5, 32, 39.5, 47 and +/-163, 170.5, 178, 185.5, 193. |
| GPU board | D 484.8..794.8, Z 40..42 |

**Two findings about KIT-001 that affect all three parts.**

1. The fans, heat sinks and memory slabs are boxes inside the single mesh `part_body` of the chassis.
   They are not separate nodes and have no `snap_*` anchor. A real part placed at the same spot will
   show the stand-in through it: the 3 mm slab between the chips of a 1.27 mm module, the 3 mm fins
   between 0.3 mm fins, the solid fan box through an open fan bore. The KIT-001 files must stay
   byte-identical, so KIT-002 needs a chassis body of its own without these stand-ins (a new file), or
   the parts can only be shown outside the chassis. This is a decision for the lead; I did not test it
   in the game.
2. The task text describes interior positions as measured from the front face and from the floor. The
   builder measures D from the mount plane (front face at D = -2) and Z from the bottom of the four
   units (floor top at Z = 3.1). Positions below use the builder's frame.

---

# Part 1. DDR5 registered memory module (RDIMM) and its socket

## 1.1 Sources

| Tag | Document | Address |
|---|---|---|
| M1 | Socket maker's customer drawing C-2355626 rev A3 (2025), DDR5 DIMM socket, 288 positions. Sheets 1, 2, 4 socket; sheet 5 mating module outline. Its brochure (M5) names JEDEC MO-329 and SO-023 as the basis. | https://www.te.com/commerce/DocumentDelivery/DDEController?Action=srchrtrv&DocNm=2355626&DocType=Customer+Drawing&DocLang=English |
| M2 | Module maker's data sheet, 32 GB 2R x8 RDIMM, section "Dimension" | https://advdownload.advantech.com/productfile/Downloadfile4/1-2BIYHUB/Advantech%20SQR-RD5N32G4K8SZZB.pdf |
| M3 | Module maker's data sheet, 32 GB 2R x8 RDIMM | https://www.kingston.com/datasheets/KSM64R52BD8-32MD.pdf |
| M4 | Module maker's data sheet, 128 GB 2R x4 RDIMM | https://www.kingston.com/datasheets/KSM64R52BD4-128MB.pdf |
| M5 | Socket maker's brochure | https://www.te.com/content/dam/te-com/documents/consumer-devices/global/ddr5-dimm-socket-en.pdf |
| M6 | Second socket maker's sales drawing, part 2044731134 | https://docs.rs-online.com/7782/A700000015419880.pdf |
| M7 | Memory chip maker's 16 Gb DDR5 addendum (package sizes) | https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/7969/16gb-ddr5-sdram-dierevd.pdf |
| M8 | Distributor summary of chip packages | https://www.macnica.co.jp/en/business/semiconductor/manufacturers/micron/products/143777/ |
| M9 | Third socket maker's product page (seating plane) | https://my.avnet.com/abacus/manufacturers/m/foxconn-interconnect-technology/products/ddr5-dimm-sockets/ |
| M10 | Chip maker's RDIMM core data sheet (snippet only, host timed out) | https://www.mouser.com/datasheet/2/671/ddr5_rdimm_core-3310292.pdf |

M1, M2 and M3 are three independent drawings. They agree on every module figure below unless a row
says otherwise.

## 1.2 Module: dimension record

Datum for the module: X along the length from the pin-1 end, Y up from the contact edge (the end
portions of the edge, see the step), thickness through the board.

| Feature | mm | Kind | Source, how |
|---|---|---|---|
| Length | 133.35 (+0.45 / -0.15 above the side notches; +/-0.15 at the contact edge) | standard | M1 M2 D |
| Height | 31.25 (+0.55 / -0.15) | standard | M1 M2 M3 D |
| Board thickness | 1.27 +/-0.10; flatness 0.40 | standard | M1 M2 D |
| Thickness over components | 5.57 MAX = 1.37 + 2 x 2.10 | standard | M2 D; sum C |
| Component height, each face | 2.10 MAX in the power-regulator zone; 1.00 MAX elsewhere | standard | M1 D |
| Power-regulator zone | top centre; starts 58.60 MIN from each end, so at most 16.15 wide | standard | M1 D; width C |
| Power-regulator zone height | about 12 down from the top edge | not dimensioned | M1 P |
| Small 2.10 MAX zone, lower pin-1 corner | about 5.4 x 3.6; purpose not stated | not verified | M1 P |
| Component keep-out | 4.00 MIN above the contact edge; 2.50 MIN in from each end above the notches, 2.80 at the bottom | standard | M1 D |
| Key notch | 1.50 +/-0.05 wide, 3.85 +/-0.10 deep, full-round top; mouth chamfers 0.20 +/-0.15 (2X) | standard | M1 M2 M3 D |
| Key notch position | centre 70.55 from the pin-1 end = 3.875 past the module centre, on the 69-contact side | standard | M1 M2 M3 D |
| Side notches, each short edge | two per edge, each 2.10 deep; lower from 8.00 to 11.00, upper from 14.60 to 17.60 above the contact edge; R0.65 at the 8 inner corners; 1.45 MIN flat | standard | M1 M2 D |
| Contacts | 144 per face, 288 in all; pitch 0.85; pad 0.60 +/-0.03 wide | standard | M1 M2 D |
| Contact rows | pin 1 centre 3.35 from the end; pins 1..75 span 62.90; gap 5.95 across the key (4.30 + 1.65); pins 76..144 span 57.80; 3.35 to the far end. Sum 133.35. | standard | M1 M2 D; sum C |
| Pad groups along the row | 32.30 (pins 1-39), 8.50 (40-50), 20.40 (51-75), 28.90 (76-110), 8.50 (111-121), 18.70 (122-144) | standard | M1 M2 D |
| Pad length | 2.10 in the end zones, 2.60 in the centre zone; pad starts 0.25 +/-0.15 from the edge | standard | M1 M2 D |
| Stepped contact edge | centre portion 0.50 lower than the end portions; ramps between pins 39-51 and 110-122 | standard | M2 D |
| Edge segments | 36.08, ramp 9.35, 24.38, notch, 30.22, ramp 9.35, 22.48 | standard | M2 D |
| Edge bevel | 0.20 +/-0.05 on both faces | standard | M1 D |
| Bottom corner radius | R0.80 (2X) | standard | M2 D |
| Tooling holes | diameter 1.50, centres 1.75 from each end (1.75 and 131.60), about 3.0 above the edge | standard for X; height not verified | M2 M3 D; height my reading |
| Memory chip package, x4 / x8 | 7.5 x 11 (78 balls) or 9 x 11 (82 balls); one source also lists 8 x 11 | vendor-typical 7.5..9 x 11 | M7 M8 T |
| Memory chip package, x16 | 7.5 x 14 (102 balls) | vendor-typical | M7 T |
| Memory chip package height | not found; must be 1.00 or less to sit in the 1.00 MAX zone | not verified | M1 limit only |
| Chip count | 10, 20 or 40. 32 GB 2R x8: 20 (10 per face in one row, 5 each side of centre). 128 GB 2R x4: 40 (20 per face in two rows). | vendor-typical | M3 M4 M2 T |
| Other parts on the board | registering clock driver at the centre of the front face; power-management chip with about four inductors at the top centre of the back face; a small hub chip (9-pad) and two temperature sensors | vendor-typical | M2 block diagram, M3 M4 pictures T/P |
| Contact finish, supply | gold fingers; 1.1 V supply; board material rated to the common flame class | vendor-typical | M3 T |

Ramp length note. M2 prints the ramp as 9.35, M3 marks it from 35.65 to 45.85 and from 101.10 to
111.30 (10.20 long), and M1 prints "(10.20)". These describe the same feature measured half a contact
pitch wider at each end. I do not count it as a disagreement.

Pin count note. A search snippet of M10 says modules for 6400 MT/s and faster have 287 pins and slower
ones 288. I did not open the document. It does not change the outline.

### Proposed values for what the sources leave open (all "choice")

| Feature | Proposed | Reason |
|---|---|---|
| Population | the 20-chip, one-row layout | Most common picture of a server module; fewer parts than the 40-chip layout. |
| Chip package as modelled | 7.5 wide x 11.0 tall x 0.9 high, standing upright | Smallest published footprint; 0.9 stays inside the 1.00 MAX zone. |
| Chip centres along the length, each face | 8.5, 19.5, 30.5, 41.5, 52.5 from each end (pitch 11.0) | Fills the length between the 2.50 end keep-out and the 58.60 centre zone evenly. Not from a drawing. |
| Chip centre height | 14.0 above the contact edge (chip from 8.5 to 19.5) | Clears the 4.00 keep-out. Not from a drawing. |
| Clock driver, front centre | 8.0 wide x 13.5 tall x 1.0 high | Shape only from pictures (a tall rectangle). Size not sourced. |
| Power parts, back top centre | one chip 5 x 5 x 0.9, four inductors 4 x 4 x 2.0, inside a zone 16 wide x 12 tall | Counts from M3 pictures; heights capped by the 2.10 MAX zone. Sizes not sourced. |
| Small passives | two rows of 0.6 x 0.3 and 1.0 x 0.5 blocks above the contacts and between chips | Visible in every picture; exact positions do not matter. |
| Label | white, about 70 x 13, on the front face over the chips, with generic capacity and speed text and a square 2D code | Generic. No maker's mark. |

## 1.3 Socket: dimension record

Heights are above the top of the main board. Lengths are along the socket.

| Feature | mm | Kind | Source, how |
|---|---|---|---|
| Housing length | 141.00 | standard (socket outline) | M1 D |
| Length over closed latches | 142.00 MAX short latch, 145.50 MAX middle, 147.50 MAX long | vendor-typical | M1 D |
| Length over open latches | 152.00, 156.00, 158.00 MAX (sheet 2). Sheet 4 of the same drawing says 152, 156, **162** MAX. | vendor-typical; drawing disagrees with itself | M1 D |
| Width | 6.10 MAX; board footprint 142.00 MAX x 6.50 MAX | standard | M1 D |
| Latch keep-out | 10.00 MIN beyond each housing end; between 5.00 MIN and 21.30 MAX above the board | vendor-typical | M1 D |
| Module seating plane | 2.00 MAX above the board (DDR4 was 2.4) | standard | M1 D, M9 T |
| Low body top | seating plane + 3.90 MAX, about 5.9 | vendor-typical | M1 D; sum C |
| Key in the slot | 1.40 +/-0.03 wide, top 3.65 +/-0.05 above the slot floor, at 3.875 from the socket centre | standard | M1 D (key height is my reading of a detail view) |
| End towers | 14.70 REF | vendor-typical | M1 D |
| Latch top, closed | 18.90; end view overall 20.55; keep-out top 21.30 MAX | vendor-typical | M1 D |
| Housing stand-off | (0.20) | vendor-typical | M1 D |
| Card slot | 133.75 (+0.30 / -0.10) between end guides; 1.45 (+0.05 / -0.07) across the card; latch noses 130.20 +/-0.25 apart | standard | M1 D |
| Contacts | two rows of 144 at 0.85; spans 62.90 and 57.80; 4.30 + 1.65 at the key | standard | M1 D |
| Solder tails | surface mount; 5.20 REF tip to tip across the socket; foot 0.60 REF; tail 0.25 +/-0.05 wide; board pads 2.05 long | vendor-typical | M1 D (pad length my reading) |
| Hold-downs | three: one at the key and one near each end, 72.85 and 65.10 from the key one; tab 2.27 +/-0.05 wide, 0.40 thick, 2.00 +/-0.25 below the board (3.70 for the locking version) | vendor-typical | M1 D |
| Board holes for hold-downs | diameter 2.45 +/-0.05 at the ends, slot 1.20 x 2.45 at the key (or three slots) | vendor-typical | M1 D |
| Seated module top | 2.00 + 31.25 = 33.25 above the board | derived | C |
| Materials | housing and latches high-temperature nylon; contacts copper alloy, gold over nickel at the mating area (0.38 or 0.76 micrometre), tin tails; hold-downs stainless steel | vendor-typical | M1 M5 M6 T |
| Colours on offer | housing and latch each black, natural, yellow, blue or green | vendor-typical | M5 T |
| Latch styles | long, middle, short, narrow (4.2 wide) | vendor-typical | M5 T |
| Forces and ratings | insertion 106.8 N max; withdrawal 19.77 N min; 25 cycles; 1 A per contact; board 1.57 to 3.18 thick; 6.287 g | vendor-typical | M5 M6 T |
| Socket-to-socket pitch on the board | not found | not verified | KIT-001 uses 7.5 (K) |

Proposed for the model ("choice"): black housing with natural (off-white) latches, narrow latch style,
length over closed latches 142.0, latch swing to 152.0 when open. Reason: the narrow latch is the server
style in M5 and keeps the row short; black and off-white read clearly at distance.

## 1.4 Must show (close-up)

Module:

1. Thin green board 133.35 x 31.25 x 1.27 with a matt solder-mask sheen.
2. Off-centre key notch with a round top, 3.875 from the middle. This is what tells DDR5 from a plain slab.
3. Two square notches on each short edge, one above the other.
4. Gold contact fingers on both faces, 144 per face at 0.85 pitch, split in two groups by the key.
5. The stepped bottom edge: the middle portion sits 0.5 lower, with a short ramp each side.
6. Longer pads in the middle portion than at the ends (2.60 against 2.10).
7. One row of ten black chip packages on the front, five each side of centre, each with a laser-mark sheen and a pin-1 dot.
8. A larger tall black chip at the centre of the front face.
9. A cluster at the top centre of the back: one small chip and about four grey-brown cube inductors, the tallest parts on the board.
10. Rows of tiny tan and black passives above the fingers and between the chips.
11. Two small round tooling holes near the bottom corners.
12. A white label with generic text and a square code. No maker's name or mark.
13. Bevelled lower edge so the fingers taper into the socket.

Socket:

14. Long narrow black housing, 141 x 6.1, with a central slot and a cross-bar (the key) off centre.
15. A tower at each end carrying a pivoting latch in a contrasting off-white.
16. Latch noses seated in the module's lower side notches when closed; latches lean outward when open.
17. Two rows of fine gold contact beams visible inside the empty slot.
18. A row of tiny tin solder feet along both long sides on the board.
19. Three small metal hold-down tabs: both ends and beside the key.

## 1.5 Distance version can drop

Individual contacts (use a gold strip with a break at the key), the 0.5 edge step, the bevel, pad length
difference, tooling holes, passives, the back-face power cluster detail (keep one raised block), solder
feet and hold-downs on the socket, the slot interior. Keep: outline with the key notch and side notches,
the chip row as ten blocks, the gold strip, the two latches in the contrasting colour.

## 1.6 Fit to KIT-001 and conflicts

Positions in the builder's frame, EIA chassis. Slab centres X as listed above; slab D 288..421; board top Z = 14.

| Check | Result |
|---|---|
| Module length | 133.35 against the 133 slab. Centred on D 354.5 the module spans D 287.825..421.175. Fits. |
| Socket length | 141.0 body spans D 284.0..425.0. Over closed latches D 283.5..425.5 (142.0) up to D 280.75..428.25 (147.5). Open latches up to D 273.5..435.5 (162). All inside the board (D 230..480), clear of the fan wall (ends D 218) and of the GPU board (starts D 484.8). |
| Height | Seated module top at Z 47.25; the slab top is Z 45. The real module stands 2.25 higher. No clash: the cover is at Z 174.7. Closed latch top at Z 32.9. |
| Pitch | 7.5 pitch against a 6.10 MAX wide socket leaves 1.4 between sockets, and at least 1.93 between the thickest parts of neighbouring modules (7.5 - 5.57). It fits. Whether 7.5 is a real board pitch is not verified. |
| Gap to the heat sink | Inner socket edge at c +/- 54.95; a 100-wide sink ends at c +/- 50. Clear by 4.95 each side. |
| Outer socket | Edge at X = +/-196.05; board edge +/-203.8. Fits. |
| Orientation | Not fixed by KIT-001. Proposed: pin-1 end to the front, so the key notch centre is at D 358.375. Choice. |
| Stand-in | Conflict. The 3 x 133 x 31 slab is part of the chassis mesh. It is thicker than the real board (1.27) and shows between the chips. See the two findings at the top. |
| Anchors | KIT-001 has no memory anchors. Twenty `snap_*` positions would be new, in a new file. |

---

# Part 2. Air-cooled server processor heat sink (2U and taller)

## 2.1 Sources

| Tag | Document | Address |
|---|---|---|
| H1 | Socket maker's customer drawing 2351050 rev A5, bolster assembly for LGA 4677 | https://www.te.com/commerce/DocumentDelivery/DDEController?Action=srchrtrv&DocNm=2351050&DocType=Customer+Drawing&DocLang=English |
| H2 | Socket maker's customer drawing 2376820 rev A1, bolster assembly for LGA 7529 | https://www.te.com/commerce/DocumentDelivery/DDEController?Action=srchrtrv&DocNm=2376820&DocType=Customer+Drawing&DocLang=English |
| H3 | Socket maker's flyer, LGA 4677 / 4710 hardware | https://www.te.com/content/dam/te-com/documents/datacomm/global/dnd-lga-4677-4710-socket-en.pdf |
| H4 | Heat sink maker's sheet, 2U passive for LGA 4677 (drawing page stamped confidential) | https://cdn.shopify.com/s/files/1/0447/3693/files/S2-Specs-Dynatron.pdf |
| H5 | Same maker, 2U passive for LGA 7529 (same caveat) | https://cdn.shopify.com/s/files/1/0447/3693/files/C1-Specs-Dynatron.pdf |
| H6 | Same maker, 2U passive for SP5 (same caveat) | https://cdn.shopify.com/s/files/1/0447/3693/files/J7-Specs-Dynatron.pdf |
| H7 | Processor maker's product pages (package size) | https://www.intel.com/content/www/us/en/products/sku/231746/intel-xeon-platinum-8480-processor-105m-cache-2-00-ghz/specifications.html and https://www.intel.com/content/www/us/en/products/sku/240777/intel-xeon-6980p-processor-504m-cache-2-00-ghz/specifications.html |
| H8 | Community wiki page on SP5 (snippets only, host timed out) | https://en.wikichip.org/wiki/amd/packages/socket_sp5 |
| H9 | Trade article on SP5 / SP6 mounting (snippet only) | https://www.igorslab.de/en/amd-puts-pressure-on-socket-sp6-and-str5-for-epyc-8004-and-threadripper-7000-with-important-changes/ |
| H10 | Server maker's shop page and a reseller listing for a 2U SP5 sink (snippets only) | https://store.supermicro.com/us_en/2u-passive-amd-epyc-snk-p0083p.html and https://smicro.eu/supermicro-snk-p0083p-2 |
| H11 | Two server makers' install pages (snippets only) | https://docs.oracle.com/en/servers/x86/x9-2/exa-database/install-processor.html and https://pubs.lenovo.com/sd630-v2/setup_install_the_microprocessor |
| H12 | Retail listing for H5's part (snippet only) | https://www.newegg.com/dynatron-c1/p/N82E16835114164 |
| H13 | Distributor page for another 2U LGA 4677 module (snippet only) | https://www.mouser.in/new/sunon/sunon-intel-sapphire-rapids-cpu-coolers |
| H14 | Processor maker's public thermal guide for the previous socket SP3 (not SP5) | https://www.amd.com/content/dam/amd/en/documents/processor-tech-docs/design-guides/55423.pdf |

## 2.2 Mounting patterns

"Along" means along the long side of the socket hardware; "across" is the short side. In a server the
long side normally runs front to back, with the airflow.

| Socket | Fasteners | Pattern (centre to centre) | Kind | Source, how |
|---|---|---|---|---|
| LGA 4677 | four 8-32 threaded studs with springs on the bolster; the sink carries four nuts | **57.6 across x 102.5 along** | standard (socket hardware) | H1 D; H4 D gives the sink's nut pattern 57.6 +/-0.5 x 102.5 +/-0.5. Two independent sources agree. |
| LGA 7529 | four 8-32 threaded posts | **81 across x 69 along** | standard (socket hardware) | H2 D (basic dimensions 81 and 69, 2X each); H5 D gives 81.0 +/-0.4 x 69.0 +/-0.4. Two sources agree. |
| SP5 | six captive spring screws on the sink | four at **50 x 103** (103 along), plus two on the centre line **84.2** apart | vendor-typical until a socket drawing confirms | H6 D only. Which axis the 84.2 pair lies on is my reading (across the 92.4 width). |
| SP5, description | six captive nuts with a 6-lobe T20 head; four meet 10.0 tall stand-offs with M3.5 x 0.6 thread in the corners of the stiffener frame; two meet studs from the back plate | - | not verified | H8 N |

## 2.3 Socket hardware and package sizes

| Feature | mm | Kind | Source, how |
|---|---|---|---|
| LGA 4677 bolster plate | 78.5 x 118.5; insulator under it 79.0 x 119.0 | standard (socket hardware) | H1 D |
| LGA 4677 stud top | 22.935 (4X) above the underside of the bolster, as drawn | standard (socket hardware) | H1 D |
| LGA 4677 other pattern dimensions | 83.5, 60.5, 27.5 (2X), 20 (2X), 48.5 +/-0.4 (2X); board view 43, 45.75 (2X), 46, 68. I did not resolve which feature each belongs to. | not verified as to feature | H1 D |
| LGA 4677 plate fixing | six M3 nuts with a 6-lobe T20 drive | standard (socket hardware) | H1 D |
| LGA 7529 bolster plate | 100.7 x 140.5; insulator 101.0 x 141.0 | standard (socket hardware) | H2 D |
| LGA 7529 post top | 24.2 (4X) above the underside, as drawn | standard (socket hardware) | H2 D |
| LGA 7529 other pattern dimensions | 82 (2X), 118 (2X), 85, 125, 76.5, 110.5. Feature not resolved. | not verified as to feature | H2 D |
| LGA 7529 plate fixing | six M3 nuts, T20 drive | standard (socket hardware) | H2 D |
| Materials of the socket hardware | stainless steel plate, clevises, posts; polyester or polycarbonate insulator film; nickel-plated music-wire springs (the anti-tilt wires); nickel-plated steel nuts; black cover of PC-ABS | standard (socket hardware) | H1 H2 T |
| LGA 4677 package | 77.5 x 56.5 | standard | H7 T |
| LGA 7529 package | 104.5 x 70.5 | standard | H7 T |
| SP5 package | 75.4 x 72 in one snippet; "socket size" 76.0 x 80.0 in another | disagreement, neither verified | H8 N, H9 N |
| SP5 socket footprint | 93.4 x 120.3 | not verified | H8 N |
| Keep-in volume, LGA 4677 | not obtained. H1 refers to platform-owner file 609848. | not verified | H1 T |
| Keep-in volume, LGA 7529 | not obtained. H2 refers to platform-owner file 642858. | not verified | H2 T |
| Keep-in volume, SP5 | not obtained. No public guide found; H14 covers the older SP3 only. | not verified | - |
| SP5 limits | clamping force 130 lbf (about 578 N); heat sink mass at most 1050 g | not verified | H9 N |

In place of the keep-in volumes, the outlines of real 2U sinks follow. They show what fits, not the limit.

## 2.4 Real 2U passive heat sinks

| Feature | LGA 4677 (H4) | LGA 7529 (H5) | SP5 (H6) | Kind |
|---|---|---|---|---|
| Length (along airflow) | 118 +/-0.3 | 126.8 +/-0.5 | 118 +/-0.3 | vendor-typical 118..126.8 |
| Width | 78 +/-0.3 | 97.8 +/-0.4 | 92.4 +/-0.3 | vendor-typical 78..97.8 |
| Height | 64 +/-0.3 | 64.0 +/-0.4 | 64 +/-0.3 | vendor-typical 64 (one 69.7, H13 N; 1U versions 27.0, same maker) |
| Base thickness | 4.5 +/-0.15 | not read | 4.5 +/-0.15 | vendor-typical 4.5 |
| Fin thickness / pitch | 0.3 / 1.5 (52 fins) | 0.30 / 1.60 | 0.3 / 1.5 | vendor-typical 0.3 at 1.5..1.6 |
| Contact patch | 72 +/-0.5 x 50 +/-0.5 | 92.0 +/-0.5 x 65.0 +/-0.5 | 75 +/-0.5 x 65 +/-0.5 | vendor-typical |
| Heat pipes | five listed | pipes with U-bends showing at one side | three visible | vendor-typical 3..5 |
| Materials | aluminium fins, copper base (sheet calls it a vapour chamber), steel retention | aluminium base and fins, copper pipes | aluminium fins, aluminium base with a copper insert | vendor-typical |
| Fasteners | four plastic-capped nuts, 6-lobe T30, each with a rotating steel anti-tilt wire | the same style, four | six steel screws, each with coil spring, washer and retaining ring | per socket |
| Mass | 526.6 g in the table, 580 g in a drawing note | 650 g | 564 g | vendor-typical 527..650 g |
| Rated heat | 350 W | 450 W | 320 W | vendor-typical |

All D or T from the sheets. A server maker's own 2U SP5 sink is listed at 118 x 92.4 x 64 (H10 N),
matching H6.

Tightening torque. LGA 4677 and 7529: 8 in-lbf with a T30 bit in one server maker's page and the retail
listing (H11 N, H12 N); another server maker gives 10 in-lb, 1.1 N m (H11 N); the label on H4 reads
6 to 12 in-lb (my reading). SP5: 12.5 to 15 kgf cm, middle screws first (H8 N). All snippets except the
label. Pipe diameter was not found in any source.

## 2.5 Proposed generic heat sink for the KIT-001 position (all "choice")

One footprint, in the KIT-001 envelope of 100 wide (X) x 110 deep (D) x 60 above the board. It matches
none of the three real patterns on purpose, so it is generic, while every number sits inside the real
ranges above.

| Feature | Proposed | Reason |
|---|---|---|
| Envelope | 100.0 (X) x 110.0 (D), top 60.0 above the board (Z 74 in the builder's frame) | Replaces the KIT-001 stand-in one for one. Real ones are 64 tall, 118 to 127 long and 78 to 98 wide, so this is 4 lower, 8 to 17 shorter and 2 to 22 wider than any real one found. |
| Airflow | along D, front to back | Fan wall is in front. |
| Base underside | 6.0 above the board | Stand-in for the socket and package stack. The real height of the package top above the board was not found. |
| Socket stand-in under the base | dark frame 90 (X) x 104 (D) x 6.0 with a bright steel edge | So the sink does not float. Not a real socket. |
| Base plate | 100.0 x 110.0 x 4.5, nickel-grey, with a flat contact patch 72 x 50 on the underside | Thickness and patch from H4. |
| Fins | 67 plates, 0.3 thick at 1.5 pitch (66 x 1.5 + 0.3 = 99.3 across X), each lying in a D-Z plane, 49.5 tall (base top to envelope top), 110 long | Thickness and pitch from H4 and H6. |
| Fin tops | each fin folded over 1.2 at the top to meet its neighbour (a closed, ribbed top surface), with three lock lines across X at D 20, 55, 90 from the front edge | Zipper-fin look of all three real parts. Positions of the lock lines are a choice. |
| Heat pipes | four, diameter 6.0, U-shaped: lower leg inside the base, upper leg through the fins 30 above the base; bends visible at the rear face, flattened crimped tips at the front | Count inside the 3 to 5 found. Diameter not sourced. |
| Corner reliefs | fins cut away in a 14 (X) x 16 (D) pocket at each corner, down to the base | Room for the fasteners, as on the real parts. |
| Fasteners | four captive spring screws on a pattern of **80.0 (X) x 94.0 (D)**, centred; steel screw with a 9.0 diameter head and 6-lobe recess, coil spring 8.0 diameter x 10 long, washer | Inside the real ranges (50 to 81 across, 69 to 103 along), equal to none. |
| Anti-tilt wires | optional: a thin steel wire loop beside each screw | Real on the LGA parts; can be left off. |
| Label | a small generic label on the top with an airflow arrow and the tightening order 1-2-3-4 | Generic; no maker's mark. |
| Mass for the ledger | 560 g | Middle of the real range. |

## 2.6 Must show (close-up)

1. A dense stack of thin bright aluminium fins, 0.3 thick at 1.5 pitch, running front to back.
2. The folded, interlocked fin tops forming a ribbed top surface, with lock lines across it.
3. A solid base plate 4.5 thick under the fins, a different metal tone from the fins.
4. Copper heat pipes: round tubes passing through the fin stack, with U-bends showing at one end.
5. Flattened, crimped pipe tips at the other end.
6. Four corner pockets cut out of the fin stack.
7. A captive screw in each pocket with a visible coil spring under its head.
8. A 6-lobe recess in each screw head.
9. Numbers 1 to 4 beside the screws for the tightening order.
10. A generic label with an airflow arrow on top. No maker's name or mark.
11. A dark socket frame with a bright steel edge visible under the base.
12. Fin edges that are sharp and slightly uneven in reflection, not a smooth block.
13. A thin line of grey thermal paste at the base edge is optional.

## 2.7 Distance version can drop

The individual fins (use one block with a fine line texture or normal detail, or every fourth fin at
1.2 thick), the fin-top folds, the pipes inside the stack (keep the U-bends as stubs), the springs
(a cylinder), the screw recesses, the label, the socket frame detail. Keep: the overall block with the
four corner pockets, the two-tone base and fins, the pipe bends at one end.

## 2.8 Fit to KIT-001 and conflicts

| Check | Result |
|---|---|
| Position | Centres X = +/-105 (EIA) or +/-130 (ORv3), D 300..410, board top Z 14, top Z 74. The proposal keeps these exactly. |
| Height | 100.7 of free height remains above the sink to the cover (Z 74 to 174.7). A real 64-tall 2U sink would also fit, as would a taller 4U tower. The 60 is a KIT-001 choice, not a limit. |
| Length | A real 118-long sink centred on D 355 would span D 296..414. That still clears the fan wall (D 218) and the GPU board (D 484.8). |
| Width | Real widths 78 to 97.8 fit between the inner memory sockets (109.9 clear). The 100-wide proposal leaves 4.95 each side. |
| Fin direction | KIT-001 fins are 3 thick planes in D-Z at 18.6 pitch, so the direction already matches the airflow. |
| Stand-in | Conflict. The base and six thick fins are part of the chassis mesh. They would show between thin fins. See the findings at the top. |
| Anchors | KIT-001 has no processor anchor. Two new positions. |

---

# Part 3. Hot-swap fan module, 80 x 80 x 38

## 3.1 Sources

| Tag | Document | Address |
|---|---|---|
| F1 | Fan maker's catalogue pages, 80 x 80 x 38 general-purpose type, with finger guard options | https://sy-dep-epc-lpc.web.cern.ch/components/datasheets/epc-lpc%20(converters)/9G0824G101-80x80x38mm%20Fan-Sanyo%20Denki.pdf |
| F2 | Fan maker's Technical Report No. 51 (2021), article on an 80 x 80 x 38 high static pressure server fan | https://publish.sanyodenki.com/library/books/TR51_E/book/data/TR51_E.pdf |
| F3 | Fan maker's report on a 92 x 92 x 38 fan | https://docs.rs-online.com/6db8/A700000015889578.pdf |
| F4 | 60 x 60 x 38 data sheets (snippets only) | https://www.mouser.lt/pdfDocs/San_Ace_60HV38_E-844814.pdf and https://www.farnell.com/datasheets/1878726.pdf |
| F5 | "4-Wire Pulse Width Modulation (PWM) Controlled Fans Specification", revision 1.2, July 2004 (platform owner's public specification; copy hosted on a forum) | https://www.mikrocontroller.net/attachment/670442/4-Wire_PWM_Controlled_Fans.pdf |
| F6 | Server board technical product specification, section on system fan connectors | https://www.manualslib.com/manual/1344480/Intel-S2600wf.html?page=88 |
| F7 | OCP DC-MHS M-PIC Base Specification, version 1.11, section 8 | https://www.opencompute.org/documents/m-pic-r1-v1-11-pdf/ |
| F8 | Server maker's service page, 4U server fan module | https://pubs.lenovo.com/sr860-v2/remove_fan_module |
| F9 | Server maker's service page, 80 mm fan module in a blade chassis | https://pubs.lenovo.com/enterprise-chassis/removing_the_80mm_fan |
| F10 | Server maker's fan rules page (hot-swap fans coded 9238 single-rotor and 9256 dual-rotor; reading the codes as 92 x 38 and 92 x 56 is mine, the page does not say) | https://pubs.lenovo.com/st650-v2/technical_rules_fan |
| F11 | Server maker's fan status page | https://docs.oracle.com/en/servers/x86/x9-2l/exa-storage/server-fan-status-indicators.html |
| F12 | Two appliance service pages (snippets only) | https://knowledge.hitachivantara.com/Documents/Storage/NAS_Platform/13.9/NAS_Hardware_Reference/Series_5000_hardware_reference/08_Fans and https://qsupport.quantum.com/kb/Flare/Content/appliances/Gen3/XcellisWFDDocSite/Gen3_Repair/CRU_Fan.htm |
| F13 | Fan maker's product page for a high static pressure 80 x 38 model | https://products.sanyodenki.com/en/sanace/dc/dc-fan/9HV0848P1G001/ |

**There is no open standard for the carrier.** F7 states that DC-MHS defines no dedicated cooling
connector: fans sit on a separate cooling board that takes power and management from a general power
connector. No OCP or other public document fixing a hot-swap carrier's size, latch or connector was
found. The fan itself follows an industry-common frame; the carrier is each server maker's own. So the
fan rows below are "standard" or "vendor-typical" and the carrier rows are "choice".

## 3.2 The fan: dimension record

| Feature | mm | Kind | Source, how |
|---|---|---|---|
| Frame | 80 +/-0.5 square | standard (industry-common frame) | F1 F2 D |
| Thickness | 38 +/-0.5 | standard (industry-common) | F1 F2 D |
| Mounting hole pitch | 71.5 +/-0.3 square | standard (industry-common) | F1 F2 D |
| Mounting holes | four positions, through both flanges; diameter 4.5 +/-0.3 on the server type, 4.3 +/-0.3 on the general type | vendor-typical 4.3..4.5 | F2 D, F1 D |
| Panel holes recommended | diameter 4.5 at 71.5 +/-0.3; vent opening diameter 90 cut by flats 78.5 apart | vendor-typical | F1 D |
| Flange thickness | (4) at each face; the 30 between is the waist with corner ribs (a ribless version exists) | vendor-typical | F1 F2 D |
| Frame corner radius | about 3 to 4 | not dimensioned | F1 F2 P |
| Bore | about 77 diameter | not dimensioned | F1 F2 P |
| Impeller blades | **5**, strongly swept, on the server type | vendor-typical | F2, my count on two impeller photos and the inlet-side drawing |
| Impeller blades, general type | about 7; I could not count them with confidence on the line drawing | not verified | F1 P |
| Impeller hub | about 46 diameter on the server type (57% of the frame); a cup with a ring of rectangular vent windows in its face and a central vent of 17 diameter (14 on the earlier model) | hub size P; vents T | F2 |
| Stator | **9 static blades** on the outlet side, curved, from the motor base out to the frame (7 on the earlier model) | vendor-typical 7..9 | F2 T (the report's own labels) |
| Motor base on the outlet side | about 47 diameter outer ring, 43 inner disc, with a bright bearing sleeve at the centre and a label area | not dimensioned | F2 P |
| General type, outlet side | four straight struts instead of static blades, one carrying the wires; motor base about 38 to 40 diameter | vendor-typical | F1 P |
| Lead wires | four on the server type, flat side by side, leaving the frame through a notch about 19 below the centre line on one side; 300 (+50 / 0) long with (10) stripped | vendor-typical | F2 D; notch position P |
| Lead wires, general type | three: plus red, minus black, sensor yellow; AWG 24; 300 (+30 / 0) | vendor-typical | F1 D |
| Rotation | arrow on the drawings reads clockwise seen from the outlet side | my reading | F1 F2 |
| Airflow | from the open (inlet) face to the stator face | standard practice | F1 F2 D |
| Materials | frame and impeller black plastic of the common flame class | vendor-typical | F1 T |
| Mass | 170 g general type; 230 g server type | vendor-typical 170..230 g | F1 T, F13 T |
| Ratings, server type | 12 V, 4.8 A, 58 W, 18,300 per minute, 4.0 cubic metres a minute, 1,600 Pa, 75 dB(A); speed control input at 25 kHz | vendor-typical | F2 T |
| Ratings, general type | 12 V, 0.9 to 1.8 A, 5,700 to 7,800 per minute, 49 to 58 dB(A) | vendor-typical | F1 T |

Hole diameter note. F1 prints 4.3 +/-0.3 for the fan's own holes and 4.5 for the recommended panel
holes. Those are two different things, not a disagreement. Between models the fan's own hole is 4.3 or
4.5, which is a real spread.

### Wire finger guard (maker's option for 80 mm fans, F1 D)

| Feature | mm |
|---|---|
| Wire | 1.6 diameter, bright nickel-chrome or black |
| Rings | concentric, outermost 75 diameter; the outlet-side guard is open inside 39.6 diameter, the inlet-side guard is ringed to the centre |
| Legs | four double-wire legs on the diagonals, ending in loops 4.3 +/-0.3 wide on the 101.2 bolt circle (71.5 x root 2), 105 (+1.5 / -0.5) across opposite loops |
| Stand-off | rings sit 5 (+1 / 0) proud of the fan face; raised part 88 across |
| Mass | 17 g (outlet) / 21 g (inlet and outlet) |

A moulded resin guard is also offered: 82 +/-1 square, 7 +/-0.5 thick, same hole pitch, 10 g.

### Connector on the fan lead and signals

| Feature | Value | Kind | Source, how |
|---|---|---|---|
| Signals, four-wire fan | pin 1 ground (black), pin 2 12 V (yellow), pin 3 speed sense (green), pin 4 control (blue) | standard (F5) | F5 T |
| Electrical | 12 V +/-1.2 V; sense gives two pulses per turn; control at 25 kHz (21 to 28 kHz) | standard (F5) | F5 T |
| Lead plug | 4 positions at 2.54 pitch (7.62 over the four), housing 10.8 +/-0.3 wide x 5.08 deep x 12.9 long, ivory nylon, two polarising ribs | standard (F5) | F5 D |
| Board header | 10.2 wide, pins 0.64 square at 2.54 pitch, with a polarising tongue | standard (F5) | F5 D |
| Wire colours in practice | differ from F5: the fan maker uses red, black, yellow plus one more | vendor-typical | F1 T |
| Hot-swap fan connector on one server board | 2 x 3, six positions: ground, 12 V, speed sense, control, fan present, fault light | vendor-typical | F6 T (the pin order was not recoverable from the page) |

## 3.3 The carrier: what the sources say, then a proposal

What could be confirmed, all qualitative:

| Feature | Found | Source, how |
|---|---|---|
| Grip | coloured touch points on the top of the module, pinched and lifted (orange on one maker's 4U server); or a handle with a release tab, slid out | F8 T, F9 T |
| Swap under power | allowed; one maker asks for the swap to be finished within 30 seconds | F8 T |
| Fault light | one amber light per fan module, on the fan tray beside the module, lit on a fault | F11 T |
| Connector | blind-mate on the module, no cable to unplug; one appliance also uses two thumbscrews | F12 N |
| Direction marks | arrows on the top of the fan showing the airflow direction | F12 N |
| Sizes in use | 80 x 38 for 2U and taller; codes 9238 single-rotor and 9256 dual-rotor (read by me as 92 x 38 and 92 x 56) in a tower and 4U family | F2 T, F10 T |

No carrier drawing with dimensions was found. Everything below is a choice.

| Feature | Proposed | Reason |
|---|---|---|
| Carrier outside | 84.0 wide x 83.0 tall x 46.0 deep | Fits the KIT-001 wall: 86 column pitch leaves 2.0 between carriers; 84 row pitch leaves 1.0. |
| Walls | 1.5 thick moulded black plastic, 0.5 clearance to the fan on each side, open front and back | Simplest cage that holds an 80 frame. |
| Fan position in the carrier | centred in width and height; fan inlet face 4.0 behind the carrier's front plane, 4.0 of carrier behind the outlet face | Room for a guard in front and the connector pocket behind. |
| Fixing of fan to carrier | four rubber or plastic push pins through the 71.5 hole pattern, heads 7 diameter | Common vibration mount; no screws to model. Not sourced. |
| Finger guard | inlet side: wire guard as in the table above (rings to the centre), black. Outlet side: none; the nine static blades are the guard. | From F1 and F2. |
| Handle and latch | one moulded strap across the top, 60 long x 12 wide, standing no more than 3.0 proud, with a sprung latch tab 14 wide at one end, in a hot-swap accent colour (orange) | F8 and F9 for the idea. 3.0 is the headroom limit, see 3.7. |
| Blind-mate connector | 2 x 3 positions, body 10.0 wide x 7.0 deep x 10.0 tall, natural nylon, in the lower rear corner pocket behind the fan flange, outside the bore circle, opening downward, with two lead-in chamfers | Six signals as in F6. Pitch and body size are not sourced. The corner outside a 77 bore has room for a 10 x 7 body (its inner corner is 44.6 from the axis). |
| Lead dress | the four fan wires folded once along the carrier side wall to the connector, held by two clips | Plausible and non-operational. |
| Marks | an airflow arrow moulded into the top; a fan-position number; a small light-pipe window beside the handle | F11 and F12 for the idea. Generic, no maker's mark. |
| Mass for the ledger | 280 g (230 g fan plus 50 g carrier, guard and connector) | Carrier share is an estimate. |

## 3.4 Reference sizes: 60 mm and 92 mm

| Size | Frame | Thickness | Hole pitch | Holes | Kind | Source, how |
|---|---|---|---|---|---|---|
| 60 | 60 square (tolerance not read) | 38 +/-0.5 | 50 +/-0.3 | four, 4.5 +/-0.3 | industry-common, **not verified** | F4 N. Mass 130 g for one model (N). |
| 80 | 80 +/-0.5 | 38 +/-0.5 | 71.5 +/-0.3 | four, 4.3 or 4.5 +/-0.3 | standard (industry-common) | F1 F2 D |
| 92 | 92 +/-0.5 | 38 +/-0.5 | 82.5 +/-0.3 | four, 4.5 +/-0.3 (4.3 on other models, N) | standard (industry-common) | F3 D (text layer of the dimension figure) |

92 mm lead wire in F3: AWG 26, 300 (+50 / 0).

## 3.5 Must show (close-up)

1. Square black plastic frame 80 x 80 x 38 with a round bore and rounded corners.
2. Two 4 mm flanges, front and back, joined by ribs at the four corners, with a through hole at each corner.
3. Five swept, overlapping blades, glossy black, with a thin even gap to the bore wall.
4. A large hub, more than half the frame width, with a ring of rectangular vent windows in its face.
5. Nine curved static blades on the outlet side, fixed, running from the motor base to the frame.
6. A round motor base on the outlet side with a bright metal bearing sleeve at its centre.
7. A round label on the motor base with generic text and an arrow. No maker's name or certification marks.
8. Moulded arrows on the frame side for rotation and airflow.
9. Four thin wires leaving through a notch in one side of the frame.
10. A wire finger guard on the inlet side: concentric rings of 1.6 wire on four legs to the corner holes.
11. A thin-walled carrier around the frame, a shade different from the fan's black.
12. Four push pins holding the fan in the carrier at the corner holes.
13. A strap handle with a sprung latch tab on top in the hot-swap accent colour.
14. A small six-position blind-mate connector in the lower rear corner, with lead-in chamfers.
15. The wires clipped along the carrier wall to that connector.
16. An airflow arrow, a position number and a light-pipe window on the top.

## 3.6 Distance version can drop

The vent windows in the hub, the corner ribs, the wire guard (or keep three rings as a flat alpha-free
ring set), the wires and clips, the push pins, the connector contacts, the moulded marks. Keep: frame
with bore, five blades as separate geometry so they can spin, the large hub, the nine static blades as a
single star, the accent-coloured handle.

## 3.7 Fit to KIT-001 and conflicts

| Check | Result |
|---|---|
| Fan size | KIT-001 already uses 80 x 80 x 38 boxes. The real frame matches. |
| Face detail | KIT-001 discs are 70 diameter with a 24 hub. Real bore is about 77 and the real server-type hub about 46. The stand-in hub is about half the real size. |
| Column pitch | 86, so 6 between fans. An 84-wide carrier fits with 2.0 to spare. Outer carriers end at X = +/-214.0; inside wall at +/-217.8. Fits. |
| Rows | Rows at Z 6..86 and 90..170 with 4 between. An 83-tall carrier spans Z 4.5..87.5 and Z 88.5..171.5. Floor top is Z 3.1 (1.4 clear) and cover underside Z 174.7 (3.2 clear above the upper carrier). |
| Depth | Fan D 180..218. A 46-deep carrier spans D 176..222. The drive cage ends at D 168 and the main board starts at D 230. Fits with 8 each side. |
| Handle headroom | Only 3.2 above the upper row, so the handle must lie nearly flat. |
| **Lower row access** | Conflict. With two rows only 4 apart, a lower module cannot be lifted out past the upper one, and there is no room between the rows for a shelf carrying the upper row's connector. Ten independently hot-swappable single-fan modules do not fit this wall as it stands. |
| Ways out (for the lead to choose) | (a) One carrier per column holding two fans, 84 x 167 x 46, five modules, connector at the bottom rear mating down onto a cooling board on the floor in the strip D 218..230. (b) Keep single-fan carriers and let the upper one be removed first, with the lower one's connector on the floor board and the upper one's connector on the lower carrier's top. (c) Show the single module as a bench part only. I recommend (a) for the wall and the single module as the unit the two-fan carrier is built from. |
| Cooling board | KIT-001 has no fan cage or cooling board. A board in the strip D 218..230 (12 wide) is needed for any blind-mate story. New geometry, new file. |
| Stand-in | Conflict. The ten fan boxes and their discs are part of the chassis mesh and are solid. See the findings at the top. |
| Anchors | KIT-001 has no fan anchors. Ten (or five) new positions. |

---

# Disagreements between sources

1. Socket length over open long latches: 158.00 MAX on sheet 2 and 162 MAX in a note on sheet 4 of the same drawing (M1).
2. SP5 package size: 75.4 x 72 (H8) against 76.0 x 80.0 described as the socket size (H9). Both are snippets.
3. Tightening torque for the LGA 4677 family: 8 in-lbf (H11, H12) against 10 in-lb (H11, another maker) against a 6 to 12 in-lb range on a label (H4).
4. Heat sink mass on H4: 526.6 g in the table, 580 g in a note on the drawing.
5. Fan mounting hole diameter: 4.3 +/-0.3 (F1) against 4.5 +/-0.3 (F2, F3), by model.
6. Static blade count on 80 x 38 server fans: 7 on the earlier model, 9 on the later one (F2).
7. Fan wire colours: the F5 specification (black, yellow, green, blue) against the fan maker's own (red, black, yellow and one more).
8. Task text against the KIT-001 builder: interior positions are measured from the mount plane and from the bottom of the four units, not from the front face and the floor.
9. The ramp length on the module edge (9.35 against 10.20) is the same feature measured two ways. Listed here so nobody reports it again.

# Not verified

- JEDEC MO-329 and SO-023 themselves. All "standard" memory figures come from makers' drawings.
- Keep-in volumes for LGA 4677, LGA 7529 and SP5. None obtained.
- The SP5 mounting pattern from a socket or platform drawing. Only one heat sink maker's sheet (H6).
- The height of the package top above the board for any of the three sockets.
- Which features the extra pattern dimensions on H1 and H2 belong to.
- Heat pipe diameter on any real sink.
- Memory chip package height; the clock driver and power chip package sizes.
- Socket-to-socket pitch on real server boards. 7.62 is the figure I remember; I found no source for it.
- The height of the module tooling holes above the edge, and the purpose of the small 2.10 MAX zone.
- The blade count of the general-purpose 80 x 38 fan (about 7).
- Everything for the 60 x 60 x 38 size: snippets only.
- Hub, bore, motor base and corner radius of the fan: scaled from drawings, about 1 mm accuracy.
- Any dimension of a real hot-swap carrier, its latch or its blind-mate connector. All proposed values are choices.
- The pin order of the six-position hot-swap fan connector.
- Whether the proposed parts render correctly in the game against the KIT-001 chassis. Nothing was built or loaded.

# Hosts that did not answer

A distributor's data sheet host and a parts distributor's CAD host timed out; a connector maker's site
timed out; another connector maker's file host refused; the community wiki timed out; the fan maker's
regional file host and its archive refused; a server maker's knowledge-base page refused; an archive
service could not be reached. Where a second host carried the same document, that one is cited.
