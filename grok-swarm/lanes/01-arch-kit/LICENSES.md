# Licenses — Lane 1 architecture kit

- All kit geometry, the `arch-kit.js` module, `preview.html`, the GLB files and the texture PNGs are original work made for Total Demolition. No third-party models, textures, brands or logos are used.
- Build/export tooling only (not shipped into the game):
  - three.js 0.160.0 (MIT), https://github.com/mrdoob/three.js/blob/r160/LICENSE — installed in `tools/node_modules` for GLTFExporter/GLTFLoader. Same revision as `live/three.module.min.js` (r160). The runtime module imports the game's own three copy.
  - @napi-rs/canvas (MIT), https://github.com/Brooooooklyn/canvas — Node canvas polyfill so GLTFExporter can embed the PNG textures.
