# Homepage and interior films

ODC-HOME-FILM-01 was completed on December 30, 2026. The owner approved only the new film sections on four public pages. The site navigation remains on the Wave 10 branch.

| Page | First shot | Length | Primary action |
| --- | --- | --- | --- |
| [Homepage](https://odcmatrix.com/#from-grid-to-rack) | Rooftop | 24 seconds | Open the 3D engineer |
| [Pipeline](https://odcmatrix.com/pipeline.html) | Construction | 36 seconds | Jump to the pipeline |
| [Tools](https://odcmatrix.com/tools.html) | Switchgear | 36 seconds | Jump to the tool library |
| [AI Hub](https://odcmatrix.com/ai-hub.html) | Server aisle | 36 seconds | Jump to the introduction and guides |

The six supplied clips form the closing film. Construction, a server aisle and an optical switch extend it to nine shots. The interior pages share a single film and start its loop at 0, 12 and 24 seconds. **Watch film** opens the complete widescreen cut from the beginning. Both edits are silent. The source recordings remain outside the published tree.

The theme builder calls `add_feature` only on these pages. It retains the opening homepage tour, original page titles, article images, attribution and existing links. The AI Hub photo gallery attaches to its introduction below the hero. On the branch, the shorter engineering tours follow the Tools and AI Hub content. Rebuild the theme from its original CMS export. The feature refuses a second insertion into an already updated page.

## Publication checks

The previous digest was `00a4a9ed45f16bddc29abb7386013d52`. The live digest after the films is `940cfc94494a2742c1bc7db743cd0940`. The four inputs in order are `index.html`, `style.css`, `site.js` and `sitemap.xml`. The read-only check also verifies SHA-256 for each page, the shared files and the Tools, Jobs and Films stylesheets. It compares all 14 film assets with their source bytes.

Run `python cms/midnight/feature/check_home.py PATH_TO_VERIFIED_STATIC_SITE` before a later release. Stop and reconcile any drift. Run `python -m pytest cms/midnight/feature/test_film.py intelligence/conduit/test_catalog.py intelligence/conduit/test_credits.py` with the project dependencies and ffprobe available.

The live release used the existing website files as its starting point. The release added the four video encodes, eight WebP posters and the film stylesheet and script under `brand/feature/`. The original markup outside the hero regions and their two head references was verified byte for byte. No shared stylesheet, common script, sitemap, service, database, navigation or footer changed in this publication.

## Recovery

For an approved rollback, compare the current files to the last verified state first. Restore just the four original pages from the private pre-film backup if they have not subsequently changed. Otherwise reconcile the film blocks against the newer page versions. Verify the links, photo credits and organization-only footer. Retain the versioned media until older cached HTML no longer refers to it.
