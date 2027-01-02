# Shared agent memory — 2027-01-02
Read this file and AGENTS.md at the start of every session. GitHub is the shared source of truth, not either chat history.
## Current checkpoint
Documentation-only setup. No gameplay changes in this checkpoint. Freebuff reported local main at 1017faa, version v0.9.2, Three.js 0.170.0, Cloudflare Workers static deployment, npm test and npm start. These are reported observations; recheck current main and deployment before acting.
Live baseline: https://game.homepro-services.workers.dev/
Freebuff local clone exists; its push previously returned 403. Collaborator invitation was sent, acceptance and push not yet verified. ChatGPT connector has admin/push permissions.
## Next task
Verify Freebuff desktop can open existing local game folder, sync and push without user terminal interaction. Then verify reported PBR asset 404 and collisions; choose one scoped fix with user. No concurrent editing by both agents.
## Checkpoint protocol
Before work, fetch latest main, inspect open PRs and current branch; never overwrite dirty local changes. Resume any recorded unfinished branch. Use feature branches and PRs per AGENTS.md. At every meaningful checkpoint and before switching agents, update this file with date, agent, branch, commit or PR, completed work, unfinished work, exact next action, tests and results, blockers, deployed version and verified URL. Push checkpoint branch and record its name in this file on main via PR when practical; never claim unpushed work is shared. If quota ends abruptly, recover from last pushed checkpoint and inspect open branches/PRs. Do not store secrets or personal information in this public repository.
## Switch prompt
Sync with GitHub, read AGENTS.md and docs/AGENT_HANDOVER.md and docs/USER_REQUIREMENTS.md, inspect open branches and PRs, then resume the latest unfinished task. Report blockers before editing.
