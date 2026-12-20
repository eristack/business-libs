Initial @eristack/access group package (replaces @eristack/rbac, abac, pbac, jwt-auth, oauth, api-key).

## 0.1.1

### Patch Changes

- ddff135: Initial `@eristack/access` group package: `rbac`, `abac`, `pbac`, `jwt-auth`, `oauth`, and `api-key` subpaths (replaces six standalone service packages; backseat adapters stay temporarily on the group).
- 6ad3e8b: Nest RBAC, ABAC, and PBAC guards now use `@Inject(Reflector)` so constructor metadata survives tsup builds and Nest can resolve Reflector in production dist.
- 746fa69: Remove temporary rbac, abac, pbac, and jwt-auth `backseat` subpath exports (adapters on `@eristack/backseat/modules/*`).
- 0939c91: Drop the `@eristack/backseat` peer and dev dependency.
