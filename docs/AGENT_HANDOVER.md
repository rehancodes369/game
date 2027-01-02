# Shared agent memory — 2027-01-02 (v1.0.1 navigation and performance checkpoint)
Read this file and AGENTS.md at the start of every session. GitHub is the shared source of truth, not either chat history.
## Current checkpoint — navigation & FPS
Agent: Dot. Branch dot/navigation-fps-101, base 7436e07 (PR #21).
- Previous v1.0.0 deployment verified at https://rehancodes369.github.io/game/?v=100-7436e07; latest deployment receipt is PR #21.
- v1.0.1 adds actual current-road lookup, mapped sector/near-area labels, local/overview map toggle (M), turns and off-route rejoin guidance. Map data and directed routes unchanged.
- Adaptive FPS toggle, fixed fractional DPR resize churn, safe geometry-distance culling and distant flat-window LOD/shadow separation. Physics, collision geometry, assets and original quality presets preserved.
- Local 37/37 tests passed, including navigation and adaptive hysteresis, collision regressions and route clearance. Three.js geometry/canvas smoke at DHA, Ring Road and Lake City succeeded; DHA visible corridor triangles 297,460→85,108 and shadow-casting triangles 258,560→23,684 before frustum culling. No actual device FPS claim. Pending CI and Pages deploy.
- Next: user GPU test on both routes with Adaptive FPS on/off and the same graphics preset. Do not overwrite map and physics changes or infer device benchmarks.

## Current checkpoint — connected corridor
Agent: Dot. Branch: dot/dha-lake-city-100 (base 666bda6, merge PR #19). v0.9.4 CI/deploy passed and Pages version was verified.
- v1.0.0 adds both continuous DHA–Ring Road–Lake City routes (~25 km each), map/arrival guidance, 3,094 additional building footprints with solid collisions, 3,328 road polylines/segments, 21 green polygons, 180 mapped points; original Y Block + 3 prior routes intact.
- All 22 Y Block names match OSM records. Geofabrik source snapshot timestamp 2027-01-01T21:22:00Z; open-data provenance and reproduction instructions are in CORRIDOR.md.
- Local npm test 31/31; Three.js geometry-construction check 753 meshes, ~537k triangles across all chunks, finite vertices, both spawn locations collision-free, route arrival logic confirmed. Cloud WebGL unavailable; headless Chromium binary absent and browser download blocked, so actual full drive, visual quality and device FPS are unverified. PR #20 merged and CI passed. First Pages deployment returned zero artifact metadata records despite upload success; retry returned duplicate artifact records. Deployment workflow now uses an attempt-specific artifact name and waits briefly for metadata propagation. Pending fresh deployment.
- Next: manual game playtest on user GPU in both journey directions, then detail the Lake City and DHA facades, elevations/interchanges, traffic/parking, and verified landmarks. Do not expand unsupported map claims or overlap the other agent's integration files.
- v0.9.4 and Freebuff checkpoints retained below.

## Current checkpoint — collision and parking
Agent: Dot. Branch: dot/solid-buildings-094 (base 73cdefb, merge PR #18).
- Added spatially indexed polygon and box collision to the existing trunk solver; Y Block uses real mapped footprints including concavities, legacy city registers low-level rendered walls/buildings, motorway registers guardrails.
- Added an optional fictional parking practice bay near Y Block spawn; no map data changed. Both cars must fit and stop for one second, forward or reverse.
- npm test: 28/28 passed locally; node syntax checks passed. Cloud browser lacks WebGL so physical GPU driving/visual verification unavailable. Pending CI and Pages deploy.
- Next approved task: build continuous DHA–Ring Road–Lake City drive using open map data only (no Google Maps). Preserve existing routes; actual named sites only where evidenced; document approximations. See USER_REQUIREMENTS.md and ROADMAP.md. Do not overlap shared integration files with a parallel agent.
- Prior Freebuff PBR checkpoint retained below for reference.

## Current checkpoint
Date: 2027-01-02. Agent: Freebuff desktop. Checkpoint branch: docs/handover-093 (base commit 23fed89 on main, merge of PR #17).
## Completed this session
- v0.9.3 — Serve CC0 PBR asphalt and grass textures (PR #17, merge commit 23fed89):
  - Moved `Asphalt001_2K-JPG.zip` and `Grass001_1K-JPG.zip` from repo root into `public/`.
  - Added both files to the fixed file map in `scripts/server.mjs` with `application/zip`.
  - Bumped version label in `public/index.html` to `OPEN ROAD / v0.9.3`.
  - Added `docs/ASSETS.md` provenance (ambientCG Asphalt001 2K and Grass001 1K, CC0 1.0; OSM/ODbL; unverified GLB/HDR assets listed).
  - Added "v0.9.3 — PBR texture downloads" to `docs/ROADMAP.md`.
  - Updated `tests/server.test.mjs`: version assertion `/v0\.9\.3/` and 200 + `application/zip` checks for both ZIPs.
- Tests: `npm test` 19/19 pass at commit bce34fd. CI "Game CI" run 53302699941 succeeded on main.
- Local browser check at http://127.0.0.1:8080/: menu shows v0.9.3, both ZIPs fetched 200, no "PBR fallback" console warning. Local dev server still returns 404 for the GLB car files (pre-existing gap, out of scope).
- Deploy: "Deploy game" run 53302699858 succeeded. Deploy target is GitHub Pages (`rehancodes369.github.io/game/`), not the Cloudflare Workers URL.
- Verified live: https://rehancodes369.github.io/game/?v=0.9.3 returns 200 and shows `OPEN ROAD / v0.9.3`. Both ZIPs return 200 with the correct sizes (16,378,624 and 10,710,313 bytes).
- Note: https://game.homepro-services.workers.dev/ still shows v0.9.2 and returns 404 for both ZIPs. It is not updated by the GitHub Actions workflow. It needs a separate Cloudflare deploy (wrangler) or redirection to the Pages URL.

## Next task
Choose one scoped fix with the user. Options:
1. Building, wall, kerb and traffic collisions (tree trunk collision exists since v0.9.2).
2. Decide the single canonical live URL: either deploy the Cloudflare Worker from CI or point users to the GitHub Pages URL.
3. Body kit selector, or asset provenance for the GLB/HDR/tree assets.

## Blockers
None for git sync, push, PRs and GitHub Pages deploys from Freebuff. Cloudflare Workers deployment from Freebuff is still unverified (no local wrangler, no tested credentials).

## Checkpoint protocol
Before work, fetch latest main, inspect open PRs and current branch; never overwrite dirty local changes. Resume any recorded unfinished branch. Use feature branches and PRs per AGENTS.md. At every meaningful checkpoint and before switching agents, update this file with date, agent, branch, commit or PR, completed work, unfinished work, exact next action, tests and results, blockers, deployed version and verified URL. Push checkpoint branch and record its name in this file on main via PR when practical; never claim unpushed work is shared. If quota ends abruptly, recover from last pushed checkpoint and inspect open branches/PRs. Do not store secrets or personal information in this public repository.

## Switch prompt
Sync with GitHub, read AGENTS.md and docs/AGENT_HANDOVER.md and docs/USER_REQUIREMENTS.md, inspect open branches and PRs, then resume the latest unfinished task. Report blockers before editing.
