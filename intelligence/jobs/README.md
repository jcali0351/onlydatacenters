# Careers feed

Public GET /api/v1/jobs serves a single JSON snapshot. Only the fixed employer catalog is read. The fetcher runs separately from the web request and uses the Python standard library. It collects no applications and sends no submissions.

Use Python 3.12 and run `python -m unittest test_refresh` here. Run `python refresh.py /path/to/openings.json` to create an initial snapshot from the configured boards. Inputs come from the [Greenhouse](https://docs.greenhouse.io/job-board) and [Ashby](https://developers.ashbyhq.com/docs/public-job-posting-api) public feeds and the Workable employer widget. The initial board lookup used a selection of the [LastRoundAI ATS Company Directory](https://github.com/fyrosofttech/lastroundai-hiring-data/tree/main/ats-directory), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Names and tokens were selected, reformatted and checked against the individual public feeds.

The system service runs as odcjobs with no login. Install the Python file and employers.json read-only in /usr/local/lib/odc-jobs. Only /var/lib/odc-jobs/openings.json is served. Individual errors retain that board’s last good entries for up to 48 hours. If over a third of the boards fail, the previous snapshot remains intact. The browser stops presenting stale snapshots after 72 hours. Matching is by title and some infrastructure trades span multiple industries.

To retire this feature, disable the timer and remove the exact read-only proxy and website link together. The public snapshot contains no applicant information.
