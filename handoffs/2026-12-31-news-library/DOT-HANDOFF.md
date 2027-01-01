# DOT handoff: December 2026 news library (100 posts, lanes A–D)

Prepared January 1, 2027 for Dot. These files are drafts on `grok/dot-handoffs` only. Nothing here has been merged to `main`, deployed, or published.

Repository: https://github.com/jcali0351/onlydatacenters
Branch: `grok/dot-handoffs`
Folder: `handoffs/2026-12-31-news-library/`

## Contents

- `BRIEF.md` — library brief
- `registry.jsonl` — 100-post registry
- `registry.lock` — archive lock file (empty)
- Lanes `A/`, `B/`, `C/`, `D/` — 25 posts each (`post.md`, `post.html`, and `images/`)
- Each lane also has `posts-entries.json` and `README.md`
- Lane `D/` also has `index.html`

## Instructions for Dot

1. Merge the 4 `posts-entries.json` files into `data/editorial/posts.json`:
   - `handoffs/2026-12-31-news-library/A/posts-entries.json`
   - `handoffs/2026-12-31-news-library/B/posts-entries.json`
   - `handoffs/2026-12-31-news-library/C/posts-entries.json`
   - `handoffs/2026-12-31-news-library/D/posts-entries.json`
2. Copy images to `static/media/blog/<slug>/`. Slide paths in the entries already point at `/static/media/blog/<slug>/...`. The folder slug is the post directory name (without the `blog-` prefix used on some `posts.json` slugs).
3. Keep each backdated `asOf`. Do not rewrite those dates to the merge or publish day.
4. The same content is also going into draft PR #8 (branch `cursor/journal-hub-redesign-72ac`). Prefer that PR if it has landed.

Lane C entries include a `_draft` field. Drop unknown fields if the builder rejects them. Do not change `asOf` while doing that.
