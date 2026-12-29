# Backups

A backup is a set of files in `backups/`, named by UTC time:

| File | Contents |
|---|---|
| `hf-….dump` | The whole database |
| `hf-….dump.files.tar.gz` | Uploaded originals and approved public copies |
| `….sha256` | Checksums |

They contain private correspondence. Store them only on encrypted disks. Subscriber addresses and messages inside are also encrypted with `APP_SECRET`, which is **not** in the backup. Keep it in a password manager.

## When they are made

- Every day after 09:00 UTC, keeping 14. Change `BACKUP_HOUR_UTC` and `BACKUP_KEEP`.
- Before every update and every restore.
- On demand with `./hf backup`, or under “Export and backups”, which saves the database only.

Only daily backups are deleted automatically.

**Copy them to another device.** A backup on the same disk is lost with the disk. Include `backups/` in Time Machine or copy it to an encrypted external drive.

## Check

```bash
./hf backups
```

```bash
./hf verify hf-20270101-090000-scheduled.dump
```

Practice a restore every few months.

## Restore

```bash
./hf restore hf-20270101-090000-scheduled.dump
```

This checks the files, saves the current state, then replaces the database in one step: all of it or none. Uploaded files are put back afterwards. Everyone is signed out. The admin page can also restore, but the database only.

## Recover on a new computer

1. Install Docker, clone the repository and check out the version you were running.
2. Run `./hf setup`, then replace `APP_SECRET` in `production.env` with your saved one. The database passwords can stay new.
3. Run `./hf start`.
4. Copy the backup files into `backups/`, then run `./hf restore <name>`.
5. Sign in and look at a few records, a published document and the inbox.

If `APP_SECRET` is lost, published content and correspondence still work. Encrypted messages and subscriber addresses cannot be read, and each person needs `./hf admin <username>` or a reset by an administrator.
