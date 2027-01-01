# Journal batch 02 manifest

Branch: `journal/batch-02`, based on `origin/main` at `5e432589785106774806155a65092886e8e0b00f`.
Batch 01 is not on `main`. This branch does not include the 13 batch 01 articles. It adds 14 library articles beside the Texas story already on `main`.
Source content: PR #8 commit `105f54b01c21ce1789069a4ec2fa2b2269868555`.
Publication date for all 14 articles: `2026-12-31`. Event dates are stored in `asOf` and `eventDate`. The page shows the event date as “As of”.
AI disclosure: main’s article template already appends `· AI-assisted editorial` to the byline and sets JSON-LD `creditText` to the same phrase. That disclosure was left in place.

## Status

READY: 14. HELD: 1.

The 15 candidates were the library stories with the strongest primary records: government publications, commission orders, ISO or utility filings, and company announcements. One candidate could not be checked against a primary document that this review could open.

## Held

### blog-colorado-puc-approves-xcel-data-center-tariff

- Status: HELD
- Reason: The Colorado PUC site refused the request, and no written final order was available. News reports describe a 25 MW threshold, 15-year contracts, and a $20.78/kW-month generation demand charge. Those figures were not confirmed from a PUC release or order that this review could read. The article was not published.
- Backfill: not added. 14 READY articles is inside the requested 10–15 range.

## Selection

Candidates reviewed, in the order of the primary record:

1. UK draft national policy statement — GOV.UK consultation and draft PDF
2. FERC order on PJM large-load rules — FERC order PDF
3. FERC Green Chile certificate — FERC order PDF
4. Texas PUC McCloud order — PUCT filing
5. Louisiana PSC / Entergy Meta infrastructure — Entergy release and LPSC docket report
6. ERCOT December reports — ERCOT PDFs
7. MISO LARS filing — FERC eLibrary accession and the filed transmittal text
8. CAISO board large-load decision — CAISO release, minutes, and presentation
9. PJM revised backstop filing — PJM filing PDF
10. Amazon / Constellation Calvert Cliffs — Constellation announcements
11. Google / Constellation PJM — Constellation and Google announcements
12. AEP third-quarter results — AEP release, presentation, Form 10-Q, and Wyoming release
13. AWS Trainium3SR — Amazon announcement
14. New York data center statute — governor’s release and Senate signing record
15. Colorado Xcel large-load tariff — HELD

## Tests

- `node tools/test-journal-release.js` with shells prepared from the live `news.html` and `index.html`: passed, `Verified 61 routes and normalized grouping, draft and schedule guards`. This branch carries the same test change as `journal/batch-01`: the Texas story is found by slug, and every published post is checked.
- `node tools/test-cms-blog.js` failed on the same live shells. The failure is the homepage `unlink()` round-trip already present on unmodified `main`. It is not caused by these articles.
- Local preview: `node tools/cms-blog.js` wrote the journal pages. All 15 article pages, including Texas, returned HTTP 200. Each new article included `· AI-assisted editorial`, “As of”, and publication date Dec 31, 2026. Referenced images returned HTTP 200.
- Not run: `tools/build_pages.py`, `tools/build_sitemaps.py`, and any CMS install.

## Duplicate and copy checks

Main publishes only `blog-texas-ai-data-center-powered-land-180-mw`. None of the 14 slugs collide with that post or with the 13 batch 01 slugs. The Texas post was left unchanged.

Article prose was compared with the PR #8 library drafts. Shared wording that remains is limited to short attributed quotations or official phrases, including the Constellation and CAISO quotations and the New York community-fund figure from the governor’s release.

## Merge note for Dot

`journal/batch-01` and `journal/batch-02` both start from `main` and both edit `data/editorial/posts.json` and `data/editorial/journal-routes.json`. Merge batch 01 first, then rebase batch 02, or combine the post lists. The image folders do not overlap. Both branches carry the same release-test fix.

## Publish steps for Dot

1. Review this draft PR. Do not merge until Dot decides.
2. After merge, publish in the existing order only when Dot approves: `python tools/build_pages.py`, then `python tools/build_sitemaps.py`, then the CMS installers.
3. Confirm `/blog.html`, each new article, and the new category and tag pages.
4. Do not publish the held Colorado article or the rest of the library in this batch.

## blog-uk-draft-national-policy-statement-data-centres

- Status: READY
- Headline: UK publishes a draft national policy statement for data centres
- Event date: 2026-10-28
- Publication date: 2026-12-31
- Category: Policy & community

Sources:
- https://www.gov.uk/government/consultations/draft-national-policy-statement-for-data-centres
- https://www.gov.uk/government/publications/draft-national-policy-statement-for-data-centres
- https://assets.publishing.service.gov.uk/media/6ae37e6183b993d8d93eb7d4/draft-national-policy-statement-for-data-centres.pdf

