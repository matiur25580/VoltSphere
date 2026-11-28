# Architecture

## Initial topology

- `apps/web`: React + TypeScript + Vite single-page application.
- `apps/api`: Express + TypeScript REST API.
- MongoDB: primary document database, accessed through Mongoose.
- Docker Compose: local orchestration for the web application, API, and MongoDB.

## API conventions

- Base path: `/api/v1`
- Success envelope: `{ success: true, data: ... }`
- Error envelope: `{ success: false, error: { code, message } }`
- Health endpoint: `GET /api/v1/health`

## Planned domain boundaries

The following are roadmap boundaries, not implemented capabilities yet:

1. Identity and tenant access
2. Organizations and facilities
3. Meter registry and telemetry ingestion
4. Energy analytics and tariff calculations
5. Forecasting and anomaly detection
6. Renewable generation and emissions
7. Optimization scenarios and operational workflows

Tenant isolation, authorization, and ingestion idempotency will be designed before domain endpoints expose tenant-owned data.


## Identity and tenant access (Milestone 2)

- Passwords are hashed with bcryptjs; plaintext passwords are never stored.
- Access tokens are short-lived JWTs with issuer/audience validation.
- Refresh tokens are opaque, random, stored only as SHA-256 digests, and rotated on use.
- Refresh tokens are delivered in an HTTP-only cookie; the secure flag is enabled in production.
- Reuse of a revoked refresh token revokes the active session family and requires a new login.
- The authenticated user is resolved server-side; tenant routes require X-Organization-Id plus an active membership.
- Roles are server-owned: owner, admin, energy_manager, analyst and viewer.
- The client cannot supply its own organization role or membership status.
- Organization and membership changes create append-only audit events.
- Member addition is limited to existing registered accounts; email invitation delivery is not implemented.
- Ownership transfer is deferred; owner membership cannot be removed or demoted by these routes.
