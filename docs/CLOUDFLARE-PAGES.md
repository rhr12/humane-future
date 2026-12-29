# Hosting the public site on Cloudflare Pages

The public site is a set of plain files on Cloudflare. The admin area, database, investigations and backups stay on your own computer, which only ever connects outward. The examples use `ourhumanefuture.org`; use your own domain.

```
Your computer (private)                                    Cloudflare Pages (public)
database ─ read-only public login ─> exporter ─> files
                                                   │
                         check against the whole database
                                                   │
                                       ./hf site preview ──> preview address
                                       ./hf site release ──> ourhumanefuture.org
```

**Nothing is uploaded until you run `./hf site preview`, and the public site changes only when you run `./hf site release` and type the approval.** Visitors never reach your computer.

## Build settings

The project uses **Direct Upload**: your computer builds the site and sends the finished files. Do not connect the Git repository to Cloudflare. Published records live in your database, not in the source code, so Cloudflare could not build them, and a merge would go live without your approval.

| Cloudflare Pages setting | Value |
|---|---|
| Project type | Direct Upload (created by `./hf site setup`) |
| Project name | `humane-future` |
| Git repository | None |
| Production branch | `main` |
| Preview branch | `preview` |
| Framework preset | None |
| Build command | None on Cloudflare. `./hf site build` runs on your computer |
| Build output directory | `site/build`, uploaded by the script |
| Root directory | Leave empty |
| Environment variables and secrets | None |
| Functions, bindings | None, unless you switch on brand requests (below) |

Cloudflare does not let a Direct Upload project switch to Git later. You would create a new project.

Everything here fits the free plan. The build check stops at the free limits of 20,000 files and 25 MiB per file.

## If the domain shows error 522 or 525

Those errors mean that Cloudflare is forwarding visitors to a server that does not answer, or that does not accept a secure connection. Before the first release this is expected: the domain still has the DNS records that the registrar created, such as an address for a parking page, and no Pages project exists. To check:

1. Open `https://humane-future.pages.dev`. If that name does not exist, no project has been created. Do steps 2 and 3 below.
2. In Cloudflare, open **DNS, Records**. Look at the `A`, `AAAA` and `CNAME` records for the bare domain and for `www`. Write them down.
3. Delete those old web records only when the Pages project has a release, just before you attach the domain in step 8. Leave every mail record alone.

Never fix these errors by pointing the domain at your own computer.

## 1. Prepare the domain

The domain must show as **Active** in the Cloudflare dashboard. Then set:

| Setting | Value | Why |
|---|---|---|
| DNS records | Note the A, AAAA or CNAME records for `@` and `www`. Remove them in step 8. Keep all MX, TXT and `_domainkey` records | They point visitors to the registrar's parking page |
| SSL/TLS: Always Use HTTPS | On | |
| SSL/TLS: Minimum TLS Version | 1.2 | |
| DNS, Settings: DNSSEC | On | Prevents forged DNS answers |
| Email Address Obfuscation | **Off** | It adds a script that the site's security policy blocks |
| Rocket Loader, Zaraz | **Off** | The same reason |

Turn on two-step sign-in at Cloudflare and at the registrar, and domain privacy at the registrar.

## 2. Create an API token

In Cloudflare, open **Manage account**, **Account API tokens**, **Create Token**, **Custom Token**. Give it one permission and nothing else:

**Account, Cloudflare Pages, Edit**

Limit it to your own account. Copy the token, and copy the **Account ID** from the domain's Overview page. The token can change Pages projects. It cannot touch DNS, the domain or billing. If it leaks, delete it there and make a new one.

## 3. Connect the project

```bash
./hf site setup
```

It asks for the domain, project name, account ID and token, stores them in `production.env`, which Git ignores, and creates an empty project. It uploads nothing. A new Cloudflare account may be limited in creating Pages projects during its first 48 hours.

```bash
./hf start
```

