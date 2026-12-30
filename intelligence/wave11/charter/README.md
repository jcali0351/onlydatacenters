# Charter review · 30 December 2026

**All three publication holds remain in force.** No publication, database promotion
or seed edits are part of this review. This is a source and software audit for
informational use. It provides no legal advice or representation.

| Held preview | Seed checks | HTTP 200 with text | Open review |
|---|---:|---:|---|
| /legal/tariffs | 18 | 18 | Terms, basis, applicability and effective dates |
| /legal/dockets | 11 | 10 | Six mapped documents for study, three contextual references, two excluded |
| /legal/foia | 50 states | 45 | Five failed reads and incomplete statutory cross-checks |

## Repeat the checks

Run from the intelligence directory with the project test environment. The
optional network refresh needs pypdf. Edge users can add `--channel msedge` to
the browser command.

```sh
python -B wave11/charter/audit.py --refresh
python -B -m pytest -p no:cacheprovider -q wave7/tests wave11/charter
python -B wave11/charter/draft_probe.py
```

`audit.json` binds each seed slug to its canonical payload digest, including the
exact URL and page anchor from `wave7/scripts/seed_wave7.py`. Each readable response
has the document SHA-256, byte count, UTC observation and extraction scope.
Shared documents are fetched once. Redirects, challenge pages, oversized files,
unsupported formats and invalid PDF responses fail closed. The separate
`alternates.json` captures potential replacement citations. The refresh only
replaces these two files. It does not write to SQLite or grant approval.

The text checks only locate words and numbers. They cannot attribute a date to
the correct section, distinguish a proposal from an order, or prove a deadline.
Page numbers are PDF positions starting at one. Selected pages can miss defined
terms elsewhere. Some PDFs have missing objects or unusual text encodings.
Use the recorded hashes to identify changes and review the original documents
visually before binding any approval to a seed and document pair.

## Tariff evidence

The scenario code estimates meter MW as IT MW × PUE and divides by power factor
for MVA. The seeds use 17 meter MW triggers and one meter MVA trigger. None
uses IT MW directly. Contract capacity, projected maximum, aggregate demand and
interconnection rights require different inputs. An entered IT load alone
cannot settle eligibility. The existing notice in `wave7/services/legal_math.py`
disclaims legal advice and representation. No state-specific mandated wording
has been independently cleared.

