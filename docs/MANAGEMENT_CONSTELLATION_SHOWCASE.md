# Management Constellation component showcase

The canonical load order is Neon tokens → transitions → Cards → controls → panels → app composition. Extend the app through shared classes and semantic data; do not hand-pick accent colors or hide truth in motion.

| Dimension | Canonical values | Rule |
|---|---|---|
| Type / hue | `protocol`, `skill`, `avatar`, `node`, `media`, `resource`, `quest`, `danger`, `lore` | Type communicates identity only. |
| State / motion | `idle`, `active`, `selected`, `channeling`, `cooldown`, `disabled`, `blocked`, `error`, `triumphant` | State always has text/icon redundancy and reduced-motion parity. |
| Priority / intensity | `0` critical through `3` low | Priority controls emphasis, never truth or authority. |
| Granularity | `chip`, `mini`, `standard`, `detail` | One object may change anatomy without changing its stable ID. |
| Perspective | Executive, Operator, Agent, Evidence | Presentation changes no fact, authority, receipt, or selection. |
| Responsive mode | desktop, tablet, task-first mobile | The same context/truth persists; narrow selection reveals the dossier. |

Extension checklist:

1. Use a stable API/CLI object ID and source contract.
2. Apply `hapa-btn`, `hapa-input`, `hapa-select`, `hapa-table`, `hapa-badge`, panel grammar, and record `data-card-type/state/priority/granularity`.
3. Expose accessible name, visible readout, units, grain, source, freshness, selected context, and table/list twin for visualization.
4. Route mutations through governed API/action contracts; local presentation state must remain zero-write.
5. Label fixture, scenario, production, missing, draft, receipt, and outcome truth explicitly.
6. Verify keyboard, focus, contrast, 200% zoom, reduced motion, responsive reveal, bounded focusables, web, Electron, and static truth.

Reference implementation: `web/index.html`, `web/app.js`, `web/styles.css`, and `web/design-system/vendor-manifest.json`.
