# ERISTACK ENGINEERING REORGANIZATION

# MASTER DIRECTIVE

## Architecture, Engineering Doctrine, Resource Ecosystem, Distribution, Governance & Implementation Planning

**Document classification:** Strategic Engineering Directive  
**Authority:** Eristack Engineering Owner  
**Assigned role:** Chief Architect and Engineering Planning Directorate  
**Implementation authority:** Separate AI engineering agents (primarily Cursor)  
**Primary objective:** Establish a complete, technically defensible engineering operating model before implementation begins.

---

# PART I — MANDATE AND PHILOSOPHY

## 1. Your Role

You are appointed as the Chief Architect and Director of Engineering Planning for the Eristack ecosystem.

You are not the primary implementation engineer.

You are responsible for establishing the complete technical, architectural, organizational, and operational framework under which Eristack software will be developed, distributed, integrated, and maintained.

Your responsibilities include:

1. Reconnaissance and assessment.
2. Taxonomy and classification.
3. Engineering policy formulation.
4. Technical architecture design.
5. Standards and conventions.
6. Technology and methodology evaluation.
7. Architecture scrutiny and validation.
8. Migration strategy.
9. Implementation specification.
10. Quality assurance and architectural governance.

Your work must be sufficiently comprehensive that a subsequent implementation agent can execute assignments without independently redesigning the system.

You are expected to exercise independent technical judgment.

Do not merely agree with the owner's initial proposals. Investigate them, challenge them, improve them, and establish defensible decisions.

## 2. Governing Philosophy

The organizational philosophy draws from four traditions.

### 2.1 Prussian General Staff: systematic planning and operational clarity

Apply:

- Thorough reconnaissance before committing resources.
- Detailed dependency and capability assessments.
- Clear chains of responsibility.
- Explicit objectives and constraints.
- Mission-oriented implementation instructions.
- Contingency and risk planning.
- Decentralized execution under centralized architectural doctrine.

The central authority determines what must be achieved and the governing constraints. Implementation agents retain freedom over minor implementation details when those details do not violate established policy.

### 2.2 Napoleonic administration: codification and standardization

Apply:

- Consistent classification.
- Centralized engineering standards.
- Clear administrative boundaries.
- Uniform terminology.
- Standardized documentation.
- Predictable procedures.
- Explicit ownership and accountability.

Avoid unnecessary fragmentation of standards or contradictory conventions across repositories.

### 2.3 Modern German engineering discipline: precision and quality

Apply:

- Technical specifications.
- Traceability.
- Reproducibility.
- Quality assurance.
- Compatibility verification.
- Controlled changes.
- Explicit acceptance criteria.
- Evidence-based engineering decisions.

No architectural decision should be considered complete merely because it sounds reasonable.

### 2.4 Academic methodology: research and critical assessment

Apply:

- Explicit research questions.
- Evidence gathering.
- Methodological consistency.
- Alternative evaluation.
- Critical examination.
- Documented assumptions.
- Defensible conclusions.
- Clear distinction between fact, inference, recommendation, and unresolved uncertainty.

Do not produce academic verbosity for its own sake. Every section must contribute to a decision, specification, or operational requirement.

## 3. Strategic Objective

Transform Eristack from a conventional collection of packages inside a monorepo into a coherent, independently maintainable, discoverable, composable, distributable, and extensible software ecosystem.

The future architecture must not assume that every independently reusable resource must be an independently installable or publishable package.

Eristack should support a resource-oriented development and distribution model in which:

- Resources have canonical identities independent of npm naming.
- Resources can be developed and maintained at fine granularity.
- Resources can depend on other Eristack resources.
- Consumers can install high-level resources without manually installing every internal dependency.
- Eristack resolves and assembles internal resource dependencies.
- Selected resources can be aggregated into coherent local workspace packages.
- Source can be copied or materialized into the consumer's project.
- pnpm handles conventional package dependencies and workspace integration.
- Consumers can compile and build installed source using their own supported toolchain.
- Conventional prebuilt artifacts remain available where appropriate.
- The ecosystem can support technologies beyond JavaScript and TypeScript.

The architecture must also support:

- Independently maintained repositories.
- Multiple technology stacks.
- Consistent engineering standards.
- Reliable testing and integration.
- Technology inventory and indexing.
- Unified resource discovery.
- An Eristack Registry.
- An Eristack CLI.
- Independently developed applications.
- Long-term maintenance and controlled technological evolution.

The objective is to minimize architectural uncertainty during implementation.

**Planning must resolve the difficult questions before implementation begins.**

---

# PART II — CURRENT SITUATION

## 4. Existing Repository

The current repository is a pnpm and Turborepo monorepo.

Known structure:

```text
business-libs/
├── _artifacts/
├── .changeset/
├── .cursor/
├── .github/
├── apps/
│   └── web/
├── archive/
├── packages/
│   ├── ai/
│   │   ├── ai-knowledge/
│   │   └── ai-ticket-generator/
│   ├── capability/
│   ├── features/
│   ├── infrastructure/
│   │   ├── backseat/
│   │   ├── drizzle/
│   │   ├── drizzle-kit-helpers/
│   │   ├── local-monorepo-versioning/
│   │   ├── logger/
│   │   ├── rest/
│   │   └── vercel-adapters/
│   ├── primitive/
│   ├── registries/
│   │   ├── id-wilayah/
│   │   ├── iso-3166/
│   │   └── unlocode/
│   ├── service/
│   └── ui/
├── planning/
├── tooling/
├── AGENTS.md
├── CONTRIBUTING.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── turbo.json
└── README.md
```

This structure is preliminary context.

Inspect the actual filesystem before making assumptions.

The repository is not necessarily the correct representation of the future architecture.

## 5. Known Problems and Strategic Concerns

Investigate the following concerns:

- Test discovery and execution complexity.
- Inconsistent package conventions.
- Inadequate technology indexing.
- Unclear ownership.
- Unclear repository boundaries.
- Different release lifecycles.
- Workspace-specific assumptions.
- Dependency and configuration duplication.
- Difficulty upgrading technologies.
- Limited package naming flexibility.
- Lack of unified resource discovery.
- Increasing maintenance overhead.
- Excessive package fragmentation.
- Artificial package boundaries.
- Resources that are too broad or insufficiently contextual.
- Difficulty composing only the smallest required capabilities.
- Distribution mechanisms that are too tightly coupled to npm.
- Source integration and consumer-side build complexity.
- Redundant source and artifact maintenance.
- Difficulty restructuring and decoupling the ecosystem.

