# Evidence and planning tools

Mount alongside the existing Wave 3 and Wave 4 packages in an engine with migration 004. Prepare an isolated database using `python -m wave5.seed /path/to/copy.db`. It reads the Wave 4 data/rates.json baseline. Set ODC_DB_PATH to the copy before running pytest. On Windows install tzdata into the test environment for New York time.

## Interpretation

- Policy entries describe specific proceedings, filings and actions. Filter proposals separately from measures in force. Review dated records against the linked authorities. The December 2026 check received direct responses from 18 sources. The Atlanta council, Charlotte and New York Legislature pages were available in indexed public sources but rejected automated HTTP checks.
- Power sites use the ODC Matrix power layer and linked source material. Historic capacities are contextual. Regional project locations lack parcel precision. Coverage of a plant does not establish transmission access or surplus power.
- NYISO zonal LBMP uses the operator's published sign convention. Energy equals LBMP minus losses plus congestion. Preserve negative observations. A study baseline is a planning input, never a reading.
- Salary ranges reflect May 2025 US BLS occupation-level tenth and ninetieth percentiles. Employer offers and specialist jobs may differ.
- The screening model groups atlas records by city, state where available and country. Measured retail rates and modeled grid waits are separate from wholesale spot prices. The density and distance factors are proximity proxies. Unknown dimensions receive 50 of 100, with coverage reported separately. Never treat a missing rule as evidence of approval.

## Operation and checks

Mount wave5.router with the same database as Wave 4. Enable ODC_WAVE5=1 for shared search and market selection, and ODC_NYISO=1 for the 30-minute feed. ODC_EDGE_PEERS holds the explicit, comma-separated proxy addresses that overwrite the client header. Leave it empty on a standalone machine. The public route list describes application capabilities. Forward only its GET paths and the read-only JSON-RPC POST at /mcp. Strip credentials and cookies and cap request bodies at 16 KiB. Do not expose /verify POST. The default form exports locally.

Run the following from an isolated engine copy. Use a disposable database named odc_staging_staging.db, set ODC_DB_PATH and ODC_PREVIEW=1, and start the preview on loopback port 8099 with background work disabled. Only for this private test, enable ODC_EVIDENCE_POST=1.

```
python -m pytest -q tests/test_wave5_gauntlet.py tests/test_wave5_studies.py tests/test_protocol.py test_peeringdb_filters.py
```

The original regression file remains at the engine root. The HTTP suite requires a running server and checks cleanup of its temporary review fixture. Disable ODC_EVIDENCE_POST and restart the preview before testing the download path. With pypdf, Playwright and Edge installed on the QA workstation, connect loopback 18809 to the private preview. Run `python tests/browser5.py http://127.0.0.1:18809` for both viewport sizes. The public smoke check uses the same test and https://odcmatrix.com. It never submits a public correction.
