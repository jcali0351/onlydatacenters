# KIT-002 inventory: power parts, real dimensions and features

Wave GAME-ASSET-FIDELITY-003 / KIT-002. Research only: nothing was modelled, and no KIT-001 file was touched.
Retrieved 1 January 2027. All lengths are millimetres.

Parts covered:

1. Server power supply module, CRPS and M-CRPS form (73.5 x 185 class).
2. IEC 60320 C13 / C14 and C19 / C20 connectors, and the cords from strip to supply.
3. Vertical rack power strip (0U PDU).
4. Open Rack V3, reference only: 48 V busbar, the busbar connector on a chassis, and a power shelf.

## How to read this record

**Kind** of each figure:

- `standard`: fixed by a standard or an open specification.
- `vendor-typical`: taken from makers' sheets; a range is given where I have more than one maker.
- `choice`: nothing I could read fixes it. A value is proposed with the reason. It is a proposal, not a measurement.

**How read** (column "read"). This matters, because not every figure was seen with the same certainty:

| code | meaning |
|---|---|
| T | text layer of the document, read by me |
| D | dimensioned drawing, viewed by me at full resolution |
| P | page render, viewed by me at reduced resolution (small figures may be misread) |
| V | scaled by me from a maker's vector drawing, using a dimensioned feature on the same drawing as the ruler. Not a dimensioned figure. Accuracy about 0.1 mm |
| X | scaled by me from a raster drawing by pixel ratio. Accuracy about 0.5 mm |
| F | reported by the page-fetch tool's own summary. I did not see the page |
| Q | search-result summary only. The source was not opened |
| M | derived by arithmetic from figures in this record |

Figures marked F or Q are repeated in the "Not verified" list at the end.

Maker names appear only inside source addresses. Nothing on our models may carry a maker's name, logo or certification mark: every marking below is described as a generic block, symbol or numeral.

## Sources

| id | what | address |
|---|---|---|
| S1 | OCP M-CRPS v1.00 RC4 Errata Rev. 2 (25 April 2023): card-edge drawings | https://drive.google.com/file/d/11xGUx2Y1qKkcuwK4owVBix8py7_katcV/view (listed at https://www.opencompute.org/projects/server/mhs/dc-mhs-specs-and-designs/) |
| S2 | Maker's 2400 W M-CRPS series datasheet: outline drawing, pin table | https://www.advancedenergy.com/getmedia/70b7e9c6-b4d6-449d-a988-1de39026251e/ENG-MCRPS-2400W-SERIES-10-30-24.pdf |
| S3 | Same maker, technical reference note for the 2400 W unit | https://www.advancedenergy.com/getmedia/aa46cfdf-124b-43df-aa05-4c66620ad2fc/TRN-AC-DC-CSU2400AT-3-3M0-Release-1-0(020926).pdf |
| S4 | A server maker's technical product specification, classic CRPS supply (pages 39, 40, 41, 46) | https://www.manualslib.com/manual/1343099/Intel-R2000wf.html?page=39 |
| S5 | Open Rack V3 Base Specification Rev 1.0 | https://opencompute.org/documents/open-rack-base-specification-version-3-pdf |
| S6 | Open Rack V3 Power Shelf Rev 1.0 | https://www.opencompute.org/documents/ocp-open-rack-v3-power-shelf-rev-1-0-1-pdf/ |
| S7 | Open Rack V3 IT Gear Input Connector Rev 1.6 (29 Sept 2022) | https://www.opencompute.org/documents/ocp-open-rack-v3-it-gear-input-connector-rev01-6-220929-pdf/ |
| S8 | Maker's 50 V 3 kW Open Rack V3 rectifier datasheet | https://www.advancedenergy.com/getmedia/b530c4fb-6ef2-4d50-8296-24a02c9501fd/ENG-50V-3kW-OPEN-RACK-V3-PSU-235-01-04-27-22.pdf |
| S9 | IEC 60320-3 ed. 1.1 preview (contents, foreword and scope only: no sheet is shown) | https://www.vde-verlag.de/iec-normen/preview-pdf/info_iec60320-3{ed1.1}b.pdf |
| S10 | Encyclopaedia pages on IEC 60320 | https://en.wikipedia.org/wiki/IEC_60320 and https://de.wikipedia.org/wiki/Ger%C3%A4testecker |
| S11 | C14 inlet, ears left and right | https://www.schurter.com/pdf/english/typ_6048.pdf |
| S12 | C14 inlet, ears top and bottom | https://www.schurter.com/pdf/english/typ_6049.pdf |
| S13 | C14 inlet, sealed front-mount type | https://at.schurter.com/en/datasheet/typ_6080.pdf |
| S14 | C13 rewireable cord connector | https://www.schurter.com/pdf/english/typ_4782.pdf |
| S15 | C14-pattern rewireable plug (sheet E) | https://www.schurter.com/pdf/english/typ_4732.pdf |
| S16 | C13-pattern snap-in outlet (sheet F) | https://www.schurter.com/pdf/english/typ_4788.pdf |
| S17 | C20 inlet | https://www.schurter.com/pdf/english/typ_4798.pdf |
| S18 | C19-pattern outlet (sheet J), snap-in and screw types | https://www.schurter.com/pdf/english/typ_4797.pdf |
| S19 | C19 rewireable cord connector | https://www.schurter.com/pdf/english/typ_4795.pdf |
| S20 | C13 to C14 jumper cord, 16 AWG | https://assets.rs-online.com/v1698811210/Datasheets/d70b45a5fbc8ea07562f222608362ba0.pdf |
| S21 | Cord maker's note on bend radius | https://blog.interpower.com/infopower/importance-of-knowing-the-recommended-minimum-bend-radius-for-cable-0 |
| S22 | 0U PDU product guide, maker A | https://lenovopress.lenovo.com/lp1884-lenovo-0u-pdus |
| S23 | PDU technical sheet, maker B | https://assets.legrand.com/general/mediagrp/np-ft-gt/s000093176en-05.pdf |
| S24 | PDU mounting guide, maker C | https://cdn10.servertech.com/assets/documents/documents/246/original/Mounting_Solutions.pdf |
| S25 | 48-outlet 0U PDU product page, maker C | https://www.servertech.com/power-distribution-unit-pdu/smart/0u-vertical-4C08 |
| S26 | Light 24-outlet 0U strip | https://media.startech.com/cms/pdfs/rkpw247015_datasheet.pdf |
| S27 | Basic PDU range sheet, maker D | https://www.chatsworth.com/en-us/documents/data-sheets/67411e5e2d10cb001852770c/eCONNECT_PDU_BASIC_DATASHEET-pdf |
| S28 | 0U bracket kit instruction sheet (button method) | https://inquirecontent2.ingrammicro.com/User-Manual/1018203505.pdf |