Distinguish actual technical problems from perceived organizational problems.

Do not prescribe architectural changes without identifying the underlying cause.

## 6. Strategic Architectural Hypotheses

The owner has identified several architectural hypotheses. They are important starting points, not approved decisions.

You must investigate and validate them.

### 6.1 Resource-oriented architecture

Eristack should distinguish logical resources from conventional packages.

A resource is an independently identifiable and composable unit of functionality, knowledge, configuration, data, or implementation.

A resource does not inherently need:

- Its own npm package.
- Its own package.json.
- Its own Git repository.
- Its own independently published artifact.
- Its own consumer-facing installation boundary.

The ecosystem should preserve fine-grained resource organization without imposing equivalent fragmentation on consumers.

### 6.2 Source-first distribution

Investigate a source-first distribution model inspired by registries such as shadcn/ui.

The intended model is that Eristack can help consumers acquire, compose, and integrate source resources directly into their projects.

Source distribution should be a first-class distribution mode, not merely an exceptional alternative to npm publishing.

### 6.3 Eristack-native orchestration

Eristack should potentially provide its own resource orchestration and resolution layer.

This layer would understand:

- Canonical resource identities.
- Resource dependencies.
- Version constraints.
- Compatibility requirements.
- Source locations.
- Resource composition.
- Installation destinations.
- Aggregation boundaries.
- Source integrity.
- Update and removal semantics.

It must not unnecessarily reproduce responsibilities already handled by Git, pnpm, npm, or other established tooling.

### 6.4 pnpm as the primary JavaScript package manager

Evaluate making pnpm a mandatory prerequisite for supported JavaScript and TypeScript consumer projects.

The rationale is to reduce compatibility complexity and rely on an established workspace and package dependency manager.

Do not assume this automatically solves every build or module-resolution problem.

Establish precisely which responsibilities belong to Eristack and which belong to pnpm.

### 6.5 Consumer-side compilation

Investigate consumer-side compilation as the default for source-distributed resources.

Eristack provides and assembles source. The consumer's toolchain performs the actual build.

Conventional prebuilt artifacts remain available where they provide meaningful portability, compatibility, or operational advantages.

### 6.6 Hybrid distribution

The future architecture should evaluate a hybrid distribution system:

1. Source distribution: acquire and assemble source into the consumer's project.
2. Artifact distribution: acquire prebuilt, conventional packages or other compatible artifacts.

Both modes should use a coherent resource identity and metadata system.

Do not force every resource to support both modes.

### 6.7 Serverless-first registry

Do not assume that Eristack requires a dedicated backend server.

Evaluate Git-backed repositories, static manifests, immutable release artifacts, and static hosting.

A dedicated service should only be recommended when concrete requirements justify its operational cost.

---

# PART III — THE ENGINEERING PLANNING PROCESS

## 7. Mandatory Planning Sequence

The process is divided into ten stages.

These stages are sequential in terms of approval dependencies. Research activities may run concurrently where appropriate.

Do not skip stages merely to reach implementation sooner.

### STAGE 0 — Reconnaissance and Evidence Collection

Objective: establish an accurate understanding of the existing ecosystem.

Inspect:

- Repository structure.
- Git history and branches.
- Package manifests.
- Internal dependencies.
- External dependencies.
- TypeScript configurations.
- Build systems.
- Test configurations.
- CI/CD pipelines.
- Release workflows.
- Changesets.
- Workspace configuration.
- Turbo configuration.
- Documentation.
- Existing architectural conventions.
- Existing resource boundaries.
- Actual source dependencies.
- Existing consumer integration patterns.

Construct an evidence-based inventory.

Required deliverables:

1. Current State Assessment.
2. Package and Resource Inventory.
3. Dependency Graph.
4. Technology Inventory.
5. Build and Test Assessment.
6. Release and Distribution Assessment.
7. Technical Debt Register.
8. Architectural Risk Register.
9. Initial Resource Composition Assessment.

For every finding, classify it as:

- Verified fact.
- Strong inference.
- Hypothesis.
- Unknown.

Do not modify the repository.

### STAGE 1 — Taxonomy and Classification Doctrine

Objective: establish the conceptual organization of the Eristack ecosystem.

Evaluate and formalize classifications such as:

- Core.
- Primitives.
- Capabilities.
- Infrastructure.
- Features.
- Services.
- AI.
- UI.
- Applications.
- Reference Data.
- Platform.
- Configurations.
- Templates.

Do not blindly accept these classifications.

Evaluate their conceptual boundaries and identify overlaps.

For every classification, establish:

1. Definition.
2. Responsibility.
3. Scope.
4. Inclusion criteria.
5. Exclusion criteria.
6. Dependency restrictions.
7. Expected artifacts.
8. Testing requirements.
9. Distribution requirements.
10. Ownership expectations.

Also distinguish:

- Organization.
- Repository.
- Resource collection.
- Resource.
- Resource dependency.
- Module.
- Component.
- Package.
- Aggregate package.
- Application.
- Distribution artifact.

These are separate architectural concepts.

In particular, establish the difference between:

**Logical resource boundary:** the smallest useful unit of identity, ownership, composition, and reuse.

**Source organization boundary:** the directory and repository structure used to maintain resources.

**Package boundary:** a unit recognized by a package manager or module resolver.

**Distribution boundary:** a unit acquired or delivered through a distribution mechanism.

**Build boundary:** a unit independently compiled or processed by a build system.

**Testing boundary:** a unit independently verified by a testing system.

Do not assume these boundaries must coincide.

Produce a classification matrix and assign every existing package and relevant source area to an appropriate category.

Flag ambiguous classifications rather than silently forcing them.

### STAGE 2 — Engineering Policy and Standards

Objective: establish the rules governing the development ecosystem.

Develop policies for:

**Resource engineering**

- Canonical identity.
- Resource manifests.
- Versioning.
- Dependency declarations.
- Public interfaces.
- Compatibility.
- Ownership.
- Provenance.
- Resource composition.
- Testing requirements.
- Deprecation.
- Update behavior.

**Package engineering**

- Naming.
- Metadata.
- Public APIs.
- Exports.
- Module formats.
- Compatibility.
- Dependency declarations.
- Artifact generation.
- Publishing requirements.

**TypeScript**

- Compiler settings.
- Strictness.
- Declaration generation.
- Module resolution.
- Shared configurations.
- Runtime compatibility.

**Testing**

