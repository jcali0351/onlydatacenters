"""XML sitemaps for search engines -> data/sitemaps/ (uploaded to the site's root by tools/cms-sitemaps.js)

  sitemap-index.xml        the index to submit to Google Search Console (lists the four below)
  sitemap-pages.xml        the hand-made pages: home, map, Command Center, AI hub, calculators, guides... (not the empty
                           place.html and site.html templates, which only work with an id in the address)
  sitemap-facilities.xml   every data center's own page, with its photos (Google image extension) where it has any
  sitemap-places.xml       countries, U.S. states and U.S. counties
  sitemap-companies.xml    the companies page and each company's page
  robots.txt               points crawlers at the index (and the CMS's own sitemap.xml, which it keeps for new pages)

lastmod is the day the data behind a page last changed: the catalogue's build date for records, places and companies,
the build day of these sitemaps for the pages that show live data (news, pipeline, Command Center).
"""
import datetime, json, os
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "data", "site")
OUT = os.path.join(ROOT, "data", "sitemaps")
BASE = os.environ.get("ODC_BASE", "https://odcmatrix.com/").rstrip("/") + "/"
TODAY = datetime.date.today().isoformat()

# the hand-made pages: (file, changefreq, priority, live) — live pages change every day with the news and the pipeline
PAGES = [
    ("", "daily", "1.0", True), ("map.html", "weekly", "0.9", False), ("command.html", "daily", "0.9", True), ("directory.html", "weekly", "0.9", False),
    ("ai.html", "weekly", "0.9", False), ("pipeline.html", "daily", "0.8", True), ("projects.html", "daily", "0.8", True), ("news.html", "daily", "0.8", True),
    ("places.html", "weekly", "0.8", False), ("companies.html", "weekly", "0.8", False), ("calculators.html", "monthly", "0.8", False),
    ("ai-hub.html", "monthly", "0.7", False), ("satellite.html", "monthly", "0.7", False), ("compute.html", "monthly", "0.7", False),
    ("models.html", "monthly", "0.6", False), ("chips.html", "monthly", "0.6", False), ("inside.html", "monthly", "0.6", False),
    ("learn-cloud.html", "monthly", "0.6", False), ("learn-data-centers.html", "monthly", "0.6", False), ("learn-training.html", "monthly", "0.6", False),
    ("learn-answering.html", "monthly", "0.6", False), ("learn-chips.html", "monthly", "0.6", False), ("learn-power.html", "monthly", "0.6", False),
    ("learn-cooling.html", "monthly", "0.6", False), ("learn-energy-per-answer.html", "monthly", "0.6", False), ("learn-siting.html", "monthly", "0.6", False),
    ("field-guide.html", "monthly", "0.6", False), ("history.html", "monthly", "0.6", False), ("debate.html", "monthly", "0.6", False),
    ("remarkable.html", "monthly", "0.6", False), ("what-runs-here.html", "monthly", "0.5", False), ("neighbors.html", "monthly", "0.5", False),
    ("near.html", "monthly", "0.5", False), ("compare.html", "monthly", "0.5", False), ("campus-3d.html", "monthly", "0.5", False),
    ("blog.html", "weekly", "0.8", False), ("journal.xml", "weekly", "0.4", False),
    ("careers.html", "monthly", "0.5", False), ("glossary.html", "monthly", "0.5", False), ("data.html", "weekly", "0.5", False),
    ("methodology.html", "monthly", "0.5", False), ("sources.html", "monthly", "0.5", False), ("about.html", "yearly", "0.4", False),
    ("contact.html", "yearly", "0.3", False), ("privacy.html", "yearly", "0.2", False), ("terms.html", "yearly", "0.2", False),
]


def urlset(entries, images=False):
    head = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' + \
           (' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' if images else "") + ">\n"
    body = []
    for e in entries:
        x = "<url><loc>" + escape(BASE + e["loc"]) + "</loc><lastmod>" + e["lastmod"] + "</lastmod>"
        if e.get("changefreq"):
            x += "<changefreq>" + e["changefreq"] + "</changefreq>"
        if e.get("priority"):
            x += "<priority>" + e["priority"] + "</priority>"
        for im in e.get("images", []):
            x += "<image:image><image:loc>" + escape(im) + "</image:loc></image:image>"
        body.append(x + "</url>")
    return head + "\n".join(body) + "\n</urlset>\n"


