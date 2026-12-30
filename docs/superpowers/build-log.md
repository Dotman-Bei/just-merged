# Build log

One row per dispatch. The orchestrator re-runs every gate itself, compares each file with the plan, checks the scope, and only then commits. Opened 2026-12-30 by the orchestrator (`claude-opus-5-6`, effort `high` user-attested).

**Boot.** Stack rows S1 to S9 pass (flyctl 0.5.44 is installed and signed in). `CLAUDECODE=1`, and none of the settings that defeat routing is set. The manifest matches the plans: 48 tasks, no missing provider, no undeclared file.

**Routing.** Tiers and floors come from the tollgate report. The executor variants are installed in `.claude/agents/`, but a session only loads agent types when it starts, so this session dispatches `general-purpose` with a per-spawn `model` and `effort` instead. Executors are told not to spawn agents.

| Task | Tier | Requested | Resolved | Effort (authored, sent) | Result | Commit |
|---|---|---|---|---|---|---|
| scaffold-proof:1 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan | 684b324 |
| merge:1 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan | c411a62 |
| shared:1 | top | opus | claude-opus-5-6 | medium, medium | first try, matches the plan | dc0e74a |
| scaffold-proof:3 | top | opus | claude-opus-5-6 | medium, medium | first try, matches the plan | 1cecbc9 |
| scaffold-proof:2 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan (note 1) | a234ee9 |
| frontend-ui:1 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan and the reference | c30493e |
| merge:3 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan (note 2) | 6657c54 |
| shared:2 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan | 5e33b50 |
| merge:2 | standard | sonnet | claude-sonnet-5-6 | high, high | first try, matches the plan | afa28c9 |
| scaffold-proof:4 | top | opus | claude-opus-5-6 | high, high | first try, matches the plan (note 3) | 1253fef |
| merge:4 | standard | sonnet | claude-sonnet-5-6 | high, high | first try, matches the plan | a36a390 |
| shared:3 | standard | sonnet | claude-sonnet-5-6 | high, high | first try, matches the plan | 608ba80 |
| merge:5 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan | 04e393e |

## Notes

1. A Box reply that succeeds but isn't JSON throws a plain `SyntaxError`, not a `ServiceError`. Left as planned: Box replies never carry a visitor's words.
2. `readDocx` limits a file's packed size, not its unpacked size. Left as planned: it only reads files from the Box demo account. Visitors paste text and can't upload a file.
3. If proof check 4 fails, up to 200 characters of raw output go into `docs/gates/connector-proof.md`. Read the report before committing it. If a `flyctl` command fails partway, the run stops without writing a report, so keep the console output.
