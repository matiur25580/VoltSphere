# VoltSphere

**Enterprise Energy Intelligence & Optimization Platform**

VoltSphere is a TypeScript MERN platform concept for helping organizations understand energy use across facilities, organize energy-related operational data, and make better-informed efficiency decisions. Its long-term direction brings facility context, meter data, energy analytics, tariffs, renewable generation, and sustainability reporting into a tenant-aware workspace.

> **Distinct product focus:** Renewable Portfolio & Sustainability Accounting. VoltSphere is positioned as a future-facing workspace for renewable generation portfolios, energy-origin evidence, sustainability accounting, and reporting governance. This differentiates it from Voltwise's asset/device operations and GridPulse's operational analytics and forecasting.

See [Product Positioning](docs/product-positioning.md) for the intended user, product boundary, and distinction from the other energy portfolio projects.

> **Important repository status (November 29, 2026):** The default `main` branch is still at the initial repository bootstrap. Milestone 1 (enterprise foundation) is an open PR #1, Milestone 2 (identity and tenant access) is an open PR #2 stacked on PR #1, and the atomic membership/audit transaction hardening is an open draft PR #3 stacked on PR #2. These changes are not merged into `main`. This README distinguishes the current default branch from proposed work; it does not imply that the planned API, authentication, tenant administration, telemetry, or energy workflows are already available from `main`.

## Product vision

Organizations operating multiple sites can struggle to reconcile meter inventories, consumption data, tariffs, equipment records, and sustainability reporting across disconnected systems. VoltSphere's intended goal is to provide a shared operational view while keeping organization boundaries and access policies explicit.

**Intended users**
- Energy and facilities managers coordinating consumption across sites
- Sustainability teams preparing energy and emissions reporting
- Operations leaders reviewing site-level performance and priorities
- Enterprise administrators governing organization membership and access
- Analysts comparing usage patterns and evaluating efficiency opportunities

These are target personas for the product direction, not a statement that all role-specific workspaces are implemented.

## Dashboard concept gallery

The 12 original SVGs below are **illustrative design mockups**, not screenshots of a deployed application. All sample numbers, labels, facilities, device IDs, statuses, charts, and percentages are synthetic. Several screens illustrate roadmap concepts that are not implemented in the current `main` branch. No live meter, utility, grid, billing, or renewable data is represented.

### 01. Energy Operations Command Center

A portfolio-level concept for reviewing site performance, energy signals, and operational priorities.

<img src="docs/readme-dashboard/01-energy-operations-command-center.svg" alt="Illustrative VoltSphere energy operations command center" width="100%" />

### 02. Facility & Site Portfolio

Proposed multi-site directory for facility ownership, operating context, and energy baselines.

<img src="docs/readme-dashboard/02-facility-and-site-portfolio.svg" alt="Illustrative VoltSphere facility and site portfolio" width="100%" />

### 03. Smart Meter Registry

Future meter inventory concept covering meter types, locations, and commissioning state.

<img src="docs/readme-dashboard/03-smart-meter-registry.svg" alt="Illustrative VoltSphere smart meter registry" width="100%" />

### 04. Energy Telemetry Monitoring

Illustrative ingestion and device-signal view; it does not connect to real hardware or telemetry.

<img src="docs/readme-dashboard/04-live-energy-telemetry.svg" alt="Illustrative VoltSphere energy telemetry monitoring" width="100%" />

### 05. Consumption & Cost Analytics

Proposed workspace for consumption patterns, energy cost drivers, and site comparisons.

<img src="docs/readme-dashboard/05-consumption-and-cost-analytics.svg" alt="Illustrative VoltSphere consumption and cost analytics" width="100%" />

### 06. Tariff & Billing Analysis

Future tariff configuration and bill-analysis concept, not a live utility billing integration.

<img src="docs/readme-dashboard/06-tariff-and-billing-analysis.svg" alt="Illustrative VoltSphere tariff and billing analysis" width="100%" />

### 07. Renewable Generation Monitor

Roadmap concept for viewing renewable generation, on-site use, and grid export.

<img src="docs/readme-dashboard/07-renewable-generation-monitor.svg" alt="Illustrative VoltSphere renewable generation monitor" width="100%" />

