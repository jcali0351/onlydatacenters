# ODC Matrix public release · 30 December 2026

[Tools library](https://odcmatrix.com/tools.html) adds 14 destinations. [Capacity atlas](https://odcmatrix.com/twin), [hardware](https://odcmatrix.com/tech/hardware), [vendors](https://odcmatrix.com/tech/vendors), [parts lists](https://odcmatrix.com/tools/bom-studio) and [Earth monitor](https://odcmatrix.com/live/nerve) are live. The full list is in `intelligence/release78/public-routes.json`. Paths below are relative to `intelligence/` unless stated otherwise.

## What was released

- Planning tools use `wave7/routers/wave7_legal.py`, `wave7/routers/public_records.py`, `wave7/services/legal_math.py` and `wave7/scripts/public_lessons.py`. These are classroom examples and calculators. The tariff, docket, FOIA and grid replay pages remain unavailable.
- Hardware uses `wave8/migrations/008_hardware_vendor_foundry.sql`, `wave8/scripts/seed_hardware.py`, `wave8/scripts/hardware_media_sync.py`, `wave8/routers/foundry.py`, `wave8/services/hardware_compat.py` and `wave8/static/workshop.js`. The public snapshot has 389 records across eight categories, 16 vendors, 29 rules, five published offers and one licensed photograph in three sizes. A priced subtotal can exclude unpriced items. The full vendor, photography and historical pricing goals remain open.
- The atlas uses `wave9/migrations/009_wave9_planetary_twin.sql`, `wave9/scripts/build_twin.py`, `wave9/scripts/pack_twin_binary.py`, `wave9/routers/twin.py`, `wave9/templates/twin.html` and `wave9/static/js/wave9-twin-gl.js`. There were 3,647 located sites at release. The evidence lab is a teaching scenario. The radar archive uses regional previews. It does not establish project activity.
- Observation and simulation pages use `wave9/routers/observations.py`, `wave9/routers/observatory.py`, `wave9/routers/labs.py`, `wave9/services/labs.py` and `wave9/services/wave9_physics.py`. Scheduled jobs refresh weather and seismic observations, FAA obstacles, regional radar imagery and sampled routing data.
- The Tools library source is `cms/midnight/tools/tools.js` at the repository root. The CMS combines it with an hourly model and a rates snapshot. Existing Careers, forum, and MCP handlers keep serving their original routes. No job feeds or account writes are enabled by the new service.

## Release boundary

`release78/public.py` and `release78/public_caddy.py` share the same public route list. Only published reads and stateless calculator requests are routed to the additional loopback service on the existing engine server. No replacement of the original engine or its database was required. The broader release remains gated.

Build from a consistent backup in a fresh release directory. The source packages under `wave3/wave3/` and `wave4/wave4/` go at `wave3/` and `wave4/` in the release. For an import check in the repository, add `intelligence/`, `intelligence/wave3/` and `intelligence/wave4/` to the Python module path. Run `python -m release78.project_public /path/to/backup.db` and `python -m wave7.scripts.public_lessons public.lessons` in the release. Neither script needs a writable connection to the source. The atlas and public data files are runtime artifacts, excluded from Git.

`release78/systemd/` contains service templates. Substitute the release and dependency directories for `@RELEASE@` and `@LIB@`. The web service only reads the public data projection and observations. The four timer services have a separate writable observations directory. `release78/public_cutover.py` runs from a timestamped backup directory on each host. It checks the original files and candidate hashes before changing traffic and restores the original files if verification fails. The Tools asset hashes are specific to this release. For a rollback, restore the site before the engine.

## Observed checks

| Check | Result |
| --- | --- |
| Planning tools | 51 tests passed |
| Hardware, physics, atlas, labs and observation feeds | 79 tests passed, including the JavaScript worker parity check |
| Locked filter tests | Four cases passed with 21 assertions, file hash unchanged |
| Switch checks | 15 engine and 19 website checks passed |
| `release78/check_public.py` | 24 public checks passed, including five 301 aliases, held routes, the binary, event stream and globe field exclusions |
| `release78/browser_public.py --live` | All 24 routes passed at 1440×900, 1280×712 and 390×844, with zero console errors. All 18 release pages produced A4 output. Seven layers fit at 0%, 72% and 100% expansion. The field image decoded at 16∶10. |
| `wave8/tests/browser_bom.py --live` | Three widths passed search, product zoom, vendor filters, CAD and parts exports, partial subtotal, share link restoration, rack transfer and A4 and Letter output |
| `wave9/tests/browser_twin.py --live` | Desktop and emulated phone navigation passed in WebGL2 and Canvas. A separate 100,000-point synthetic test in Edge on an RTX 4070 measured 60 fps, P95 frame time 16.9 ms and idle renderer CPU 0.039% over 4.02 seconds. |
| Engine sample | 36 local read requests at concurrency two, P95 47.62 ms. Six binary requests took 4.27–29.69 ms locally. Peak combined sampled RSS for both engine processes was 177,928 KiB. This brief sample excludes sustained ingestion. |

The 100,000-point packaging benchmark in `wave9/scripts/benchmark_twin.py` passed all five runs on the engine host. Median time was 159.01 ms and the slowest run took 197.36 ms, below the 350 ms packaging target.

Network time is separate. The first uncompressed public atlas download measured 649 ms including connection setup for 116,736 bytes. Five fresh Edge contexts on the real atlas page received 40,409 compressed bytes via HTTP/3 in 329–391 ms, median 352 ms. Mobile checks use viewport emulation. Print checks verify document creation and size.