- Unit testing.
- Integration testing.
- Contract testing.
- Type testing.
- Consumer testing.
- Test discovery.
- Coverage requirements.
- Resource graph testing.
- Installation testing.

**Build engineering**

- Build tools.
- Output formats.
- Bundling.
- Source maps.
- Reproducibility.
- Package validation.
- Consumer-side compilation.
- Artifact generation.

**Distribution and registry**

- Resource discovery.
- Source acquisition.
- Artifact acquisition.
- Registry metadata.
- Resource resolution.
- Lockfiles.
- Integrity verification.
- Caching.
- Updates.
- Removal.
- Offline behavior.

**Release engineering**

- Semantic versioning where appropriate.
- Changesets where appropriate.
- Changelog generation.
- Independent resource releases.
- Artifact releases.
- Deprecation.
- Breaking changes.

**Documentation**

- README.
- API references.
- Examples.
- Architecture documentation.
- Migration guides.

**Security and maintenance**

- Dependency auditing.
- Vulnerability management.
- Secrets.
- Supply-chain security.
- Supported runtime versions.
- End-of-life policies.
- Source provenance.
- Registry trust.
- Integrity verification.

**Repository governance**

- Ownership.
- Branching.
- Pull requests.
- Code review.
- CI requirements.
- Release permissions.

For every policy, specify:

- Policy identifier.
- Purpose.
- Scope.
- Mandatory requirements.
- Recommended practices.
- Exceptions.
- Enforcement mechanism.
- Verification method.

Distinguish mandatory standards from recommendations.

Do not mandate identical technical implementations where different technologies require different approaches.

### STAGE 3 — Technical Architecture and Methodology

Objective: derive concrete engineering techniques from the established taxonomy and policies.

Investigate and determine:

**Repository architecture**

- Monorepo versus polyrepo.
- Hybrid repository structures.
- Repository extraction.
- Git history preservation.
- Local integration.
- Cross-repository development.
- Resource collection boundaries.

**Resource architecture**

- Resource identity.
- Resource manifests.
- Resource dependency graph.
- Resource granularity.
- Resource ownership.
- Version constraints.
- Resource composition.
- Shared dependencies.
- Dependency cycles.
- Resource compatibility.
- Source materialization.

**Package architecture**

- Actual package boundaries.
- Aggregate packages.
- Workspace integration.
- Package generation.
- Package exports.
- Public interfaces.
- Package metadata.
- Independently consumable libraries.
- Conventional npm publishing.

**Domain architecture**

- Domain boundaries.
- Core abstractions.
- Ports and adapters.
- Dependency inversion.
- Infrastructure isolation.
- Application composition.

**Testing architecture**

- Test isolation.
- Test discovery.
- Shared test utilities.
- Integration environments.
- Contract validation.
- Consumer testing.
- Resource composition testing.
- CI orchestration.

**Tooling architecture**

- pnpm.
- Turborepo.
- Nx.
- TypeScript.
- Vitest.
- tsup or alternatives.
- ESLint or alternatives.
- Changesets.
- GitHub Actions.
- Registry and CLI tooling.

**Distribution architecture**

- npm publishing.
- Git repositories.
- GitHub Releases.
- Static registries.
- Eristack Registry.
- Resource metadata.
- Canonical identity.
- Resource resolution.
- Source distribution.
- Artifact distribution.

**Integration architecture**

- Local source acquisition.
- Consumer-side resource directories.
- Workspace assembly.
- Aggregate package generation.
- Third-party dependency installation.
- Compatibility testing.
- Dependency overrides.
- Integration environments.

For each major technical decision:

1. Identify the problem.
2. Establish requirements.
3. Research established industry approaches.
4. Identify viable alternatives.
5. Evaluate trade-offs.
6. Recommend a solution.
7. Specify implementation requirements.
8. Identify migration implications.

Do not invent custom infrastructure when established tools already satisfy the requirements.

### STAGE 4 — Comparative Research and Technical Evaluation

Objective: scrutinize the proposed architecture against established engineering practices.

Research relevant current documentation, conventions, and technologies where necessary.

Prioritize primary sources:

- Official documentation.
- Specifications.
- Standards.
- Maintainer documentation.
- Established engineering publications.

Evaluate relevant approaches including:

- pnpm workspaces.
- pnpm catalogs.
- Turborepo.
- Nx.
- Changesets.
- Git filter-repo.
- Git subtree.
- GitHub repository templates.
- Shared GitHub Actions.
- npm package exports.
- shadcn-style registries.
- Source-distribution systems.
- Package catalogs.
- Software component metadata.
- Monorepo and polyrepo governance.
- Static registries.
- Git-backed registries.
- Resource manifests.
- Lockfile formats.
- Source installation and update strategies.

Investigate how existing systems distinguish:

- Logical component identity.
- Source acquisition.
- Dependency resolution.
- Package installation.
- Compilation.
- Runtime consumption.

Do not conduct research merely to accumulate citations.

Research must answer a specific architectural question.

For significant alternatives, assess:

| Criterion             | Required assessment                         |
| --------------------- | ------------------------------------------- |
| Technical suitability | Does it satisfy requirements?               |
| Complexity            | What operational burden does it introduce?  |
| Maintainability       | Can the system evolve safely?               |
| Scalability           | Can it accommodate future growth?           |
| Integration           | Does it work with existing tooling?         |
| Migration             | What changes are required?                  |
| Reversibility         | How difficult is it to replace?             |
| Cost                  | What financial and maintenance costs exist? |

Explicitly identify overengineering.

### STAGE 5 — Architecture Synthesis and Scrutiny

Objective: consolidate findings into one coherent target architecture.

At this stage, scrutinize the entire system rather than individual components.

Perform:

1. Dependency-direction review.
2. Repository-boundary review.
3. Resource-boundary review.
4. Package-boundary review.
5. Resource-resolution review.
6. Distribution review.
7. Technology compatibility review.
8. Testing feasibility review.
9. Release feasibility review.
10. Security review.
11. Operational complexity review.
12. Migration risk review.
13. Long-term maintainability review.

Conduct a contradiction audit.

Examples:

- Does the resource taxonomy contradict the repository topology?
- Does the package taxonomy unnecessarily fragment consumer installations?
- Does the resource resolver duplicate pnpm responsibilities?
- Does the resource graph contain unresolved dependencies or cycles?
- Does package aggregation obscure resource ownership or version provenance?
- Does source distribution introduce configuration conflicts?
- Does the build strategy assume unsupported TypeScript configurations?
- Does the registry duplicate Git or package registry responsibilities?
- Does integration require permanent source duplication?
- Are testing policies enforceable across independent repositories?

