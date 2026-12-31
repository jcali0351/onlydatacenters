# ODC Matrix campaign art

## Models and animation

Serve the contents of `cms/cast/` at `cast/` beside the exported site.js. Keep both JavaScript modules and the Three.js license with the models. Use the JavaScript MIME type for the modules and `model/gltf-binary` for the GLBs. Each model is loaded when its scene first needs it. The loader reuses the existing Three.js r160 instance.

The people, robot designs, dozer, vehicle and hardware references were generated for this project in Meshy. The engineers, officer and Vesper carry skeletal walk and run clips. The other speakers and Morrow use procedural motion on their meshes. The reference equipment is illustrative. The interactive cutaways and power calculations still use the teaching models.

## West campus

Four connected halls share an operations spine. Choose a wing on the model or use the Hall A through D controls. Each new wing requires a utility package, construction and commissioning. One quarter elapses on commissioning. Financing is tied to the construction invoices. The district ledger includes the campus operating margin and the IT load delivered after cooling overhead. These are fictional scenario assumptions. The model compresses distances and equipment counts for play.

The Inside camera opens a practice cutaway. Tripping bus B disconnects half the rack groups in this simplified, nonredundant circuit. The practice controls leave finance and the saved operating state unchanged.

The desktop Cinematic setting uses higher resolution, a multisampled render target, depth-based ambient shading and a clipped reflection camera for wet streets near the ground. Balanced and mobile use the sky fallback. Three.js RGBELoader is distributed under the same license as GLTFLoader. Serve the HDR file with the other cast assets.

The environment textures and sky are [CC0 assets from Poly Haven](https://polyhaven.com/license). Source pages include [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Brown Mud 03](https://polyhaven.com/a/brown_mud_03), [Grass Ground](https://polyhaven.com/a/grass_ground), [Fir Tree 01](https://polyhaven.com/a/fir_tree_01), [Tree Small 02](https://polyhaven.com/a/tree_small_02) and [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky).

## Campaign checks

The first country to reach 100 engineering points wins. Competitors are simulated, with progress saved separately for each playable country. Switching countries opens an independent campaign. Research and the ending remain available after the result locks. Earlier saves keep their engineering achievements and begin with fresh opponents.

Test Follow dozer with WASD or the touch controls. Manual driving can damage street furniture. Check the repair bill in the game menu, reload and verify that the street stays repaired. Automatic dispatch to purchased parcels bypasses pedestrian incidents. Inspect an operating plant and confirm that demolishing it reduces generation without sale proceeds.

## District materials

The campaign uses two local WebP atlases. Both are original generated game textures. They are fetched on entering a district. For a static export, copy both files from this directory alongside the public site.js. Keep their names unchanged.

| File | Contents |
| --- | --- |
| district-surfaces.webp | Grass, pavement, shingles and brick |
| district-joinery.webp | Windows, an entrance and a garage door |

If a texture cannot load, the scene keeps the procedural surfaces. Test the deployed asset paths at street level, including night mode. A successful page load alone does not demonstrate that both texture files loaded.

The power drill uses pooled supply. It simulates removal of one generator without writing to the campaign ledger. The diagram connects two representative parcels. It does not model a physical feeder network. The example PUE is for teaching facility overhead and does not alter the game's IT-only budget.

Run the four campus3d test scripts in tools with Node. For a browser check, select the US cloud contract and a gas plant, take equity funding, clear both sites, fund the park, build both facilities, then open Trace power. Disconnecting the plant should take the hall offline. Restore power and start an engineer shift. Reloading the campaign should keep the original buildings and cash balance.

## Total Demolition

`cms/rampage/` holds the action game (`rampage.html`, `rampage.js`, `rampage.css`). `studio.py` publishes it as `studio/rampage.html`. It shares `cast/`: the `lite-*.glb` files are reduced copies of the campaign models. `breaker.glb`, `raider-drone.glb` and `gun-*.glb` were modelled in Blender for this game. `sprinter.glb`, `overlord.glb` and `tank.glb` come from Meshy models, reduced and split into separate limbs (or hull and turret) in Blender. `town-*.glb` are the six townspeople with skeletons, driven by the walk and run capture in `security.glb`; `python tools/rig_townspeople.py` rebuilds them (needs numpy and scipy). Townspeople never bleed and always get up. Only armed raiders bleed, and the menu has a switch for it.
