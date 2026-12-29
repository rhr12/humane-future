# Security

## Report a problem

Please report vulnerabilities privately by email to [security@ourhumanefuture.org](mailto:security@ourhumanefuture.org). Do not open a public issue, and do not include anyone's personal data.

Tell us what you found, how to reproduce it, and what it could affect. This is a small volunteer project. We aim to reply within 7 days and to fix serious problems before anything else. We will credit you if you wish.

The full policy is at `/about/security` on the website.

Please test only on your own copy. Do not test against a live site, access other people's data or disrupt a service.

## Supported versions

Only the latest release receives fixes.

## How the project protects data

- The public site runs in its own container with a database role that can read published rows only, enforced by PostgreSQL row-level security. It has no credential for private tables.
- The admin area exists only in a second container, which is meant to be reachable only over a private network.
- Subscriber addresses, contact messages, outgoing email and two-step keys are encrypted with AES-256-GCM. Passwords use scrypt. Session tokens are stored only as hashes.
- Public copies of documents are rebuilt from page images, so hidden text and metadata cannot survive.
- The database refuses changes to the audit log.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the details, including known limits.
