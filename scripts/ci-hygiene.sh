#!/usr/bin/env bash
# Cheap repository checks that CI runs and you can run yourself: bash scripts/ci-hygiene.sh
set -euo pipefail
cd "$(dirname "$0")/.."
bad=0
fail() { echo "FAIL: $1"; bad=1; }

# 1. One Node version everywhere: .nvmrc and package.json "engines" must agree on the major.
nvm_major=$(tr -d 'v \n' < .nvmrc | cut -d. -f1)
eng_major=$(node -p "require('./package.json').engines.node.split('.')[0].replace(/[^0-9]/g,'')")
[ "$nvm_major" = "$eng_major" ] || fail ".nvmrc says Node $nvm_major but package.json engines says $eng_major"
if [ "$(node -p "process.versions.node.split('.')[0]")" != "$nvm_major" ]; then
  fail "running Node $(node -v), project uses $nvm_major"
fi

# 2. Migrations are numbered 0001, 0002, ... with no gap and no duplicate.
prev=0
for f in $(ls db/migrations/*.sql | sort); do
  n=$((10#$(basename "$f" | cut -c1-4)))
  [ "$n" -eq $((prev + 1)) ] || fail "migration numbering jumps from $prev to $n at $f"
  prev=$n
done

# 3. No secrets or local env files are committed.
if git ls-files | grep -E '(^|/)\.env($|\.(local|production|development))' | grep -v '\.env\.example$' | grep -q .; then
  fail "an env file with real values is tracked by git"
fi
if git grep -nE 'eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}|sb_secret_[A-Za-z0-9]{10,}|-----BEGIN (RSA |EC )?PRIVATE KEY-----' -- . ':!pnpm-lock.yaml' ':!scripts/stand-in' ':!e2e' ':!tests' | grep -q .; then
  git grep -nE 'eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}|sb_secret_[A-Za-z0-9]{10,}|-----BEGIN (RSA |EC )?PRIVATE KEY-----' -- . ':!pnpm-lock.yaml' ':!scripts/stand-in' ':!e2e' ':!tests' | cut -c1-80
  fail "something that looks like a key or token is committed"
fi

# 4. Every migration file is recorded the same way (the migrate script depends on it).
for f in db/migrations/*.sql; do
  v=$(basename "$f" .sql)
  grep -q "app_migrations" "$f" && grep -q "$v" "$f" || fail "$f does not record itself in app_migrations"
done

# 5. The example env file is committed and lists every variable the app reads.
git ls-files --error-unmatch .env.example >/dev/null 2>&1 || fail ".env.example is not tracked by git (is .gitignore hiding it?)"
if [ -f .env.example ]; then
  for name in $(grep -rhoE 'process\.env\.[A-Z0-9_]+' src | sed 's/process\.env\.//' | sort -u | grep -vE '^(NODE_ENV|CI|NEXT_RUNTIME|VERCEL_PROJECT_PRODUCTION_URL)$'); do
    grep -qE "^#? ?$name=" .env.example || fail "the app reads $name but .env.example does not list it"
  done
fi

# 6. Nothing from the Supabase CLI's scratch folder, and no personal email, is committed.
git ls-files supabase | grep -q . && fail "supabase/ files are tracked (the CLI scratch folder must stay local)"
if git grep -nIE '[A-Za-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook|icloud|proton)\.(com|me)' -- . ':!pnpm-lock.yaml' | grep -q .; then
  git grep -nIE '[A-Za-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook|icloud|proton)\.(com|me)' -- . ':!pnpm-lock.yaml' | cut -c1-90
  fail "a personal email address is committed"
fi

# 7. The app reads environment variables in one place only (src/lib/env.ts), so a missing or
#    malformed value fails with a clear message instead of a crash somewhere else.
if grep -rnE 'process\.env' src --include='*.ts' --include='*.tsx' | grep -v '^src/lib/env\.ts:' | grep -q .; then
  grep -rnE 'process\.env' src --include='*.ts' --include='*.tsx' | grep -v '^src/lib/env\.ts:' | cut -c1-120
  fail "process.env is read outside src/lib/env.ts"
fi

# 8. Check scripts take their addresses from scripts/config.mjs, never from a literal.
for f in scripts/*.mjs scripts/stand-in/*.mjs playwright.config.ts; do
  [ "$f" = "scripts/config.mjs" ] && continue
  if grep -nE '^[^/]*["`'"'"']https?://(localhost|127\.0\.0\.1)' "$f" | grep -vE '^[0-9]+:\s*(//|\*)' | grep -v 'process\.env\.' | grep -q .; then
    grep -nE '^[^/]*["`'"'"']https?://(localhost|127\.0\.0\.1)' "$f" | grep -v 'process\.env\.' | cut -c1-110
    fail "$f hard-codes an address; use scripts/config.mjs"
  fi
done

[ "$bad" -eq 0 ] && echo "Repository checks passed."
exit "$bad"