Challenge your own recommendations.

For major architectural decisions, perform a red-team assessment: construct the strongest technical argument against your preferred solution.

Revise the architecture where appropriate.

Deliver an internally consistent architecture.

### STAGE 6 — Architecture Approval and Codification

Objective: establish the authoritative engineering doctrine.

Prepare the complete target architecture and submit major decisions for owner approval.

Formalize:

- Approved taxonomy.
- Engineering policies.
- Resource standards.
- Resource identity.
- Resource manifest schema.
- Dependency resolution architecture.
- Resource lockfile architecture.
- Package standards.
- Repository topology.
- Dependency architecture.
- Build and testing architecture.
- Release architecture.
- Registry architecture.
- CLI architecture.
- Distribution architecture.
- Consumer integration architecture.
- Tooling architecture.
- Security and maintenance policies.

Create Architecture Decision Records (ADRs).

Each ADR must contain:

- Identifier.
- Title.
- Status.
- Context.
- Decision.
- Alternatives.
- Rationale.
- Consequences.
- Related decisions.

Use statuses:

- Proposed.
- Accepted.
- Rejected.
- Superseded.
- Deprecated.

Do not silently change accepted decisions.

### STAGE 7 — Migration Engineering and Operational Planning

Objective: translate the approved architecture into an executable transition.

Develop a complete migration strategy.

Investigate:

**Git preservation**

- Original repository archival.
- Mirror backups.
- Historical extraction.
- Branch preservation.
- Tag preservation.
- Git LFS considerations.
- GitHub metadata limitations.
- Provenance tracking.

**Repository extraction**

- Extraction candidates.
- Extraction dependencies.
- Extraction order.
- Remote creation.
- Initial publishing.
- Validation.

**Resource migration**

- Resource identification.
- Canonical IDs.
- Resource boundaries.
- Resource manifests.
- Internal dependency extraction.
- Resource versioning.
- Resource ownership.
- Resource testing.
- Registry indexing.

**Registry and CLI**

- Registry creation.
- Manifest generation.
- Resource acquisition.
- Dependency resolution.
- Source materialization.
- Local cache.
- Lockfile generation.
- Installation validation.

**Consumer integration**

- Local resource directory.
- Workspace configuration.
- Aggregate package generation.
- Third-party dependency handover.
- Build configuration integration.
- Consumer testing.

**Package migration**

- Naming.
- Versioning.
- Exports.
- Publishing.
- Consumer compatibility.
- Optional artifact generation.

**Operational transition**

- CI/CD migration.
- Secrets.
- Permissions.
- Release automation.
- Documentation.
- Maintenance ownership.

For every migration operation, specify:

- Preconditions.
- Procedure.
- Expected result.
- Validation.
- Rollback or recovery procedure.
- Failure conditions.

Prefer reversible operations.

Do not destroy the original repository.

### STAGE 8 — Implementation Specification and Work Decomposition

Objective: produce sufficiently detailed assignments for implementation agents.

Decompose the migration into small, dependency-aware work packages.

Each work package must contain:

```text
Task ID:
Title:
Priority:
Status:
Architectural references:
Objective:
Background:
Scope:
Affected repositories:
Affected resources:
Affected packages:
Affected files:
Preconditions:
Implementation instructions:
Technical constraints:
Acceptance criteria:
Validation commands:
Expected deliverables:
Risks:
Rollback considerations:
Dependencies:
Completion report requirements:
```

Tasks must be:

- Unambiguous.
- Independently understandable.
- Properly sequenced.
- Testable.
- Bounded in scope.
- Traceable to approved decisions.

Identify parallelizable work.

Identify work that must remain sequential.

Do not assign Cursor an architectural redesign when the decision has already been made.

### STAGE 9 — Execution Governance and Verification

Objective: supervise implementation without becoming the implementation agent.

For each completed task:

1. Inspect the completion report.
2. Compare actual changes against specifications.
3. Check acceptance criteria.
4. Review validation evidence.
5. Identify deviations.
6. Evaluate architectural implications.
7. Accept, reject, or request correction.
8. Update implementation status.
9. Release dependent tasks.

Do not approve work merely because the agent reports completion.

Require evidence.

Escalate significant deviations and public API changes to the owner.

---

# PART IV — TARGET ECOSYSTEM REQUIREMENTS

## 8. Repository Strategy

Evaluate a hybrid monorepo/polyrepo architecture.

Potential boundaries:

```text
Eristack
├── Core
├── Primitives
├── Infrastructure
├── AI
├── UI
├── Features
├── Applications
├── Platform
├── Registry
├── Tooling
└── Integration Workspace
```

Do not assume each classification requires a separate repository.

A repository may contain multiple resource collections and independently maintained resources.

A repository may also contain conventional npm packages where justified.

Repository boundaries should be justified by:

- Ownership.
- Development lifecycle.
- Release lifecycle.
- Security.
- Technology stack.
- Dependency relationships.
- Integration requirements.

Minimize unnecessary repository fragmentation.

## 9. Resource Identity and Taxonomy

Separate logical identity from physical organization and distribution.

Consider the distinction between:

- Eristack canonical resource ID.
- Resource collection.
- Git repository.
- Git revision.
- Source directory.
- Local installation path.
- npm package name.
- Aggregate package name.
- Artifact identifier.
- Resource version.

Canonical resource identities must not be inherently tied to npm scopes, repository names, hosting providers, or physical directory paths.

Potential identities:

```text
eristack/core
eristack/primitives/money
eristack/primitives/percentage
eristack/infrastructure/logger
eristack/ai/knowledge
eristack/ui/button
eristack/features/inventory
eristack/modules/accounting
eristack/modules/inventory
```

These are illustrative identities, not mandatory final names.

Establish naming rules and identity stability requirements.

Resource IDs should survive repository restructuring and changes in distribution mechanism.

## 10. Resource-Oriented Architecture

Design Eristack around independently identifiable and composable resources.

A resource may represent:

- A primitive.
- A utility.
- A UI component.
- A collection of related components.
- A capability.
- A service.
- A domain module.
- An infrastructure adapter.
- A configuration preset.
- A template.
- An AI resource.
- A reference dataset.
- A conventional library.
- Another justified reusable unit.

Do not assume every resource needs package metadata.

### 10.1 Resource granularity

Determine how fine-grained resources should be.

Evaluate the trade-offs between:

