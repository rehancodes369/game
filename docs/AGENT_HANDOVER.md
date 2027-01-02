# Shared agent memory — 2027-01-02 (Freebuff checkpoint)
Read this file and AGENTS.md at the start of every session. GitHub is the shared source of truth, not either chat history.
## Current checkpoint
Date: 2027-01-02. Agent: Freebuff desktop. Checkpoint branch: chore/handover-checkpoint-2027-01-02 (base commit 9d6f61c on main).
Completed this session (no gameplay or code changes):
- Synced local main from 1017faa to 9d6f61c.
- Accepted the pending collaborator invitation for account ammarliaqat2025-netizen. Verified push access: repository permissions now include push: true and `git push --dry-run origin main` succeeds. Freebuff can sync and push without user terminal interaction.
- Ran `npm test` at 9d6f61c: 19 tests passed, 0 failed.
- Checked open PRs: none before this checkpoint PR. No dirty local changes.
- Verified live site https://game.homepro-services.workers.dev/ returns HTTP 200 and shows v0.9.2. Both GLB car files return HTTP 200.
- Verified reported PBR 404: https://game.homepro-services.workers.dev/Asphalt001_2K-JPG.zip and /Grass001_1K-JPG.zip return 404. The ZIP files exist in the repository root only, not in public/. The dev server (scripts/server.mjs) also does not serve them. In public/art.mjs, pbr() catches the failed fetch and keeps the procedural textures; the console logs "PBR fallback".
- HDR files rural_asphalt_road_2k.hdr and evening_road_01_2k.hdr also return 404 on the live site, but public code does not fetch them since v0.9.1.
- Collisions: tree trunk collision tests pass (v0.9.2). Building, wall, kerb and traffic collisions are still not implemented.
## Next task
Choose one scoped fix with the user. Options:
1. Fix the PBR asset 404: confirm licenses/provenance of the two AmbientCG-style ZIPs, move or copy them into public/ (about 27 MB), add them to scripts/server.mjs, verify the fallback warning is gone. Note: Cloudflare Workers static assets have a per-file size limit; verify before deploying.
2. Start a collision improvement for buildings, walls, kerbs or traffic.
No gameplay changes were made in this checkpoint, so no game rebuild was deployed. Deployed version remains v0.9.2. Deployment from Freebuff is not verified: wrangler is not installed locally and no deployment credentials were tested.
## Blockers
None for git sync, push and PRs from Freebuff. Game deployment from Freebuff is unverified.
## Checkpoint protocol
Before work, fetch latest main, inspect open PRs and current branch; never overwrite dirty local changes. Resume any recorded unfinished branch. Use feature branches and PRs per AGENTS.md. At every meaningful checkpoint and before switching agents, update this file with date, agent, branch, commit or PR, completed work, unfinished work, exact next action, tests and results, blockers, deployed version and verified URL. Push checkpoint branch and record its name in this file on main via PR when practical; never claim unpushed work is shared. If quota ends abruptly, recover from last pushed checkpoint and inspect open branches/PRs. Do not store secrets or personal information in this public repository.
## Switch prompt
Sync with GitHub, read AGENTS.md and docs/AGENT_HANDOVER.md and docs/USER_REQUIREMENTS.md, inspect open branches and PRs, then resume the latest unfinished task. Report blockers before editing.
