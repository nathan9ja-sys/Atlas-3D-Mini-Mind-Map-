# Project Context & Cross-Device Handoff (`Atlas 3D`)

Read this file first when resuming work on a new machine (e.g., Asus Zenbook Duo).

## 1. Overarching Vision
- **Demo Phase (Current):** An accessible 3D mind map using a personal **ideas of morality** dataset branching outward from **`Me (Moral Center)`** in a rich 3D British Columbia valley.
- **Concrete / Production Goal (Next):** Transform the flat "running / idle" AI agent sidebar pattern into a **visual 3D cloud assembly** with the user at the center and multiple AI agents (**Mumo**, **Chat**, **Claude**, and **Antigravity/Gemini**) orbiting/branching outward — showing active tasks, status, and correlations spatially.

## 2. File Map
- `index.html` — Semantic HTML5 layout (`<header>`, `<main>`, `<aside>`), `three@0.170.0` importmap, modals (`#shortcuts-dialog`, `#add-node-dialog`, `#edit-node-dialog`).
- `styles.css` — Dark-first high-contrast studio UI, shape swatches, edge swatches, `@media (prefers-reduced-motion: reduce)`, `.high-contrast` theme.
- `data.js` — `CLUSTERS`, `RELATIONSHIP_TYPES` (`grounds`, `reinforces`, `tensions`, `expresses`), `INITIAL_NODES` (all ideas levitating at `y >= 2.1` above the platform), and `INITIAL_EDGES`.
- `app.js` — Three.js scene, `createCenterCharacter` (orange/navy martial-arts gi character with spiky black hair, bounded to `[-5.3, 5.3]` on a `12.6 × 12.6` square stage), live tethered pure-emission curved beams (`TubeGeometry` + `ShaderMaterial` + gliding colored energy beads), hover-only 3D node titles, double-click Edit & Break Down modal, ARIA tree & Inspector, 2D SVG fallback, and live `America/Vancouver` BC solar sync (`updateBCSky`).
- `scenery.js` — `terrainHeight`, `buildScenery` (~5,500 instanced swaying grass blades, ~108 BC pine/deciduous trees, cliff waterfall shader + river, point-to-point tunnel-to-tunnel recurring steam train, deer, birds, windmills, shooting stars, sky glitters, distant starships, and `models/House.glb` ridge portal), and `buildHouseInterior` (lazy-loads `models/AntiHome.glb` on house entry with `ExitPortalDoor` interactive exit).
- `models/House.glb` — Custom Blender exterior landmark (~35 KB) on the ridge at `(25, -24)`.
- `models/AntiHome.glb` — Custom Blender interior (~7.3 MB, optimized from 140 MB via `sips` max 1024px textures; 85 meshes, 85 nodes, 12 materials, 6 embedded images including `bronze_shark_statue` and `ExitPortalDoor`).
- `models/HouseInterior.glb` — Base exported interior replica (~107 KB) generated for Blender editing.
- `models/Star_Texture_.glb` — Uploaded Blender model (~12 KB; note: procedural Blender nodes were not baked into images).

## 3. Blender `.glb` Workflow Notes
- Procedural Blender shader nodes (Voronoi, Noise, ColorRamp, Camera/Window mapping) **do not** export into `.glb`. Always UV-unwrap and **bake** procedural shaders into Image Textures (`Principled BSDF` + `Diffuse`/`Emit`) before exporting `.glb`.
- Remove any extra unused material slots in Blender before baking or exporting.
- Keep embedded texture images ≤ 1024 px so `.glb` files load quickly in the browser and stay well below GitHub's 100 MB file limit.

## 4. Resuming on Another Laptop (e.g., Asus Zenbook Duo)
1. Pull the latest repository changes: `git pull`
2. Start a local static server inside this folder:
   - Windows (PowerShell/CMD): `py -m http.server 4174` (or `python -m http.server 4174`)
   - macOS/Linux: `python3 -m http.server 4174`
3. Open `http://localhost:4174` in a browser.
4. In Antigravity on the new laptop, say: *"Read `PROJECT_CONTEXT.md` and pick up where we left off."*
5. Before leaving a session, ask Antigravity to update `PROJECT_CONTEXT.md` and commit/push changes to GitHub.