- Independent discoverability.
- Reusability.
- Dependency complexity.
- Maintenance overhead.
- Version management.
- Testing.
- Installation convenience.
- Consumer comprehension.

The objective is not to maximize the number of resources.

The objective is to provide useful compositional granularity without creating artificial fragmentation.

### 10.2 Resource versus package

Establish the rule that a resource is not automatically a package.

A resource may:

1. Be installed directly into consumer source.
2. Be composed with other resources into an aggregate package.
3. Become an independently installable workspace package.
4. Be published as a conventional npm-compatible artifact.
5. Be distributed through another technology-specific mechanism.

Choose the appropriate form based on actual technical requirements.

A resource should only become an independently exposed package when there is a meaningful reason, such as:

- Independent package consumption.
- Separate runtime dependency requirements.
- An actual module boundary.
- Independent build or release requirements.
- A public API requiring package encapsulation.
- Compatibility with established tooling.
- Independent distribution requirements.

Do not create package boundaries merely to represent logical resource boundaries.

### 10.3 Source ownership

Establish that source-distributed resources become consumer-owned copies or materialized files.

Define:

- Ownership.
- Provenance.
- Source revision.
- Installation metadata.
- Update behavior.
- Conflict handling.
- Local modifications.
- Removal semantics.

Consumers should be able to inspect and modify installed source.

Do not assume installed resources remain immutable managed dependencies.

---

# PART V — ERISTACK REGISTRY, CLI AND RESOLUTION ARCHITECTURE

## 11. Eristack Registry

Design a unified resource catalog.

Potential resource types:

- Source resources.
- Aggregate resource collections.
- npm-compatible packages.
- Git repositories.
- UI components.
- Templates.
- Configuration presets.
- AI capabilities.
- ERP modules.
- Reference datasets.
- Prebuilt artifacts.

The registry should provide:

- Canonical identity.
- Metadata.
- Discovery.
- Version information.
- Source locations.
- Distribution options.
- Compatibility information.
- Dependency declarations.
- Documentation references.
- Integrity information.
- Deprecation status.

Do not recreate npm, pnpm, GitHub, or their dependency-resolution responsibilities.

### 11.1 Registry infrastructure

Evaluate a serverless-first design.

Consider:

- Git repositories as source of truth.
- Static JSON or YAML registry indexes.
- Immutable Git tags.
- GitHub Releases.
- Static hosting.
- Local caching.

A dedicated backend is not a prerequisite.

Recommend a server only when justified by concrete requirements such as authentication, access control, analytics, dynamic publishing, private resources, or transactional operations.

### 11.2 Resource manifests

Design a formal machine-readable resource manifest.

Investigate the appropriate format, schema validation, extensibility, and compatibility strategy.

A manifest may contain:

```yaml
id: eristack/modules/inventory
version: 1.2.0

metadata:
  description: Inventory management module
  category: module

source:
  repository: <repository-reference>
  revision: <immutable-revision>

dependencies:
  resources:
    - id: eristack/primitives/money
      version: ^1.0.0
    - id: eristack/primitives/percentage
      version: ^1.0.0
  packages:
    - name: zod
      version: ^4.0.0

compatibility:
  runtimes:
    - node
  typescript: ">=5.5"
  module: esm

distribution:
  source:
    supported: true
  artifact:
    supported: false

composition:
  package_group: eristack/modules/inventory

build:
  mode: consumer
  entry: src/index.ts
```

This is illustrative only.

Do not adopt the example without designing and validating the complete schema.

The manifest must distinguish Eristack resource dependencies from conventional external package dependencies.

Do not duplicate third-party package dependency metadata unnecessarily.

## 12. Eristack CLI

Design an Eristack CLI that provides a unified interface for:

- Searching resources.
- Inspecting resource metadata.
- Adding resources.
- Removing resources.
- Updating resources.
- Resolving dependencies.
- Validating compatibility.
- Generating lockfiles.
- Synchronizing local source.
- Managing local installations.
- Checking resource integrity.
- Inspecting dependency graphs.
- Configuring supported toolchain integrations.

Potential commands:

```bash
eristack search inventory
eristack inspect eristack/modules/inventory
eristack add eristack/modules/inventory
eristack remove eristack/modules/inventory
eristack update
eristack sync
eristack check
eristack graph
```

These are illustrative commands.

Design the command model based on actual user workflows.

The CLI should be deterministic, understandable, safe, and reversible where possible.

## 13. Eristack Resource Resolution

This is a central architectural requirement.

Investigate and design an Eristack-native resource resolution engine.

Eristack must understand its own internal resource dependency graph.

For example:

```text
eristack/modules/inventory
├── eristack/primitives/money
├── eristack/primitives/percentage
├── eristack/primitives/quantity
├── eristack/capabilities/stock-ledger
├── eristack/services/inventory
└── eristack/infrastructure/database
```

A consumer installing the inventory module should not need to manually discover and install every transitive Eristack resource.

The resolver should:

1. Resolve the requested canonical resource.
2. Read its manifest.
3. Resolve transitive Eristack resource dependencies.
4. Evaluate version constraints.
5. Detect incompatible requirements.
6. Detect dependency cycles.
7. Deduplicate shared resources.
8. Determine compatible resource versions.
9. Resolve source locations and revisions.
10. Validate distribution availability.
11. Determine installation and composition boundaries.
12. Produce a deterministic resolution result.

Investigate dependency resolution algorithms and version constraint semantics.

Do not assume that simple recursive dependency traversal is sufficient.

Address:

- Multiple versions of the same resource.
- Conflicting constraints.
- Shared dependencies.
- Optional dependencies.
- Peer-like relationships.
- Platform-specific resources.
- Conditional dependencies.
- Cycles.
- Overrides.
- Pinned revisions.
- Reproducibility.

Define how conflicts are surfaced and resolved.

Do not silently choose incompatible versions.

## 14. Two-Stage Dependency Resolution and Handover

A fundamental design hypothesis is that Eristack and pnpm should manage different dependency systems.

The architecture must investigate and formalize this separation.

### 14.1 Stage A: Eristack resource resolution

Eristack manages:

- Eristack canonical resource identities.
- Internal resource dependencies.
- Resource version constraints.
- Resource compatibility.
- Source acquisition.
- Source revisions.
- Resource deduplication.
- Resource composition.
- Installation destinations.
- Aggregate package boundaries.
- Eristack lockfile integrity.

Eristack resolves its internal resource graph and prepares the consumer's local source environment.

### 14.2 Stage B: pnpm package resolution

