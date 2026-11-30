# Catalog security boundary

The Catalog is a loopback-first prototype. Protected HTTP routes require
a bearer credential. The server resolves the actor from its configured
credential mapping and applies that actor's scopes to protected actions.
Keep tokens and mappings in the operator's local configuration.

Static asset responses are confined to the configured web directory and
refuse files whose resolved location falls outside it. The web directory
is part of the trusted application installation and should stay stable
while the server runs.

See the [API guide](docs/API.md) for the supported interface. A deployed
service requires its own review and verification.
