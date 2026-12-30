# Homepage and interior films

ODC-HOME-FILM-01 shipped on December 30, 2026. The later Conduit release `f0f66ae` retained the four films and published the new navigation.

| Page | First shot | Length | Primary action |
| --- | --- | --- | --- |
| [Homepage](https://odcmatrix.com/#from-grid-to-rack) | Rooftop | 24 seconds | Open the 3D engineer |
| [Pipeline](https://odcmatrix.com/pipeline.html) | Construction | 36 seconds | Jump to the pipeline |
| [Tools](https://odcmatrix.com/tools.html) | Switchgear | 36 seconds | Jump to the tool library |
| [AI Hub](https://odcmatrix.com/ai-hub.html) | Server aisle | 36 seconds | Jump to the introduction and guides |

The six supplied clips form the closing film. Construction, a server aisle and an optical switch extend it to nine shots. The interior pages share a single film and start its loop at 0, 12 and 24 seconds. **Watch film** opens the complete widescreen cut from the beginning. Both edits are silent. The source recordings remain outside the published tree.

The theme builder calls `add_feature` only on these pages. It retains the opening homepage tour, original page titles, article images, attribution and existing links. The AI Hub photo gallery attaches to its introduction below the hero. On the branch, the shorter engineering tours follow the Tools and AI Hub content. Rebuild the theme from its original CMS export. The feature refuses a second insertion into an already updated page.

## Publication checks

The film-only digest was `940cfc94494a2742c1bc7db743cd0940`. The Conduit digest was `f6dd947dc3c1ccd55c208deb0d494d0f`. The illustrated Built for panel changes only `index.html` and `brand/clips.js` in that export. Its digest is `ea34a3552c48676feeb23c78878e11e7`. The four inputs in order are `index.html`, `style.css`, `site.js` and `sitemap.xml`. The release check also verifies individual files, shared navigation assets and all 14 approved film files. Use a checkout with LF endings for the original film scripts and styles when verifying the exact release bytes.

Run `python cms/midnight/feature/check_home.py PATH_TO_VERIFIED_STATIC_SITE` before a later release. Stop and reconcile any drift. Run `python -m pytest cms/midnight/feature/test_film.py intelligence/conduit/test_catalog.py intelligence/conduit/test_credits.py` with the project dependencies and ffprobe available.

The live release used the existing website files as its starting point. The release added the four video encodes, eight WebP posters and the film stylesheet and script under `brand/feature/`. The original markup outside the hero regions and their two head references was verified byte for byte. No shared stylesheet, common script, sitemap, service, database, navigation or footer changed in this publication.

## Recovery

For an approved rollback, compare the current files to the last verified state first. Restore just the four original pages from the private pre-film backup if they have not subsequently changed. Otherwise reconcile the film blocks against the newer page versions. Verify the links, photo credits and organization-only footer. Retain the versioned media until older cached HTML no longer refers to it.
