# Roadmap
- M0: engine-neutral browser shell, tests and CI configuration.
- M1: confirm genre, camera, controls and core loop; select engine; playable vertical slice with restart and win/loss where appropriate.
- M2: realistic materials, lighting, animation, physics and audio.
- M3: content, accessibility, performance and browser compatibility.
- M4: release and deployment.

Architecture: browser entry in public/, simulation modules in src/, tests in tests/, assets under public/assets/ with license manifest. Engine selection deferred. No recovered branches existed before bootstrap. CI execution and browser rendering require verification.

## M2 progress — v0.4.4
Three.js WebGL now uses original procedural tangent-space normal maps for city and motorway asphalt, grass, plaster and concrete. Albedo and linear normal data share the same height field and UV transforms. The 2D fallback is unchanged. Six local tests passed. Software WebGL smoke test passed for day and sunset, paint selection, Drive, acceleration input and garage return. Physical GPU performance and mobile devices remain unverified.

## M2 — v0.4.5
Added original procedural contact decals at wheels, underbodies, tree bases and house foundations. Tuned directional light and hemisphere sky/ground colors per HDR profile. Shadow projection snaps in light space with quality-adjusted PCF radius. Eight tests passed locally and High software WebGL checks covered day, night, sunset, paint, Drive and return. No changes to flat 2D fallback or physics. Contact decals assume flat ground. Hardware performance remains unmeasured.

## M2 — v0.4.6
Added selectable original procedural Alto-inspired and M4 GT3-inspired 3D body kits, with stock toggle and shared paint. No licensed OEM models. Compatibility renderer does not support kits. Browser visual checks pending.

## M2 — v0.6.0
Four lanes with worn paint, patched asphalt, directional arrows, amber studs and a flush hatched centre divider. City pavements have slab joints, striped kerbs and drains. Original procedural details use no external assets. Lane alignment updated for traffic and spawn. Kerbs are visual only. Hardware FPS remains unmeasured.


## M2 — v0.7.0
DHA route now has original procedural villas and multi-storey commercial blocks. Shop signs use a shared canvas atlas and fictional names. Instanced building parts are grouped by block. Selected windows light up at sunset and night. No interiors or building collisions. Software WebGL checks used fallback textures and simplified lighting. Hardware FPS unmeasured.

## M2 — v0.8.0
Pilot map of Y Block, DHA Phase III. The new route uses OpenStreetMap geometry, local fictional aliases and a moving minimap. The two legacy drives remain selectable. See YBLOCK.md for license, coverage and limitations.

## v0.8.1
Replaced Y Block camera-facing labels with 22 fixed shop signs on exposed building edges. The HUD reports distance to the sign. Mini-map POIs retain their mapped coordinates. Checked the Hardy Buns row from multiple camera positions in software WebGL.

## v0.9.0 — Y Block materials and street detail
Original seeded canvas materials for paving, foliage and shop windows. Ground floor displays and upper blinds use a shared texture atlas with environment reflections and time-of-day emission. New mesh details include overhangs, window trim, potted shrubs and benches. Trees have fixed intersecting leaf planes and branch geometry. Sign anchors, OSM data, graphics settings and handling are unchanged. Interiors are visual textures, not enterable rooms. Tested in software WebGL with simplified lighting and fallback asphalt. Hardware frame rate unmeasured.

## v0.9.1 — Sky and sunlight
Original GLSL sky with two moving cloud layers, horizon haze, filtered solar and lunar discs, and stars. Day and sunset use a shared direction for the disc and directional shadows. The environment is captured in HDR once per time change, so reflected clouds stay still between changes. Removed failed HDR file requests. No changes to controls, routes or quality presets. Software WebGL checks used fallback road textures. Device FPS remains unmeasured.

## v0.9.2 — Tree collisions
City and Y Block register visible trunks in separate spatial grids. Both cars stop on impact and can back away. Canopies remain passable. Body dimensions are approximate and shared between stock and custom kits.

## v0.9.3 — PBR texture downloads
Moved the ambientCG Asphalt001 and Grass001 texture archives into public/ and added them to the local dev server, so the live site and npm start both serve them. public/art.mjs now finds the archives and replaces procedural asphalt and grass maps with the CC0 PBR maps. Provenance is recorded in ASSETS.md. No changes to controls, physics, routes or quality presets. Verified by tests and browser check.

## v0.9.4 — Solid buildings and parking practice
All rendered Y Block building footprints are solid, including concave outlines. The DHA-inspired route registers low-level building and wall geometry; motorway guardrails register solid barriers. Both cars sweep their rotated footprints against nearby obstacles and stop on impact; tree behavior is preserved. Low kerbs and open paved driveways remain passable. A fictional, optional precision parking bay near the Y Block spawn rewards stopping within its outline; free driving remains available. No new map claims are made by the parking exercise.

## Next major milestone — DHA ⇄ Lake City
User approved a single connected open world using open map data (not Google Maps), with a continuous Lahore Ring Road corridor between DHA and Lake City, real building and shop positions where verified, and realistic graphics. Build from OSM roads, junctions, building footprints and parks with documented data provenance, and streaming/chunking rather than loading an entire city at once. Add a driveable connection before detailed area passes; do not claim unverified façades/brands as exact reproductions. Preserve 60 FPS target and collision regression tests.

## v1.0.0 — Connected DHA and Lake City pilot
Added a continuous ~25 km drive each way using actual OSM road topology and Ring Road segments, two arrival/spawn choices, route minimap and ETA-free distance/arrival guidance. The existing Y Block scene is part of the same coordinates and all prior routes remain selectable. Added 3,094 building footprints, 3,328 road polylines/segments, 21 green polygons and 180 mapped named points; updated 22 Y Block names using matched OSM records. Data and limitations in CORRIDOR.md. Rendered appearance/height, flat bridge treatment, AI traffic and device FPS remain work in progress. 31 automated tests passed; actual Three.js geometry-construction and route spawn/arrival smoke checks passed; full GPU/browser interactive drive unverified.

## v1.0.1 — Navigation and performance
Actual current road detection from the nearest mapped road segment and heading, with road width checks, mapped sector names where explicit and "near" place labels where no surveyed boundary exists. Off-road status is separate from the selected route. Local minimap includes mapped road names, building/park footprints and a thick gold route; press M or select Full route for a destination-to-destination overview. Turn instructions use the directed route geometry; this is a fixed route with rejoin guidance, not a full route replanner.

FPS improvements: avoid redundant canvas resizing on fractional device pixel ratios, distance-cull corridor chunks using geometry bounds and conservative camera margin, omit flat facade window shadow casting and distant detail while preserving near geometry, hide the original pilot group when out of camera range, and reduce map/HUD work. Optional Adaptive FPS (enabled by default) gradually adjusts render resolution under sustained load; disable it to lock the chosen quality ceiling. No collision, map database, controls, car models, road geometry, lighting presets or routes changed. 37 unit/regression tests passed. Actual Three.js geometry and 2D canvas smoke tests passed at DHA/Ring Road/Lake City. At the DHA spawn, visible corridor triangle count fell from 297,460 to 85,108 before camera culling, and visible shadow-casting triangles from 258,560 to 23,684. These are software scene counts, not measured FPS; full hardware playtest is still required.