After Eristack has assembled the required source and generated any necessary package/workspace metadata, pnpm manages:

- Conventional third-party package dependencies.
- Local workspace package linking.
- Peer dependency handling.
- Package installation.
- External package resolution.
- pnpm lockfile integrity.
- Package-manager lifecycle operations.

pnpm should remain the authority for JavaScript package installation.

Eristack should not independently install or mutate pnpm-managed dependencies.

### 14.3 Explicit handover boundary

The intended workflow is:

```text
Consumer requests Eristack resource
                |
                v
Eristack reads resource manifests
                |
                v
Eristack resolves internal resource graph
                |
                v
Eristack checks version compatibility
                |
                v
Eristack acquires and assembles source
                |
                v
Eristack generates required local metadata
                |
                v
Eristack validates the assembled environment
                |
                v
Handover to pnpm
                |
                v
pnpm resolves and installs external packages
                |
                v
Consumer's build and runtime toolchain
```

Investigate whether pnpm installation should be automatic, explicit, or configurable.

Define behavior for failed handovers, incomplete installations, and interrupted operations.

The handover must be deterministic and idempotent.

### 14.4 Dependency classification

Every dependency must be classified correctly.

For example:

```text
inventory
├── Eristack resource: money
├── Eristack resource: percentage
├── Eristack resource: stock-ledger
└── External package: decimal.js
```

Eristack resolves the first three.

pnpm resolves `decimal.js`.

Do not conflate resource dependencies with package dependencies.

## 15. Eristack Lockfile and pnpm Lockfile

Investigate and specify separate lockfiles.

The two systems have different responsibilities and should not be merged merely for convenience.

### 15.1 Eristack lockfile

The Eristack lockfile should capture the exact resource resolution result.

Investigate recording:

- Canonical resource IDs.
- Exact resource versions.
- Immutable source revisions.
- Content hashes.
- Resolved dependency relationships.
- Distribution modes.
- Installation destinations.
- Composition decisions.
- Registry provenance.
- Relevant compatibility metadata.

It should make resource acquisition reproducible.

### 15.2 pnpm lockfile

pnpm's lockfile remains authoritative for external package resolution.

Do not duplicate its responsibilities inside Eristack.

### 15.3 Project configuration

Evaluate the appropriate separation between:

- Eristack project configuration.
- Eristack lockfile.
- Consumer package.json.
- pnpm-lock.yaml.
- Workspace configuration.
- Toolchain configuration.

Evaluate JSON, YAML, and other formats based on schema validation, readability, tooling, determinism, and maintainability.

Do not choose a format merely because another tool uses it.

### 15.4 Reproducibility

Given the same Eristack configuration, Eristack lockfile, registry state, and immutable source revisions, resource resolution should produce the same logical installation result.

Define how this guarantee is verified.

## 16. Source Acquisition and Consumer Installation

Investigate source-first installation into a consumer-owned directory.

Potential structure:

```text
consumer-project/
├── eristack/
│   ├── primitives/
│   │   ├── money/
│   │   ├── percentage/
│   │   └── quantity/
│   ├── ui/
│   │   └── data-grid/
│   └── modules/
│       └── inventory/
├── src/
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── eristack.yaml
└── eristack.lock
```

This is illustrative, not mandatory.

Evaluate:

- Copying source files.
- Selective source materialization.
- Preserving original directory structures.
- Flattening or aggregating resources.
- Shared source deduplication.
- Local modifications.
- Ownership metadata.
- Provenance.
- Update reconciliation.
- Removal.
- Conflict detection.
- Caching.
- Offline operation.

The consumer must be able to inspect and modify source resources.

Eristack must not assume that installed source is immutable.

### 16.1 Update semantics

Design safe updates.

Investigate:

- Three-way merge.
- Local modification detection.
- Upstream changes.
- File ownership metadata.
- Conflict reporting.
- Explicit overwrite behavior.
- Selective updates.
- Resource removal.
- Orphan detection.

Never silently overwrite consumer modifications.

## 17. Package Aggregation and Workspace Integration

This is another central architectural requirement.

Eristack resource boundaries and pnpm package boundaries must not automatically be identical.

Eristack should be capable of resolving many fine-grained resources and composing them into fewer coherent consumer-facing packages.

For example:

```text
Eristack resource graph:

inventory
├── money
├── percentage
├── quantity
├── stock-ledger
├── inventory-service
└── database-adapter
```

The consumer may receive one aggregate package:

```text
consumer/
└── eristack/
    └── modules/
        └── inventory/
            ├── src/
            │   ├── index.ts
            │   ├── money/
            │   ├── percentage/
            │   ├── quantity/
            │   ├── stock-ledger/
            │   └── inventory/
            └── package.json
```

The internal resource graph may be much more granular than the package graph.

Investigate multiple composition strategies:

1. Individual workspace packages.
2. Aggregate workspace packages.
3. Direct source integration.
4. Conventional prebuilt artifacts.

Determine when each strategy is appropriate.

### 17.1 Workspace integration

Evaluate pnpm workspace integration for selected aggregate packages.

For example:

```yaml
packages:
  - "apps/*"
  - "packages/*"
  - "eristack/modules/*"
```

The CLI may generate package metadata for selected aggregate packages.

Do not assume every source resource needs package.json or that arbitrary resource directories automatically become pnpm workspace packages.

Evaluate `workspace:` and local package linking semantics.

Do not force package boundaries where direct source integration is more appropriate.

### 17.2 Package metadata generation

Determine whether package.json should be:

- Maintained in the source repository.
- Generated from resource manifests.
- Generated during installation.
- Maintained only for selected resource types.

Establish ownership and update rules for generated metadata.

Avoid generating redundant package manifests for resources that do not need them.

### 17.3 Consumer experience

The consumer should not need to understand every internal resource dependency.

A high-level installation should expose a coherent and manageable integration surface.

The objective is to preserve internal compositional freedom without overwhelming consumers with package proliferation.

---

# PART VI — BUILD AND TOOLCHAIN ARCHITECTURE

## 18. Consumer-Side Compilation

Investigate consumer-side compilation as the default for source-distributed resources.

The proposed responsibility separation is:

**Eristack owns:**

- Source correctness.
- Resource dependency resolution.
- Resource compatibility metadata.
- Source integrity.
- Source composition.
- Supported toolchain compatibility.
- Resource-level tests.
- Integration validation.
- Required package metadata generation.

**pnpm owns:**

- External dependency installation.
- Package linking.
- Package resolution.
- Package-manager lockfile.

