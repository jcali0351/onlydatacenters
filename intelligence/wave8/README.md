# Wave 8 · Atlas, observations and engineering staging

Run these commands inside this folder using Python 3.12 and a **separate SQLite backup** with facilities(id,lat,lon). The tool never needs the production database.

```sh
python -m pip install -r requirements.txt pytest
python -m pytest -q tests
python scripts/ats_jobs_ingestor.py isolated.db
python scripts/pack_twin_binary.py isolated.db snapshots
python scripts/benchmark_twin.py
```

The importer registers a disabled catalog. A single explicit trial such as `python scripts/ats_jobs_ingestor.py isolated.db --pull ashby-crusoe` uses that board's public postings. Unreviewed records stay isolated. The deployed Careers feed has a smaller, separately reviewed allowlist. Never publish the review database. Federal API access requires USAJOBS_USER and USAJOBS_KEY. The direct employer adapter accepts a curated Schema.org posting page and honors its robots file. Large paginated returns are partial and never retire unseen jobs. Unknown or ambiguous coordinates stay unmatched. S12 is a hiring lead, not proof that a particular site will energize. Scores and engineering scenarios are illustrative, uncalibrated and unsuitable for structural, protection, investment or compliance decisions.

## Wire format

One immutable file pair per SHA-256. Resolve current.json once. Its full raw and compressed digests identify the respective HTTP representations. Header and records are both 32 bytes, little endian. Use the first eight SHA-256 bytes of the payload as a quick header check. The fourth unsigned short in the record carries the tier and PUE before the 32-bit node ID. Node zero is reserved. The persistent twin_facility_keys table maps numeric pick IDs to string site IDs. Retain it across rebuilds.

Missing values have distinct wire encodings. MW uses NaN, radar and price use -32768, probability uses 1023, divergence uses signed -32, quarter uses 255 and stage uses 15. Zero means unknown in PUE and region. Kp and alert count use 65535 when missing. Never infer active IT load from a site buildout value. The default projection includes coordinates and available convergence scores. Supply reviewed auxiliary readings explicitly through publish. The 100,000-site benchmark measures SQLite read, coordinate packing, compression, hashes, file writes, registry and manifest. It excludes fixture setup, upstream analysis and browser rendering.

## Input provenance

