# Cooling and substation source checks

The nine linked OEM documents returned HTTP 200 on 30 December 2026 with redirects disabled. The listed model identifiers appear in each source. A changed digest calls for a new visual review. Product pages can change without a model revision.

| Manufacturer source and models | UTC observation | SHA-256 of full response |
|---|---|---|
| [CHx80](https://www.coolitsystems.com/cdu-product/chx80/) | 2026-12-30T18:35:19Z | `48501946549b11083af66e5d308318f5a004a3d14dd5f2b1d9e6c1cfad9ed1e1` |
| [AHx180](https://www.coolitsystems.com/cdu-product/ahx180/) | 2026-12-30T18:35:41Z | `97ce88040378c5f082bc51e9b5f347465c96dc5e4fb1484d090cfbc67af0f86a` |
| [AHx240](https://www.coolitsystems.com/cdu-product/ahx240/) | 2026-12-30T18:35:41Z | `c16e00f0d480939a8571ff48d1256f478cfe8eb3df7e07b85b0777e99193fffb` |
| [MCDU-4U, MCDU-10, MCDU-40, MCDU-50, MCDU-55](https://www.motivaircorp.com/uploads/files/brochures/CDU%20Nov2026%20Motivair%20by%20SE.pdf#page=5) | 2026-12-30T18:35:43Z | `880a4378b482e2eefba5a6caa49480120254fd8d9e34bb16857a35813ba2788a` |
| [CoolChip CDU 600, CoolChip CDU 2300](https://www.vertiv.com/globalassets/shared/vertiv-coolchip-cdu-family-data-sheet-sl-80005.pdf#page=2) | 2026-12-30T18:35:41Z | `c9e225a6ca4aa05b5850e12edf7596cdffc837d88bc6bb142425cd33fd57927c` |
| [SEL-2414](https://selinc.com/products/2414/) | 2026-12-30T18:35:20Z | `184cc65fcea3bb4fe24e8e8879085395a35dbf8af59c75598512d9916d829cd6` |
| [SEL-351](https://selinc.com/products/351/) | 2026-12-30T18:35:20Z | `0457d762f1a65b468dce3707699d4e1e2c84027d39d14ce2a3a2ea5051dc2cd5` |
| [SEL-451](https://selinc.com/products/451/) | 2026-12-30T18:35:41Z | `bf1654c846e097a1b3a9a07216edff369ccd7a6db26c7bfeef806e566bbdbd5d` |
| [SEL-487B](https://selinc.com/products/487b/) | 2026-12-30T18:35:20Z | `a6ebad2d748ddc8d38e26697be93cc1e08bf28b482e994ce5dd681a21be1b4d5` |

The Motivair November 2026 table on page 5 supplies both rating points for each model. The supply and return labels refer to 25% propylene glycol while footnote 1 refers to water. The catalog flags this discrepancy and retains the values as scenarios. The MCDU-10 uses the illustrated 21-inch variant. Its stated 4OU size has no assumed conversion to standard rack U.

The Vertiv SL-80005 table on page 2 supplies nominal ratings, dimensions and wet mass. The 600 kW and 2,300 kW cabinets require separate checks for concentrated floor loads. CoolIT lists 15 °C approach for the AHx180 and a two-rack application at 15 °C for the AHx240. The two air-cooled CDUs transfer heat into the room.

The four SEL products are protection or automation devices. They add no transformer capacity. Model names identify products for planning. No offer, orderable configuration or stock level is inferred.