Sources seen only as search summaries (Q) are named where they are used.

---

# Part 1. Server power supply module, CRPS and M-CRPS

There are two generations. The classic CRPS (12 V, 2 x 25 card edge) is the one a 4U GPU chassis like KIT-001 would carry. M-CRPS is its OCP successor: same 73.5 x 185 envelope, a redrawn card edge with two wide power pads and seven signal fingers on each side. The outline figures below come mainly from one maker's M-CRPS drawing (S2), checked against the OCP card-edge drawing (S1) and a classic CRPS specification (S4).

Module frame used below: "front" is the end with the fan, inlet and handle (it faces the aisle behind the rack). "Rear" is the card-edge end (it points into the server). Left and right are as seen from the module front.

## 1a. Dimension record

### Envelope

| name | mm | kind | source | read |
|---|---|---|---|---|
| Width | 73.5 (maker tolerance ±0.4) | standard (form-factor name "185 x 73.5" in S1); tolerance vendor-typical | S1, S2 | P, D |
| Body length, front face to rear face | 185.0 ±0.5 | standard name; tolerance vendor-typical | S1, S2 | P, D |
| Body height | 39.0 ±0.4 | vendor-typical. Sources disagree, see Disagreements | S2 | D |
| Height over the front fan section ("fan ramp") | 40.1 ±0.5 | vendor-typical | S2 | D |
| Height as stated in text | 40 ("1U") | vendor-typical | S3 | T |
| Classic CRPS enclosure | 39 x 74 x 185 | vendor-typical | S4 | F |
| Classic CRPS with a second fan standing out of the front | 213 overall | vendor-typical | S4 | F |
| Other M-CRPS outlines named by OCP | 185 x 60 and 265 x 73.5 | standard | S1 | P |
| Overall length with handle | about 219 (body 185 + handle 34). The maker's packing length is 220 | vendor-typical | S2, S3 | X, T |
| Mass | 0.9 kg | vendor-typical | S3 | T |

### Front end (maker's unit, S2)

| name | mm | kind | source | read |
|---|---|---|---|---|
| Fan zone width, from the left edge | about 41.5 | vendor-typical | S2 | X |
| Fan | 40 x 40 frame (40 x 40 x 28 on the classic unit) | vendor-typical | S4 | F |
| Inlet housing zone, right of the fan | about 23.5 wide, nearly full height | vendor-typical | S2 | X |
| Inlet type on this 2400 W unit | C20, mounted turned 90 degrees (long side vertical), earth pin towards the fan | vendor-typical | S2 | D, T |
| Latch lever zone, far right | about 7 to 8 wide | vendor-typical | S2 | X |
| Handle projection beyond the front face | about 34 | vendor-typical | S2 | X |
| Latch lever projection beyond the front face | about 27 | vendor-typical | S2 | X |
| Latch catch face to card-edge tip | 188.40 ±0.35 | vendor-typical | S2 | D |
| Latch catch face behind the body front face | 7.6 (185.0 + 11.0 - 188.40) | vendor-typical | S2 | M |
| Status light | one two-colour light (green and amber) at the front; the M-CRPS unit lights its handle | vendor-typical | S3 | T |
| Status window position | small window at the top, between fan and inlet, about 5 x 9 | vendor-typical | S2 | X |
| Inlet by rating | C14 on units up to about 1600 W and on 60 wide units; C20 above that on 73.5 wide units | vendor-typical. The rule is my reading of the ratings (10 A against 16 A); the OCP text was not read | S2, Q | T, Q |

### Card edge (rear)

Geometry from the OCP drawing "M-CRPS_CARD_EDGE_73.5MM" rev 3 (S1), default tolerances X.X ±0.25 and X.XX ±0.20. Measured along the tongue from the signal-end edge.

| name | mm | kind | source | read |
|---|---|---|---|---|
| Board thickness | 1.57 ±0.13 (the RC4 drawings said 1.60; the errata corrects them) | standard | S1, S2 | D |
| Tongue width | 65.74 (maker: ±0.20) | standard | S1, S2 | D |
| Board width behind the tongue | 69.19 | standard | S1 | D |
| Tongue projection behind the body rear face | 11.0 ±0.25 | vendor-typical; equals the 11 finger zone of S1 | S2, S1 | D |
| Board height above the enclosure underside | 8.5 ±0.2 (which board face is meant is not stated; I assume the lower) | vendor-typical; the classic drawing carries an 8.5 callout too | S2, S4 | D, F |
| Signal fingers per side | 7, each 1.5 wide, pitch 2.54 | standard | S1 | D |
| Signal finger centres | 2.39 to 17.63 (2.39 + 6 x 2.54) | standard | S1 | D |
| Signal finger set-back from the leading edge | one at 3.25, two at 2.75, three at 2.25, one at 1.75 (staggered mating) | standard | S1 | D |
| Power pad nearer the signals | from 19.42 to 41.24, set back 1.75 | standard | S1 | D |
| Power pad at the far end | from 42.28 to 64.1, set back 1.25 (mates first) | standard | S1 | D |
| Margin at each tongue end | 1.64 (65.74 - 64.1, and 2.39 - 0.75) | standard | S1 | M |
| Pad and finger length (depth of the plated zone) | 11 | standard | S1 | D |
| Tongue position across the 73.5 width | about 4.6 from the fan-side wall and 3.4 from the inlet-side wall | vendor-typical | S2 | X |
| Which side carries the signals | the inlet and latch side | vendor-typical | S2 | D |
| Guide slot in the enclosure floor at the rear | centreline 14.34 ±0.25 from the signal-side tongue edge; closed end 16.5 ±0.25 from the tongue tip, so 5.5 into the body; flared lead-in | vendor-typical | S2 | D, M |
| Guide slot width | 3 | choice (not dimensioned; drawn about that wide) | | |
| "Notch" tongue variant | notch of diameter 4 at 10.5; stacked figures 19.52, 33.52, 37.95, 42.38, 64, 65.74, 69.19 | standard | S1 | D |
| 60 wide variant | stacked figures 19.42, 33.7, 42.27, 57.1, 57.97, 58.87 | standard | S1 | P |

Pin names (maker, S3 text; the layout matches the classic CRPS 2 x 25 pattern). "A" is the top side.

