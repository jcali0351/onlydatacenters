# Field films

Eight silent 8-second, 24 fps movies (1600 × 720 AVC) and their WebP posters live here. The illustrations use 3D scenes and schematic colors. The grid and cooling shots represent example systems. The atlas uses the coordinates in `data/site/points.json` at render time. A bar indicates five or more locations per rounded latitude/longitude cell and scales logarithmically with the count.

The parent `apply_theme.py` calls `collection.py` to add one movie and a gallery button to each selected page. Keep the new build hook and this directory together when syncing the separate publishing folder. The regular static build uses the finished media and needs no GPU. The film stylesheet and player script are loaded only on articles in `PAGES`. The homepage movie, its controls and other site assets are independent.

## Rendering locally

From `cms/midnight/films` with Edge, Playwright Core, Node and FFmpeg available, run the following commands to check stills and then render. The second command replaces the named MP4s and posters. Leave the homepage film renderer in the parent directory intact. The article renderer reads its Three.js scenes and optics without writing into that directory.

```sh
node render.cjs proof grid atlas aisle fiber compute silicon cooling training
node render.cjs film grid atlas aisle fiber compute silicon cooling training
```

## Browser checks

Run the normal theme build and the search check, then serve the extracted site over a loopback HTTP server that supports MP4 range requests. Run the test from a temporary directory to keep its screenshots outside source control.

```sh
node /path/to/cms/midnight/films/test.cjs http://127.0.0.1:8786/
```

The checks cover the original homepage video, each inline player, film selection, keyboard controls, mobile sizing, offscreen pausing and reduced motion. The dashboard data and interactive tools remain first on the data pages.
