# Deployment

For one computer running Docker, such as an Apple silicon Mac with Docker Desktop. The images build natively for ARM64.

The project has its own Compose project (`humane-future`), database, networks and volumes. It does not touch other containers. Allow about 4 GB of memory and 10 GB of disk.

## Install

```bash
git clone https://github.com/rhr12/humane-future.git && cd humane-future
```

**1. Look first.** This reads only. It lists other Compose projects and warns of clashes.

```bash
./hf preflight
```

**2. Create the settings.** This writes `production.env` with random passwords and picks two free ports, starting at 3480.

```bash
./hf setup
```

Save `APP_SECRET` from that file in a password manager now. A backup is incomplete without it.

**3. Start.** The first build takes several minutes.

```bash
./hf preflight && ./hf start
```

**4. Create your administrator.** Use a pseudonym. The password is shown once.

```bash
./hf admin fern
```

**5. Optional data.** Members of Congress, and a research pack for review:

```bash
./hf legislators
```

```bash
./hf import private-data/research.json
```

Members and districts change. Run `./hf legislators` again after each new Congress is seated on January 3 of odd years, and after special elections.

## Open the admin area privately

Both ports listen on `127.0.0.1` only. Reach the admin area through a private network with HTTPS. With Tailscale, first check what is already served:

```bash
tailscale serve status
```

Then publish the admin port **inside your tailnet**, on an HTTPS port that is not in the list:

```bash
tailscale serve --bg --https=8443 http://127.0.0.1:3481
```

Open `https://<machine>.<tailnet>.ts.net:8443/admin`, sign in, change the password and turn on two-step sign-in. To undo it:

```bash
tailscale serve --https=8443 off
```

Use `serve`, never `funnel`, for the admin port: Funnel puts it on the internet. Restrict who can reach it with Tailscale access rules.

Without HTTPS the sign-in cookie is refused by some browsers, Safari included. To use plain `http://127.0.0.1:3481` on the computer itself, set `ADMIN_COOKIE_SECURE=false` and run `./hf start`.

You can preview the public site privately in the same way, with port 3480 and another HTTPS port.

## Monitoring

Add these to Uptime Kuma or any monitor:

| Check | Type | Address |
|---|---|---|
| Public site | HTTP, expect 200 | `http://host.docker.internal:3480/api/health` |
| Admin | HTTP, expect 200 | `http://host.docker.internal:3481/api/health` |
| Backups | Push, 26-hour interval | Put the push address in `BACKUP_PING_URL` |

`host.docker.internal` is for monitors that run in Docker Desktop. The health page checks the database and reveals nothing else. The site itself never contacts the monitor, except for the backup ping you configure.

## Daily commands

`./hf status`, `./hf logs`, `./hf stop`, `./hf start`. Run `./hf` for the full list. Containers restart by themselves when Docker starts, so set Docker Desktop to open at login.

After editing `production.env`, run `./hf start`.

## Update

```bash
./hf update v0.2.0
```

This saves a backup, moves to that release, builds it and applies database changes. If the new version does not become healthy, it says so and leaves the old images in place.

## Roll back

```bash
./hf rollback
```

This returns to the previous version. It asks whether to restore the backup made before the update. Say yes only if the release changed the database, because newer entries are lost.

## Going public

Nothing here makes the site public. When you decide to launch:

1. Review and publish real records. Demonstration data cannot appear in production.
2. Read every policy page as the publisher, and get legal advice on claims about companies.
3. Set `SITE_URL` to the public address, and `ALLOW_INDEXING=true` when search engines should find it.
4. Put only port 3480 behind an HTTPS service that hides your home address, such as a tunnel. Do not forward router ports. If it sets `X-Forwarded-For`, set `TRUST_PROXY=true`.
5. Confirm that `/admin` returns 404 at the public address.
6. Register the domain with privacy protection, and use a project mailbox.

## Remove

```bash
./hf stop
```

That keeps all data. The volumes `humane-future_db-data`, `humane-future_public-files` and `humane-future_private-files` hold it. Delete them only after checking a backup elsewhere.
