# Analytics Privacy Guide

Analytics is tenant-, role-, sphere-, row-, field-, lifecycle-, and sensitivity-scoped before a query plan or result exists. Minimum-cohort policy structurally removes protected values, denominators, truth metadata, record references, tooltips, exports, screenshots, and accessibility-tree content; suppression is not a visual mask.

Raw customer identities, private source payloads, prompts, notes, credentials, local filesystem paths, and rejected-event bodies never enter analytic cells or caches. Only stable pseudonymous references and redacted reason summaries may cross the privacy boundary. Denials are typed, auditable, and value-less.

Verify with `node --test test/analytics-authorization.test.mjs test/analytics-customer-cohort.test.mjs test/semantic-query-planner.test.mjs` and `npm run analytics:cross-cutting-gates`.
