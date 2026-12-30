# ODC Matrix campaign art

## Models and animation

Serve the contents of `cms/cast/` at `cast/` beside the exported site.js. Keep both JavaScript modules and the Three.js license with the models. Use the JavaScript MIME type for the modules and `model/gltf-binary` for the GLBs. Each model is loaded when its scene first needs it. The loader reuses the existing Three.js r160 instance.

The people, robot designs, dozer, vehicle and hardware references were generated for this project in Meshy. The engineers, officer and Vesper carry skeletal walk and run clips. The other speakers and Morrow use procedural motion on their meshes. The reference equipment is illustrative. The interactive cutaways and power calculations still use the teaching models.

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
