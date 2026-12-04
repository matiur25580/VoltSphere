# Identity and tenant access

## Authentication
- Registration requires a valid email, a name and a 12+ character password containing letters and numbers.
- Passwords are hashed using bcryptjs with work factor 12.
- Login errors do not disclose whether an email exists.
- Access tokens are short-lived JWTs (default 15 minutes), with issuer and audience validation.
- Refresh tokens are 48 random bytes, stored as SHA-256 digests, and rotated at each refresh.
- Refresh tokens are stored in an HTTP-only cookie scoped to /api/v1/auth; Secure is enabled in production.
- Reuse of a revoked token revokes the remaining sessions in that token family.
- Refresh sessions expire after the configured TTL and are cleaned up by a MongoDB TTL index.

## Organizations and roles
- Users may belong to multiple organizations.
- Organization creation grants the creator owner membership.
- Supported roles: owner, admin, energy_manager, analyst, viewer.
- Only owner/admin can manage members. Only owner can grant admin.
- Owner role cannot be granted, removed or transferred through this milestone.
- Member addition requires an existing active VoltSphere account; email invitations are not implemented.
- Member removal is a soft status change; removed memberships can be reactivated by an authorized owner/admin.

## Tenant boundary
- Organization ID in X-Organization-Id is a selector, not a trusted authorization claim.
- Every tenant request verifies both an active organization and active membership for the authenticated user.
- Tenant context and role are attached server-side.
- Energy write permission is restricted to owner, admin and energy_manager.
- Cross-tenant requests return a non-disclosing 404.

## Audit and consistency
- Organization creation, membership creation/reactivation, role updates and removals produce organization-scoped audit events.
- Each state change and its corresponding append-only audit event commit in the same MongoDB transaction. If the audit insert fails, the associated organization or membership change is rolled back.
- Transactions require MongoDB replica-set or sharded-cluster support. The Docker Compose development stack initializes a single-node replica set; externally managed MongoDB deployments must provide a replica-set-capable connection URI.
- No audit mutation API is exposed.

## Limitations
No email verification, password reset, MFA, SSO, SCIM, delegated ownership transfer, live grid telemetry, dispatch, market bidding or energy control is included. This portfolio implementation is not a production-certified energy management system.

## Runtime secret configuration

- Set `JWT_ACCESS_SECRET` to a unique random value of at least 32 characters in production; the API refuses to start without it.
- Development and test processes use an ephemeral process-local key when the variable is omitted, so access tokens are invalidated when the API restarts.
- Cookie-authenticated state-changing requests must include the configured UI `Origin`; cross-origin and origin-less requests are rejected.