- A1 to A9: output return (one wide pad). A10 to A18: +12 V (one wide pad).
- A19 data, A20 clock, A21 power-on, A22 alert, A23 return sense and kill (the short finger), A24 +12 V sense, A25 power good.
- B1 to B9 return, B10 to B18 +12 V, B19 and B20 address, B21 12 V standby, B22 cold-redundancy bus, B23 current share, B24 current monitor, B25 input good.
- The mating part in the server is a right-angle card-edge socket, 2 x 25 positions at 2.54 pitch on the classic unit (S4 read F; distributor listing read Q).

### Proposed values where nothing fixes the figure

| name | mm | kind | reason |
|---|---|---|---|
| Sheet thickness of the enclosure | 0.8 | choice | usual for a 1U supply can; not stated in any source read |
| Black front moulding depth | 20 | choice | drawn about that deep around the fan in S2 |
| Handle section | strap 12 wide x 3 thick, loop 30 wide | choice | drawn proportions in S2 |
| Rear grille | two rows of four openings, bars 1.5 | choice | maker's photograph in S3 shows a barred open end |
| Top label | 95 x 50, starting 45 behind the front face | choice | drawn proportions in S2 |
| Latch touch-point colour | a single strong colour (the maker's is dark red; the Open Rack shelf specification asks for green) | choice | colour is set by each server maker |

## 1b. Must show

1. Plain zinc-plated steel can, 73.5 x 39 x 185, with folded seams and a few flush countersunk screws on top and sides.
2. Black plastic front moulding round the fan, slightly taller than the can (40.1 against 39.0).
3. A 40 mm fan behind a finger guard: round opening, curved blades, plain round hub.
4. The AC inlet as a dark recess with three flat bright pins. C20 on this size of unit, turned with its long side vertical.
5. A pull handle standing about 34 proud: a flat loop in pale translucent plastic. On M-CRPS it glows as the status light.
6. A spring latch lever beside the inlet with a coloured, ribbed thumb pad.
7. The latch catch: a small ramped tooth on the side wall, 7.6 behind the front face.
8. A small status window at the top between fan and inlet: steady green when running, amber for a warning.
9. A large pale rating label on top: blocks of fine text, one bold wattage box, a square code and two barcodes. Generic blocks only.
10. A small yellow warning triangle near the front of the top face (plain hazard pictogram).
11. A curved spring tab on top near the front (earth contact to the bay).
12. Rear end open behind a barred steel grille, with yellow and blue cylindrical parts and a finned block visible inside.
13. The card edge: green board 1.57 thick, 65.74 wide, 11 proud, bevelled leading edge.
14. On each side of the board: two wide gold pads and seven narrow gold fingers, finger ends staggered, one finger clearly shorter.
15. The guide slot with a flared mouth in the floor at the rear.
16. Small round embossed bumps on the side walls (bay guides).
17. A thin dark insulating sheet visible inside the rear openings.
18. Airflow sense: on the maker's unit, air enters at the card-edge end and leaves at the handle end (S3).

## 1c. Distance version can drop

Label text (keep one pale rectangle). Screws, bumps and the spring tab. Fan blades (keep a dark disc and a ring). Inlet pins (keep the dark recess). Card-edge fingers (keep one gold band on a green strip). Grille bars (keep a dark rectangle). Handle as a single bent strip, latch as one coloured block. Keep the silhouette, the black front moulding, the colour accent and the status light.

## 1d. Fit to KIT-001

Frame: KIT-001 builder, X right, D depth behind the chassis front plane, Z up (tools/td_kit.py, KIT-001 work copy).

- The EIA chassis has four bays at the rear right: X 130 to 203.5 (73.5 wide), D 611.8 to 796.3 (184.5 long), Z 6 to 44, 46 to 84, 86 to 124 and 126 to 164 (38 high on a 40 pitch). cms/cast/kit.js describes them as 73.5 x 40 x 185.
- **Width and length agree** with the real module (73.5 and 185).
- **Height conflict.** The bay boxes are 38 high. A real module is 39.0 (40.1 at the front). A true-size module centred on a bay stands 0.5 to 1 proud of the bay box above and below. Four true modules still stack exactly on the 40 pitch (Z 5 to 165) inside the chassis (floor top 3.1, cover underside 174.7).
- **Coincident faces.** The bay boxes belong to the chassis mesh, which stays byte-identical. A separate KIT-002 module seated in a bay shares the side planes X 130 and X 203.5 with the box. Build the module 39 high so its top and bottom cover the box, and either keep the seated module for closed-cover shots or offset its side skins by a hair. Say which in the part's notes.
- **Rear panel.** The openings are 71.5 x 36 (X 131 to 202.5). A true 73.5 x 39 front does not pass through: it must sit on the panel like the KIT-001 face plate (70.5 x 35, standing 1 proud at D 799), or the module front must be drawn as starting behind the panel. The handle in KIT-001 reaches D 812 (13 proud); the real handle stands about 34 proud, so D 833.
- **Left-right sense.** KIT-001 puts the fan disc at X 150 (towards the chassis centre) and the blue handle at X 172 to 196. The maker's unit has the fan on the left and the inlet and latch on the right as seen from its front. Seen from behind the rack, +X is on the viewer's left, so a module laid out like the maker's must be turned 180 degrees about its long axis to put the fan at X 150. Both ways up are used in real servers.
- **Fan size.** The KIT-001 fan disc is 26 across. A real 40 mm fan shows an opening of about 36 to 38.
- **Handle colour.** KIT-001 uses blue. That is a free choice (see the table above).
- **Card edge.** It would reach D 600.8 (611.8 - 11). Nothing in KIT-001 stands there: the GPU board ends at X 119.12, 10.9 short of the bay. A power distribution board with four card-edge sockets at D about 595 to 612 is the natural KIT-002 addition.

---

# Part 2. IEC 60320 C13 / C14 and C19 / C20, and the cords

The dimensioned standard sheets are in IEC 60320-3, which is sold, not public. Its public preview (S9) shows only the contents list (sheets C13, C14, C19, C20 for connectors and inlets; sheets E, F, I, J for the plug and outlet patterns). So no figure below was read from the standard itself. Pin spacings come from an encyclopaedia page and were confirmed by scaling makers' drawings. Pin cross-sections and cavity sizes were scaled from makers' vector drawings, using a dimensioned hole spacing on the same drawing as the ruler (35.5 for the C14 sheet, 42 for the C20 sheet). As a check, the same method returned the printed 53 x 30 flange, the 3.5 hole and the 6.3 countersink of the C20 sheet exactly.

Names: odd numbers are the cord-end connectors with sockets (C13, C19). Even numbers are the inlets with pins (C14, C20). A jumper from strip to supply has a C14-pattern plug at the strip and a C13 at the supply, or a C20-pattern plug and a C19.

## 2a. Dimension record

### 10 A family: C13 connector, C14 inlet

| name | mm | kind | source | read |
|---|---|---|---|---|
| Line and neutral pin centres | 14.0 | standard (secondary source) | S10; S11 gives 14.00 | T, V |
| Earth pin offset from the line-neutral axis | 4.0 | standard (secondary source) | S10; S11 gives 4.00 | T, V |
| Pin cross-section | 2.0 x 4.0, long side at right angles to the line-neutral axis | vendor-typical (one maker's drawing; the sheet fixes it but was not read) | S11 | V |
| Pin tip | chamfered to a flat of about 0.5 x 2.2 | vendor-typical | S11 | V |
| Pin length | 15 | choice. Not found in any source read |  |  |
| Inlet cavity | 24.2 wide x 16.2 high; the two corners on the earth side cut at 45 degrees, about 4 | vendor-typical | S11 | V |
| Cavity depth | 17 | choice. Not found |  |  |
| Inlet, ears left and right: flange | 44.7 x 22.4; holes 3.2 at 35.5; body 29.1 x 21.8 | vendor-typical | S11 | P, T |
| Same: depth | flange 3, then 16.5 behind the panel, 22 overall | vendor-typical | S11 | P |
| Same: panel cut-out | 29.6 (+0.2) x 22.6 (+0.2), corners R5, one side with 45 degree corners | vendor-typical | S11 | P |
| Inlet, ears top and bottom | flange 29.5 x 38; holes 3.2 at 28.2; cut-out 29.7 (+0.2) x 22.2 (+0.2) | vendor-typical | S12 | P |
| Inlet, sealed front-mount | flange 48 x 30; holes at 39; cut-out 29.5 (+0.2) x 24; 32.45 behind the panel | vendor-typical | S13 | P |
| C13 cord connector, rewireable: face | 28.7 x 21 | vendor-typical | S14 | P |
| Same: length | body 62; 87.5 with the cable guard | vendor-typical | S14 | P |
| Same: cable entry | 8.5 (3 x 1.0 mm2) or 10 (3 x 1.5 mm2) | vendor-typical | S14 | T |
| C13 nose that enters the inlet | 23.6 x 15.6 | choice: the cavity less 0.3 a side |  | M |
| Moulded C13 (as on bought cords) | body about 26 x 19 x 38, guard 25 | choice. No maker's drawing of a moulded connector was read |  |  |
| C14-pattern plug, rewireable: face | 28.7 x 20.8 | vendor-typical | S15 | T (drawing not viewed) |
| Same: length | body 55.5; 81.0 overall; cable 8.1 | vendor-typical | S15 | T |
| C13-pattern outlet, snap-in: bezel | 32.0 x 24.0 | vendor-typical | S16 | T (drawing not viewed) |
| Same: cut-out and depth | 28.0 (+0.2) x 21.0 (+0.2), R1.5 max; 22.1 behind the bezel plus 9.5 to 12.4 of terminal; panel 1.0 to 3.0 | vendor-typical | S16 | T |
| Rating | 10 A 250 V (IEC), 15 A 250 V (North America); pins to 70 C | standard (as stated by makers) | S11 | T |

### 16 A family: C19 connector, C20 inlet

| name | mm | kind | source | read |
|---|---|---|---|---|
| Line and neutral pin centres | 13.0 | standard (secondary source) | S10; S17 gives 13.0 | T, V |
| Earth pin offset | 8.0 | standard (secondary source) | S10; S17 gives 8.02 | T, V |
| Line and neutral pin cross-section | 5.0 x 2.0, long side parallel to the line-neutral axis | vendor-typical (one maker's drawing) | S17 | V |
| Earth pin cross-section | 6.0 x 2.0 | vendor-typical | S17 | V |
| Pin tip flat | about 2.8 x 0.5 | vendor-typical | S17 | V |
| Inlet cavity | about 29.2 x 21.1; two corners rounded, about R3.3 | vendor-typical | S17 | V |
| Inlet flange | 53 x 30, corners R6; holes 3.5 at 42, countersunk 6.3 x 90 degrees | vendor-typical | S17 | P |
| Inlet depth | flange 3; 26.0 to 29.0 behind the panel by terminal type; rear body 32.5 x 24.2 | vendor-typical | S17 | P |
| Inlet panel cut-out | 32.6 (+0.2) x 24.5 (+0.2), R3 max | vendor-typical | S17 | P |
| C19 cord connector, rewireable | body 29.8 x 23.0, length 57.0; 87.0 to 92.0 with the cable guard; cable 8 or 10 | vendor-typical | S19 | T (drawing not viewed; which figure is which is my reading) |
| C19-pattern outlet, snap-in: bezel | 42 x 34, R1.5 | vendor-typical | S18 | P |
| Same: depth and rear body | flange 3; 24.7 behind; 34.1 with terminals; rear body 37 x 29 | vendor-typical | S18 | P |
| Same: cut-out | 37.6 (+0.2) x 29.5 (+0.2), R5 max | vendor-typical | S18 | P |
| Same, screw type | flange 54 x 34, R6; holes 3.5 at 45 | vendor-typical | S18 | P |
| Rating | 16 A 250 V (IEC), 20 A 250 V (North America) | standard (as stated by makers) | S17 | T |

### Cords

| name | mm | kind | source | read |
|---|---|---|---|---|
| 3 x 16 AWG jumper cord, outer diameter | 8.64 | vendor-typical | S20 | T |
| 3 x 18 AWG jumper cord, outer diameter | 7.7 to 8.0 | vendor-typical | three makers' listings | Q |
| European 3 x 0.75 mm2 light PVC cord | about 6.5 (6.0 to 7.6) | vendor-typical | makers' listings | Q |
| European 3 x 1.0 mm2 | about 7.0 (up to 8.4) | vendor-typical | makers' listings | Q |
| European 3 x 1.5 mm2 | about 8.2 | vendor-typical | makers' listings | Q |
| Cable entries of rewireable connectors | 8 to 8.5, and 10 | vendor-typical | S14, S15, S19 | T |
| 3 x 12 AWG cord for a 20 A C19 lead | 10.5 | choice. Not found in any source read |  |  |
| Cord a classic CRPS server asks for | 16 AWG, 105 C, 13 A, 125 V | vendor-typical | S4 | F |
| Minimum bend radius | outer diameter times a multiplier; the only multipliers a cord maker names are 8 and 12 | vendor-typical. No standard figure was found | S21 | F |
| Bend radius to model | 8 x diameter: 65 for an 8 cord, 70 for 8.64, 80 for 10 | choice, from the line above |  | M |
| Jumper lengths to model | 1.0 and 1.5 m | choice (listed cords run from 0.6 to 3 m) |  |  |

## 2b. Must show

1. C13: a block nose with two corners cut at 45 degrees on the earth side, and three slots: two in line 14 apart, the third offset 4.
2. C14 inlet: the matching recess with the same two cut corners, and three flat bright pins 2 x 4.
3. C19: a larger, plainly rectangular nose, about 29 x 21, three slots with their long sides level, the earth slot centred 8 above.
4. C20 inlet: three flat pins lying level, 13 apart, the earth pin wider (6 against 5).
5. A black moulded body with a satin finish, a faint parting line along the sides and shallow finger hollows.
6. A tapered cable guard 25 to 30 long with deep cross ribs.
7. A round matt cord, 8 to 8.6 across on the 10 A lead and about 10 on the 16 A lead, visibly thicker on the big connector.
8. A faint repeated legend along the cord as plain dashes. No text.
9. A plain earth symbol and a small arrow moulded on the body. No ratings, no marks.
10. Bright nickel pins with chamfered tips, slightly duller at the roots.
11. On locking cords: a small sliding tab in one strong colour on the connector top.
12. Cords in feed colours where wanted (for example one colour per supply feed). This is practice, not a rule: a choice.
13. Cords laid in easy curves, never kinked, held in bundles by fabric straps.
14. At the strip end: the male plug, its pins inside a shroud.

## 2c. Distance version can drop

Slots and pins (keep a dark face). The cut corners on anything smaller than a few pixels. Guard ribs (keep a plain cone). Parting lines and symbols. Sweep the cord as an eight-sided tube with no legend. Keep the size difference between the two families, the cord colour and any locking-tab colour dot.

## 2d. Fit to KIT-001

- KIT-001 shows no inlet on its supplies: only a face plate, a blue handle block and a fan disc. A KIT-002 cord needs a target, so the inlet belongs to the KIT-002 supply module (Part 1).
- Rack frame: chassis depth D maps to rack depth D + 100. The supply face plane is at rack depth 899, the KIT-001 handle tip at 912, the strip's outlet face at 1074. That leaves 175 between the supply face and the strip face.
- A straight C13 with guard reaches about 71.5 behind the supply face (87.5 less an assumed 16 of insertion). A quarter bend at radius 69 then needs about 73 more: total about 145. It fits in 175 with about 30 to spare. At the strip, a straight plug (81.0 long) with the same bend also fits. Both bends cannot happen at the same place, but the two ends are 330 to 450 apart across the rack.
- The supplies are at the rear **right** (X 130 to 203.5) and the strip is at the rear **left** (X -245 to -195). Every cord therefore crosses the full width behind the chassis: about 350 to 420 sideways plus the height difference. It is legal and common, but it crowds the rear. A second strip at the rear right would be the natural KIT-002 answer. It would be a new part and does not change KIT-001.
- With a real 34 handle (rack depth 933), the cord and its guard stay clear: they leave the inlet beside the handle, not through it.

---

# Part 3. Vertical rack power strip (0U PDU)

No standard fixes the strip. OCP published one rack PDU specification (https://www.opencompute.org/documents/open-compute-specification-pdu-v0-92-pdf/, read T), but it describes a special unit for the first Open Rack with three trailing leads and one or two outlets, and it gives no body dimensions. Everything below is makers' practice.

## 3a. Dimension record

| name | mm | kind | source | read |
|---|---|---|---|---|
| Body width | 52 or 56 on managed units; 44 on slim units; 41 on a light 15 A strip. Range 41 to 56 | vendor-typical | S22, S23, S24, S25, S26 | F, T |
| Body depth | 52.5 to 53 on single-phase units; 57; 64 (78 at the deepest point); 75 on three-phase units; 40 on the light strip. Range 40 to 75 | vendor-typical | S22, S23, S24, S25, S26 | F, T |
| Depth at the breaker section | 87 on a body 52.5 deep | vendor-typical | S23 | T |
| Length | 1034 to 1475 (maker B), 1490, 1720 and 1750 (maker A), 1800 (light strip), 2032 (maker C, 48 outlets) | vendor-typical | S23, S22, S26, S25 | T, F |
| Length with screw-on end brackets | body + 44 | vendor-typical | S23 | T |
| Outlet count | 36 small + 6 large on 1490; 20 small + 4 large on 1750; 18 + 18 or 21 + 21 combination outlets on 1720; 24 on 1800; 48 on 2032 | vendor-typical | S22, S25, S26 | F, T |
| Small outlet bezel and cut-out | 32.0 x 24.0; cut-out 28.0 x 21.0 | vendor-typical | S16 | T |
| Large outlet bezel and cut-out | 42 x 34; cut-out 37.6 x 29.5 | vendor-typical | S18 | P |
| Outlet pitch | 44.45 (one per rack unit) for small outlets, long side across the strip | choice. No source read gives a pitch. Reason: it lines every outlet up with a rack unit, and it is close to what the counts imply (36 + 6 outlets on 1490 gives about 33; 20 + 4 on 1750 leaves room for breakers and a controller) |  | M |
| Dense pitch, if wanted | 30 | choice: bezel 24 plus a 6 web; near the 33 implied above |  | M |
| Large outlet pitch | 50 | choice: bezel 34 plus a 16 web for the thicker cord |  |  |
| Breakers | 2 x 20 A one-pole on single-phase units; 6 x 20 A on three-phase; 12 on a 63 A unit; hydraulic-magnetic type | vendor-typical | S22, S27 | F, T |
| Breaker body to model | 19 wide x 50 long rocker in a guarded recess | choice. No breaker drawing was read |  |  |
| Controller module | hot-swap module with a small screen, a reset button, a USB-C port, network ports, sensor ports and a chaining port | vendor-typical | S22 | F |
| Simple meter, on basic units | three-digit current readout that can be turned for vertical or horizontal reading | vendor-typical | S23 | T |
| Controller module to model | 52 wide x 150 long, screen 25 x 15 | choice. No dimension was read |  |  |
| Mounting buttons | two on the rear face, into keyhole slots in the rack; fixed with M4 flat-head screws; plastic or aluminium | vendor-typical | S22, S24, S28 | F, T |
| Button head | 9 across | vendor-typical | a seller's listing | Q |
| Button position | slides in a groove along the rear face, clamped with a 2.5 key | vendor-typical | S23 | T |
| Button spacing | 1555.75 (35 rack units) | choice. Reason: one cabinet maker's keyholes sit 7 rack units apart (311, 12.25 inch), so any multiple of 311.15 fits | cabinet maker's support notes | Q |
| Supply lead | fixed lead 3 m long; on maker B the entry turns through 330 degrees | vendor-typical | S22, S23 | F, T |
| Supply lead diameter | 14 for a 32 A single-phase lead | choice. Not read |  |  |
| Body material | anodised aluminium extrusion; outlet modules in moulded plastic; brackets in zinc-plated steel | vendor-typical | S23 | T |
| Colour | black most often; natural anodised on maker B; white and other colours offered | vendor-typical | S23, S25, S27 | T, F |

## 3b. Must show

1. A long extruded body, square-cornered with small radii, about 52 x 53 in section.
2. Moulded end caps, one of them carrying the supply lead through a gland.
3. Outlets in banks, each bank with its own colour of outlet body or of a small tab (colours match the breakers).
4. Small outlets with 32 x 24 bezels at an even pitch; a few large 42 x 34 outlets among them.
5. Breakers in a deeper section of the body (87 against 52.5), each a rocker with a coloured mark, behind low guard rails.
6. A controller module: small lit screen, two or three buttons, two network ports, a small USB port, two status lights.
7. On switched units, a tiny light beside each outlet.
8. A thick supply lead, 3 m, leaving one end, ending in a large round industrial plug in one strong colour (no marks).
9. Two mushroom buttons on the rear face, 9 across, on short necks.
10. A shallow groove along the rear face.
11. Plain numerals by each outlet and a bank letter or phase number by each group. Numerals and letters are generic and allowed.
12. An earth stud with a nut and a plain earth symbol.
13. One rating label as blocks of fine text. Generic blocks only.
14. Small flat-head screws at even spacing along the face plates.
15. Locking outlets: a coloured tab on each, or plugs with locking tabs (Part 2).
16. A satin black finish on the body, slightly glossier on the plastic outlets.

## 3c. Distance version can drop

Outlet slots (keep a dark rectangle in a coloured frame). Breaker rockers (keep one raised block per breaker). Screen content (keep a small lit rectangle). Numerals, label, screws, groove and buttons. Keep the body section, the bank colours, the breaker bulge, the lit screen and the supply lead.

## 3d. Fit to KIT-001

KIT-001 EIA rack (600 x 1200 x 2000, rack frame): one plain strip, plastic, 50 x 50 x 1600 at X -245 to -195, depth 1080 to 1130, Z 200 to 1800; a blue block 36 x 6 x 80 at Z 1700 to 1780; twelve grey patches 32 x 40 at 110 pitch from Z 300, on the face at depth 1074 to 1080, which looks towards the rack front.

- **Section.** 50 x 50 sits at the small end of the real range (52 to 56 wide, 52.5 to 75 deep): 4 to 11 percent under. It reads as a slim single-phase strip. Acceptable.
- **Length.** 1600 lies inside the real range (1490 to 1750 for a 42U rack).
- **Outlet count.** Twelve at 110 pitch is far fewer than real (24 to 48). Each 32 x 40 patch can hold one real small outlet (bezel 32.0 x 24.0). A real large outlet (bezel 42 wide) is wider than the patch but fits the 50 face with 4 a side.
- **A KIT-002 strip cannot sit in the same place** as the KIT-001 strip: that box is part of the rack mesh and stays. Options: (1) a KIT-002 strip that is larger in every direction and swallows the old box (56 x 56 x 1750 would, if centred on it and allowed 75 below Z 200 and 75 above Z 1800); (2) a KIT-002 strip at the rear right, mirrored, where the supplies are; (3) dress only: KIT-002 adds outlets, breakers and a controller as thin parts on the existing face. Option 2 also solves the cord crossing noted in Part 2.
- **Facing.** The KIT-001 outlet face looks forward, at the equipment. Real strips are mounted facing the rear door, the rack centre or the equipment; makers offer all three. No conflict.
- **Blue block.** It sits where a controller or breaker section would be. Its 36 x 80 face is smaller than a real controller module but in a believable place.
- **Clearance to the chassis.** The chassis rear panel is at rack depth 898 and the strip face at 1074. The strip overlaps the 19 inch zone in X (chassis body to X -219) but stands 176 behind it, so nothing collides; a chassis cannot be drawn out rearward, which is normal.

---

# Part 4. Open Rack V3, reference only

## 4a. Dimension record

### Rack and busbar (S5)

| name | mm | kind | source | read |
|---|---|---|---|---|
| Rack unit | 48 per OU (the rack also accepts 44.45 RU gear) | standard | S5 | T |
| Between inner vertical members | 543.4 ±0.98 | standard | S5 fig. 6.1.1 | D |
| Between shelf inner surfaces | 539.4 ±1.05 | standard | S5 | D |
| Front datum to busbar tip | 802.6 ±0.79 | standard | S5 | D |
| Front datum to the IT shelf stop | 789.00 ±1.04 | standard | S5 | D |
| Rack centreline to power contact | 3.0 ±0.88 | standard | S5 | D |
| Busbar: thickness of the laminated pair | 6.00 ±0.20 | standard | S5 fig. 6.3.1 | D |
| Busbar: each bar | 2.75 ±0.20 thick; tips offset 1.50 ±0.10; 45 degree lead-in, R2.00 and R1.00 | standard | S5 | D |
| Busbar: exposed length from the tip | 18.25 minimum | standard | S5 | D |
| Shroud: mouth | 20.00 ±0.35 | standard | S5 | D |
| Shroud: leading edge ahead of the bar tip | 8.80 ±0.20 (10.30 ±0.20 to the insulator tip) | standard | S5 | D |
| Shroud: earthed contact surface length | 24.00 ±0.50, and 22.0 minimum between the two surfaces | standard | S5 | D |
| Shroud: channel depth and overall depth | 27.05 and 61.76 (reference) | standard | S5 | D |
| Space kept for covers and hardware | 35.00 ±0.60 wide | standard | S5 | D |
| Busbar finish | silver plated; cover with 40 percent open area | standard | S5 | D |
| Nominal voltage | 51 V (46 to 52) or 54 V (52 to 56) | standard | S5 | T |
| Shallow rack option | 593.65 front datum to busbar tip; busbar 50.13 from the rack edge | standard | S5 fig. 6.2.1 | P |

### Busbar connector on a chassis (S7)

The drawing shows the part turned on its side. The installed sense below (long side level) is my inference from the 1 RU height limit and from the screw spacing; it is not stated in words.

| name | mm | kind | source | read |
|---|---|---|---|---|
| Flange, screw-mounted type | 55.0 x 29.7 | standard | S7 fig. 3 | D |
| Jaw block height | 25.20 | standard | S7 | D |
| Jaw tips behind the panel face | 29.85 | standard | S7 | D |
| Body inside the chassis | 18.80 (reference) | standard | S7 | D |
| Jaw mouth | 19.00 | standard | S7 | D |
| Busbar tip to the panel face when mated | 1.65 minimum to 5.30 maximum | standard | S7 | D |
| Contact reach | earth 21.25 minimum; power and return 20.90 minimum; sense contacts 1.30 and 2.80 | standard | S7 | D |
| Jaw lead-in | slot 6.50; 45 degrees; 4.01, 3.10 and 2.15; R0.20 | standard | S7 detail A | D |
| Mounting | two M3 screws 40.0 apart; washers 20 across x 1.0, fitted from outside; screw head up to 6.0 across x 2.5 high | standard | S7 | D, T |
| Panel cut-out, screw type | cross: arms 52.0 x 10.0 with R2.50; centre 26.0 x 29.2; top notch 9.0 x 4.5 | standard | S7 fig. 4 | D |
| Panel cut-out, toolless type | 52.6 overall; centre 31.5 x 29.2; arms 9.5 high; tabs 12.5, 9.4, 11.35, 9.25; 4.42 | standard | S7 fig. 6 | D |
| Toolless type body | 32.00 and 46.60, with a 5.50 locking tab | standard | S7 fig. 5 | D |
| Panel thickness | 0.90 to 1.32 | standard | S7 | T |
| Float | ±3 sideways, ±2 up and down; gathers 6.4 side to side | standard | S7 | T |
| Ratings | 100 A continuous on power; earth 64 A for 2 minutes | standard | S7 | T |
| Contact finish | power and sense: silver over nickel; earth: matt tin over nickel | standard | S7 | T |

### Power shelf and rectifier (S6, S8)

| name | mm | kind | source | read |
|---|---|---|---|---|
| Shelf | 537 ±0.5 wide x 46 high (44.8 ±0.5 body with 1.4 embossing) x 788.7 deep overall; body 728.2 | standard | S6 | T, D |
| Shelf: latch to rear, and latch to the busbar bracket rear | 719.5 ±0.5 and 787 ±0.8 | standard | S6, also drawn in S8 | D |
| Shelf: latch to stop | 720 ±0.5 (699 ±0.5 from the vertical latch) | standard | S6 | D |
| Rectifier bays | six, each 74.3 (+0.5 / -0.3) x 41.2 ±0.5 | standard | S6 | D |
| Monitor module bay | 49.5 ±0.5 x 40.4 ±0.5 | standard | S6 | D |
| Rectifier face | 73.5 ±0.2 x 40 ±0.2 (blank filler) | standard | S6 | D |
| Rectifier, maker's unit | 525 x 73.5 x 40 overall; body 520 ±0.8; latch to connector 513.5 ±0.5; handle at most 23 proud | vendor-typical | S8 | T, D |
| Handle protrusion limit | 23 maximum | standard | S6 | D |
| Shelf DC output connector | housing 36.0 x 69.0; at most 46.0 deep; jaw tips 29.85 from the panel; mouth 19.00; three M3 inserts on 8 bosses | standard | S6 | D |
| Shelf DC panel opening | 26.30 ±0.20 x 43.6 ±0.20 | standard | S6 | D |
| Shelf AC input connector | 79.20 x 14.60, seven pins of 3.18; cut-out 66.20 x 13.00 | standard | S6 | P |
| Rear details | hexagon-perforated panel; M5 earth nut; "+" and "-" marks at the output; latch tabs green | standard | S6 | D |
| Sheet | zinc pre-plated steel, 1.0 to 1.2 | standard | S6 | T |
| Capacity | six 3 kW rectifiers, 15 kW with one spare | standard | S6 | T |

## 4b. Must show

Busbar and connector:

1. One thin vertical blade on the rack centreline: two bars back to back, 6 thick together, with a thin dark insulator between them.
2. The blade is **silver-white**, not copper-coloured.
3. The two bar tips are stepped 1.5 and have 45 degree lead-ins.
4. A U-shaped steel shroud round the blade, mouth 20, reaching 8.8 past the bar tip.
5. A perforated cover over the shroud between gear positions.
6. The connector: a dark moulded block on the chassis rear panel, flange 55 x 29.7, fixed by two screws with large washers.
7. Two jaws reaching 29.85 behind the panel, mouth 19, each lined with bright sprung contact strips.
8. Three windows along each jaw showing the contact beams.
9. "+" and "-" moulded on the body.
10. A cross-shaped opening in the chassis rear panel, and a panel of small square perforations round it.

Power shelf:

11. A low, wide unpainted zinc-steel tray, 537 x 46, with long oval stiffening ribs pressed into the top.
12. Six rectifier fronts side by side and one narrow monitor module at one end.
13. Each rectifier: fan grille, fold-down handle and latch tab in green, one blue and one amber light by the handle, a bay numeral at least 4 tall.
14. The monitor module: network ports, lights, and a green knurled captive screw.
15. Rear: hexagon perforation, the output jaws in the centre, a blue seven-pin input connector each side, a sliding cover with a plain warning label, an earth stud.

## 4c. Distance version can drop

Contact strips and windows (keep two plain jaws). Bar stepping and the insulator line (keep one bright blade). Perforations (keep a darker panel). Rib embossing, bay numerals, lights. Keep the blade colour, the shroud, the jaw silhouette, the six-plus-one front rhythm and the green accents.

## 4d. Fit to KIT-001, and conflicts

KIT-001 Open Rack (600 x 1068 x 2286, 44 OU of 48 from Z 87): busbar drawn as **two separate copper-coloured bars** at X -14 to -4 and X 4 to 14, depth 800 to 826, with a plastic back at depth 826 to 834. KIT-001 Open Rack chassis (533.4 x 174 x 770): a plastic block X -21.5 to 21.5, Z 6.5 to 39.5, with copper pads at X 4 to 14 each side, depth 792 to 800; rear opening 44 x 34. The anchors `snap_busbar` meet at depth 800.

1. **Shape of the busbar.** Real: one laminated blade 6.00 thick on the centreline inside a 20 mouth shroud. KIT-001: two bars 10 wide with an 8 gap, 28 overall. These do not match.
2. **Colour.** Real bars are silver plated. KIT-001 uses copper colour.
3. **How the contact is made.** Real: the jaws straddle the blade and overlap it by about 24.5 to 28.2 (29.85 less 1.65 to 5.30). KIT-001: flat pads meet the bar faces end-on at depth 800. No overlap.
4. **Consequence.** A real-shape KIT-002 connector (mouth 19) cannot be pushed over the KIT-001 bars: its jaws, 9.5 each side of centre, would pass through the bars at X 4 to 14. Mounted on the KIT-001 chassis rear panel (depth about 769), its jaw tips would stop near depth 799, just short of the bars. So it can only "kiss" the KIT-001 bars, and it would cover the existing clip block, which is wider (43 against 29.7 high sense, 55 against 43 wide sense: check both directions when placing it).
5. **Depth.** Real tip of the blade: 802.6 behind the front datum. KIT-001 bar faces: 800. The 2.6 difference is within what the eye accepts.
6. **Advice.** Keep Part 4 as reference, as the task says. If a close-up of the Open Rack rear is ever wanted, a real-shape busbar and connector should be a matched KIT-002 pair with their own anchors, shown instead of, not on top of, the KIT-001 bars. That cannot be done without hiding KIT-001 geometry, so it needs a decision first.
7. **Power shelf.** It fits the KIT-001 bay: 537 wide in a 538 bay, 46 high in a 48 position. Its output jaws would meet the same problem as point 4.

---

# Disagreements between sources

1. **Supply height.** 39.0 ±0.4 on one maker's M-CRPS drawing (S2, D), 40.1 ±0.5 at its fan section, "40 mm" in the same maker's text (S3, T), 39 on the classic unit (S4, F), 39 on another maker's 3.2 kW unit (Q, https://filecenter.deltaww.com/Products/download/01/0101/Products-202410091400206667.pdf, not opened), 40 in cms/cast/kit.js, 38 in the KIT-001 geometry. Model 39.0 with a 40.1 front moulding.
2. **Card-edge thickness.** 1.60 ±0.13 on the RC4 drawings, corrected to 1.57 ±0.13 by the errata (S1). Use 1.57.
3. **Power pad naming inside one maker's papers.** The datasheet (S2) gives +12 V on A10 to A18 and B10 to B18. The reference note (S3) lists only A13 to A18 and B13 to B18. The pad drawn is one piece in both. Model one pad.
4. **Open Rack earth rating.** 65 A for 2 minutes in the base specification (S5), 64 A in the connector specification (S7). No effect on shape.
5. **Busbar shroud lead.** The rack drawing gives 8.80 ±0.20 from shroud edge to bar tip (S5). The test busbar in the connector specification shows 8.30 and 9.80 ±0.20 (S7 figure, a different part made for testing). Use the rack figure.
6. **Rectifier length.** 525 overall in the maker's text, with 520, 515, 513.5 and 508.5 on its drawing for different datums (S8). The shelf specification fixes the stop at 509.34 from the latch (S6). Model the body 520 and the latch-to-connector 513.5.
7. **C14 inlet cut-outs** differ by maker style: 29.6 x 22.6, 29.7 x 22.2, 29.5 x 24 (S11, S12, S13). They are three mounting styles, not a true conflict. The cavity and pins are common.
8. **Strip section.** Makers range from 41 x 40 to 56 x 75. KIT-001 uses 50 x 50.
9. **Two Open Rack connectors.** The shelf output connector (36.0 x 69.0) and the IT gear connector (55.0 x 29.7) are different parts with the same jaw mouth and reach. Not a conflict.

# Not verified

1. The **M-CRPS base specification text** was not read: every copy tried was over the fetch tool's 10 MB limit. So the following are not confirmed against OCP wording: the height, the handle and latch geometry, the latch colour, the status light rules, the inlet-by-rating rule, the pin names. They rest on one maker's papers (S2, S3).
2. My reading of the card-edge drawing (which stacked figure is tongue, pad or board) is an interpretation of the drawing, supported by the maker's 65.74 tongue and by the equal 1.64 margins. OCP's text does not confirm it here.
3. **No IEC 60320 standard sheet was read.** Pin spacings are from an encyclopaedia page. Pin cross-sections (2.0 x 4.0; 5.0 x 2.0; earth 6.0 x 2.0), tip flats and cavity sizes are scaled from single makers' drawings. Pin lengths and cavity depths were not found at all: the values given are choices.
4. Figures read only through the fetch tool's summary (F): all of S4 (classic CRPS: 39 x 74 x 185, 213, fans, 2 x 25 socket, cord 16 AWG), the maker A strip figures in S22, the maker C page S25, the bend-radius multipliers in S21.
5. Figures from search summaries only (Q): 18 AWG cord diameters 7.7 to 8.0; the European cord diameters; the 9 button head; the 7 rack unit keyhole spacing (https://www.se.com/ww/en/faqs/FA376728/ returned "not found" to the fetch tool); C14 on 60 wide M-CRPS units (https://www.hpe.com/us/en/collaterals/collateral.a00039982enw.html); the 2 x 25, 2.54 pitch socket listing (https://www.digikey.co.uk/en/products/detail/amphenol-cs-fci/10035388-102LF/5190208).
6. Text-layer figures whose drawing I did not view, so the pairing of number to feature is assumed: S15 (C14-pattern plug), S16 (small outlet), S19 (C19 connector).
7. Page-render readings (P) that were not re-read at full resolution: the 60 wide card edge, the shallow-rack figures, the shelf AC input connector, and the inlet and outlet sheets S11, S12, S13, S17, S18 (large clear figures, low risk).
8. Everything marked X (scaled from a raster drawing): fan zone 41.5, inlet zone 23.5, handle 34, latch lever 27, tongue position 4.6 and 3.4, status window.
9. The installed sense (which side is level) of both Open Rack connectors is inferred, not stated.
10. The status-light meaning table in S3 came out of the text layer scrambled. Only "two-colour, green and amber, at the front, and a lit handle" is relied on.
11. Not found at all: outlet pitch on any strip; breaker and controller module sizes; a 12 AWG cord diameter; a moulded (non-rewireable) connector drawing; the supply lead diameter of a strip; any strip with a stated button spacing.
12. Sources that could not be opened: three makers' classic CRPS sheets (server error, or over the size limit), one maker's M-CRPS sheet (redirects to a terms page), two cabinet makers' strip pages (refused or timed out).

# Method

- Public pages and documents were opened with the session's page-fetch and search tools only. Nothing was installed, bought or signed in to. No personal detail was put in any request.
- Where the fetch tool could not read a document, I read its text layer and viewed its drawings myself. Raster drawings were viewed at full resolution. Vector drawings were measured with a small script of my own that lists the drawn shapes of a page; each such drawing was scaled from one of its own dimensioned features.
- KIT-001 figures were read from tools/td_kit.py and cms/cast/kit.js. Nothing in KIT-001, the reference folder or the main checkout was written.
- The web tools stopped at a usage limit during this work and resumed later. The gaps that remain are listed above.
