# One public careers feed

`GET /api/v1/jobs` and the existing `/jobs/` page use one JSON snapshot. The read-only search tool uses the same file through `ODC_PUBLIC_OPENINGS`, normally `/var/lib/odc-jobs/openings.json`. A search never contacts a recruitment system. The updater collects only job facts and employer links. It never submits an application, copies job descriptions to the snapshot, or associates openings with individual facilities.

## December 30, 2026 staging review

The original handoff reported 844 candidates on 84 boards, 108 pay ranges and 33 commissioning roles. The later saved public-feed review, checked between 16:27 and 16:31 UTC, had 792 candidates on 77 boards. The earlier row-level export was unavailable for an exact comparison. [The review ledger](source-review-2026-12-30.csv) covers all 174 registered sources, keyed to [the original catalog](../wave9/data/boards.json). A blank field means no read or no admission. Zero means a completed check found no rows.

The staging pass read 123 public feeds with 7,401 records across all occupations. The separate 18:28 UTC refresh of 27 admitted feeds succeeded for all 27. It yielded **423 distinct postings from 25 employers**, including 75 disclosed annual USD salary ranges and 21 commissioning roles. Three Workable location rows shared a single application URL and became one listing with all three cities. A second pass matched each title and destination to 266 individual Greenhouse postings, 115 individual Lever postings and 42 Winthrop listings from a fresh Workable widget read. This verifies the links supplied by the feeds. It does not test the application forms. Counts change with each refresh.

| Decision | Boards | Basis |
| --- | ---: | --- |
| Retained | 12 | Eleven Greenhouse and one Workable board were already in the approved employer catalog. [Greenhouse documents public reads](https://docs.greenhouse.io/job-board.html) and [Workable describes its published-job endpoints](https://help.workable.com/hc/en-us/articles/115012771647-Using-the-Workable-API-to-create-a-careers-page). |
| Added | 15 | [Lever explicitly describes third-party access](https://github.com/lever/postings-api). The public feed supplies both the hosted URL and the direct application URL. |
| No matching openings | 19 | The remaining US and EU Lever feeds yielded no relevant openings. |
| Permission pending | 77 | Public reads succeeded for 76 further Greenhouse boards and one [Recruitee board](https://docs.recruitee.com/reference/intro-to-careers-site-api). Evidence of permission to redistribute their listings is still missing. |
| Partner feed required | 37 | [Ashby directs aggregators to partner feeds](https://developers.ashbyhq.com/docs/integration-partners). This staging catalog omits the six previous Ashby inputs until [partner access and employer opt-in](https://developers.ashbyhq.com/docs/dedicated-partner-job-feeds) are in place. |
| Automated access disallowed | 10 | [SmartRecruiters' crawler rules](https://api.smartrecruiters.com/robots.txt) disallowed these requests. |
| Outside the public ATS process | 4 | Three federal feeds need credentials. One employer website was outside the public feed review. |

The initial catalog used selected names and identifiers from the [LastRoundAI ATS Company Directory](https://github.com/fyrosofttech/lastroundai-hiring-data/tree/main/ats-directory), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). That license covers the directory. Each feed has its own access conditions.

## Verification and refresh

Run `python -B -m unittest test_refresh` here with Python 3.12. For a local run, give `python -IB refresh.py PATH_TO_NEW_SNAPSHOT` a fresh output path. The process accepts no user-supplied URLs. The source checks use public GET requests with fixed hosts and exact board paths, disallow redirects and honor crawler policy. The snapshot records only direct employer or ATS destinations that match posting identifiers. Lever and Workable also require the same posting's paired hosting and application links. Greenhouse uses its published job destination, including the two documented employer-domain formats in the validator. No application forms are opened or submitted.

A posting supplied again in a successful public board read remains current even if it was first posted months ago. The 14-day decay concerns time since it was last observed. Stricter existing limits take precedence. A successful empty board immediately retires that board's jobs. A failed board can retain its previously checked roles for at most 48 hours and never beyond a supplied closing time. A batch with over one third unavailable leaves the previous file intact. The public board and search reject future or over-72-hour snapshots. The board filter uses titles and some trades span several industries. Missing compensation or posting dates remain unknown.

For a separately authorized installation, install `refresh.py` and `employers.json` read-only in `/usr/local/lib/odc-jobs`. Keep [the search allowlist](../wave9/data/approved-employers.json) synchronized. The service runs as `odcjobs` without login. Only the snapshot belongs behind the public read endpoint. Retiring this feature requires disabling its timer and removing the matching proxy and link together.
