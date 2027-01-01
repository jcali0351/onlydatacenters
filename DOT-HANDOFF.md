# DOT handoff: ODC Matrix Journal redesign

**Do not merge. Do not deploy. Do not publish.** This branch is a draft for the release owner.

## What changed

The live Journal at `https://odcmatrix.com/blog.html` is generated from `data/editorial/posts.json` by `tools/cms-blog.js`, using a current `news.html` shell. The previous builder rendered only the first post, hardcoded citation labels (`Form 8-K`, `Exhibit 99.1`, `IEA outlook`) and the Texas image caption, and appended `· AI-assisted editorial` to the byline.

This branch:

- Renders every non-draft post in `posts.json` on the hub grid and as its own article page.
- Reads citation labels, captions, tags, series, related links and tables from post data.
- Prints the byline as written. Public copy no longer says AI-assisted.
- Adds search, category filters, series filters, reading time, a live Industry Signal from `data/news/news.json`, catalog stats from `data/site/summary.json`, an RSS file, and article tools (contents, sources, related reading, share links).
- Scales the hub for 100+ posts: a latest rail, load-more pagination, month/category/tag archive pages, and a compact `journal-index.json` for search.
- Article URLs follow `/blog-<slug>.html`. A slug that already starts with `blog-` keeps `/<slug>.html`.
- Leaves newsletter signup out. The site has a contact form, not a Journal mailing list.

New posts, including a news series or development-journal series, drop in as `posts.json` objects. Cover images go under `static/media/`. See `data/editorial/README.md`.

## Changed files

- `data/editorial/posts.json` — structured fields for the existing Texas story
- `data/editorial/journal.json` — hub copy, series, library cards, calculator constants, news feed URL
- `data/editorial/README.md` — how to add a post
- `tools/journal-render.js` — shared renderer
- `tools/cms-blog.js` — builder now writes every published article, archive pages, `journal.xml` and `journal-index.json`
- `tools/preview-journal.js` — local preview server; no CMS writes
- `tools/journal-scale-fixture.js` — local 100-post preview fixture, not published
- `tools/build_sitemaps.py` — adds `blog.html`, `journal.xml`, article URLs and archive pages when the owner later runs it
- `static/css/odc-blog.css`
- `static/js/odc-blog.js`
- `DOT-HANDOFF.md`

Not changed: `cms/rampage/`, `cms/midnight/studio.py`, `releases/`.

## How to preview

Save current `news.html` and `index.html` into an empty shell directory, then:

```bash
node tools/preview-journal.js /path/to/shells /tmp/odc-preview 4177
node tools/preview-journal.js /path/to/shells /tmp/odc-preview 4177 --scale
```

Open `http://127.0.0.1:4177/blog.html`. `--scale` adds a local fixture of 100 news posts, 4 December posts and 8 development-journal posts. Those fixture entries are not written to `posts.json`. The preview serves local Journal CSS/JS and proxies other assets from odcmatrix.com. It does not install pages.

`tools/cms-blog.js` can also write the same files locally:

```bash
node tools/cms-blog.js /path/to/shells /tmp/odc-journal-out
```

Do not point either script at the live CMS.

## Publish steps, in order, only after the owner approves

1. Merge only when the owner decides. This PR stays draft until then.
2. `python tools/build_pages.py`
3. `python tools/build_sitemaps.py`
4. Run the CMS installers, including the Journal install that publishes `blog.html`, each `/blog-<slug>.html` article, month/category/tag archive pages, `journal.xml`, `journal-index.json`, `static/css/odc-blog.css` and `static/js/odc-blog.js`.
5. Confirm `https://odcmatrix.com/blog.html`, the Texas article, `https://odcmatrix.com/journal.xml` and `https://odcmatrix.com/journal-index.json`.

Do not run those publish commands from this agent session.

## Rollback

1. Reinstall the previous Journal HTML, CSS and JS from the last production commit (`171a67d` introduced the Journal; later news-feed commits did not change it).
2. Remove `journal.xml`, `journal-index.json` and any archive pages if they were published.
3. If sitemaps were rebuilt, restore the previous sitemap files.

## Risks

- `tools/test-cms-blog.js` still expects the old single-post markup, hardcoded 3 min read, and the previous Industry Signal URLs. It was not run or updated, per the no-test instruction.
- Live `news.html` already contains a Blog link in a newer card nav. The builder now adds the Journal nav/footer only when those exact snippets are missing.
- Industry Signal fetches `https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/news/news.json`, the same feed the news page uses. Until this branch is on `main`, the live widget still shows the snapshot baked from the branch checkout.
- Catalog figures are the `data/site/summary.json` snapshot dated 2026-12-13: 3,634 mapped sites, 3,081 with a recorded name, 119 countries, 1,183 U.S. sites, 124 in Texas, 101 AI campuses, 20,985 MW today, 53,928 MW when finished.
- RSS is a real file (`journal.xml`). It 404s on the live site until the owner publishes it.
- A 113-post local scale build wrote 136 files in about 0.25 seconds on this machine. Hub HTML stays small because only the first 12 cards are inlined; search and load-more read `journal-index.json`.
- Archive pages list every matching story as text links so crawlers can find articles without executing JavaScript.
- Article `dateModified` uses `published` unless a post sets `updated`.
- Existing tests and any CMS installer that assumed a single article page will need a later pass.
