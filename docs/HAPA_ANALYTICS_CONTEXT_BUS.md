# Hapa Analytics Context Bus

`hapa.analytics-context-bus.v1` binds dashboard cards to one visible, URL-addressable analytics context. Cards declare consumed keys, fixed locks, supported values, selection behavior, and render permission.

Every update reports inherited, locked, updated, unchanged, constrained, or incompatible state. A constrained or incompatible card does not render with a silently rewritten period, currency, truth, scenario, role, scope, or selected object. The update tally and refusal reason remain visible.

The local controller supports apply, reset, history restore, selection clear, and a copy-safe context envelope. These are context operations only: no truth, permission, business, configuration, external, or upstream authority changes occur.
