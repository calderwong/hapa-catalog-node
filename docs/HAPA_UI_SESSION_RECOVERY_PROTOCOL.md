# Hapa UI Session Recovery Protocol

Contract: `hapa.catalog-ui-session-recovery.v1`

This protocol keeps every protected `.hapaCatalog` browser and Electron feature usable when its short-lived local session expires or disappears. It applies once beneath Card Shop, Storefront, analytics, operations, governance, and protected media so individual features do not invent their own authentication behavior.

## State model

```text
connecting -> signed_in
signed_in -> reconnecting -> signed_in
signed_in -> signing_out -> signed_out
signed_out -> connecting only after explicit Reconnect
connecting or reconnecting -> error when the local handshake cannot complete
```

While the state is unresolved, protected views render a connection state. They do not substitute empty arrays, zero counts, stale success labels, or partial projections for unavailable authenticated truth. The public in-app Guide remains readable.

## Recovery sequence

1. A protected request receives `401 unauthorized` with `stage: auth` from the local service.
2. All failed requests join one in-flight `POST /auth/bootstrap` handshake.
3. The same-origin loopback gate issues or renews the opaque HttpOnly session. The bearer credential never enters browser JavaScript.
4. Each rejected request is replayed at most once.
5. A second authentication rejection stops. The UI preserves its current feature context and exposes Reconnect.

The service authenticates `/capabilities`, `/v1/*`, and `/v2/*` before route dispatch or body parsing. A typed `stage: auth` rejection therefore proves that the rejected request produced no feature mutation, so its one replay is safe. Responses with another stage are not replayed.

## Fail-closed rules

- Network errors, aborts, `403`, `5xx`, malformed responses, and other ambiguous failures are never automatically replayed.
- Concurrent failures create one bootstrap request, not a reconnect storm.
- Explicit Sign Out sets a page-session latch before revocation, waits out any in-flight handshake, revokes its resulting cookie, and suppresses automatic recovery across reload. Only explicit Reconnect clears the latch.
- Reconnect renews an existing valid local session to a fresh 30-minute lease; expired or revoked sessions receive a new opaque identifier.
- Recovery changes connectivity only. It grants no new business scope, action authority, commerce eligibility, entitlement, canon status, or external-write permission.
- External writes caused by recovery itself are zero.

## Shared implementation boundary

`web/app.js` owns one response-level authenticated fetch gateway. JSON requests, semantic-plan responses, and entitled media blobs all pass through it. Browser and Electron use the same renderer and protocol. Feature renderers may still normalize optional source arrays defensively, but authentication absence must be represented as connection state—not data absence.

## Required verification

- Opening Card Shop while the initial handshake is pending produces no page error or false zero catalog.
- Revoking a session beneath the UI causes the concurrent Card reads to share one bootstrap and fully restore 2,021 products, 4,042 offers, and the Multiverse.
- A rejected protected mutation is executed exactly once after recovery.
- Explicit Sign Out survives reload without an implicit bootstrap; Reconnect restores the retained view.
- Electron demonstrates the same dropped-session recovery.
- Cross-origin, missing-intent, and non-loopback bootstrap requests remain denied.

Machine schema: [`contracts/hapa.catalog-ui-session-recovery.v1.schema.json`](contracts/hapa.catalog-ui-session-recovery.v1.schema.json). Example: [`contracts/examples/hapa.catalog-ui-session-recovery.v1.example.json`](contracts/examples/hapa.catalog-ui-session-recovery.v1.example.json).
