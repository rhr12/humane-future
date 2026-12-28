#!/usr/bin/env bash
# Builds and exports the static site from the browser-test database, demonstration records
# included, into out/static-site. Run "npm run test:e2e" or tests/e2e/setup.ts first.
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d "${TMPDIR:-/tmp}/hf-static.XXXXXX"); trap 'rm -rf "$work"' EXIT
git ls-files -co --exclude-standard | grep -vE '^(tests/|docs/|(playwright|vitest).*\.config\.ts$)' | tar cf - -T - | tar xf - -C "$work"
cp -al node_modules "$work/node_modules" 2>/dev/null || cp -R node_modules "$work/node_modules"
out="$PWD/out/static-site"
export PUBLIC_DATABASE_URL="${PUBLIC_DATABASE_URL:-$(npx tsx -e 'import { testEnv } from "./tests/test-env"; console.log(testEnv("humane_e2e_test").PUBLIC_DATABASE_URL)')}"
cd "$work"
npx prisma generate >/dev/null
node scripts/static/prepare-tree.mjs
NEXT_PUBLIC_STATIC_SITE=1 npx next build
cp -R .next/static .next/standalone/.next/static
cp -R public .next/standalone/public
APP_ENV=test SHOW_DEMO_DATA=true SITE_URL=https://example.org PUBLIC_CONTACT_EMAIL=hello@example.org DATA_DIR="$work/data" EXPORT_APP="$work/.next/standalone" node scripts/static/export.mjs "$out"
