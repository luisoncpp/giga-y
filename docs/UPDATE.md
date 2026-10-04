# Keeping documentation current

Update docs when behavior, subsystem ownership, data contracts, setup, workflow, or meaningful constraints change. Internal refactors need updates only if existing guidance becomes inaccurate.

| Change | Document |
| --- | --- |
| Feature/status added, removed, or changed | [live/features.md](live/features.md) |
| New term or changed vocabulary | [live/glossary.md](live/glossary.md) |
| Ownership, dependencies, state, contracts | Relevant page in [architecture](architecture/README.md) |
| Journey, ordering, transitions, failure/retry | Relevant page in [flows](flows/README.md) |
| Useful pitfall or constraint | [lessons-learned](lessons-learned/README.md) |
| Setup or verification | [WORKFLOW.md](WORKFLOW.md), root README |
| Contributor conventions/startup | [GUIDELINES.md](GUIDELINES.md), [AGENTS.md](../AGENTS.md) |

## Review checklist

- Read current implementation, including uncommitted changes.
- Explain stable behavior/contracts; avoid code narration and duplicate sources of truth.
- Link owning files/symbols and related docs. Maintain indexes for added/renamed pages.
- Review cross-feature claims: stage IDs/boss keys, weapons/progress, collision/spawns, input/menus, rendering/audio.
- Separate observed limitations from intentions/proposals.
- Keep contributor instructions grounded in current sources and configured tooling. Remove obsolete behavior and integration claims.
- Verify relative links and report only checks actually run. Documentation review cannot establish browser/device behavior.

Completed plans, if used, belong in `docs/plans/done/`. Plans are optional working artifacts, not live documentation.