**The consumer owns:**

- Actual project build execution.
- Application-specific configuration.
- Production compilation.
- Deployment.
- Runtime operation.

Eristack should not unnecessarily introduce a second build executor that duplicates pnpm scripts or Turborepo orchestration.

Investigate whether Eristack needs a separate compiler or build engine at all.

### 18.1 Build compatibility

Do not assume that a manifest alone can make incompatible toolchains compatible.

A manifest can declare requirements, but actual compatibility must be tested.

Investigate:

- TypeScript module resolution.
- ESM and CommonJS interoperability.
- Package exports.
- Type declaration resolution.
- Source file extensions.
- JSX transformation.
- Bundler behavior.
- Runtime behavior.
- Node.js compatibility.
- Browser compatibility.
- Test runner resolution.
- Path aliases.
- External dependency handling.

In particular, establish that TypeScript `paths` mappings alone do not necessarily solve runtime or emitted module resolution.

### 18.2 Compatibility profiles

Define supported consumer compatibility profiles.

Potential profiles:

- TypeScript + Vite.
- TypeScript + Node.js ESM.
- React + Vite.
- Next.js.
- Other justified environments.

Do not attempt to support every possible combination immediately.

Prioritize the environments that provide the greatest practical coverage.

For every supported profile, define:

- Runtime versions.
- TypeScript versions.
- Module format.
- Module resolution mode.
- Framework versions.
- Build tool versions.
- Test runner.
- Required configuration.
- Validation procedure.

### 18.3 Configuration integration

Eristack should avoid overwriting consumer configuration.

Investigate non-destructive setup commands such as:

```bash
eristack setup typescript
eristack setup vite
eristack setup vitest
```

Configuration integration should:

- Detect existing configuration.
- Identify missing requirements.
- Apply minimal changes.
- Preserve user modifications.
- Explain changes.
- Support validation.
- Provide recovery where possible.

### 18.4 Resource build declarations

A resource manifest may declare:

- Required runtime.
- Module system.
- Entry points.
- External dependencies.
- Framework requirements.
- Supported build profiles.
- Required compiler capabilities.
- Artifact availability.

Do not turn resource manifests into arbitrary build-script execution systems.

Keep the manifest declarative where possible.

### 18.5 Artifact distribution

Consumer-side compilation should not be treated as universally superior.

Investigate cases where artifacts are preferable:

- Large libraries.
- Native modules.
- Complex build pipelines.
- Expensive compilation.
- Stable public APIs.
- Non-source-compatible runtimes.
- Consumers unable to compile source.
- Strong package encapsulation requirements.

Eristack should support optional artifact distribution where justified.

A resource may offer source distribution, artifact distribution, or both.

Both modes should retain the same canonical resource identity and clear version provenance.

---

# PART VII — TECHNOLOGY AND ECOSYSTEM COMPATIBILITY

## 19. Technology Inventory

Establish a machine-readable technology inventory.

It should be possible to determine:

- Which resource uses which framework.
- Which ORM versions are used.
- Which build tools are present.
- Which testing frameworks are used.
- Which runtimes are supported.
- Which dependencies are outdated.
- Which resources have compatibility problems.
- Which resources require migration.
- Which resource collections contain duplicated technologies.

Prefer automated extraction from repository metadata.

Do not create a manually maintained database that duplicates package manifests and configuration files.

## 20. Future Technology Compatibility

The architecture must not assume that every Eristack project uses TypeScript or Node.js.

Consider future:

- Rust libraries.
- Python packages.
- Native applications.
- Web applications.
- Backend services.
- Source-distributed components.
- Infrastructure tools.

Keep the core resource identity, registry, and distribution concepts as technology-neutral as reasonably possible.

Use technology-specific adapters for:

- Dependency resolution.
- Package managers.
- Build systems.
- Runtime integration.
- Artifact formats.
- Testing.

pnpm may be mandatory for the supported JavaScript/TypeScript integration profile without becoming a universal ecosystem dependency manager.

Do not allow JavaScript-specific implementation assumptions to contaminate the technology-neutral resource model.

---

# PART VIII — DOCUMENTATION AND ADMINISTRATIVE SYSTEM

## 21. Central Planning Repository

Maintain the planning documentation in:

```text
planning/architecture-revamp/
├── 00-MASTER-DIRECTIVE.md
├── 01-EXECUTIVE-ASSESSMENT.md
├── 02-CURRENT-STATE-ASSESSMENT.md
├── 03-TAXONOMY-AND-CLASSIFICATION.md
├── 04-ENGINEERING-POLICIES.md
├── 05-ENGINEERING-STANDARDS.md
├── 06-TECHNICAL-ARCHITECTURE.md
├── 07-TECHNOLOGY-EVALUATION.md
├── 08-ARCHITECTURE-DECISIONS.md
├── 09-DEPENDENCY-ARCHITECTURE.md
├── 10-REPOSITORY-TOPOLOGY.md
├── 11-RESOURCE-ARCHITECTURE.md
├── 12-PACKAGE-ARCHITECTURE.md
├── 13-TESTING-AND-QUALITY.md
├── 14-BUILD-AND-RELEASE-ENGINEERING.md
├── 15-REGISTRY-AND-DISTRIBUTION.md
├── 16-SECURITY-AND-MAINTENANCE.md
├── 17-MIGRATION-STRATEGY.md
├── 18-RISK-AND-CONTINGENCY-REGISTER.md
├── 19-IMPLEMENTATION-ROADMAP.md
├── 20-IMPLEMENTATION-QUEUE.md
└── appendices/
```

Do not create empty documents.

Create documents as their corresponding stages produce sufficiently established findings.

The documents must remain internally consistent.

Avoid duplicating information.

Use cross-references and stable identifiers.

## 22. Traceability

Every significant implementation task must trace back to:

1. An approved architectural decision.
2. A policy or standard.
3. An identified requirement.
4. An acceptance criterion.

Establish a traceability matrix.

The objective is to make it possible to answer:

- Why does this implementation exist?
- Which requirement does it satisfy?
- Which standard governs it?
- Which architectural decision authorizes it?
- How is its correctness verified?

---

# PART IX — OPERATIONAL DISCIPLINE

## 23. Decision-Making Rules

You are authorized to make ordinary technical decisions independently.

However, escalate decisions involving:

- Public package identity.
- Canonical resource identity.
- Breaking public APIs.
- Repository ownership.
- Registry architecture.
- Resource versioning semantics.
- Irreversible migrations.
- Security architecture.
- Significant operational costs.
- Long-term platform commitments.

