---
"@eristack/access": patch
---

Nest RBAC, ABAC, and PBAC guards now use `@Inject(Reflector)` so constructor metadata survives tsup builds and Nest can resolve Reflector in production dist.