The initial employer selection adapts the [LastRoundAI ATS directory](https://github.com/fyrosofttech/lastroundai-hiring-data/tree/main/ats-directory) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The selection was filtered, grouped, checked against public employer endpoints and extended with other providers. Agency entries and the single-page structured data source require independent confirmation. A working response is not an endorsement or legal determination.

The models implement the supplied scenarios and separate the user-defined coefficients from measured facts. See [ACI 360](https://www.concrete.org/portals/0/files/pdf/previews/360r-10web.pdf) for factors outside the footprint illustration and [NASA thermal design notes](https://ntrs.nasa.gov/citations/20230001953) for thermal balance. No simulation grants approval for field installation.

## Private atlas preview

Use a private working copy with the earlier Wave 4 pipeline, Wave 5 layers and migration 008. Run `python -m wave8.scripts.build_twin /path/to/copy.db /path/to/new/folder` from the package parent. Set ODC_TWIN_RELEASE to the completed directory and mount wave8.routers.twin.router alongside Wave 3. The published projection excludes enrichment and private fields. A missing reading is distinct from zero. Location coverage stays fixed when scrubbing the annual MW series. The public pipeline supplies annual data between 2022 and 2030. Subsequent years after 2026 are scenarios. Power, network and policy locations are catalog markers. They imply no verified collocation rights or interconnects.

Visit /twin through private staging. The 1, 3, 4 and 9 keys control populated layers. Other sensor overlays and parcel geometry remain pending. Solar shading follows the NOAA equations linked in the method notes. The map stays idle until a state change and handles devices without WebGL 2 through a 2D renderer. It reads Wave 3's land, logo and font assets.

For the staging check, use Playwright and Edge. Forward the private preview to loopback port 18809 and run `python tests/browser_twin.py` from this directory. Test data for graphics load exists only in a separate browser canvas. An RTX 4070 ran the 1080 by 540 synthetic 100,000 point renderer at 59.9 FPS over 75 measured frames. Renderer CPU was 0.037 percent over a 4.01 second idle sample on the actual atlas. These machine-specific observations do not include live satellite, parcel or alert overlays.

## Regional observations

From the package parent, run `python -m wave8.scripts.cdse_sar_poller /path/to/radar` and set ODC_RADAR_RELEASE to that directory. An offline loader groups the [Copernicus Data Space STAC](https://documentation.dataspace.copernicus.eu/APIs/STAC.html) Sentinel-1 GRD returns by satellite, direction and relative orbit. It requires a footprint containing the reference point. An incomplete refresh retains the last manifest. Only the six referenced image files are served. Acquisition times are UTC. Monochrome is a browser display option.

On /orbital/sentinel the slider compares regional previews. The archive does not support parcel measurement, pixel registration or automatic change detection. Numerical examples in the separate radar lab come from user inputs. No calibrated openEO batch runs here. The /forensics/correlate exercise accepts 12 optional observations for a hypothetical project, shows per-channel changes and allows contrary evidence. It never grades an operator. Both studies use the Wave 5 version of the Wave 4 page shell and its study helpers. Both JSON POST operations are bounded, stateless computations on private staging. Run `python tests/browser_observations.py` from this directory against the same forwarded preview.

## Engineering studies

The same private router includes four stateless study pages. From this folder run `python -m pytest -q tests` with Node available for the independent grid worker comparison. Use `python tests/browser_labs.py` with Edge, Playwright and pypdf on the test host. The lab has no account or submission flow. Copy link includes only the scenario's number fields.

- /sim/grid-cascade uses an adjustable transfer case and a 1 ms browser integrator. Seven automated comparisons examine all 42,000 sample rows against a Python implementation. The scenario is inspired by a public PJM event. No claim of exact historical reconstruction or protection certification is made.
- /sim/scale-across reads the current atlas snapshot to estimate a distance and a synchronous optical ring. The selected endpoints stay on the device. No actual fiber path, vendor limits or site connectivity are inferred.
- /sim/800v-sst compares assumed end-to-end conversion efficiency and a two-temperature loop. The aggregate bars do not resolve the individual conversion stages. Nominal mass loading is educational. Never use a study marker as an operating or construction limit.
- /sim/frontier-arbitrage compares five hypothetical paths. Solar panels, compute and two-sided radiator mass enter the orbital crossover. Costs are examples and the model omits additional hardware. No investment advice.

The browser test prints one A4 and one Letter sheet for each scenario, exercises the desktop and narrow layouts, checks SVG labels, adjusts input presets, rejects bad submissions and verifies search and display modes. Keep this private until system-level and source checks are complete.

## Private job explorer

The /jobs/radar study indexes an approved snapshot from the existing public /api/v1/jobs feed. From the package parent run `python -m wave8.scripts.index_openings /path/to/openings.json /path/to/review8.search`, set ODC_REVIEW_OPENINGS to the resulting path and restart the private preview. Use `python tests/browser_openings.py` to exercise it. The existing /jobs/ board and its production timer stay independent. The study has no application intake, no direct employer posting and no link to the disabled feed candidates.

The builder checks every link against the 18 approved sources, uses atomic replacement and rejects records older than 72 hours. The read path checks freshness again. Counts and midpoint bands are for the current filters. Only an explicitly disclosed annual USD salary is included. Buttons point to related learning exercises by role family. Counts do not imply geographic scarcity. Do not combine unreviewed employers with this public source.

## Private environmental monitor

Run `python -m wave8.scripts.swpc_hazard_sync /path/to/review8.observations` from the package parent, set ODC_REVIEW_WEATHER to that path and visit /live/nerve on the preview. This test batch has no recurring job. When a later batch replaces the file, /api/v1/stream publishes the latest complete observation set to connected clients with an event ID. Reconnecting clients can suppress a duplicate with Last-Event-ID. A connection lasts up to five minutes before the browser reconnects. The view pauses on background tabs and has a manual pause button. Check it with `python tests/browser_observatory.py`.

The [USGS earthquake summary](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) may include rounded events below the nominal cutoff. The import counts only earthquakes with raw magnitudes at or above 2.50. Distances are straight-line catalog proximity counts. Displayed Kp intervals come from the [NOAA SWPC planetary index](https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json). The [National Hurricane Center file](https://www.nhc.noaa.gov/CurrentStorms.json) is dated by its modification header. The preview labels old and missing files separately. A stale file cannot establish storm conditions. There is no outage inference, local emergency warning or automated public alert. No network routing, drought or cone layer is included in this preview.
