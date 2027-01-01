# GAME-PHYSICS-RAPIER-001 (Private Isolated Prototype)

Minimal isolated browser prototype for **noncombat walking, stairs, and indoor hall collision** using official pinned **Rapier3D** (`@dimforge/rapier3d-compat@0.21.0`, Apache-2.0) and the repository's existing **Three.js** (`vendor/three.module.min.js`).

## Scope & Isolation

- **Standalone private files only** under `prototypes/physics-rapier-001/`.
- **Zero edits** to `cms/rampage/rampage.js`, `cms/rampage/campaign.js`, `cms/rampage/saves.js`, `cms/midnight/studio.py`, combat/weapon code, or production assets.
- **No system installs** and no `node_modules` required: `vendor/rapier3d-compat-0.21.0.mjs` is the official npm ESM compat bundle with inlined WebAssembly.

## Pinned Dependency Provenance

- Package: `@dimforge/rapier3d-compat@0.21.0`
- License: Apache-2.0 (`vendor/rapier-LICENSE.txt`)
- Tarball SHA-256: `e036e2e958b8d314b5731cbae256d3c4e42198cda8a56bf3b25fce983ded05b4`
- npm integrity: `sha512-tCl1HPGwOhn5aCQbgqWbOH+Nx/5fnr3IPAnzQuR7zIhC/raqi2yxC6LhvZqjdI2El5hQgY5RDAwDrAjAi2FdPA==`

## Running Locally

Serve the repository root over HTTP (so `../../vendor/three.module.min.js` resolves):

```bash
python3 -m http.server 8080
```

Then open: `http://localhost:8080/prototypes/physics-rapier-001/index.html`

## Tests

```bash
node --test prototypes/physics-rapier-001/tests/hall-physics.test.mjs
```
