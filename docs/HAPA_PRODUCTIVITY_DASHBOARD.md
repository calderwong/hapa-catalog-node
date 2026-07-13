# Hapa Productivity Dashboard View

`.hapaCatalog` exposes **Analytics → Hapa Productivity** as a read-only projection of the canonical Hapa productivity dashboard artifact.

- API: `GET /v1/analytics/hapa-productivity` (same-origin authenticated catalog session).
- Source: `HAPA_PRODUCTIVITY_DASHBOARD_PATH`, defaulting to the local `hapa-productivity-dashboard/public/data/dashboard-data.json` artifact.
- Content: Kanban tasks created/closed, completed Sprint Poker points, agentic AI spend context, ecosystem app snapshot, and monthly event history.
- Authority: none. The view performs zero external writes and never substitutes Catalog-derived metrics if the source artifact is unavailable.

Refresh the owning productivity dashboard first; reopening the Catalog view reads the current artifact.
