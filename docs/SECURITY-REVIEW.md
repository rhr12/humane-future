# Security and privacy review before the first release

Reviewed on 28 December 2026 by the author of the code, an AI assistant, using the methods below. **It is not an independent audit.** An outside review is worth having before the site handles sensitive correspondence at scale.

Repeat the main checks at any time with `./hf check`.

## What was checked

| Question | How | Result |
|---|---|---|
| Can the public site open admin pages? | Requested admin and API paths directly, with other letter case, encoding, `..`, double slashes, and a forged framework header | 404 or refused |
| Can it read private records? | Logged in with the site's own database accounts and tried every private table | Refused for all |
| Can it change published records? | Tried to insert into and delete from every table | Refused for all |
| Can it see drafts or demonstration records? | Inserted demonstration rows into a production database, then asked for them as the public login with the demonstration switch forced on | None returned |
| Does it hold private credentials or files? | Listed the container's settings and storage | None |
| Can it reach the admin area, the host or the internet? | Tried to connect from inside the container, with a second container as a control | No route |
| Can the tunnel lead anywhere else? | Read and validated the routing file | Public container only, 404 for the rest |
| Is anything open to the local network? | Listed published ports | All on 127.0.0.1. The database publishes none |
| Are there secrets in the Git history? | Gitleaks over every commit, and a separate search of every file version for names, addresses, phone numbers, private network names and real research | No credentials in any file. The one automatic hit is the published RFC 6238 example key |
| Do dependencies have known holes? | `npm audit` | None reported for production packages |
| Does Web Analytics stay within its limits? | Ran Cloudflare's script in a browser and recorded what it sent | Page address without the query string, timings and browser type. Nothing from the contact, newsletter, search, representative or student pages |

The code that signs staff in, checks permissions, accepts uploads, redacts, approves, exports and restores was read again line by line.

### Static public site

| Question | How | Result |
|---|---|---|
| Can a draft or demonstration record be exported? | Put both in a production database and built the site | Neither appeared |
| Does the check notice a leak? | Planted private text, also split by HTML tags, drafts, internal numbers, credentials and admin pages in the files | Refused each time |
| Can a build change after it is checked? | Altered one file | Upload refused |
| Can a record withdrawn after the build go live? | Withdrew it, then tried to release | Refused |
| Can a release skip the preview or the approval? | Tried both | Refused |
| Does the static site send anything a visitor types? | Recorded every request during browser tests | Nothing was sent. The representative finder loads a file for the whole state |

Uploads were rehearsed against a local stand-in for Cloudflare. The first real upload happens when the owner runs it.

### Before launch, 29 December 2026

| Question | How | Result |
|---|---|---|
| Do public images or PDFs carry personal metadata? | Read the metadata of every file | None. PDFs name only the browser that made them |
| Do pages load anything from other companies? | Listed every script, image and font address in the export | Nothing, unless Web Analytics is on |
| Can analytics run on sensitive pages? | Read the security policy of each exported page | Only pages that count visits may contact it. Contact, newsletter, search, representative and student pages cannot |
| Can unsafe text become code? | Searched for raw HTML, dynamic code and raw database queries | One fixed script, one block of article data that is escaped, and one fixed query. No visitor input reaches them |
| Can policies go live unreviewed? | Tried to release drafts, and to change a setting after review | Refused both times |
| Can testing be alleged without giving the company a chance to reply? | Tried to publish one | Refused |
| Does updating keep the database? | Updated an existing installation after a backup | Kept, and the new classification was added |

## What was fixed

- **Demonstration data** was hidden by an application setting. In production the database now refuses it, publishing it is blocked, and an invented record cannot be turned into a real one.
- **Restoring** a backup from a development copy could have brought back the looser rule for demonstration data. The production rule is now reapplied after every restore.
- **Sources cited only by a finding** could be withdrawn without re-checking the brand that relied on them. The brand is now taken offline too.
- **Links between records** could tell the public login that an unpublished record existed, by its internal number only. They are now hidden until both records are public.
- **One encryption key** was shared by both containers. The public container now holds a separate one that cannot open staff two-step keys.
- **Shared network:** the public container could reach the admin sign-in page and, on Docker Desktop, other services on the host. It now has no route to any of them.
- **Approval** did not ask whether the sources had been read, and a brand could go live citing an unpublished source. Both are now enforced for each record.
- **Withdrawn documents** could stay in caches for an hour. They are no longer cached.
- **Admin exposure by mistake:** the admin container now refuses any request that passed through Cloudflare.
- **Commit identity:** the check before each commit now also looks at the name and email address that Git would record.

## What remains

- The redaction detector finds common patterns only. A person must read every line and page.
- Anyone in full control of the host can read everything. Keep the disk encrypted and the system updated.
- A person who took over the public container could read form submissions as they arrive.
- Cloudflare can read traffic to the public site. With the tunnel, that includes form submissions.
- Old Pages versions stay readable at their own addresses until `./hf site purge` deletes them.
- The check of the static files compares longer passages. It can miss a few private words typed into a public field.
- Commit names and email addresses in a public repository are visible to everyone.
- The tunnel has been tested up to the point of connecting. Its first real connection happens when the owner publishes.
- Container isolation was tested on Linux. Run `./hf check` on the final computer, because Docker Desktop's networking differs.