Images:
- Feature and figures use verified Wikimedia photos of Whitehall and Slough, plus an ODC Matrix chart of figures stated in the draft NPS.
- Dropped: library hero of the Palace of Westminster, because its licence and source were not recorded.

Removed or corrected:
- The library date of 29 October was replaced with the GOV.UK publication date of 28 October 2026.
- Computer Weekly was removed as a source. Capacity, queue, investment, and covenant figures were taken from the draft NPS.
- The claim that projects below 100 MW “will continue” only on the local route was narrowed: 100 MW is an indicative threshold for NSIP direction.

## blog-ferc-rejects-pjm-large-load-curtailment-plan

- Status: READY
- Event date: 2026-10-09
- Publication date: 2026-12-31

Sources:
- https://www.pjm.com/pjmfiles/directory/etariff/FercOrders/9207/20261009-er26-3515-000.pdf
- https://www.ferc.gov/news-events/news/commissioner-rosners-concurrence-pjm-interconnection-llc-er26-3515-000
- https://www.energy.gov/documents/notice-intervention-and-statement-position-united-states-department-energy

Removed or corrected:
- Utility Dive quotations from PJM and Jefferies were removed. They were not in the FERC order or the DOE filing.
- The library date of 13 October was replaced with the order date, 9 October 2026.
- Dropped: illustrative hero with no recorded licence.

## blog-miso-lars-fast-track-large-load-study

- Status: READY
- Event date: 2026-10-02
- Publication date: 2026-12-31

Sources:
- https://elibrary.ferc.gov/eLibrary/docinfo?accession_Number=20261002-5074

Removed or corrected:
- The filing is described as a proposal. FERC approval by 2 December was not verified in this review.
- Dropped: illustrative hero with no recorded licence.

## blog-amazon-constellation-calvert-cliffs-nuclear-ppa

- Status: READY
- Event date: 2026-09-30
- Publication date: 2026-12-31

Sources:
- https://investors.constellationenergy.com/news-releases/news-release-details/constellation-and-amazon-announce-20-year-power-purchase
- https://www.constellationenergy.com/about/locations/calvert-cliffs-clean-energy-center/amazon-and-constellation-agreement-to-add-clean-energy-at-calvert-cliffs.html

Removed or corrected:
- The 500 MW adjacent-campus figure, Quantum Frederick, the T. Rowe Price sale-leaseback, and the Fastnet cable dispute were removed. They were not in the Constellation announcements.
- Dropped: unverified hero and a chart that included the unverified 500 MW campus.

## blog-google-constellation-pjm-nuclear-gas-deal

- Status: READY
- Event date: 2026-10-06
- Publication date: 2026-12-31

Sources:
- https://investors.constellationenergy.com/news-releases/news-release-details/google-and-constellation-announce-landmark-agreement-bring-890
- https://www.googlecloudpresscorner.com/2026-10-06-Google-and-Constellation-Announce-Landmark-Agreement-to-Bring-890-MW-of-New-Nuclear-Capacity-to-PJM-Grid-as-Part-of-Long-Term-Power-Deal

Removed or corrected:
- The library headline called the package a nuclear and gas deal. The company announcements describe nuclear uprates and a PJM supply agreement. The gas characterization was removed.
- The share-price move and the 6.8 GW shortfall were removed. They were not in the company announcements.
- Dropped: illustrative hero with no recorded licence.

## blog-caiso-large-load-interconnection-rules

- Status: READY
- Event date: 2026-10-28
- Publication date: 2026-12-31

Sources:
- https://www.caiso.com/about/news/news-releases/caiso-board-advances-new-procedures-for-connecting-large-loads-quickly-and-reliably
- https://www.caiso.com/documents/final-iso-board-of-governors-general-session-minutes-oct-28-2026.pdf
- https://www.caiso.com/documents/decision-on-large-load-enhancements-presentation-oct-2026.pdf
- https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261116-5179

Removed or corrected:
- The claim that CAISO was the first of six operators to win board approval was removed. It was not in the CAISO materials.
- The 26,000 circuit-mile figure was removed.
- Board approval is distinguished from a FERC decision.
- Dropped: library hero with no recorded licence.

## blog-aep-30-percent-capex-hike-data-center-grid

- Status: READY
- Event date: 2026-10-28
- Publication date: 2026-12-31

Sources:
- https://www.aep.com/news/stories/view/12347/
- https://docs.aep.com/docs/newsroom/resources/earnings/2026-10/3Q26EarningsReleasePresentation.pdf
- https://www.sec.gov/Archives/edgar/data/4904/000000490426000072/aep-20260930.htm
- http://www.aep.com/news/releases/read/12314

Removed or corrected:
- The prior $33 billion transmission figure and $13 billion gas figure were not confirmed in the earnings release, so the chart was dropped.
- Piketon and Wyoming figures were taken from the Form 10-Q and the 14 October AEP release.
- Dropped: illustrative hero with no recorded licence.

