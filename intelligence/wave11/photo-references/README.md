# Equipment photo review

The staged manifest contains two distinct product photographs. Their six WebP files represent three display widths per photograph. The target of 150 still needs 148 more verified images.

## Matched originals

The [approved manifest](../../wave8/data/media.json) records original URLs, file hashes, reuse terms and credits. The two sources are [Cisco Nexus N9K by Antonio Kless](https://commons.wikimedia.org/wiki/File:Cisco_Nexus_N9K.jpg) and [Ubiquiti USW Aggregation by Yelderberry](https://commons.wikimedia.org/wiki/File:Ubiquiti_USW_Aggregation_2022-06-08_1.jpg). Both are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The derivatives retain this license. Conversion removed metadata and resized the originals to 480, 1200 and 2400 pixels wide.

Yelderberry identifies the switch as USW Aggregation. The front panel in the 4032 × 3024 photograph shows the two rows of four SFP+ slots on the right and the display on the left. [Ubiquiti's USW-Aggregation product record](https://store.ui.com/us/en/products/usw-aggregation) confirms the model, port count and layout. Its store images were used only to compare hardware.

The Commons API returned the approved license and original file path for both sources. Each retrieved original matched its SHA-256 and reproduced all three staged files byte for byte. To repeat the comparison from the repository root with Pillow installed, use fresh scratch folders.

```sh
python intelligence/wave8/scripts/hardware_media_sync.py ../raw-equipment --commons-api --output ../verified-equipment
python -m pytest intelligence/wave11/test_hardware_media.py
python intelligence/wave11/browser_media.py
```

## Candidates held out of the gallery

| Source | Reason to hold |
| --- | --- |
| [Nvidia DGX GB200 by Pokiiri](https://commons.wikimedia.org/wiki/File:Nvidia_DGX_GB200.jpg) | The 1348-pixel original width cannot supply a native 2400-pixel view. |
| [CSCS Alps photo 1](https://commons.wikimedia.org/wiki/File:CSCS_Supercomputer_Alps_1.jpg) and [photo 2](https://commons.wikimedia.org/wiki/File:CSCS_Supercomputer_Alps_2.jpg) | [CSCS identifies the system as HPE Cray EX](https://www.cscs.ch/computers/alps/). Both originals are only 1200 pixels wide. |
| OLCF at ORNL, Frontier HPE Cray EX [1](https://commons.wikimedia.org/wiki/File:Frontier_Supercomputer_(1).jpg), [2](https://commons.wikimedia.org/wiki/File:Frontier_Supercomputer_(2).jpg), [3](https://commons.wikimedia.org/wiki/File:Frontier_Supercomputer_(3).jpg) and [4](https://commons.wikimedia.org/wiki/File:Frontier_Supercomputer_(4).jpg) | The source pages list CC BY 2.0. The importer can read CC BY, but the release brief restricts Commons publication to CC0 or CC BY-SA. |
| [Caterpillar generator by Bryansfiles](https://commons.wikimedia.org/wiki/File:Cat_Gen-Set.jpg) | The caption does not identify a specific equipment model. |

## Where additional photographs could come from

The highest-volume groups in the local catalog are the [APC enclosures](../../wave8/data/netshelter.json) and [Arista optics and cables](../../wave8/data/arista.json). Ask these manufacturers for a SKU-to-file index, masters at least 2400 pixels wide and written clearance covering local storage, resizing, WebP conversion and attribution. Record the permission and credit URL for each asset. A family image cannot establish the exact part number or cable length of every variant.

For field photographs, confirm the photographer's permission and exact model before accepting a scrubbed master. Spotter pins express a visitor's equipment selection and confer no usage rights. Keep individual source evidence separate from the public image files. Count only distinct approved photographs after the near-duplicate check.
