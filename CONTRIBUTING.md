# Contributing

Thank you for helping. Code, design, accessibility fixes, documentation and translations are all welcome.

## Before you start

- For anything larger than a small fix, open an issue first so we can agree on the approach.
- Research and editorial content is not kept in this repository. To correct a published fact, use the “Correct a fact” issue form.
- By contributing, you agree that your work is licensed under [AGPL-3.0-or-later](LICENSE), like the rest of the project.
- Take part under a pseudonym if you prefer. Git records the name and email address you configure, publicly and permanently, so consider GitHub's private `noreply` address.

## Run it locally

You need Node.js 22.12 or later (24 is used in production) and Docker.

```bash
git clone https://github.com/rhr12/humane-future.git
```

```bash
cd humane-future && npm install && cp .env.example .env
```

```bash
npm run db:dev && npm run db:migrate && npm run db:seed:reference && npm run db:seed:demo
```

```bash
npm run admin:create -- yourname
```

```bash
npm run dev
```

Open <http://127.0.0.1:3490>, or <http://127.0.0.1:3490/admin> for the admin area.

The demonstration records are invented and tagged “Fictional demo”. Remove them with `npm run db:clear:demo`.
The directory of members of Congress is optional: `npm run update:legislators` downloads it from public sources.

## Tests

| Command | What it covers |
|---|---|
| `npm run lint` and `npm run typecheck` | Code style and types |
| `npm test` | Unit tests. PDF tests need `pdftoppm` (package `poppler-utils`, or `poppler` in Homebrew) |
| `npm run test:integration` | Database rules, roles, publishing and backups, in a throwaway database. Needs `pg_dump` 17 or later |
| `npm run build`, then `npm run test:e2e` | Browser journeys, accessibility and links. First run `npx playwright install chromium` |

## Rules that protect people

1. **Never commit real data.** No correspondence, credentials, personal details, research packs, backups or server settings. The pre-commit hook checks for these. Add your own private words to `private-data/denylist.txt`, which Git ignores.
2. **Invent all sample records.** Use made-up organizations, `.example` addresses and 555-01xx telephone numbers, and set `isDemo: true`.
3. **Keep the public and private sides apart.** Publishable data belongs in the `content` schema and private data in `internal`. Public pages use `publicDb()` only.
4. **Check permissions on the server.** Every admin action goes through `act()` or `authorize()`.
5. **Nothing publishes or sends itself.** A person approves every publication and every email.

## Style

- Write plainly. Say what is known and what is not. Never describe missing information or an unanswered message as evidence of anything.
- Meet WCAG 2.2 AA. Status always has words, not color alone.
- Database changes need a migration: `npm run db:migrate:dev -- --name short_description`. A new table in `content` needs a row-level security policy and an integration test.

## Review and releases

Every pull request from outside the project needs an approving review and passing checks before it is merged. Maintainers read contributed code before running it on a real server.

Versions follow [Semantic Versioning](https://semver.org). While the version starts with 0, a minor release may include breaking changes, which the [changelog](CHANGELOG.md) describes. To release: update `CHANGELOG.md` and the version in `package.json`, merge to `main`, then tag that commit `vX.Y.Z` and publish a GitHub release with the changelog entry.