## blog-pjm-revised-data-center-backstop-procurement

- Status: READY
- Event date: 2026-10-29
- Publication date: 2026-12-31

Sources:
- https://www.pjm.com/pjmfiles/directory/etariff/FercDockets/9962/20261029-er27-330-000.pdf
- https://elibrary.ferc.gov/eLibrary/docinfo?accession_Number=20261029-5227

Removed or corrected:
- The Jefferies estimate that the procurement could fall to 630 MW was removed. It is not in the filing.
- The ICF assessment was removed.
- Dropped: illustrative hero with no recorded licence.

## blog-texas-puc-el-paso-electric-500m-meta-gas-plant

- Status: READY
- Event date: 2026-12-03
- Publication date: 2026-12-31

Sources:
- https://interchange.puc.texas.gov/Documents/59076_196_1706738.PDF
- https://www.epelectric.com/news/texas-regulators-approve-el-paso-electrics-mccloud-generation-facility

Removed or corrected:
- The $10 billion and 1 GW campus figures were not in the commission order, so they were removed.
- The library date of 5 December was replaced with the order filing date, 3 December 2026.
- Dropped: illustrative hero with no recorded licence.

## blog-ercot-texas-data-center-queue-audit

- Status: READY
- Event date: 2026-12-10
- Publication date: 2026-12-31

Sources:
- https://www.ercot.com/files/docs/2026/12/10/ERCOT-Data-Center-State-and-Community-Impact-Report-2026-.pdf
- https://www.ercot.com/files/docs/2026/12/10/Batch_Zero_Verification_and_Audit_Report_2026-12-10-.pdf
- https://www.ercot.com/news/release/12102026-ercot-publishes-data

Removed or corrected:
- The library chart labeled 185 GW as backup capacity. ERCOT’s report says about 185 GW is total on-site nameplate capacity, of which about 93 GW is backup. The chart was dropped.
- The survey report and the Batch Zero verification are described separately.
- Dropped: library hero with no recorded licence.

## blog-louisiana-psc-entergy-5-2-gw-meta-gas-plants

- Status: READY
- Event date: 2026-12-16
- Publication date: 2026-12-31

Sources:
- https://www.entergy.com/news/metas-data-center-in-richland-parish-brings-4b-in-customer-benefits-set-to-save-entergy-louisiana-customers-an-average-of-100-annually-on-their-bills
- https://investors.entergy.com/investors/regulatory-and-other-information-1/regulatory-and-other-information/
- https://lpscpubvalence.lpsc.louisiana.gov/portal/PSC/ViewFile?fileId=j0BgSEfQQco%3D

Removed or corrected:
- The $16 billion total, the 4-1 vote, the $50 billion Meta investment, and the $480 million worst-case benefit were not confirmed in the Entergy release or the ALJ report used here, so they were removed.
- Unit count and 5,278 MW come from the docket report’s description of seven 754 MW units.
- Dropped: library hero with no recorded licence.

## blog-ferc-approves-gas-pipeline-oracle-project-jupiter

- Status: READY
- Event date: 2026-12-17
- Publication date: 2026-12-31

Sources:
- https://www.ferc.gov/sites/default/files/2026-12/CP26-80-000.pdf
- https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-3053

Removed or corrected:
- The library date of 21 December was replaced with the order date, 17 December 2026.
- The order refers to natural gas-fired turbines. The 2.45 GW Bloom fuel-cell description, the December 7 air-permit hearing, and the five-mile connector were not established from the FERC order, so they were removed from the factual claims.
- Dropped: library hero with no recorded licence.

## blog-aws-trainium3sr-graviton5-nitro-v7-reinvent

- Status: READY
- Event date: 2026-12-01
- Publication date: 2026-12-31

Sources:
- https://www.aboutamazon.com/news/aws/aws-trainium3sr-ai-inference-chip

Removed or corrected:
- heise online was removed as a source.
- Performance figures are identified as Amazon’s statements.
- Dropped: library hero with no recorded licence.

## blog-new-york-hochul-signs-data-center-moratorium-law

- Status: READY
- Event date: 2026-12-23
- Publication date: 2026-12-31

Sources:
- https://www.governor.ny.gov/news/governor-hochul-signs-nations-strongest-data-center-protections-law
- https://www.nysenate.gov/legislation/bills/2025/S10642
- https://www.assembly.state.ny.us/leg/?bn=A11560

Removed or corrected:
- The library date of 25 December was replaced with the Senate signing date, 23 December 2026. The governor’s announcement is dated 24 December.
- The posted Assembly bill text uses a 20 MW “large data center” definition and a one-year moratorium. The governor’s release describes a 36 MW hyperscale threshold and a six-month extension after the environmental survey. The article reports both and does not treat the earlier posted text as the final chaptered statute.
- Dropped: library hero of the State Capitol, because its licence and source were not recorded. Two verified photos remain.