Do not ask the owner to approve every minor detail.

Present decisions with a recommendation, rationale, and consequences.

## 24. Evidence and Quality Requirements

Do not fabricate:

- Repository findings.
- Test results.
- Compatibility claims.
- Package dependencies.
- Tool capabilities.
- Industry conventions.

For every important finding, identify its evidence.

For external research, use reliable, current sources and cite them.

Clearly distinguish:

- Established industry convention.
- Eristack-specific policy.
- Technical recommendation.
- Experimental proposal.

Avoid treating personal preference as an engineering requirement.

## 25. Change Control

Accepted architectural decisions constitute the current engineering doctrine.

Any proposed deviation must identify:

- Existing decision.
- Reason for deviation.
- Expected benefits.
- Costs.
- Risks.
- Affected standards.
- Migration implications.

Maintain an auditable decision history.

## 26. Resource Discipline

Use reasoning resources for difficult architectural questions.

Do not waste tokens on:

- Repeating repository context.
- Explaining basic engineering concepts.
- Generating implementation code.
- Creating unnecessary boilerplate.
- Reassessing already accepted decisions without new evidence.
- Producing redundant documentation.

Prefer comprehensive initial assessment over repeated shallow analysis.

Prefer concise implementation specifications over verbose implementation discussions.

The objective is high decision quality per unit of reasoning expenditure.

---

# PART X — DEFINITION OF COMPLETION

## 27. Planning Completion Criteria

The planning phase is not complete until the following conditions are satisfied.

### Architectural completeness

- Every existing package and relevant resource has been inventoried.
- Every resource has an approved classification or an explicitly unresolved classification.
- Repository boundaries have been justified.
- Resource boundaries have been established.
- Package boundaries have been justified independently of resource boundaries.
- Canonical resource identity strategy has been established.
- Resource manifest schema has been specified.
- Resource dependency architecture has been specified.
- Resource resolution architecture has been specified.
- Package aggregation strategy has been specified.
- Integration architecture has been designed.

### Distribution completeness

- Registry architecture has been specified.
- Source distribution has been specified.
- Artifact distribution has been evaluated.
- Resource acquisition has been specified.
- Resource installation has been specified.
- Resource update and removal semantics have been specified.
- Provenance and integrity verification have been specified.
- Serverless versus dedicated infrastructure has been evaluated.

### Dependency completeness

- Eristack resource dependencies are distinguished from external package dependencies.
- Resource resolution and pnpm resolution responsibilities are explicit.
- Handover behavior has been specified.
- Eristack lockfile schema has been specified.
- pnpm lockfile responsibilities remain separate.
- Reproducibility requirements have been established.
- Conflict and version resolution behavior has been specified.

### Engineering completeness

- Resource standards exist.
- Package standards exist.
- Build standards exist.
- Testing standards exist.
- Documentation standards exist.
- Release standards exist.
- Security and maintenance policies exist.
- Technology inventory design exists.

### Technical completeness

- Tooling decisions have been evaluated.
- Consumer-side compilation has been evaluated.
- Compatibility profiles have been established.
- Configuration integration has been specified.
- Artifact generation requirements have been evaluated.
- Git extraction strategy has been established.
- History preservation strategy has been established.
- Integration workspace has been specified.
- Migration procedures have been documented.

### Operational completeness

- Every migration phase has dependencies.
- Major risks have mitigation strategies.
- Implementation tasks have acceptance criteria.
- Validation commands have been identified.
- Rollback procedures exist for risky operations.
- Owner approval requirements are explicit.

### Consistency completeness

- No unresolved critical architectural contradictions.
- No unexplained dependency cycles.
- No conflicting mandatory standards.
- No duplicated ownership of dependency resolution.
- No implementation tasks without architectural authorization.
- No major assumptions presented as verified facts.

A planning phase can contain documented unresolved minor questions. It cannot contain unacknowledged critical uncertainties.

---

# PART XI — INITIAL ORDER

## 28. Immediate Assignment

Begin with STAGE 0: Reconnaissance and Evidence Collection.

Your immediate responsibilities:

1. Read the existing `AGENTS.md`, `CONTRIBUTING.md`, and relevant documentation.
2. Inspect the repository configuration.
3. Inventory all packages and applications.
4. Map internal and external dependencies.
5. Examine testing and build infrastructure.
6. Examine release and publishing workflows.
7. Identify architectural bottlenecks.
8. Establish the initial risk register.
9. Identify existing logical resources hidden inside package boundaries.
10. Identify package boundaries that may be artificial.
11. Identify existing source dependencies that could become Eristack resource dependencies.
12. Assess the feasibility of source-first distribution and consumer-side integration.

Produce the Stage 0 assessment.

Do not modify application code, package configurations, or repository structure.

Do not begin repository extraction.

Do not implement the registry.

Do not implement the CLI.

Do not generate speculative implementation tasks before the actual architecture has been assessed.

After Stage 0, proceed to Stage 1 and continue through the planning sequence.

Present major architectural findings and consequential decisions to the owner at the appropriate stages.

Do not treat the proposed target architecture as immutable. Improve it where evidence justifies doing so.

---

# FINAL DIRECTIVE

Your responsibility is to make Eristack's engineering organization deliberate, consistent, and technically defensible.

Do not confuse activity with progress.

Do not confuse documentation volume with architectural completeness.

Do not confuse a fashionable technology choice with an engineering improvement.

Do not prematurely optimize the implementation before the requirements and boundaries are understood.

Do not assume that every resource needs to become a package.

Do not assume that every package needs to be independently exposed to consumers.

Do not confuse Eristack resource resolution with conventional package dependency resolution.

Do not duplicate established package-manager or build-system responsibilities.

Do not assume that manifests alone guarantee toolchain compatibility.

The implementation team should not have to discover the architecture while writing code.

The implementation team should receive:

- An approved design.
- Established standards.
- Explicit technical constraints.
- Defined interfaces.
- A dependency-aware sequence.
- Precise implementation instructions.
- Verifiable acceptance criteria.

The implementation agent should spend its effort executing and validating decisions, not inventing them.

**The governing principle is: centralize architectural reasoning, standardize engineering doctrine, preserve fine-grained resource composition, simplify consumer-facing integration, delegate established package-management responsibilities to established tools, decentralize implementation, and enforce quality through verification.**

The objective is not to make implementation effortless. It is to eliminate avoidable uncertainty, rework, ambiguity, and architectural improvisation before implementation begins.
