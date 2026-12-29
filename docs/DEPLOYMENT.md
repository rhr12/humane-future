# Deployment

For one computer running Docker, such as an Apple silicon Mac with Docker Desktop. The images build natively for ARM64.

The project has its own Compose project (`humane-future`), database, networks and volumes. It does not touch other containers. Allow about 4 GB of memory and 10 GB of disk.

## Install

```bash
git clone https://github.com/rhr12/humane-future.git && cd humane-future
```

**1. Look first.** This reads only. It lists other Compose projects, the HTTPS ports Tailscale already serves, and any clash.

```bash
./hf preflight
```

**2. Create the settings.** This writes `production.env` with random passwords and picks two free ports, starting at 3480.

```bash
./hf setup
```

Save `APP_SECRET` and `FORM_SECRET` from that file in a password manager now. A backup is incomplete without them.

**3. Start.** The first build takes several minutes.

```bash
./hf preflight
```

```bash
./hf start
```

Then prove that the public and private sides are separate:

```bash
./hf check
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

Both ports listen on `127.0.0.1` only. Reach the admin area through Tailscale, which adds HTTPS. HTTPS certificates must be enabled for your tailnet.

```bash
./hf tailscale
```

This reads the ports Tailscale already serves and prints the command to run, with a free port. It changes nothing itself. It starts at 9443 and never suggests 443 or 8443, because other self-hosted apps often use them. The command looks like this:

```
tailscale serve --bg --https=9443 http://127.0.0.1:3481
```

Compare before and after with `tailscale serve status`: every line that was there must still be there. Never run `tailscale serve reset`, which would remove your other services.

Open `https://<machine>.<your-tailnet-name>:9443/admin`, sign in, change the password and turn on two-step sign-in.

Use `serve`, never `funnel`, for the admin port: Funnel puts it on the internet. Restrict who can reach it with Tailscale access rules.

Without HTTPS the sign-in cookie is refused by some browsers, Safari included. To use plain `http://127.0.0.1:3481` on the computer itself, set `ADMIN_COOKIE_SECURE=false` and run `./hf start`.

You can preview the public site privately in the same way, with port 3480 and another free HTTPS port.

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

## Release checklist

Nothing above makes the site public. That takes the [Cloudflare Pages steps](CLOUDFLARE-PAGES.md) and your typed approval. Before that:

- [ ] `./hf check` passes, and `./hf status` shows every service healthy.
- [ ] Your other services still work, and `tailscale serve status` still lists them.
- [ ] A backup was made, passed `./hf verify`, and a copy is on another device.
- [ ] `APP_SECRET` and `FORM_SECRET` are in a password manager.
- [ ] Your administrator account uses a pseudonym, a new password and two-step sign-in.
- [ ] You read the preview, and its access policy is on.
- [ ] You opened every source of every record you published. Everything else is still in review.
- [ ] A qualified person read every policy page, a lawyer answered the questions in [LAUNCH-READINESS.md](LAUNCH-READINESS.md), and `./hf site approve-policies` was run.
- [ ] A test reply from each project mailbox shows a project name, not a personal one.
- [ ] `MAIL_FROM` is a project mailbox, not a personal one. The domain has registration privacy.
- [ ] The router forwards no ports.

## Remove

```bash
./hf stop
```

That keeps all data. If you served the admin area, run the `off` command that `./hf tailscale` printed. The volumes `humane-future_db-data`, `humane-future_public-files` and `humane-future_private-files` hold it. Delete them only after checking a backup elsewhere.
