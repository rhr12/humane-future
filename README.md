# Humane Future

**A kinder world for everyone.**

Humane Future is an independent animal rights advocacy project dedicated to ending unnecessary animal suffering through education, corporate accountability, transparency, and compassionate action. This repository holds the software: a public website and a private research and publishing desk, made to run on your own computer or server.

It is noncommercial. It is not a registered charity, nonprofit corporation, government agency or certification program.

## What it does

**Public site.** Brand database with seven documented classifications, corporate accountability tracker, evidence library, cruelty-free product comparison, contact directory, senators and representatives by state and county, letters and call scripts, petitions, action center, dissection alternatives with a virtual frog, news, and corrections.

**Private admin.** Drafts, review and approval, correspondence and follow-ups, redaction of text and documents, inbox, outgoing email approval, analytics, roles, two-step sign-in, audit log, CSV and JSON export, backup and restore.

The rules are part of the software:

- Every classification needs a written justification. “Documented animal testing” needs a dated primary source and a chance for the company to reply.
- Missing information and unanswered messages are never treated as evidence of wrongdoing.
- Nothing is published or emailed until a person approves it.
- Public pages connect with a database role that cannot read drafts or private records.
- Visitors get no cookies and no profiles.

## Try it

With Node.js 22.12 or later and Docker:

```bash
npm install && cp .env.example .env
```

```bash
npm run db:dev && npm run db:migrate && npm run db:seed:reference && npm run db:seed:demo
```

```bash
npm run dev
```

Then open <http://127.0.0.1:3490>. Every sample record is invented and tagged “Fictional demo”. [CONTRIBUTING.md](CONTRIBUTING.md) covers the admin area and tests.

## Run it for real

```bash
./hf preflight && ./hf setup && ./hf start
```

This starts the production containers, bound to this computer only. Read [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) first.

## Documentation

| | |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | How it fits together, security design and known limits |
| [Deployment](docs/DEPLOYMENT.md) | Installation, private access, monitoring, updates and rollback |
| [Cloudflare Pages](docs/CLOUDFLARE-PAGES.md) | Hosting the public site: settings, preview, release, withdrawal, and what needs a backend |
| [Cloudflare Tunnel](docs/CLOUDFLARE.md) | The alternative: serving visitors from your own computer |
| [Launch readiness](docs/LAUNCH-READINESS.md) | What is done, what blocks the launch, and who must review what |
| [Security review](docs/SECURITY-REVIEW.md) | What was checked before the first release, and what remains |
| [Backups](docs/BACKUPS.md) | Backing up, restoring and recovering a lost computer |
| [Database](docs/DATABASE.md) | Schemas, roles and tables |
| [Publishing guide](docs/PUBLISHING.md) | From source to published record |
| [Features](docs/FEATURES.md) | What is finished and what is not |
| [Roadmap](docs/ROADMAP.md) | What comes next |

Built with Next.js, TypeScript, Tailwind CSS, PostgreSQL and Prisma.

## License

Code and original text: [GNU AGPL 3.0 or later](LICENSE). Anyone may use, study and change this software, and anyone who runs a changed version as a public service must share their changes too. Photographs are under Creative Commons Attribution 2.0, credited at `/about/photo-credits`. Fonts are under the SIL Open Font License, included beside the font files.

The Humane Future name and logo identify this project. Please use your own for a modified version.
