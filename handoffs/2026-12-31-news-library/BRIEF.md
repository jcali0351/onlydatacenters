# ODC Matrix 100-post news library: shared brief (all lanes)

Owner: John (Tenshi Systems). Site: https://odcmatrix.com (the ODC Matrix Journal at /blog.html). Repo: https://github.com/jcali0351/onlydatacenters (read-only for you).
QUALITY TEMPLATE: read /workspace/odc-blog-2026-12/ first (the 4 finished December posts, with DOT-HANDOFF.md and posts-entries.json). Match that quality, format and voice exactly. John wants these "detailed and perfect".

## What each lane writes
25 posts. Each one covers a REAL data center news event from Oct 1 to Dec 31, 2026. Date each post on the event date or 1–2 days after it. The post cites only facts that were public by its date. Later developments may not appear, except in an "Update" note with its own date, and avoid those.
Spread your 25 across all three months (about 8 per month).

## Don't duplicate
- Skip the stories already covered in /workspace/odc-blog-2026-12/: PJM's 16.3 GW shortfall and the governors' FERC complaint; Amazon–Vistra Beaver Valley; NRG's Texas gas plant; Xcel's 20-year deal; Samsung–Modexus; Trane–Baltimore Aircoil; Munters orders; Hawley's moratorium bill; Toronto's pause; Pima County closed-loop; NM DOJ v Lea County/Google; Texas's $6.6B tax breaks; Houston's water proposal.
- Shared registry: before you commit to a story, append a line to /workspace/odc-library/registry.jsonl as {"lane":"A","slug":"...","event":"one-line event","date":"2026-MM-DD"}, using `flock /workspace/odc-library/registry.lock` when writing. Grep the registry first and skip any event another lane already claimed.

## Each post
- 800–1,300 words, journalistic, with scannable H2s, a "What it means" section per audience (engineers and utilities, investors and journalists, policymakers and neighbors, students and technicians), internal links to relevant ODC pages (check each one returns 200), and a Sources list with publisher and date, all links opened this session.
- SEO title (60 characters or fewer) and meta description (155 or fewer), both unique. Slug, dek, tags, category.
- Never fabricate. Every number, quote, date and name must come from a source you opened. If it's unverifiable, drop it. Use ODC's own figures only as they appear on odcmatrix.com.
- Public copy never mentions AI, AI-generated content, bots or automation. No bylines with "AI".
- Images: 1 unique hero per post made with GenerateImage (16:9, photoreal and cinematic, no text or logos, never presented as a specific real named facility). Look at each one and regenerate any flaws. Use real Wikimedia Commons photos (CC0, CC BY or CC BY-SA, credited "Photo: Name · License · Wikimedia Commons") where a real place or object matters. Add a chart (matplotlib, navy #0a1a2f and electric blue #00c2ff) only when the sources give real numbers.

## Output
/workspace/odc-library/<LANE>/<slug>/post.md (frontmatter: title, seo_title, meta, slug, date, category, tags, hero, sources_count), post.html (a preview in ODC style), images/.
Also /workspace/odc-library/<LANE>/posts-entries.json: ready-to-merge entries in the data/editorial/posts.json schema (see the template's posts-entries.json), each with its date set to the backdate, marked unpublished. Add a lane README.md with a table of date, title, slug, event and source count.
Don't commit, push or publish anything. Don't run repo build or CMS scripts.

## Report back
The table of 25 (date, title, slug, words), any stories dropped for being unverifiable, and any lane-boundary conflicts.
