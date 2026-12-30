# ODC-10-CONDUIT

Conduit shipped on 30 December 2026 at `f0f66ae`. This revision includes the current static header, shared engine and forum navigation, the organization credit, homepage and interior films, illustrated catalog and interactive equipment tours. The previous main revision was `2822a42`.

## What to retain

- Every page ends with "© 2027 · Design by Tenshi Systems", linked to tenshisystems.com, and names no one else. The two engineering footer templates live in `intelligence/wave3/wave3/__init__.py` and `intelligence/wave4/wave4/template.html`. The isolated credit change is `5e12f4d`. Keep the organization credit if reverting the rest of this feature.
- The destination list is in `intelligence/conduit/registry.py`. It contains 68 destinations. `LINKS` in the same file adds Home (first) and Contact (last) to the desktop and phone menus and to search. Keep both. The same header runs on the site, engineering pages, Studio, careers and forum. No held routes were added. Do not promote the broader staging branch.
- The published footprint is under `cms/`, `data/site/ai/`, `i18n/`, `intelligence/`, `static/` and `tools/`. For the exact path list run `git diff --name-status f509279 HEAD` on this branch.
- Keep all 65 drawings and the Batch 3 manifest byte-identical to `a8da50f`. There are 12 navigation previews, 47 catalog topics, four supplementary drawings and two silicon drawings. Keep the silicon page out of navigation until it ships. Use the inline renderer and preserve the film and photograph credits. Equipment films and cutaways are class illustrations. They do not increase the licensed product photo count.

## Film and cutover preparation

The [film notes](../../cms/midnight/feature/README.md) cover the four-page publication. The subsequent Conduit build had digest `f6dd947dc3c1ccd55c208deb0d494d0f`. The illustrated homepage update brings it to `ea34a3552c48676feeb23c78878e11e7`. Use `cms/midnight/feature/check_home.py` against a verified website copy before another release.

The feature branch includes the logo alignment fix and the cumulative Batch 3 drawings. All 35 overlapping drafts were retired. The technical pages and the header share the same content width. Internet exchanges and autonomous systems use separate RFC Editor sources in both the seed and the read-only catalog response. These changes are live.

## Verified on the public site

On December 30, 2026, the two services received the credit change in both templates. The four private backups were verified before the edits. The direct application checks and the 24 public release checks passed. Of 72 public pages checked after the fix, none retained the old footer. All 39 previously affected samples now show the organization alone. Five public pages also passed in a browser at each of 1440, 1280 and 390 pixels wide. The frozen regression passed all four tests without a checksum change.

The navigation release passed 207 preview checks across 69 routes and three viewport sizes. On the public domain, all 69 destinations served the shared header and all four shared header assets passed. In fresh desktop, laptop and emulated phone sessions, Foundry opened the hardware index, Studio & Field opened the forum and the search returned a vendor. The old static header script remains available for cached pages. Keep the organization credit during any rollback.

## Recheck before a release

1. Check for drift on the default branch and each live service. Keep an existing editor's lock intact. The engine's frozen filter test is at the root of its deployed working directory. Its SHA-256 is `5f67b9984f7e95a6b26a48e11a1d2466ef062fc8c5bd7883ba20554231093d31`. Verify it in place. No test substitute belongs in the source tree.
2. Each service rendering the navigation needs the `conduit` package and a copy of `cms/midnight/header.html` at `conduit/header.html` when installed outside this tree. Build the public atlas from the same projection as the web service. For an existing catalogue use `intelligence/conduit/atlas_ids.py` with the read-only public database, its catalogue and a fresh output path. Stop on mismatched records.
3. Rebuild the theme with `cms/midnight/apply_theme.py` and a matching, approved site export. Keep the entire exported `/static/` directory and its asset index together. Verify the edge serves the files, byte ranges, image types and script policies before changing traffic. Run the Studio suites, the SEO check and `tools/conduit_media/verify.py`.
4. In the assembled, isolated preview run `browser_matrix.py ORIGIN matrix.json --panels` and `browser_flows.py ORIGIN flows.json --media` in this directory. Run the public, parts-list and atlas browser suites with `ODC_TEST_ORIGIN` set to that loopback origin. Verify the organization footer, all three screen sizes, both paper sizes and the preserved Studio saves. The local preview uses public snapshots for some upstream responses. It cannot certify live routing or current feed freshness.

## Stop conditions

No further public release without owner approval. Before any approved cutover, check active jobs and capture consistent database, configuration and file backups with hashes. Follow the release procedure in [PRODUCTION.md](../release78/PRODUCTION.md). Bring up the engine before the site. Revert the site before the engine using the actual backups. A source commit is not a server backup.

Keep production accounts, enrollment, private files and moderator storage outside this job. The Wave 10 shell is live. Wave 11 still requires separate data, rights, route checks and approval. Leave it on hold.
