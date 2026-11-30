# Security

`.hapaCatalog` is loopback-first.

- Default host: `127.0.0.1`.
- Default port: `8770`.
- Public loopback resources: `/`, `/health`, `/web/*`, `/docs/*`, and the tightly gated loopback-only `POST /auth/bootstrap` handshake.
- Authenticated application routes: `/capabilities`, `/v1/*`, and `/v2/*`.
- Token source: `HAPA_CATALOG_TOKEN`, then the external state-root `.node_token`, then a generated local token.
- Canonical runtime token: `$HAPA_CATALOG_STATE_ROOT` (outside the Git checkout).
- Authenticated identity source: the bearer credential mapping, never `x-hapa-identity`, `body.identity`, or `body.actor`.
- First-party UI auth: renewable 30-minute, in-memory, HttpOnly `SameSite=Strict` loopback session obtained from `POST /auth/bootstrap`.

## Static Asset Boundary

Only files whose canonical real paths remain beneath `web/` or the source-safe `docs/` publication tree are served by the live node. Parent traversal, encoded separators, symlinks that resolve outside the selected root, directories, and missing files return a generic `404` without exposing filesystem paths. Because `/docs/*` is intentionally readable by the loopback UI and is also the GitHub Pages publication root, it must contain only public-review documentation, static fixtures, and redacted evidence. `.node_token`, SQLite stores, private source payloads, manifests, logs, and runtime artifacts are never valid static assets.

Regression coverage lives in `test/api-smoke.test.mjs` and includes encoded parent paths for the token, database, and server source. `npm run repo:check` enforces the public-tree path/runtime/size rules. Raw screenshot and browser evidence belongs in the ignored local `docs/audits/assets/` tree or a separately governed release-artifact store; compact committed acceptance records must use repository-relative paths or Hapa path tokens.

## Credential-Bound Identity

The primary local bearer token maps to `local_operator` by default. Override the primary identity with `HAPA_CATALOG_IDENTITY_ID`. Additional local credentials may be supplied as `HAPA_CATALOG_AUTH_CREDENTIALS_JSON`, either as an array of `{ "token": "...", "identityId": "..." }` records or an object keyed by token. Keep this JSON in process environment or an external secret provider; never commit it.

For every protected mutation, authorization scopes and the recorded audit actor come from the identity bound to the presented bearer credential. Caller-supplied identity and actor fields cannot elevate privileges or rewrite the authenticated audit actor.

## Same-Origin UI Bootstrap

The browser and Electron surfaces do not read, render, paste, store, or log the bearer token. On load they POST to `/auth/bootstrap` with the first-party bootstrap intent header. The server issues an opaque random session cookie only when all of these are true:

- the server itself is bound to `127.0.0.1`, `::1`, or `localhost`;
- the request `Host` and `Origin` are the same loopback origin;
- the browser reports `Sec-Fetch-Site: same-origin`;
- the explicit first-party bootstrap intent header is present.

The opaque session exists only in server memory, expires 30 minutes after its latest accepted bootstrap/reconnect, is sent as `HttpOnly; SameSite=Strict`, and maps to the configured primary credential identity. `/auth/session` reports the signed-in identity without returning the session id or bearer value. Sign-out revokes the record and expires the cookie. Non-loopback binds cannot use bootstrap; API and CLI clients continue to use credential-bound bearer auth.

All protected browser and Electron requests follow [`hapa.catalog-ui-session-recovery.v1`](docs/HAPA_UI_SESSION_RECOVERY_PROTOCOL.md). Only a typed `401` with `stage: auth` can trigger automatic recovery. That rejection occurs before route dispatch or body parsing, so concurrent failures may share one bootstrap and replay the rejected request once without duplicating feature effects. A second rejection, `403`, `5xx`, abort, parse failure, or ambiguous transport failure is not replayed. Explicit Sign Out latches before revocation, suppresses automatic bootstrap across reload, and requires an explicit Reconnect.

This boundary prevents accidental token exposure through UI state, static assets, screenshots, web storage, and ordinary browser scripts. It does not defend against a malicious local process that can impersonate the loopback service, forge browser-like HTTP requests, inspect process memory, or control the operator's OS account. Network exposure still requires TLS and a real identity provider.

Do not commit `.node_token`, SQLite databases, import payloads, generated reports, logs, runtime files, or projection data.

Non-loopback exposure requires a separate security pass for TLS, token storage, allowed origins, rate limits, and identity provider integration.
