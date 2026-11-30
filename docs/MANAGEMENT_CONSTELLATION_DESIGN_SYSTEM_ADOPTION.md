# Management Constellation Design-System Adoption Plan

Board card: HCAT-423  
Canonical source: `$HAPA_DESIGN_SYSTEM_ROOT`  
Target surfaces: `web/`, Electron renderer, and the generated static demo

## Outcome

`.hapaCatalog` will consume the Hapa Neoblade / NeonBlade Operator system as a versioned local layer while preserving all current DOM IDs, API calls, CLI parity, Electron behavior, and keyboard paths. Existing classes remain available during migration; canonical classes and data attributes are added beside them until the legacy selectors can be retired safely.

## Source and import strategy

The browser cannot depend on an absolute Desktop path. The implementation will vendor a traceable snapshot under `web/design-system/` with a source header and checksum, then serve it through the existing first-party web root.

Required load order:

1. `web/design-system/hapa-neon.css`
2. `web/design-system/hapa-transitions.css`
3. `web/design-system/hapa-card.css`
4. selected component modules for controls, panels, graphs, timelines, and library management
5. `web/styles.css` for app layout and temporary compatibility aliases

The static Pages build copies the same files. Electron continues to render the same first-party URL, so it receives the identical layer. A sync verifier will compare the vendored source version and required token values with the canonical Design Guild files; silent drift is a test failure.

## Token bridge

| Current token | Canonical semantic | Migration rule |
| --- | --- | --- |
| `--bg` | `--hapa-bg-deep` | Alias immediately, then replace usages |
| `--panel` | `--hapa-panel` | Alias immediately |
| `--panel-2` | `--hapa-bg-raised` | Alias immediately |
| `--line` | `--hapa-line` | Alias immediately |
| `--cyan` | `--hapa-neon-cyan` | System/live/protocol only |
| `--fuchsia` | `--hapa-neon-magenta` | Avatar/creative only |
| `--gold` | `--hapa-neon-gold` | Resource/quest/working only |
| `--green` | `--hapa-neon-green` | Healthy/saved/complete only |
| `--red` | `--hapa-neon-red` | Danger/blocked/error only |
| `--text` | `--hapa-ink` | Alias immediately |
| `--muted` | `--hapa-muted` | Alias immediately |

New interface work may only use canonical semantic tokens. Legacy aliases exist solely for incremental migration and are forbidden in new component selectors.

## Component migration map

| Current grammar | Canonical grammar | Primary surfaces |
| --- | --- | --- |
| `.topbar`, `.auth-row` | `.hapa-panel`, `.hapa-panel-head`, `.hapa-readout`, `.hapa-btn` | Mission Control and context bars |
| `.panel` | `.hapa-panel[data-variant]` | Node rail, filters, attention |
| `.operator-strip`, `.telemetry-card` | `.hapa-readout` | Agents, Items, performance panorama |
| `.row` | `.hapa-card[data-granularity="mini"]` or `.hapa-table` | Items, Inventory, Ops, Audit |
| `.task-card` | `.hapa-card[data-card-type="quest"]` | Board |
| `.agent-identity-card` | `.hapa-card[data-card-type="avatar"]` | Agent constellation |
| `.card-product-tile` | `.hapa-card[data-card-type]` | Card Shop |
| `.badge`, `.tag`, `.chip` | `.hapa-badge`, Hapa Card chip granularity | Status and filters |
| custom tabs | `.hapa-tabs` with ARIA tab contract | Agent workspace and perspectives |
| custom tables | `.hapa-table` plus windowed result contract | Forecasts and large collections |
| custom inspector sections | detail Hapa Card / card dossier | Resident inspector |
| custom bars | `.hapa-graph` plus text readout | Forecast and performance views |

## Universal state mapping

| Application state | `data-state` | Required redundant label |
| --- | --- | --- |
| available | `idle` | Available |
| running/current | `active` | Active |
| operator focus | `selected` | Selected |
| asynchronous work | `channeling` | Queued/working plus progress |
| temporarily unavailable | `cooldown` | Available in/time remaining |
| unavailable | `disabled` or `exhausted` | Disabled plus reason |
| action required | `blocked` or `error` | Blocked/error plus remediation |
| completed | `triumphant` then `idle` | Completed plus receipt |

Priority maps directly from P0–P3 to `data-priority="0"` through `"3"`. Domain object kind maps to the canonical design type; new hues are not created per record.

## Surface sequence

1. Mission Control shell and global context.
2. Universal operational Cards and resident dossier.
3. Agent constellation and assignment studio.
4. Work graph, timeline, and performance panorama.
5. Card Shop and existing specialized consoles.
6. Legacy row/table surfaces.
7. Static-demo projection and final cleanup.

Each step keeps both old and new class names until rendered tests pass. No big-bang markup rewrite is permitted.

## Accessibility and motion gates

- Default controls are at least 38px high; compact controls are never the only touch target.
- Operational body text remains at least 12px, with 10–12px reserved for short uppercase readout labels.
- Focus indication uses outline/ring plus hue and never removes the native path without replacement.
- Every icon-only control has an accessible name.
- Every graph has a text readout and table/list twin.
- Every selection reveals its resulting dossier immediately.
- All loops stop under `prefers-reduced-motion`, including spinners, beams, pulses, scans, and graph animation.
- Any operation over one second enters a visible queued, channeling, progress, success, or error state.

## Verification

- Token-sync test checks source version and required values.
- Component-contract tests check canonical class and data attributes on representative surfaces.
- Browser and Electron screenshots cover desktop, tablet, mobile, high contrast, and reduced motion.
- Keyboard tests cover node navigation, command palette, Cards, tabs, tables, graphs, and dossier reveal.
- Static demo verifies read-only truth boundaries and the same visual semantics.

## Preservation rules

- Do not rename existing IDs or remove legacy classes until dependent scripts/tests are migrated.
- Do not change API payloads to satisfy presentation needs; add an explicit projection contract when necessary.
- Do not introduce absolute filesystem URLs, remote font dependencies, or network-only assets.
- Do not encode authority, state, or truth only in CSS.
- Record a `design_pass` protocol note with before/after evidence for each shipped tranche.
