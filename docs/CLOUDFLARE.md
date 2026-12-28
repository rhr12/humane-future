# Alternative: Cloudflare Tunnel

> The default is [Cloudflare Pages](CLOUDFLARE-PAGES.md), which keeps visitors away from this computer altogether. Use the tunnel only if you want the contact form and newsletter sign-up to work and accept that visitors' requests then reach a container here. First set `HOSTING=tunnel` in `production.env`. Until you do, the commands below refuse to run. Never use both for one domain.

The tunnel connects outward from this computer to Cloudflare. No router port is opened and your home address is not published in DNS. The examples use `ourhumanefuture.org`; use your own domain.

```
Visitor ── https ──> Cloudflare ──> tunnel ──> web        public site, read-only login
You ──── Tailscale ──> 127.0.0.1:3481 ──────> admin       private, never in the tunnel
                                    web, admin ──> db     no published port
```

**Nothing is public until you run `./hf publish` and type the approval.** `./hf start`, `./hf update` and a restart of the computer never open a tunnel that you have not published. A published tunnel does come back after a restart.

## 1. Prepare the Cloudflare zone

The domain must use Cloudflare's nameservers and show as **Active**. In the Cloudflare dashboard, choose the domain, then set:

| Setting | Value | Why |
|---|---|---|
| DNS records | Remove any A, AAAA or CNAME record for `@` and `www` that the registrar added. Keep mail (MX, TXT) records. | They would block the tunnel's records |
| SSL/TLS, Edge Certificates: Always Use HTTPS | On | The app also redirects |
| SSL/TLS, Edge Certificates: Minimum TLS Version | 1.2 | |
| DNS, Settings: DNSSEC | On, then add the DS record at the registrar | Prevents forged DNS answers |
| Security, Settings: Email Address Obfuscation | **Off** | On by default. It rewrites pages, and the site's security policy blocks its script |
| Speed: Rocket Loader | **Off** | It rewrites scripts, which the security policy blocks |
| Zaraz, and other features that add scripts | **Off** | The privacy page lists everything that is loaded |
| Caching | Leave the defaults. Add no "Cache Everything" rule. | Pages must change at once when a record is corrected or withdrawn |

At the registrar, turn on domain privacy, automatic renewal and two-step sign-in. Turn on two-step sign-in at Cloudflare too: whoever controls either account controls the site.

## 2. Create the tunnel

```bash
./hf tunnel ourhumanefuture.org
```

This opens a Cloudflare sign-in link, creates a tunnel called `humane-future`, adds the DNS records for the domain and `www`, and sets `SITE_URL` and `TRUST_PROXY` in `production.env`. It then deletes the account certificate, which could change the whole zone. **It does not start the tunnel.** Until you publish, visitors to the domain see a Cloudflare error page.

The `tunnel/` folder holds the credential. Git ignores it. Never share it.

The routing is a file on this computer, not a dashboard setting. It names one destination, the public container, and answers 404 for anything else. Do not migrate the tunnel to dashboard management, and do not add this computer's other services to it.

## 3. Load the settings and check

```bash
./hf start
```

```bash
./hf check
```

`check` tests the running containers. It confirms that the public container has no admin pages, private credentials or private files and cannot reach the admin container, this computer's other services or the internet; that its database logins cannot read private records, drafts or demonstration records, or change anything; that every live factual record was approved by a named person; that no port is open beyond this computer; and that the tunnel leads only to the public container.

## 4. Web Analytics (optional)

The site already counts page views itself, without any third party. Cloudflare Web Analytics adds load times and traffic sources.

1. In the Cloudflare dashboard, open **Web Analytics** and add the site.
2. Under **Manage site**, choose **Enable with JS Snippet installation**. Automatic setup would add the script to every page, ignoring the rules below.
3. Copy only the 32-character `token` from the snippet into `CF_WEB_ANALYTICS_TOKEN` in `production.env`, then run `./hf start`.

The script loads on ordinary reading pages only. It is never loaded in the admin area, on the contact, newsletter, search, representative or student pages, on an address with a query string, or for visitors who send Do Not Track or Global Privacy Control. The privacy page updates itself to say that the script is in use. Leave the setting empty to turn it off.

If your site must not measure EU visitors without consent, get advice before turning it on.

## 5. Publish

Only after the [release checklist](DEPLOYMENT.md#release-checklist) is complete:

```bash
./hf publish
```

It repeats the checks and asks you to type `PUBLISH ourhumanefuture.org`. Then, from a phone on mobile data with Tailscale off:

- `https://ourhumanefuture.org` opens, and `https://www.ourhumanefuture.org` goes to the same address.
- `https://ourhumanefuture.org/admin` says "Not found".
- Send yourself a test through the contact form, and find it in the admin inbox.

Set `ALLOW_INDEXING=true` and run `./hf start` when search engines should list the site.

## Taking it offline

```bash
./hf unpublish
```

The site is unreachable within seconds. The admin area and all data are unaffected.

To replace a leaked credential, run `./hf unpublish`, delete the `humane-future` tunnel in the Cloudflare dashboard, move the `tunnel/` folder aside, remove the two old DNS records and repeat step 2.

## If it does not connect

`./hf logs tunnel` shows why. The tunnel needs outgoing connections on port 7844, over UDP or TCP. If `check` or `publish` reports a problem, the site stays private.

## What Cloudflare can see

Cloudflare decrypts traffic to protect and deliver the site, so it handles visitors' IP addresses and what they send, including contact messages. The app does not store IP addresses. The admin area and all correspondence stay off Cloudflare.
