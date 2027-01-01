/* Local scale fixture for Journal preview. Not published editorial. */
'use strict';
const slides = [
  ['/static/media/directory/fieldwork.webp','Construction','Cranes above a campus under construction in evening light',1280,720],
  ['/static/media/heroes/grid.webp','Power delivery','Illustration of an electrical substation and transmission lines',1280,560],
  ['/static/media/heroes/hall.webp','Computing','Illustration of server cabinets along a blue-lit aisle',1280,560],
  ['/static/media/heroes/campus.webp','Campus','Illustration of a data center campus',1280,560]
];
function day(month, n) {
  const dim = month === 10 || month === 12 ? 31 : 30;
  return `2026-${String(month).padStart(2,'0')}-${String((n % dim) + 1).padStart(2,'0')}`;
}
function post( partial ) {
  const slide = slides[partial.n % slides.length];
  return {
    slug: partial.slug,
    headline: partial.headline,
    subtitle: 'Local preview fixture, not a published Journal story',
    seoTitle: partial.headline + ' | ODC Matrix Journal preview',
    deck: 'This entry exists only to test Journal scale in local preview.',
    excerpt: 'Preview fixture used to check pagination, archives, search and article URLs.',
    byline: 'Tenshi Systems',
    category: partial.category,
    kind: partial.kind,
    status: 'published',
    series: partial.series,
    tags: partial.tags,
    related: [],
    asOf: partial.published,
    published: partial.published,
    caption: 'Illustrative image from the ODC Matrix film library.',
    sources: [],
    slides: [slide],
    sections: [{id:'note', title:'Preview note', paragraphs:['This preview entry has no reported figures. It is not part of the live Journal.'], cite:[]}]
  };
}
function scalePosts(base) {
  const extra = [];
  for (let i = 0; i < 100; i++) {
    const month = 10 + (i % 3);
    extra.push(post({
      n: i,
      slug: `news-2026-${String(month).padStart(2,'0')}-${String(i+1).padStart(3,'0')}`,
      headline: `Scale preview news note ${String(i+1).padStart(3,'0')}`,
      category: 'News',
      kind: 'news',
      series: 'news-series',
      tags: ['news', month === 10 ? 'October' : month === 11 ? 'November' : 'December'],
      published: day(month, i)
    }));
  }
  for (let i = 0; i < 4; i++) {
    extra.push(post({
      n: i + 3,
      slug: `december-note-${i+1}`,
      headline: `Scale preview December post ${i+1}`,
      category: 'Analysis',
      kind: 'analysis',
      series: 'issue-01',
      tags: ['December', 'analysis'],
      published: `2026-12-${String(5 + i * 7).padStart(2,'0')}`
    }));
  }
  for (let i = 0; i < 8; i++) {
    extra.push(post({
      n: i + 1,
      slug: `dev-journal-${i+1}`,
      headline: `Scale preview development journal ${i+1}`,
      category: 'Development journal',
      kind: 'development',
      series: 'development-journal',
      tags: ['development', 'journal'],
      published: day(11 + (i % 2), i + 4)
    }));
  }
  return [...base, ...extra];
}
module.exports = {scalePosts};
