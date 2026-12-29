# Database

PostgreSQL 17, with two schemas. `prisma/schema.prisma` is the full definition.

| Schema | Holds | Public site access |
|---|---|---|
| `content` | Records that may be published | Read, published rows only |
| `internal` | Staff, correspondence, notes, files, messages, logs | None, apart from adding form entries |

## Roles

| Role | Used by | Can |
|---|---|---|
| `humane` | admin, jobs, migrate | Everything |
| `hf_public` | public pages | `SELECT` on `content`, filtered by row-level security |
| `hf_intake` | forms, page counter | Add messages, subscribers and counts. It cannot read messages or addresses back |

Rows are visible to `hf_public` when their status is `PUBLISHED`. Demonstration rows also need the connection setting `hf.show_demo`, which the application never turns on in production. Child rows follow their parent.

## `content`

| Tables | Purpose |
|---|---|
| `Company`, `Brand`, `Product` | Profiles and ownership |
| `PolicyFinding`, `CorporateStatement`, `PolicyChange`, `BrandCertification`, `BrandAlternative` | Details of a brand |
| `Certification` | Certification programs |
| `Investigation`, `InvestigationQuestion`, `InvestigationEvent`, `TransparencyCriterion`, `TransparencyScore` | Accountability tracker |
| `PublicCorrespondence` | Approved, redacted copies only |
| `Evidence`, `PublicFile` | Sources and approved documents |
| `Article`, `Correction` | News and corrections |
| `Contact`, `MessageTemplate`, `Petition`, `Campaign`, `Resource`, `StatePolicy` | Directories and action tools |
| `Legislator`, `CountyDistrict`, `DataSource` | Members of Congress, from public data |

Publishable tables share `status` (`DRAFT`, `IN_REVIEW`, `PUBLISHED`, `ARCHIVED`), `isDemo` and `publishedAt`.

## `internal`

| Tables | Purpose |
|---|---|
| `User`, `Session` | Staff accounts. Passwords and tokens are hashed |
| `Correspondence`, `FollowUp`, `InternalNote`, `StoredFile` | Private research material |
| `Subscriber`, `InboundMessage`, `OutboundMessage` | Encrypted addresses and messages |
| `ReviewDecision`, `AuditLog` | Who decided what. A trigger refuses changes to `AuditLog` |
| `PageView`, `RateLimit` | Daily totals and short-lived counters |

Response status, reply counts and response times on `Investigation` are calculated from `Correspondence` whenever it changes. They cannot be typed in.

## Changing the schema

```bash
npm run db:migrate:dev -- --name short_description
```

A new `content` table needs a grant and a row-level security policy in its migration (copy the pattern in the `security` migration) and a test in `tests/integration`.