### 08. Carbon & Sustainability Ledger

Proposed emissions accounting and sustainability reporting workspace.

<img src="docs/readme-dashboard/08-carbon-and-sustainability-ledger.svg" alt="Illustrative VoltSphere carbon and sustainability ledger" width="100%" />

### 09. Demand Forecast & Anomaly Signals

Future analytics concept for forecast review and explainable consumption deviations.

<img src="docs/readme-dashboard/09-demand-forecast-and-anomaly-signals.svg" alt="Illustrative VoltSphere demand forecast and anomaly signals" width="100%" />

### 10. Energy Optimization Scenarios

Roadmap concept for comparing efficiency opportunities and human-reviewed scenarios.

<img src="docs/readme-dashboard/10-energy-optimization-scenarios.svg" alt="Illustrative VoltSphere energy optimization scenarios" width="100%" />

### 11. Energy Asset Maintenance

Proposed work queue for meter, gateway, and energy equipment service activities.

<img src="docs/readme-dashboard/11-maintenance-and-asset-workflows.svg" alt="Illustrative VoltSphere energy asset maintenance" width="100%" />

### 12. Tenant Governance & Audit

Concept for organization access, role reviews, and auditable administrative changes.

<img src="docs/readme-dashboard/12-tenant-governance-and-audit.svg" alt="Illustrative VoltSphere tenant governance and audit" width="100%" />

## Current default-branch state

At the time this README was updated, `main` contains the initial README and a React authentication context provider at `apps/web/src/auth/AuthProvider.tsx`. The provider defines client-side user, access-token, organization, active-organization, loading, and error state, and calls the intended authentication and organization API paths. The corresponding backend and monorepo foundation are proposed in the open milestone PR stack below; the presence of this client context alone does not mean those API routes are available on `main`.

No energy domain API, meter ingestion, facility registry, cost calculation, forecasting, optimization, or renewable-energy integration is currently delivered on the default branch.

## Milestone delivery status

