# Journal batch 03 manifest

Branch: `journal/batch-03`, based on `origin/main` at `5e432589785106774806155a65092886e8e0b00f`.
Batches 01 and 02 are not on `main`. This branch does not include those articles. It adds 14 library articles beside the Texas story already on `main`.
Source content: PR #8 commit `105f54b01c21ce1789069a4ec2fa2b2269868555`.
Publication date for all 14 articles: `2026-12-31`. Event dates are stored in `asOf` and `eventDate`. The page shows the event date as “As of”.
AI disclosure: main’s article template already appends `· AI-assisted editorial` to the byline and sets JSON-LD `creditText` to the same phrase. That disclosure was left in place.
Release test: this branch carries the same `tools/test-journal-release.js` change as batches 01 and 02.

## Status

READY: 14. HELD: 1.

Excluded before selection: the Texas story on `main`, the 13 batch 01 articles, the 14 batch 02 articles, and the held Colorado tariff article.

## Held

### blog-ohio-dewine-signs-data-center-reform-tax-law

- Status: HELD
- Reason: The Ohio House page lists HB 176 as enrolled and sent to the governor, and the enrolled text is public. News reports say Governor DeWine signed it on 31 December 2026. The governor’s news page, checked for this batch, does not list that signing. The signature was not confirmed from an official source, so the article was not published.
- Backfill: not added. 14 READY articles is inside the requested 10–15 range.

## READY articles

1. `blog-amd-instinct-mi400-mi455x-helios-racks` — AMD newsroom, 12 November 2026. Event date 2026-11-12.
2. `blog-nvidia-cisco-pluggable-optics-ai-factories` — Cisco and NVIDIA newsrooms, 12 October 2026. Event date 2026-10-12.
3. `blog-chemours-faizeon-two-phase-liquid-cooling` — Chemours release, 2 November 2026. Event date 2026-11-02.
4. `blog-equinix-q3-2026-record-bookings-533m` — Equinix release and Form 10-Q, 28 October 2026. Event date 2026-10-28.
5. `blog-digital-realty-q3-2026-revenue-backlog` — Digital Realty release, 29 October 2026. Event date 2026-10-29.
6. `blog-microsoft-q3-earnings-25-year-data-center-life` — Microsoft Form 8-K and Form 10-Q, 28 October 2026. Event date 2026-10-28.
7. `blog-firstenergy-26-gw-data-center-pipeline` — FirstEnergy release and Form 8-K exhibit, 27 October 2026. Event date 2026-10-27.
8. `blog-nerc-ai-data-center-reliability-standards` — NERC board adoption 26 October 2026 and FERC filing 16 November 2026. Event date 2026-10-26.
9. `blog-tva-1-7b-data-center-deal-large-load-tariff` — TVA SEC subsequent-events note and August board resolution. Event date 2026-11-10.
10. `blog-spp-22-8b-transmission-plan-colorado-expansion` — SPP release and board minutes, 17 November 2026. Event date 2026-11-17.
11. `blog-texas-approves-amazon-vistra-nuclear-colocation` — PUCT order in Docket 59399, filed 11 December 2026. Event date 2026-12-11.
12. `blog-loudoun-county-pauses-new-data-center-applications` — Loudoun County notices, 17–18 November 2026. Event date 2026-11-17.
13. `blog-amazon-cdm-smith-mississippi-reclaimed-water` — CDM Smith announcement, 16 December 2026. Event date 2026-12-16.
14. `blog-europe-eesc-data-center-waste-heat-recovery` — EESC opinion adopted 16 December 2026. Event date 2026-12-16.

## Removed or corrected

- AMD performance figures are identified as AMD’s own test results.
- Cisco’s announcement is described as a plan. No ship date was added.
- Chemours chemical-formula guesses from trade press were not used. The release does not name the testing laboratory.
- Microsoft’s library headline said data centers can last 25 years. The Form 10-Q reviewed here does not state that change, so the claim was removed. The slug was kept so the library identity stays stable.
- FirstEnergy’s 7.9 GW contracted figure is separated from the exhibit’s 26,950 MW cumulative 2036 contracted-and-pipeline total.
- NERC board adoption is distinguished from FERC approval. The standards were filed and remain pending.
- TVA’s securities note does not name the customer. No customer name was added.
- SPP’s $23.7 billion notice-to-construct portfolio is distinguished from the minutes’ approximately $22.8 billion subset.
- The Texas order does not use the later trade date of 22 December. The order filing date is 11 December 2026.
- The CDM Smith announcement does not give the Canton campus megawatt size. That figure was not added.
- The EESC opinion is described as advisory.

## Images

Every published image is a Wikimedia Commons file whose licence and artist were checked through the Commons API. Library heroes, charts, and maps without a verified licence were dropped. Captions carry the Commons credit and licence.

Posts with fewer than three images, because the remaining library images were unverified heroes, charts, or maps:

- Digital Realty: 1 verified photo
- SPP: 1 verified photo
- Texas Comanche Peak: 1 verified photo
- Equinix: 2 verified photos
- Microsoft: 2 verified photos
- FirstEnergy: 2 verified photos

Each of those posts still has a feature image.

## Tests

- `node tools/test-journal-release.js` with shells prepared from the live `news.html` and `index.html`: passed, `Verified 72 routes and normalized grouping, draft and schedule guards`.
- `node tools/test-cms-blog.js` failed on the same live shells. The failure is the homepage `unlink()` round-trip already present on unmodified `main`.
- Local preview: `node tools/cms-blog.js` wrote the journal pages. All 15 article pages, including Texas, exist. Each new article includes `· AI-assisted editorial` and “As of”. Referenced images exist on disk.
- Not run: `tools/build_pages.py`, `tools/build_sitemaps.py`, and any CMS install.

## Duplicate and copy checks

None of the 14 slugs collide with the Texas story, the 13 batch 01 slugs, or the 14 batch 02 slugs. The Texas post was left unchanged. Article text was rewritten from the primary records rather than copied from the library drafts.

## Merge order for Dot

`journal/batch-01`, `journal/batch-02`, and `journal/batch-03` all start from `main` and all edit `data/editorial/posts.json` and `data/editorial/journal-routes.json`. Merge in this order: batch 01, then batch 02, then batch 03, rebasing each later branch after the previous merge. The image folders do not overlap. All three branches carry the same release-test fix.

## Publish steps for Dot

1. Review this draft PR. Do not merge until Dot decides.
2. After merge, publish in the existing order only when Dot approves: `python tools/build_pages.py`, then `python tools/build_sitemaps.py`, then the CMS installers.
3. Confirm `/blog.html`, each new article, and the new category and tag pages.
4. Do not publish the held Ohio article, the held Colorado article, or the rest of the library in this batch.
