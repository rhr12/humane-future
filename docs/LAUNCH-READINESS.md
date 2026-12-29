# Launch readiness

Status on 29 December 2026: **the software is ready for a preview. It is not approved for public launch.** The blockers below need a person.

## Finished

- Static public site for Cloudflare Pages, with search, filters, brand profiles, petitions, representative finder and student tools. It stays online when the private computer is off.
- Private administration, database, evidence and backups, with no connection from the internet.
- Publishing in steps: build, automatic leak check, preview, typed approval, removal of old versions.
- Fifteen policy pages in a legal and transparency center, linked from every page.
- Seven project mailboxes on the contact page and in the policies.
- Seven classifications, with rules that the software enforces before publication.
- Cloudflare Web Analytics, prepared and switched off.

## Test results

| Check | Result |
|---|---|
| Types and code style | Passed |
| Unit tests | 41 passed |
| Database and permission tests | 30 passed |
| Browser and accessibility tests, server version | 104 passed, covering all policy pages in light and dark mode |
| Browser and accessibility tests, static version | 15 passed in Cloudflare's local Pages emulator |
| Known vulnerabilities in dependencies | None reported by `npm audit` |
| Publishing rehearsal on production containers | Passed against a local stand-in for Cloudflare |
| Demonstration records in a production build | None. The database refuses to hand them over |

## Deployment status

| Item | Found on 29 December 2026 |
|---|---|
| `ourhumanefuture.org` | Error 522. Cloudflare forwards to an old address that does not answer |
| `www.ourhumanefuture.org` | Error 525. It points to another server that refuses a secure connection |
| `humane-future.pages.dev` | Does not exist, so no Pages project of that name has been created |
| Nameservers | Cloudflare, active |
| Mail records (MX, SPF, DKIM) | Present and pointing to iCloud. Not changed |
| DMARC | No record. See [the guide](CLOUDFLARE-PAGES.md#5-email) |
| DNSSEC | Off |

The errors end when a Pages project has a release and the domain is attached to it. See [error 522](CLOUDFLARE-PAGES.md#if-the-domain-shows-error-522-or-525).

## Blockers

1. **Create the Pages project** with `./hf site setup`.
2. **Review the policies.** `release` refuses until their exact wording is recorded as reviewed.
3. **Answer the legal questions** below.
4. **Verify real research.** All of it is unreviewed, so the brand database would launch almost empty. That is allowed, and the pages say so honestly.
5. **Test the mailboxes,** including the sender name that recipients see.
6. **Read the preview and approve it.**

## Review needed

A responsible person should read every policy and confirm that the project can keep its promises: answering within 7 and 30 days, and deleting ordinary email within 12 months. The mailbox does not delete anything by itself.

Questions for a lawyer. Nothing on the site claims an answer to them:

- **COPPA.** The Federal Trade Commission says that the rule covers commercial services, and that some nonprofit entities are outside it. This project is noncommercial but is not a formally registered nonprofit, so **we do not assume any exemption**. Some pages are made for students. Does the rule apply, and are the children's page, the mailbox practice and Cloudflare's handling of IP addresses adequate if it does? The amended rule also asks covered services for a written retention policy and an explanation of how identifiers support internal operations.
- **State and foreign privacy law,** including California's online privacy law, state laws on minors, and the GDPR and UK rules for visitors there.
- **Web Analytics** for visitors in the EU and UK, before it is switched on.
- **Defamation and trademark risk** in classifications of real companies, and whether the appeal process is sufficient.
- **Terms of use:** the liability limits, the good-faith promise to security researchers, and which country's or state's law applies. The page names none.
- **Licensing:** published records are marked “all rights reserved” with permission for noncommercial reuse. Is that what the project wants?
- **Who is responsible.** An unregistered project has no legal separation from the people who run it. Who holds the accounts, and who answers a legal notice?

## Costs

| Item | Cost |
|---|---|
| Cloudflare DNS, Pages, Web Analytics | Free plan |
| GitHub public repository and automated checks | Free |
| Domain | About US$19 a year to renew, by recent price trackers. Check the registrar |
| iCloud+ | From about US$0.99 a month in the US. Check Apple |
| Private computer | Electricity and backups |

## Known limits

- No system is perfectly secure. This one reduces what an attacker could reach and what a mistake could reveal.
- The leak check compares longer passages. It can miss a few private words typed into a public field, so a person must read the preview.
- Cloudflare handles every visitor's IP address, and Apple handles every email.
- Uploads have not yet been made to the real Cloudflare service.
- Accessibility has not been tested by people who use assistive technology, and there has been no independent security audit.
- Newsletter sign-up and form delivery need a [separate backend](CLOUDFLARE-PAGES.md#features-that-need-a-separate-backend).
- Old versions stay readable at their own addresses until `./hf site purge` deletes them.

## Sources

[FTC: Complying with COPPA](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions) · [2025 COPPA rule](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule) · [California: privacy practices](https://oag.ca.gov/sites/all/files/agweb/pdfs/cybersecurity/making_your_privacy_practices_public.pdf) · [California: CCPA](https://oag.ca.gov/privacy/ccpa) · [Cloudflare: error 522](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-522/) · [Cloudflare cookies](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/) · [Apple: Custom Email Domain](https://support.apple.com/en-us/102540)
