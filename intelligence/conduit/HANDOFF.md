# ODC-10-CONDUIT

Codex prepared the changes on `wave10/conduit-navigation` from `f509279c009e30c21dcfbe849cbc93bae361ebfd`. The owner approved the organization credit and the homepage and interior films for production. The navigation, engineering drawings and remaining Wave 10 work stay on this branch. The default branch was left unchanged.

## What to retain

- Use **Tenshi Systems** alone for the organization credit. The two engineering footer templates live in `intelligence/wave3/wave3/__init__.py` and `intelligence/wave4/wave4/template.html`. The isolated credit change is `5e12f4d`. Keep the organization credit if reverting the rest of this feature.
- The destination list is in `intelligence/conduit/registry.py`. It contains 68 destinations plus the home link. The same header runs on the site, engineering pages, Studio, careers and forum. No held routes were added. Do not promote the broader staging branch.
- The published footprint is under `cms/`, `data/site/ai/`, `i18n/`, `intelligence/`, `static/` and `tools/`. For the exact path list run `git diff --name-status f509279 HEAD` on this branch.
- Keep all 65 drawings and the Batch 3 manifest byte-identical to `a8da50f`. There are 12 navigation previews, 47 catalog topics, four supplementary drawings and two silicon drawings. Keep the silicon page out of navigation until it ships. Use the inline renderer and preserve the film and photograph credits. Equipment films and cutaways are class illustrations. They do not increase the licensed product photo count.

## Film and cutover preparation

ODC-HOME-FILM-01 is complete. The [film notes](../../cms/midnight/feature/README.md) cover the approved four-page publication, current file checks and rollback. Check the live digest against `940cfc94494a2742c1bc7db743cd0940` before any further release. The previous pre-film digest has been superseded.

The feature branch includes the logo alignment fix and the cumulative Batch 3 drawings. All 35 overlapping drafts were retired. The technical pages and the header share the same content width. Internet exchanges and autonomous systems use separate RFC Editor sources in both the seed and the read-only catalog response. These changes remain in preview.

## Verified on the public site

On December 30, 2026, the two services received the credit change in both templates. The four private backups were verified before the edits. The direct application checks and the 24 public release checks passed. Of 72 public pages checked after the fix, none retained the old footer. All 39 previously affected samples now show the organization alone. Five public pages also passed in a browser at each of 1440, 1280 and 390 pixels wide. The frozen regression passed all four tests without a checksum change.

The default branch still predates this fix. Check both templates before any later publish, including a rollback. Applying a whole previous template from another release can undo this privacy change.

## Recheck before a release

1. Check for drift on the default branch and each live service. Keep an existing editor's lock intact. The engine's frozen filter test is at the root of its deployed working directory. Its SHA-256 is `5f67b9984f7e95a6b26a48e11a1d2466ef062fc8c5bd7883ba20554231093d31`. Verify it in place. No test substitute belongs in the source tree.
2. Each service rendering the navigation needs the `conduit` package and a copy of `cms/midnight/header.html` at `conduit/header.html` when installed outside this tree. Build the public atlas from the same projection as the web service. For an existing catalogue use `intelligence/conduit/atlas_ids.py` with the read-only public database, its catalogue and a fresh output path. Stop on mismatched records.
3. Rebuild the theme with `cms/midnight/apply_theme.py` and a matching, approved site export. Keep the entire exported `/static/` directory and its asset index together. Verify the edge serves the files, byte ranges, image types and script policies before changing traffic. Run the Studio suites, the SEO check and `tools/conduit_media/verify.py`.
4. In the assembled, isolated preview run `browser_matrix.py ORIGIN matrix.json --panels` and `browser_flows.py ORIGIN flows.json --media` in this directory. Run the public, parts-list and atlas browser suites with `ODC_TEST_ORIGIN` set to that loopback origin. Verify the organization footer, all three screen sizes, both paper sizes and the preserved Studio saves. The local preview uses public snapshots for some upstream responses. It cannot certify live routing or current feed freshness.

## Stop conditions

No further public release without owner approval. Before any approved cutover, check active jobs and capture consistent database, configuration and file backups with hashes. Follow the release procedure in [PRODUCTION.md](../release78/PRODUCTION.md). Bring up the engine before the site. Revert the site before the engine using the actual backups. A source commit is not a server backup.

Keep production accounts, enrollment, private files and moderator storage outside this job. Wave 11 activation depends on the verified live Wave 10 shell and separate data, rights and route checks. Leave it on hold.
