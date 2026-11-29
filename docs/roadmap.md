# VoltSphere Product Roadmap

> **Status note:** The default main branch is an early bootstrap. PR #1 (enterprise foundation), PR #2 (identity and tenant access), and draft PR #3 (atomic membership/audit hardening) are open and stacked. The milestones below are planned work, not delivered capabilities. Do not bypass the PR dependency order.

## Milestone 0 — Existing PR stack
- [ ] Merge and validate [PR #1 — enterprise foundation](https://github.com/matiur25580/VoltSphere/pull/1)
- [ ] Merge and validate [PR #2 — identity and tenant access](https://github.com/matiur25580/VoltSphere/pull/2) after its base is integrated
- [ ] Review and merge [PR #3 — atomic membership/audit hardening](https://github.com/matiur25580/VoltSphere/pull/3) after PR #2; retain transaction and replica-set requirements

## Milestone 1 — Renewable portfolio foundation
- [ ] Define tenant-scoped renewable project and generation-source models
- [ ] Define facilities, suppliers, contracts, and energy-origin evidence references
- [ ] Add server-enforced tenant authorization and auditable CRUD workflows
- [ ] Add schema validation, indexes, pagination, and cross-tenant tests

## Milestone 2 — Renewable allocation and provenance
- [ ] Model reporting-period renewable generation and purchased-energy allocations
- [ ] Record source, timestamp, units, provenance, and evidence references
- [ ] Prevent duplicate or overlapping allocations within defined business rules
- [ ] Add review states and append-only decision history

## Milestone 3 — Sustainability accounting
- [ ] Add versioned emissions-factor catalog and source attribution
- [ ] Implement deterministic, explainable emissions calculations
- [ ] Preserve calculation inputs, factor versions, units, and result provenance
- [ ] Add calculation validation tests and documented limitations

## Milestone 4 — Reporting and governance
- [ ] Add renewable coverage and sustainability reporting workspaces
- [ ] Add evidence review, exception handling, and approval workflow
- [ ] Add exportable reporting packages with calculation methodology
- [ ] Add audit history and organization-scoped reporting access

## Milestone 5 — Integrations and assurance
- [ ] Define provider-neutral supplier and renewable data import adapters
- [ ] Add signed import boundaries, idempotency, and reconciliation workflows
- [ ] Add data-quality and completeness indicators
- [ ] Document assurance boundaries and avoid unsupported certification claims

## Product boundary
VoltSphere owns renewable portfolio evidence, allocation, sustainability calculations, and reporting governance. Voltwise owns asset/device operations and telemetry lifecycle. GridPulse owns portfolio forecasting, tariff/billing intelligence, and incident operations.

## Safety and claims
- Do not imply live utility, registry, or supplier integrations until implemented and tested.
- Keep emissions factors, units, source references, and calculation versions visible.
- Clearly distinguish estimates from verified renewable-energy attributes or certificates.
- Do not claim ESG assurance, regulatory compliance, or certification without independent evidence.
