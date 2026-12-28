# Architecture

```mermaid
flowchart LR
  V[Visitor] --> W[web<br/>public site]
  S[Staff, over a private network] --> A[admin<br/>public pages + /admin]
  W -- "hf_public: read published rows" --> C[(content)]
  W -- "hf_intake: add form entries" --> I[(internal)]
  A -- owner --> C
  A -- owner --> I
  J[jobs<br/>backups, retention] --> C
  J --> I
  J --> B[/backups folder/]
```

| Container | Purpose | Reachable from |
|---|---|---|
| `web` | Public site. `/admin` returns 404 | `127.0.0.1:3480` |
| `admin` | Same code with the admin area switched on | `127.0.0.1:3481` |
| `jobs` | Daily backup and data deletion | nothing |
| `migrate` | Applies database changes, then exits | nothing |
| `db` | PostgreSQL 17 | the containers only |

`web` holds no owner password, no private files and no PostgreSQL tools. A fault in a public page cannot reach drafts, because PostgreSQL itself refuses.

## Where things are

| Path | Contents |
|---|---|
| `src/app/(site)` | Public pages |
| `src/app/admin` | Admin pages and `actions.ts`, every change staff can make |
| `src/lib/admin/resources.ts` | One definition per record type. Forms, lists, validation and exports come from it |
| `src/lib/admin/rules.ts` | What a record needs before publication |
| `src/lib/admin/service.ts` | Saving, deleting and the only route to “Published” |
| `src/lib/db.ts` | The three database connections |
| `src/proxy.ts` | Hides the admin area, sets security headers |
| `prisma/` | Schema and migrations |

## Security design

- **Sign-in:** scrypt passwords, optional two-step codes that work once, lockout after 8 failures, 60-minute idle and 12-hour total sessions, `__Host-` cookies with `SameSite=Strict`.
- **Permissions** are checked on the server for each page and action. Four roles: viewer, researcher, editor, administrator.
- **Publication** needs an editor and must pass the rules. Changing or deleting a source re-checks what depends on it and withdraws records that no longer qualify. `REQUIRE_SECOND_REVIEWER=true` makes a second person approve.
- **Redaction:** staff edit a copy. Approval checks for leftover personal details and approves exactly the version on screen. Documents are rebuilt from page images with the black boxes burned in.
- **Uploads:** type is judged by content, 25 MB and 60 pages at most, private until approved.
- **Networks:** the public and admin containers share no network, and neither can find the other. The web container has no route out at all, so it cannot reach the host, its other services or the internet. A small forwarder (`gate`) passes local connections in. The tunnel container sits only on the public side. The database accepts connections from both and publishes no port.
- **Keys:** the public container holds the key for form submissions and two limited database logins. It never holds the owner login or the key that protects staff two-step codes.
- **Demonstration data:** in production the database itself refuses to show it, and the app refuses to publish it.
- **Requests:** nonce-based Content Security Policy, origin checks, typed validation, rate limits in PostgreSQL.
- **Privacy:** daily totals per page only. Do Not Track and Global Privacy Control are honored. Cloudflare Web Analytics is optional, off by default and described on the privacy page when on. Rate limiting uses a keyed hash that changes daily.

## Decisions

- **Two containers from one codebase,** so the admin area can stay on a private network while the site is public.
- **Server-rendered pages.** Search and filters work without JavaScript.
- **No email service required.** Without SMTP, staff copy each approved message into their own mail program.

## Known limits

- Without a trusted proxy header, all visitors share one rate limit. Behind a reverse proxy that sets `X-Forwarded-For`, set `TRUST_PROXY=true`. `./hf tunnel` sets it for Cloudflare.
- The public container can decrypt what visitors submit, though its database login cannot read those records back.
- Cloudflare decrypts traffic to the public site. The admin area does not pass through it.
- Someone with full control of the host can read everything, including the encryption key.
- The redaction detector finds common patterns only. A person must read every line.
- Accessibility is tested automatically and by keyboard. It has not had an independent audit or testing by people who use assistive technology.
- Everything runs on one computer, so the site is down when that computer is.
