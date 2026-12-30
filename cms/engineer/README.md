# ODC Matrix Engineer Mode

Engineer Mode is a single-hall, steady-state learning and comparison tool. Arcade Mode is the original campaign. They have separate storage keys. No campaign activity is required for a study. No external services are required to run simulations.

## Portable builds

From the project root, run `node tools/build-engineer.cjs ODC-Matrix-Engineer.html`. Place the result beside the existing campaign and Play-ODC-Matrix.html. The launcher template is launcher.html, and the offline launcher needs the campaign previews and scene-lab.jpg.

For a standalone student copy without Arcade links, run `node tools/build-engineer.cjs ODC-Matrix-Engineer.html --classroom`. This build inlines Three.js, Inter, the logo and their associated third-party notices. The optional source links open online references.

Run `node tools/engineer-mode.test.cjs` to check the pure model. It accepts a design with 2, 4, 6 or 8 rows and 4–24 positions per row. JSON projects contain a current design and an optional baseline. The temporary failure state is not saved. Zero overrides mean empty positions. Reducing the number of positions removes overrides outside the floor. Undo is session-only. Export a project before moving it to another browser.

## Worked exercise

Start with Research computing and pin a baseline under Compare. Select Cooling −1 and try adding one 350 kW thermal unit in Cooling. Under normal conditions, four units remove 1,400 kW of IT heat. Losing one leaves 1,050 kW against a demand of 1,152 kW. With five units installed and one offline, cooling has 248 kW thermal to spare. The utility service then limits additional IT load to about 181.33 kW.

The annual energy estimate stays constant in this experiment because annual PUE is held constant. Actual plant efficiency can change when the equipment mix changes. Enter revised PUE and WUE values separately to study this effect.

## Model limits and references

Example assumptions are illustrative. All demand is coincident. A cooling rating is the net IT heat the combined plant can remove. Individual air and liquid capacity constraints are excluded. UPS modules are identical and fully pooled. A single failure test checks static margins only. The estimates assume uninterrupted service, constant average load, and no tariffs beyond flat energy pricing. The study is for early analysis and education. It requires independent site-specific engineering review before use in any design or operational decision.

- [DOE energy and water metrics](https://www.energy.gov/cmei/femp/cooling-water-efficiency-opportunities-federal-data-centers)
- [DOE design guide including UPS redundancy](https://www.energy.gov/sites/default/files/2024-07/best-practice-guide-data-center-design.pdf#page=33)
- [Heat exchanger energy balance](https://chme.nmsu.edu/_assets/images/HT36-Instruction-Manual-Issue-4.pdf#page=49)
