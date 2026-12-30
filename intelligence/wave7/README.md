# Wave 7D | Statute, tariff and covenant

This review branch contains the data layer and deterministic calculators. Its case studies are restricted to private preview until the source and compatibility review is complete. Run from this directory with Python 3.12, SQLite with JSON support and pytest.

```sh
python -m pytest -q tests/test_wave7_legal.py
python scripts/seed_wave7.py review.db
python scripts/seed_wave7.py isolated-examples.db --study
```

The first command checks the models and the approval boundary. The second queues source candidates. The third loads illustrative inputs into a separate empty database. Never connect that database to a public service. For a real integration test use an online SQLite backup of staging. Run the default seed twice and compare the existing tables and the candidate counts.

## Sources and review

The 18 load scenarios contain illustrative terms alongside references. Missing contract terms stay unknown. The 30 model clauses are original examples. The 53 records-request jurisdictions, other statutory entries and entity leads require review of dates, legal status and the relevant passage. A docket about an electricity rate alone cannot establish site ownership.

The optional `--check-sources` flag checks direct HTTPS responses against a closed catalog. It cannot approve a candidate. An offline reviewer must compare the exact document with the complete proposed row. Reject unsupported or estimated terms. Only after review, call `promote` with the candidate ID, SHA-256 of the stored UTF-8 payload and SHA-256 of the reviewed document. The code rechecks the document and refuses replacement, changed content or missing evidence. No signed-off records ship here.

## Integration

The current staging baseline has text facility keys and migrations through 005. Wave 7A owns six new tables and leaves facilities, event history, capex, the MCP registry and earlier migrations alone. A missing intermediate release must be reconciled before public cutover. The models return screening estimates. Emissions scenarios alone cannot establish a permit obligation. Keep request letters local. Only approved public model inputs and summaries belong in the exhibit ledger. Its digest verifies content integrity, not authorship.

Structured public-record synthesis and deterministic engineering/fiscal modeling for informational use—not formal legal advice or representation. Verify all figures against the cited primary docket or statute.

## Case studies on staging

Keep the engine snapshot separate from the examples database. Mount wave7.routers.wave7_legal.router in a private preview alongside Wave 4. Set ODC_PREVIEW=1 and ODC_LEGAL_STUDY_DB to the isolated examples path. Never point this setting to an engine database. The router refuses a mixed study database. With preview disabled, only reviewed rows from ODC_DB_PATH may be selected.

The study screens are /legal/tariffs and /tools/fiscal-ledger. POST requests to /api/v1/legal/tariffs/simulate and /api/v1/legal/fiscal-ledger are stateless calculations. Both use user-entered prices and planning horizons instead of pricing real contracts. The fiscal study keeps property on the rolls after a contract exit and shows steady-load energy intensity. No public tax rates are inferred. The review compares power costs under the same local tax assumptions.

Run python -m pytest -q tests for the model checks. With the staging instance connected to port 18809, run python tests/browser_studies.py for phone and desktop controls, sharing, threshold, chart, document and paper checks. Use pypdf, Playwright and Edge. No public deployment is included.

## Air, sound, agreements and filings

The new private routes are /tools/permit-physics, /legal/covenants, /legal/dockets and /legal/foia. The illustrative generator factors can be overridden. The model includes per-unit test and outage hours, other annual emissions and the selected engine count. Reported thresholds compare a scenario with a reference and cannot authorize operation. The lot-line chart is a simplified two-band screen. The EPA page is linked from the output.

Docket links certify no affiliation on their own. The editor sends the jurisdiction and authority category only. Recipient, project and date range are added locally in the browser. The download includes the primary reference and study notice. No drafts are sent or stored on the server. Run python tests/browser_records.py against private staging for interaction, network, theme, print and privacy coverage.

## Efficiency review and read-only developer preview

Set ODC_WAVE7=1 before importing the application to add the four legal functions to the six earlier public lookups in this review branch. Off by default. The Wave 5 integration files under intelligence/wave5 are required. Leave the public correction switch off. Override ODC_LEGAL_STUDY_DB only in a nonpublic preview with ODC_PREVIEW=1.

The annual worksheet under /legal/global-compliance calculates energy, water, reuse and renewable indicators from user-entered totals. It links to the relevant instruments. A size comparison is not a compliance determination. Regime rows remain illustrative. The eight XML scopes under /legal/rss use geographic filters on existing docket entries. They are not operator membership lists or live docket crawlers. The verification route and /verify?hash= accept the digest of a previously recorded exhibit. There is no automatic server storage of visitors' work, private requests, or submissions.

Run python tests/browser_efficiency.py with the earlier browser checks. Its dedicated verification fixture uses m.record_exhibit on the isolated examples database with the exact inputs in browser_efficiency.py. The signed-off source set, site-wide navigation review, the missing intermediate roadmap, authenticated delivery and additional publication workflows are still pending. Never cut over from the sample database.