| Seed | Effective date in seed | Documentary review and remaining gap |
|---|---|---|
| va | 2027-01-01 | [Dominion GS-5 report](https://sustainability.dominionenergy.com/GS-5%20Large%20Load%20Rate%20Class%20Report.pdf#page=7) supports the stated future start. Obtain the complete filed GS-5 sheet for qualification, load factor and measurement periods. |
| nc | 2027-01-01 | [Duke announcement](https://news.duke-energy.com/releases/duke-energy-protects-customers-from-data-center-costs) describes a conditional agreement including 50 MW and 80% load factor. The seed lacks that second test. Require the issued schedule and date. |
| or | 2027-01-01 | [Pacific Power compliance filing](https://www.pacificpower.net/content/dam/pcorp/documents/en/pacificpower/rates-regulation/oregon/filings/advice-26-020/Advice_26-020.pdf#page=10) gives that start. Page 10 includes registered load or contract demand at 20,000 kW and restrictions on customer class and grouping. A single meter test misses the contract branch. |
| co | 2027-01-08 | [Xcel slide 49](https://s202.q4cdn.com/586283047/files/content_files/Xcel-Energy-Earnings-Presentation-Q3-2026.pdf#page=49) shows 50 MW and an expected decision, while the seed uses 25 MW. Require the final order for 26AL-0137E and its implementation sheet. |
| tva | 2026-10-01 | [EPB Schedule DC](https://static.epb.com/media/documents/EPB_LargeDataServiceRates_ScheduleDC_FINAL_111726.pdf#page=1) uses the larger of the two contract demands above 5,000 kW, with additional conditions. Check applicable rider, locality and date before extending this EPB schedule elsewhere. |
| oh | 2025-07-23 | [AEP Ohio DCT, pp. 113–116](https://www.aepohio.com/lib/docs/ratesandtariffs/Ohio/December_2026_Ohio_Power_Tariff_Book.pdf#page=114) distinguishes a single location from aggregated contracts over 25,000 kW. The calculator already steps its floor. Qualifying expansions, aggregation and original versus revised dates remain to reconcile. |
| tx | 2026-10-08 | [Texas Register, §25.194(b)](https://www.sos.texas.gov/sites/default/files/register/issue-edd7a0be-2026-10-02/html/October22026/Adopted%20Rules/16.ECONOMIC%20REGULATION.html) applies distinct 75 MW tests to new and expanded connections. Verify the date for that section and existing-load exceptions. |
| la | Missing | [Louisiana U-37882](https://lpscpubvalence.lpsc.louisiana.gov/portal/PSC/ViewFile?fileId=YlvEWLb%2FAa0%3D#page=35) is a project brief. Obtain a schedule before using 70 MW as a general threshold. |

All ten other seeds lack an effective date. Their exact URLs are in the seed
catalog under the following keys.

| Key | Source review |
|---|---|
| in | Indiana 46097 covers contract capacity and growth, including 70 MW single and 150 MW aggregate branches. |
| pa | PPL LP-6 includes single-site and group tests. Check service vintage and replace the pro forma reference with an operative sheet. |
| pge | The linked tariff index does not isolate the controlling Schedule 96 sheet. |
| ks | The Kansas commission announcement describes forecast load and expansion. Check the executed settlement and rate sheets. |
| mo | ET-2025-0184 is a case closure notice. Locate the approved rate tables. |
| mn | Xcel slide 49 describes Minnesota separately from Colorado. Locate the implementing schedule for M-25-289. |
| wi | The commission release discusses a 100 MW threshold. Require the order and customer eligibility terms. |
| ky | The Kentucky stipulation refers to contract MVA over 50 and an expected average monthly load factor above 85%. Meter MVA alone is insufficient. |
| ga | The media advisory uses wording above 100 MW. Resolve the inclusive seed boundary against the actual approved rule. |
| fl | The cited document describes anticipated monthly peak load. Confirm disposition and effective schedule before applying it. |

## Docket boundary

The held view, its data response, search entries and draft handoffs require a
matching seed slug, docket identifier and HTTPS document. The two Piedmont
agenda records identify separate proceedings [2026-007](https://piedmont-ok.gov/AgendaCenter/ViewFile/Agenda/_12072026-625#page=12)
and [2026-003](https://piedmont-ok.gov/AgendaCenter/ViewFile/ArchivedAgenda/_12072026-393#page=8).
Their punctuation differs from the seed. Louisiana U-37882 carries an
unverified applicant badge. Texas 58481 is a rule record. The [FERC docket notice](https://www.govinfo.gov/content/pkg/FR-2026-08-07/html/2026-16175.htm)
and [Commission report](https://op.europa.eu/o/opportal-service/download-handler?format=pdf&identifier=c8f853a8-b598-11f1-81de-01aa75ed71a1&language=en&productionSystem=cellar#page=1)
identify their documents. No project ownership is displayed.

The Wisconsin release, Virginia report and Arizona companion summary require
underlying filings. Mason returned 403 and the unrelated passenger transport
document returned 200. Both stay explicitly excluded. Verify any new mapping
against the primary record before adding it to the held list.

## State records and privacy

The first read returned 47 of 50. The saved repeat returned 45, including
36 with both a literal section key and records wording. AZ, IL, MI, MN, NH,
NY, PA, RI and WY returned readable documents without both signals. All 50
still need review of scope, recipient, eligibility, timing, fees, exemptions
and appeals. A section number alone can occur in unrelated material.

| State | Seed HTTP | Independent lead |
|---|---:|---|
| AK | 403 | [Department of Law APRA guidance](https://law.alaska.gov/doclibrary/APRA.html) was readable in web research. Automated GET also returned 403 for this alternate. |
| CO | 404 | [2026 Title 24](https://olls.info/crs/crs2026-title-24.htm), linked from the [Colorado Assembly download catalog](https://content.leg.colorado.gov/agencies/office-legislative-legal-services/2026-crs-titles-download). Section 24-72-203 found. |
| IA | 403 on repeat | [Iowa Legislature, chapter 22](https://www.legis.iowa.gov/docs/code/2026/22.html). Check amendments before relying on the annual edition. |
| KS | 404 | [Kansas Legislature, 45-218](https://www.kslegislature.gov/b2025_26/laws/045_000_0000_chapter/045_002_0000_article/045_002_0018_section/045_002_0018_k). |
| TN | 403 on repeat | [Comptroller guidance](https://comptroller.tn.gov/office-functions/open-records-counsel/open-meetings/frequently-asked-questions/tennessee-public-records-act-faqs.html) references 10-7-503. Confirm the operative text. |

After initial page load, the browser assembles letters using the page's
jurisdiction text and office checklists. There is no registered HTTP generator.
The browser probe uses an in-memory SQLite study and local assets with the
global header omitted. It checks all 253 supported combinations across 50
states, federal, EU and UK examples against the reference implementation.
It checks text escaping, download parity, an isolated copy operation, print
visibility, storage, cookies and network activity at 1440×900, 1280×712 and
390×844. Before release, repeat the privacy test with the complete deployed
shell and any analytics enabled. Local software checks cannot establish legal
accuracy or end-to-end production behavior.