def main():
    os.makedirs(OUT, exist_ok=True)
    summ = json.load(open(os.path.join(SITE, "summary.json"), encoding="utf-8"))
    cat = summ.get("updated") or TODAY
    pages = json.load(open(os.path.join(SITE, "pages.json"), encoding="utf-8"))
    ph = json.load(open(os.path.join(SITE, "photos.json"), encoding="utf-8"))
    sp = json.load(open(os.path.join(SITE, "site_photos.json"), encoding="utf-8")) if os.path.exists(os.path.join(SITE, "site_photos.json")) else {"photos": {}, "records": {}}
    ai = {e.get("id") or e.get("slug") for e in json.load(open(os.path.join(SITE, "ai.json"), encoding="utf-8"))}

    def pics(keys, src):
        return [src["photos"][k]["src"].split("?")[0] for k in keys if k in src["photos"]]

    # the hand-made pages, with the photos placed on them
    page_imgs = {}
    for slug, spots in (ph.get("pages") or {}).items():
        page_imgs[slug] = [ph["photos"][k]["src"].split("?")[0] for s in spots for k in s["photos"] if k in ph["photos"]]
    main_pages = [{"loc": f, "lastmod": TODAY if live else cat, "changefreq": cf, "priority": pr,
                   "images": page_imgs.get((f[:-5] if f else "index"), [])} for f, cf, pr, live in PAGES]
    posts_path = os.path.join(ROOT, "data", "editorial", "posts.json")
    if os.path.exists(posts_path):
        for post in json.load(open(posts_path, encoding="utf-8")):
            if (post.get("status") or "published") == "draft":
                continue
            slug = str(post["slug"]).removesuffix(".html")
            loc = (slug if slug.startswith("blog-") else "blog-" + slug) + ".html"
            main_pages.append({"loc": loc, "lastmod": post.get("published") or post.get("asOf") or TODAY,
                               "changefreq": "monthly", "priority": "0.7", "images": []})
        published = [p for p in json.load(open(posts_path, encoding="utf-8")) if (p.get("status") or "published") != "draft"]
        def slugify(value):
            out = "".join(ch.lower() if ch.isalnum() else "-" for ch in str(value)).strip("-")
            return out or "item"
        extra = ["blog-archive.html"]
        extra += sorted({"blog-" + str(p.get("published") or "")[:7] + ".html" for p in published if p.get("published")})
        extra += sorted({"blog-category-" + slugify(p.get("category")) + ".html" for p in published if p.get("category")})
        extra += sorted({"blog-tag-" + slugify(tag) + ".html" for p in published for tag in (p.get("tags") or [])})
        for loc in extra:
            main_pages.append({"loc": loc, "lastmod": TODAY, "changefreq": "weekly", "priority": "0.5", "images": []})

    # every data center's page: its hand-picked photos, else the ones found for it on Commons
    fac = []
    for sid, f in sorted(pages["site"].items(), key=lambda kv: kv[1]):
        imgs = pics(ph.get("records", {}).get(sid, []), ph) or pics(sp.get("records", {}).get(sid, []), sp)
        fac.append({"loc": f, "lastmod": cat, "changefreq": "monthly", "priority": "0.7" if sid in ai else "0.6", "images": imgs})

    places = [{"loc": f, "lastmod": cat, "changefreq": "weekly", "priority": "0.7"} for f in sorted(pages["country"].values())] + \
             [{"loc": f, "lastmod": cat, "changefreq": "weekly", "priority": "0.7"} for f in sorted(pages["state"].values())] + \
             [{"loc": f, "lastmod": cat, "changefreq": "weekly", "priority": "0.6"} for f in sorted(pages["county"].values())]
    comps = [{"loc": f, "lastmod": cat, "changefreq": "weekly", "priority": "0.6"} for f in sorted(set(pages["company"].values()))]

    files = {"sitemap-pages.xml": urlset(main_pages, True), "sitemap-facilities.xml": urlset(fac, True),
             "sitemap-places.xml": urlset(places), "sitemap-companies.xml": urlset(comps)}
    for name, xml in files.items():
        open(os.path.join(OUT, name), "w", encoding="utf-8").write(xml)
    idx = '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + \
          "".join("<sitemap><loc>" + BASE + n + "</loc><lastmod>" + (TODAY if n == "sitemap-pages.xml" else cat) + "</lastmod></sitemap>\n" for n in files) + "</sitemapindex>\n"
    open(os.path.join(OUT, "sitemap-index.xml"), "w", encoding="utf-8").write(idx)
    open(os.path.join(OUT, "robots.txt"), "w", encoding="utf-8").write(
        "User-agent: *\nAllow: /\n\nSitemap: " + BASE + "sitemap-index.xml\nSitemap: " + BASE + "sitemap.xml\n")
    n_img = sum(len(e.get("images", [])) for e in main_pages + fac)
    print(len(main_pages), "pages,", len(fac), "facilities,", len(places), "places,", len(comps), "companies;", n_img, "images;",
          {n: round(len(x.encode()) / 1024) for n, x in files.items()}, "KB")


if __name__ == "__main__":
    main()