In Cloudflare, open the new project under **Workers & Pages**, then **Settings**, **General**, and choose **Enable access policy**. Otherwise anyone who has a preview address can open it. The policy covers preview addresses only, not `humane-future.pages.dev`.

## 4. Web Analytics

1. In Cloudflare, open **Web Analytics** and add the site.
2. Under **Manage site**, choose **Enable with JS Snippet installation**. Do not use the one-click setup in the Pages project: it adds the script to every page, ignoring the limits below.
3. In the domain's own settings, make sure automatic setup is off. Cloudflare may switch it on for new free domains. The site's security policy blocks the added script on most pages, but it should not be there.
4. Copy only the 32-character `token` into `CF_WEB_ANALYTICS_TOKEN` in `production.env`.

The script loads on ordinary reading pages at the real domain. It does not load on previews, on the contact, newsletter, search, representative or student pages, on addresses with a query string, or for visitors who send Do Not Track or Global Privacy Control. The privacy and cookie pages describe it when it is on, so switching it on needs a new policy review.

**What you can see:** page views, visits, page load time and Core Web Vitals, by page, country, referring site, device type, browser and operating system. There are no individual visitors, no IP addresses and no advertising data. Only people who can sign in to the Cloudflare account can see it, so do not share the dashboard. Many ad blockers stop the script, so real numbers are higher.

## 5. Email

The site shows the project mailboxes listed in `src/content/contacts.ts`. Apart from brand requests, the static site cannot receive form messages, so visitors write from their own email app.

**Do not change the mail records in Cloudflare DNS** while setting up the site. For iCloud Custom Email Domain they are the two `MX` records, the `TXT` records that start with `apple-domain=` and `v=spf1`, and the `sig1._domainkey` CNAME, which must stay **DNS only**.

Before publishing the addresses, send a test to each one from another account and reply to it. Check what the recipient sees: mail apps add the **sender name** from the account, which may be a real name. Change it to “Humane Future” first.

**DMARC.** Without a `_dmarc` record, receivers get no guidance about forged mail. A monitoring record cannot block delivery: type `TXT`, name `_dmarc`, content `v=DMARC1; p=none`. Move to `p=quarantine` only after weeks of confirming that your own mail passes SPF or DKIM for the domain.

## 6. Build and look

```bash
./hf site build
```

This saves every public page as a file, checks the files, and lists the records that are new or removed since the last release.

```bash
./hf site view
```

Read it at the address shown, which only this computer can open. `./hf site hide` stops it.

## 7. Upload a preview

```bash
./hf site preview
```

The files go to `https://preview.humane-future.pages.dev`. The public site is not touched. Read it through on a phone and a computer.

## 8. Release

**Policies first.** Every policy page says “Draft for review”, and `release` refuses, until somebody qualified has read them. Read them in the preview, then:

```bash
./hf site approve-policies
```

This records the exact wording. A later change to a policy, or switching analytics on or off, asks for a new review. Then build and preview once more.

