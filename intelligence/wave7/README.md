# Wave 7A | Statute, tariff and covenant

This review branch contains the data layer and deterministic calculators. It registers no public routes. Run from this directory with Python 3.12, SQLite with JSON support and pytest.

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

The actual staging baseline has text facility keys and migrations through 003. Wave 7A owns six new tables and leaves facilities, event history, capex, the MCP registry and earlier migrations alone. A missing intermediate release must be reconciled before public cutover. The models return screening estimates. Emissions scenarios alone cannot establish a permit obligation. Keep request letters local. Only approved public model inputs and summaries belong in the exhibit ledger. Its digest verifies content integrity, not authorship.

Structured public-record synthesis and deterministic engineering/fiscal modeling for informational use—not formal legal advice or representation. Verify all figures against the cited primary docket or statute.
