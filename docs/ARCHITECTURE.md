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
| `exporter`, `site-check`, `uploader` | Build, check and upload the public site. Each runs once and exits | nothing |
| `site-view` | Shows the build before upload | `127.0.0.1:3482` |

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

## The public website

Visitors use a static copy on Cloudflare Pages. No request from the internet reaches this computer.

1. **Export.** `scripts/static/prepare-tree.mjs` removes the admin area, server routes and server actions from a copy of the source, which is then built. The exporter logs in as `hf_public`, so PostgreSQL itself withholds drafts and private records. It has no other credentials and no route to the internet.
2. **Check.** `src/lib/public-build.ts` compares every file with the whole database and with the secrets in `production.env`. It has no route to the internet either.
3. **Upload.** The uploader holds the Cloudflare token and the finished files, and has no route to the database. A fingerprint of the files must match the one that was checked and previewed.

Search and filters run in the visitor's browser over the same published records. See [CLOUDFLARE-PAGES.md](CLOUDFLARE-PAGES.md).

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
- **Static files in public, a server in private.** The public site stays up when this computer is off, and there is nothing to break into. The cost is that forms need another service.
- **Direct upload, not a Git build.** Published records stay out of the source repository, and merging code never publishes.
- **Server-rendered pages.** When a server runs the site, search and filters work without JavaScript. On the static site, reading works without it, but search and filters need it.
- **No email service required.** Without SMTP, staff copy each approved message into their own mail program.

## Known limits

- Without a trusted proxy header, all visitors share one rate limit. Behind a reverse proxy that sets `X-Forwarded-For`, set `TRUST_PROXY=true`. `./hf tunnel` sets it for Cloudflare.
- The public container can decrypt what visitors submit, though its database login cannot read those records back.
- Cloudflare decrypts traffic to the public site. The admin area does not pass through it.
- Someone with full control of the host can read everything, including the encryption key.
- The redaction detector finds common patterns only. A person must read every line.
- Accessibility is tested automatically and by keyboard. It has not had an independent audit or testing by people who use assistive technology.
- The static site is only as current as its last release.
- The admin area runs on one computer. The static site stays up without it. The tunnel alternative does not.