Only after the [release checklist](DEPLOYMENT.md#release-checklist):

```bash
./hf site release
```

It refuses unless this exact build was checked and uploaded as a preview, checks it against the database again, and asks you to type `PUBLISH ourhumanefuture.org`.

The first release is public at `humane-future.pages.dev`. To put it on the domain:

1. In **DNS, Records**, delete the old web records for `@` and `www` that you noted in step 1, and nothing else.
2. In the Pages project, open **Custom domains**, **Set up a custom domain**, and enter `ourhumanefuture.org`. Cloudflare adds the DNS record and the HTTPS certificate. Wait until it says **Active**.
3. Add a DNS record: type `A`, name `www`, address `192.0.2.1`, **Proxied**.
4. Under **Bulk Redirects**, create a list with the two rows below, each with status 301 and *Preserve query string*, *Subpath matching* and *Preserve path suffix* ticked. Then create a rule that uses the list.

| Source | Target |
|---|---|
| `www.ourhumanefuture.org` | `https://ourhumanefuture.org` |
| `humane-future.pages.dev` | `https://ourhumanefuture.org` |

Leave *Include subdomains* off, or previews would redirect too.

Then check from another network that the site opens, `www` leads to it, and `/admin` says “Not found”. Search engines are asked to stay away until you set `ALLOW_INDEXING=true` and release again.

## Brand requests

Visitors can ask for a brand to be researched, without email. This is off until you run:

```bash
./hf site requests
```

First add one permission to the API token: **Account, Workers KV Storage, Edit**. The command creates a small store at Cloudflare, connects it to the released site and makes a random key. The form appears with the next release. The privacy page changes to describe it, so it needs a new review.

A visitor sends a brand and an optional note to `/requests`, the only address where a program runs (`scripts/static/worker.js`). Nothing about the visitor is stored. Every 15 minutes this computer asks for waiting requests with its key, files them encrypted under **Inbox** in the admin area, and deletes them at Cloudflare. **This computer calls out, and nothing calls in.** Requests that are never collected expire after 30 days.

The free plan accepts 1,000 a day. If someone floods the form, add a rate limiting rule for `/requests` under **Security** in Cloudflare. To close the form, empty `BRAND_REQUESTS` in `production.env`, then build and release. Previews have no store, so the form there says it is closed.

## Updating

Publishing a record in the admin area does not change the public site by itself. Run build, preview and release again. Also do so:

- after `./hf legislators`, so visitors see current members of Congress
- at least monthly, because notices such as “due for review” are worked out when the site is built

## Withdrawing something

Withdraw or correct the record in the admin area, then run build, preview, release and:

```bash
./hf site purge
```

**Older versions stay readable at their own addresses until they are deleted.** Purge deletes all but the newest release and preview. Repeat it until it says there are none left. Search engines and archives may still hold copies.

The rollback button in Cloudflare skips every check here and can bring back withdrawn records. Prefer a new release.

## Taking the site offline

In the Pages project, remove the custom domain. Then delete the project, because `humane-future.pages.dev` still serves it. The admin area and all data are unaffected.

## What the check looks for

`./hf site build`, `check`, `preview` and `release` all stop if a file contains:

- a password, key, token or login from `production.env`, as written or encoded
- an admin page, server route, sign-in form or server action
- text or an internal number from a draft, rejected or demonstration record, internal note, correspondence, inbox message, subscriber or staff account
- an email address that is neither in a public record nor one of the project mailboxes
- a page for a record that is not published or was not approved by a named person
- a document that is not an approved public copy
- more files, or larger ones, than the free plan accepts

The exporter itself logs in with a database account that cannot read drafts or private records, and it has no route to the internet. The check is a second barrier. It compares longer passages, so it can miss a few private words that someone typed into a public field. Read the preview.

## Features that need a separate backend

These need a server that accepts data from visitors. They are switched off on the static site, which says so and offers another way.

| Feature | On the static site | Without Cloudflare Pages |
|---|---|---|
| Newsletter sign-up, confirmation and unsubscribing | Not available. The page points to the RSS feed | Works |
| Contact form delivery to the admin inbox | Opens the visitor's own email app, addressed to the right project mailbox | Works |
| The project's own page counts in the admin area | Replaced by Cloudflare Web Analytics | Works |
| Brand requests | Work after `./hf site requests` | Works |
| Records appearing at the moment of approval | They appear after the next release | Works |

Signing petitions, and emailing or calling representatives, always happens on the official page or in the visitor's own apps, so they need no backend.

A later option on the free plan is a small Cloudflare Worker with a D1 database that holds sign-ups until this computer collects them. It would store personal data at Cloudflare, so it needs its own privacy review. It is not built.

Search, filters, petitions, the representative finder, product comparison, letters, checklist, virtual frog, quiz and state policies all work on the static site. The county a visitor chooses never leaves their browser.
