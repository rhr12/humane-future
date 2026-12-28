# Changelog

This project follows [Semantic Versioning](https://semver.org) and the format of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Public site: brand database, accountability tracker, evidence library, cruelty-free alternatives, contact directory, state and county lookup for members of Congress, letters and call scripts, petitions, action center, dissection alternatives with a virtual frog, news, corrections, policies, search, RSS and sitemap.
- Private admin area: drafts, review and approval, correspondence and follow-ups, text and document redaction, inbox, outgoing email approval, analytics, staff roles, two-step sign-in, audit log, CSV and JSON export, backup and restore.
- Database separation between public and private data, with row-level security.
- Containers for ARM64 and x86-64, daily backups, and the `hf` operations script.
- Static public site for Cloudflare Pages: `./hf site` exports approved records, checks every file for private data, uploads a preview, and releases after a typed approval.
- Cloudflare Tunnel, as an alternative, with fixed routing, started only by `./hf publish` after checks and a typed approval, and stopped by `./hf unpublish`.
- `./hf check`, which proves on the running system that the public side cannot reach private data.
- Optional Cloudflare Web Analytics, limited to ordinary reading pages.
- `./hf tailscale`, which finds a free private HTTPS port.
- Unit, integration, browser and accessibility tests.
