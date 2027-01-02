# Shared agent memory — 2027-01-02 (v0.9.4 collision checkpoint)
Read this file and AGENTS.md at the start of every session. GitHub is the shared source of truth, not either chat history.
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