| Milestone | Scope | Repository status |
| --- | --- | --- |
| M1 — Enterprise foundation | MERN TypeScript workspaces, API/web foundation, MongoDB, local containers, CI, security middleware, tests and docs | [PR #1 merged](https://github.com/matiur25580/VoltSphere/pull/1), not merged |
| M2 — Identity & tenant access | Registration/login, refresh sessions, organizations, memberships, tenant authorization, roles and audit events | [PR #2 open](https://github.com/matiur25580/VoltSphere/pull/2), stacked on PR #1; not merged |
| M2 hardening — Atomic audit writes | MongoDB transactions for organization/membership changes and matching audit events; local replica-set configuration | [PR #3 draft](https://github.com/matiur25580/VoltSphere/pull/3), stacked on PR #2; not merged |
| Future energy domain | Facilities, meters, telemetry, analytics, tariffs, renewable generation, emissions and optimization | Roadmap; not implemented |

### Proposed platform foundation (PR #1)

The open M1 proposal introduces:
- npm workspaces with React + TypeScript + Vite web and Node.js + Express + TypeScript API packages
- MongoDB/Mongoose connection lifecycle and Zod environment validation
- Versioned API metadata and health endpoints
- Helmet, explicit CORS configuration, compression, request-size limits, structured HTTP logging, and API rate limiting
- Dockerfiles, Docker Compose, Vitest/Supertest tests, ESLint, Prettier, and GitHub Actions CI
- Architecture and local-development documentation

The PR describes passing lint, API tests, and API/web builds on its reviewed head. Docker Compose startup and live health verification were still listed as pending in its validation notes. Because PR #1 is merged, none of these should be treated as merged on `main`.

### Proposed identity and tenant access (PR #2)

The open M2 proposal adds:
- Registration and login with bcryptjs password hashing
- Short-lived JWT access tokens and opaque refresh tokens stored as SHA-256 digests
- HttpOnly refresh cookies, token rotation, session expiry, and reuse detection
- Organization creation and membership management
- Server-side tenant membership checks using an organization selector header
- Server-owned roles: owner, admin, energy_manager, analyst, and viewer
- Organization-scoped append-only audit events

The proposal does not include email verification, password reset, MFA, SSO, SCIM, email invitations, or ownership transfer. PR #2 is stacked on PR #1 and remains open.

### Proposed atomic audit hardening (PR #3)

The open draft M2 hardening PR wraps organization and membership mutations together with their audit records in MongoDB transactions. It also configures the local MongoDB service as a single-node replica set, because multi-document transactions require replica-set or sharded-cluster support. This PR is stacked on PR #2 and remains unmerged.

## Product roadmap

After the enterprise foundation and identity milestones are integrated and validated, the intended domain roadmap is:

1. Organization-scoped facilities and site registry
2. Meter inventory, meter hierarchy, and device lifecycle
3. Secure, idempotent telemetry ingestion with data-quality visibility
4. Consumption and energy-cost analytics
5. Tariff schedules and bill analysis
6. Renewable generation and on-site energy accounting
7. Emissions factors and sustainability reporting
8. Demand forecasting and explainable anomaly review
9. Human-reviewed optimization scenarios and operational workflows
10. Maintenance, approvals, integrations, and enterprise reporting

Telemetry ingestion, forecast models, AI predictions, automatic dispatch, market bidding, and remote energy control are not represented as delivered capabilities.

## Proposed technology direction

The following stack is described by the open M1/M2 branches and PRs, not yet merged into the default branch:

| Layer | Proposed technologies |
| --- | --- |
| Language | TypeScript |
| Frontend | React 18, Vite 6, Lucide React, Recharts |
| Backend | Node.js 22, Express 4 |
| Database | MongoDB 7, Mongoose 8 |
| Validation | Zod |
| Identity proposal | bcryptjs, JWT, HttpOnly refresh cookies |
| Security foundation | Helmet, CORS allowlist, rate limiting, request-size limits |
| Testing | Vitest, Supertest |
| Tooling | npm workspaces, ESLint, Prettier |
| Local infrastructure | Docker, Docker Compose |
| CI/security analysis | GitHub Actions, CodeQL, dependency audit |

Versions may change as the milestone PRs evolve. Check the merged default branch before treating this stack as available.

## Development and setup

The default `main` branch does not yet contain the complete workspace manifests, API package, environment template, or Docker Compose setup described by the open M1 PR. Therefore, the following commands are **not yet a verified setup path from main**.

Once the foundation PRs are merged, the proposed workflow is:

```bash
git clone https://github.com/matiur25580/VoltSphere.git
cd VoltSphere
npm install
cp .env.example .env
npm run dev
```

The proposed local services expose the web application at `http://localhost:5173`, the API at `http://localhost:4000/api/v1`, and health at `http://localhost:4000/api/v1/health`. These URLs describe the proposed development setup, not a currently verified running deployment.

## Security and operational boundaries

- Tenant identity and role must be derived and verified server-side; a client-provided organization ID is only a selector, never proof of membership.
- Organization-owned energy data must not be exposed until tenant-scoped authorization and cross-tenant tests are in place.
- Telemetry ingestion should validate device identity, timestamps, payload shape, replay/idempotency behavior, and tenant ownership before persistence.
- Audit records should be append-only and transactionally coupled to sensitive administrative changes.
- Secrets and credentials must be supplied through environment configuration, not committed to source control.
- Forecasts and optimization recommendations should expose assumptions, provenance, and human approval boundaries before any operational action.
- VoltSphere is a portfolio software project, not a certified energy management system, utility billing authority, grid operator, or safety-critical control platform.

## Quality and validation

The proposed M1 workflow defines lint, API tests, and API/web production builds. The M1 branch also includes CodeQL and dependency-audit workflows. PR #1's own validation notes report that CI checks passed on its reviewed head, while Docker Compose runtime verification remained pending. Check the live PRs for current head commits and checks before relying on any validation status.

Useful proposed commands after the foundation is merged:

```bash
npm run lint
npm test
npm run build
npm run format:check
```

## Contributing

Milestone work is organized through pull requests. Preserve the dependency order: M2 builds on M1, and the atomic audit hardening PR builds on M2. New energy-domain work should not bypass tenant authorization, ingestion validation, auditability, or tests.

## License

No license is currently declared in the repository metadata. Until a license is added, do not assume permission for unrestricted reuse or redistribution.
