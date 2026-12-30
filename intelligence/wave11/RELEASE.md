# Wave 11 | Full Foundry and staged unlocks

**30 December 2026 · Local verification complete for the items below. Production cutover is on hold.**

## What is live

The homepage audience illustrations shipped with `6bbf5e5`. Main includes the direct merge of `28913c9` at `655bc52`. The navigation and movie release is `409392e8a72b5e3eb63a516d6fd65db48a563889`. Merging the two source files did not change the production database.

The visual release preserved the Conduit header, all 65 original SVG files and the Tenshi Systems credit. The five illustrated menus provide hover, click, keyboard and touch controls. The search shortcut has its own space. Three new silent films joined the existing library. The release added video to 53 destinations and retained the existing hero treatments on 16 others.

| Measure | Live during review | Isolated preview |
|---|---:|---:|
| Equipment records | 389 | 521 |
| Vendors | 16 | 73 |
| Dated price records | 5 | 453 |
| Verified product photos | 1 | 2 |
| Public openings | 404 | 423 |
| Employers with matching roles | 16 | 25 |
| Read-only tools | 6 | 20 |

Live counts came from [the public pulse](https://odcmatrix.com/api/v1/intelligence/pulse), [Careers](https://odcmatrix.com/api/v1/jobs) and [the protocol registry](https://odcmatrix.com/mcp). Job listings and the public pulse change over time. The tool preview ran on disposable fixtures. Only the hardware preview runs on port 18521.

## 11A · Equipment and procurement

- [x] [Project a clean catalog](verify_projection.py) from the 29 public rack records, the released equipment seeds, [the audited additions](load_foundry.py) and [42 additional models](extensions/). The catalog contains 28 compute systems and one standards reference remains in Rack Lab. Counts include planning cases and product families. Some manufacturers do not supply a unique order number.
- [x] Add 35 cooling, 37 UPS and power, 20 substation, 20 generation and 20 metering records. All 521 records passed the build checker. Foreign keys, integrity and FTS coverage passed.
- [x] Keep the five existing US store offers. Add six CDW prices after [checking reseller status](https://www.se.com/us/en/work/support/locator/apc-online-resellers/). Only four CDW listings showed stock. **Nine offers qualify for general estimates.**
- [x] Add 116 [Texas DIR schedule prices](https://dir.texas.gov/contracts/dir-cpo-6121), 206 [New York OGS prices](https://ogs.ny.gov/node/65091) and 120 [APC list prices](https://www.se.com/us/en/download/document/998-21937800_GMA-US/). The combined 453 records cover 331 distinct parts. State contracts use the existing public contract enum. The UI identifies the actual state. No federal contract is implied.
- [x] Keep scheduled amounts out of default totals. Test one opt-in price basis per bill, stock exclusions, partial totals, category shares, application links, lead-time display, stamps, CSV and JSON. Check the $279 PDU plus an unpriced XDU 1350. No lead time is inferred from a catalog listing.
- [x] Show the [Fayetteville transformer bids](https://www.faypwc.com/wp-content/uploads/2024/04/PWC2324061-Bid-Tab.pdf) as a dated historical comparison. Twelve 2.5 MVA unit bids can be viewed per unit or per MVA. The separate study contributes zero seller offers.
- [x] Test twelve silent category films, twelve on-demand 3D models, price comparisons, the Pareto plot, drawing exports, Spotter redaction and locally pinned equipment. Product photos and conceptual models have separate labels.
- [ ] Secure 148 more [eligible product photographs](photo-references/README.md). The six WebP derivatives represent two photos. Complete manufacturer-specific dimensions, rear connections and layer weights where evidence is missing.
- [ ] Obtain additional source-backed distributor, federal and engineering pricing where the item, units and effective dates can be verified. Keep Market Pulse closed until there are 24 observed months.

## 11B · Evidence and access

- [x] [Charter source audit](charter/README.md) covers 18 tariff candidates, 11 docket entries and 50 state sources. On the last refresh 18, 10 and 45 respectively returned readable HTTP 200 responses. Six docket entries have scoped study badges. The draft tool builds the letter locally. Tests compared 253 agency and jurisdiction combinations.
- [ ] Confirm exact legal triggers, effective dates, primary filings, state citations and the complete shell's draft privacy before releasing the three legal pages. A successful document fetch alone does not qualify a record.
- [x] The [PJM review](https://insidelines.pjm.com/pjm-dominion-review-large-load-transfer-event/) gives two steps whose sum differs from its overall estimate and the [NERC estimate](https://www.nerc.com/globalassets/our-work/white-papers/white-paper-large-load-disturbance-performance.pdf#page=13). The teaching case uses 4,069 MW and a rounded 73% first step. Ten RK4 scenarios matched across all 60,000 samples at 1 ms resolution.
- [ ] Resolve event calibration before publishing Grid Cascade. Model agreement cannot establish measured behavior.
- [x] [Careers review](../jobs/README.md) admits 27 feeds, with 25 employers supplying matching roles, 75 annual USD ranges and 21 commissioning roles. All 423 destinations and titles matched employer feed records. No application was submitted.
- [ ] Resolve [feed permissions](../jobs/source-review-2026-12-30.csv) and verify freshness before expanding the public board. The preview is below 800 roles and 60 employers.
- [x] Test the [20-tool registry](test_mcp_study.py), schema validation, documentation, repeated responses and field exclusion. It requires both private preview flags. Six tools remain the default. The forum uses a released entity allowlist with no private member lookup in the evidence tool. Markup returned 422. Invalid or repeated proof returned 403. Unreleased tariff tokens stay plain text.
- [ ] Test the complete registry against the integrated, reviewed projection before promotion. Keep the public route list unchanged until each route passes its source and HTTP gates. No change to account setup, moderator storage or invitations.

## Verification and release boundary

The primary Python run passed 615 tests. A separate disposable older-stack run passed 42 selected cases and 192 model scenarios. An initial browser transition error cleared on the isolated and full subset reruns. The private briefing, combined search and two full-CMS cases were outside that fixture. The original server filter suite passed four tests covering 21 assertions with SHA-256 `5f67b9984f7e95a6b26a48e11a1d2466ef062fc8c5bd7883ba20554231093d31`. The file is absent from the public checkout. A separate public check found zero excluded fields across 3,647 globe records.

All five Studio Node suites passed. The SEO check covered the packaged 4,370-page visual release. The live navigation review covered 207 screens across 69 destinations and 15 menu interaction cases. The local Foundry checks covered desktop, laptop, mobile and print, including 72 film runs, 48 filter changes and 36 cutaway runs. A separate browser pass exercised seven pages on the actual loopback server at all three sizes without console errors or horizontal overflow.

Run the following from the repository root in the project test environment with the intelligence directory on the Python import path. The schema tests use jsonschema 4.25.1. Browser checks use Playwright and Edge. Source refresh scripts require pypdf.

```sh
python -B intelligence/wave11/verify_projection.py
python -B -m pytest -q intelligence/wave11
python -B intelligence/wave11/browser_foundry.py
python -B intelligence/wave11/browser_media.py
python -B intelligence/wave11/browser_media.py --films
python -B intelligence/wave11/preview.py
```

The preview reads three public endpoints at startup and creates a temporary SQLite file. [Hardware](http://127.0.0.1:18521/tech/hardware), [Vendors](http://127.0.0.1:18521/tech/vendors), [Spotter](http://127.0.0.1:18521/spotter) and [BOM Studio](http://127.0.0.1:18521/tools/bom-studio) run locally. Other known navigation destinations open the public site.

**No Wave 11 engine or site cutover took place.** Recheck the remaining evidence, rerun the complete suites on isolated staging, and take a consistent database, configuration and file-hash backup before any production switch. Switch the engine first and the site second. On rollback restore the site first and the engine second.
