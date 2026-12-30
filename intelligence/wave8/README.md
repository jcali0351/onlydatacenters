# Wave 8A · Planetary twin staging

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
