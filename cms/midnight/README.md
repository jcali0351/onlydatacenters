# ODC Matrix Midnight

This is the dark-blue presentation layer for the static ODC Matrix export. It contains the shared header, vector logo, icons and silent 24-second tour. Visitors with reduced motion or data saving enabled start on a still and can press Play.

## Publishing

After refreshing the plain CMS export, run the build below before uploading. The generated ZIP is the release input. Uploading the plain export directly would remove the header, theme and movie. The build does not edit the CMS or publish anything itself. Preserve a rollback copy on the web server and check the public homepage, builder, facility pages, navigation and both movie orientations after switching releases.

The theme build now creates `studio/index.html`, `studio/arcade.html` and `studio/engineer.html` together. Keep `studio.py`, the grid and overview files, and the matching `tools/seo_finish.py` in sync. The build reads `campus3d.js`, `campus3d.css`, `campus3d-assets.md`, both district WebP files, `cast/` and `engineer/` (including `public/`) from the parent CMS directory. The separate publishing folder keeps a copy of those inputs in `tools/studio-src/` next to `tools/midnight/`.

Before publishing, run all five Node tests in `tools/*test.cjs`, check the finished ZIP with `python tools/seo_finish.py --check <zip>` from the repository root, then verify both modes and the classroom downloads. Rebuild from the latest export for each release. A previous full-site ZIP can remove Studio and the new identity.

## Build a local copy

From `cms/midnight` with Python 3.10 or later, run the following command. Supply an original, trusted site export. The source ZIP stays untouched.

```sh
python apply_theme.py /path/to/export.zip ODC-Matrix-Midnight.zip --qa sample
```

The ZIP contains the full site. The sample directory contains representative pages and their assets for inspection. The builder logic and all catalogue data come from the input archive. To review new builder functionality together with the theme, use an export that already includes those builder changes. The theme keeps the existing release process separate and never publishes. Use a fresh source export each time. Review the result before any release, particularly after changes to the homepage template, brand module or translations.

## Test and reproduce the film

The optional local checks use Node.js, Microsoft Edge and playwright-core. Install playwright-core in a development environment accessible to Node. The test loads the sample via file URLs and blocks outbound HTTP requests.

```sh
node tour-test.cjs
```

The included media is ready to use. To re-render on Windows, use a WebGL 2 capable GPU, Edge and FFmpeg on PATH. The renderer uses the repository's existing Three.js module. Rendering overwrites the four generated media files below.

```sh
node shoot.cjs film wide
node shoot.cjs film tall
ffmpeg -y -ss 1.2 -i hall-wide.mp4 -frames:v 1 -q:v 3 hall-wide.jpg
ffmpeg -y -ss 1.2 -i hall-tall.mp4 -frames:v 1 -q:v 3 hall-tall.jpg
```

The site uses the rendered video and poster only. It never runs the studio renderer on a visitor's device.

## The homepage cards

`cards/` holds the four looping clips on the homepage cards ("Inside ODC Matrix"), their stills and `cards.css`; `clips.js` plays them. `cards()` in `apply_theme.py` puts each clip on the card whose button opens the matching page, and stops the build if those cards change. The figures drawn into the clips (site counts, campus names and megawatts) come from the catalogue of 29 December 2026; re-render the clips when they fall out of date.

## Why data centers matter now

`why.html` and `why.css` make the homepage's three story cards; `why_matter()` fills in the live numbers. `why.i18n.json` holds the text in every site language, line by line in the same order, with # for a live number. The build adds it to `dc/i18n/`. After changing any wording in `why.html`, change the same line in every language: the build prints "Not translated" for each piece it can't find. Every figure that doesn't come from our own data needs a source link in the section.

## The homepage intro

`overview.html` is the text under the headline numbers. `intro.i18n.json` holds it in every site language: the three paragraphs, then the lines of the "Built for" list. In the paragraphs `<1>…</1>` marks the first link or bold piece, `<2>…</2>` the second and so on; a translation may put them in another order. `{sites}` and the like are the live figures. After changing `overview.html`, change the same line in every language: the build prints "Not translated" until the English lines match.

## Figures in other languages

`figures.js` goes inside the translator in `site.js`. When a visitor picks another language, every figure on the page takes that language's marks (3,634 becomes 3.634 in German, 3 634 in French; 53.9 becomes 53,9), also in sentences that are still English, so one page never mixes two formats. Scripts keep writing English figures: never read a figure back from the page. Names and versions (GPT-5.4, PCIe 5.0, CC BY 4.0) and coordinates stay. Chinese, Japanese, Korean and Arabic keep the English marks; Hindi groups large numbers as 12,34,567.

## The words at the top

`top.i18n.json` holds the header, its menu, the search box and the film's labels in every site language, line by line in the same order, with # for a number. `same` lists words the site already translates in other capitals. After changing a word in `header.html`, `controls.html` or the menu, change the same line in every language. "Only Data Centers" and "ODC Matrix" stay as they are.

## The headline numbers

`numbers/` holds the picture under each headline number (sites, countries, campuses, power today, power when finished), cut without any figures so they stay true when the catalogue grows, and `numbers.css`. `clips.js` hangs them under the numbers once the data script has written those, brings them in one after another, and plays every homepage clip only while it is on screen.

## Text in motion

`motion.css` and `motion.js` run on every page: headings wipe in, text and cards rise as the visitor reaches them, once. Put `data-no-motion` on anything that should stay still. Reduced motion turns all of it off, and print always shows everything.
