# Journal drafts

The ODC Matrix Journal is generated from structured data. Do not hand-edit `blog.html`.

## Add a post

1. Copy the first object in `posts.json`.
2. Give it a unique `slug`. The public URL is `/blog-<slug>.html`. If the slug already starts with `blog-`, the URL is `/<slug>.html`.
3. Fill `headline`, `subtitle`, `seoTitle`, `deck`, `excerpt`, `category`, `tags`, `series`, `sources` and `sections`.
4. Set `status` to `draft` while writing. Drafts stay out of the hub, article pages and RSS.
5. Set `status` to `published` and add `published` (`YYYY-MM-DD`) when the piece is ready.
6. Point `series` at an id in `journal.json` (`issue-01`, `news-series`, `development-journal`).

Every number in a post must already exist in a cited source, `data/site/summary.json`, or another file in this repository.

Public copy must not mention AI assistance. The byline is printed as written in `byline`.

Cover images belong under `static/media/`. Put the path, label, alt text, width and height in `slides`.

## Fields

| Field | Role |
| --- | --- |
| `slug` | Unique id. Article URL is `/blog-<slug>.html` unless the slug already starts with `blog-` |
| `status` | `draft` or `published` |
| `kind` | `analysis` or another short label used by filters |
| `series` | Series id from `journal.json` |
| `tags` | Filter and search terms |
| `related` | Library ids or other post slugs |
| `slides` | `[src, label, alt, width, height]` cover images |
| `sections` | `{id, title, paragraphs, cite}` blocks. `cite` holds source indexes |
| `rows` | Optional table body used with `table.section` |
| `signals` | Unused by the hub. Industry Signal now reads `data/news/news.json` |

## Preview

The production installer is `tools/cms-blog.js`. For a local preview that does not install anything, use `tools/preview-journal.js` as described in `DOT-HANDOFF.md`. Add `--scale` to preview a 100-post fixture. The hub paginates, and month, category and tag archive pages are generated from `posts.json`.
