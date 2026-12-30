# ODC Matrix · Wave 3

This directory contains the read-only router, reference data, public asset list and tests. The CMS library lives under `cms/midnight/tools`. It adds nine destinations to six interactive labs, eleven calculators and nine earlier guides.

Test with an isolated online backup of the engine at migration 002. Use the engine Python environment to run `python seed_wave3.py <backup>` twice and confirm the record fingerprints. Set `ODC_DB_PATH` to that same backup, register `wave3.router` once and set `ODC_TOOLS_LIBRARY=1` when the combined library is available. The engine must already provide its public briefing feed on the private test host.

Run the original PeeringDB regression suite without editing it. For the combined browser suite install pytest, Playwright and Pillow in a test environment. Set `ODC_URL` to the private test URL and `ODC_LIBRARY=1`, then run `python -m pytest tests`. Forward only the exact GET paths in `public-routes.json`. Preserve all existing admin and write restrictions.

The 14 drawings explain concepts across the 47 catalog entries. The photos have credits in `wave3/photos.json`. The land outline uses Natural Earth. The Inter license is included. Motion follows the device preference. All clean-image processing stays in the browser.

The atlas filters sites with matched public power records separately from the full facility list. Refresh that dated snapshot with `python bin/capacity_snapshot.py <public-cms-dc-directory>` and compare the source dates and counts before release. The paired bars distinguish operating power from full buildout. The tools report scenarios for education and early planning.
