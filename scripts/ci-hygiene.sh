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

# 9. Shared pieces are used instead of hand-built copies, so one change reaches every page.
#    Each line: a pattern, where it is allowed (the shared piece itself), and what to use instead.
reuse() {
  pattern=$1; allow=$2; use=$3
  hits=$(grep -rnE --include='*.tsx' --include='*.ts' "$pattern" src | grep -vE "$allow" || true)
  if [ -n "$hits" ]; then
    echo "$hits" | cut -c1-140
    fail "hand-built copy found: use $use"
  fi
}
reuse 'rounded-(lg|xl)[^"]*border border-border bg-card|border border-border bg-card[^"]*rounded-(lg|xl)' '^src/components/(ui/|toaster\.tsx|landing/)' "Card from components/ui/card"
reuse '<(input|select|textarea)\b' '^src/components/(ui/|media/file-dropzone\.tsx|app-shell/command-palette\.tsx)' "Input, Select, Textarea or Choice from components/ui"
reuse 'role="alert"' '^src/components/ui/(alert|confirm-row)\.tsx' "Alert, InlineError or ConfirmRow from components/ui"
reuse 'border-(danger|warning)-[0-9]+[^"]*bg-(danger|warning)-50' '^src/components/(ui/|landing/)' "Alert from components/ui/alert"
reuse 'Loader2|animate-spin' '^src/components/ui/spinner\.tsx' "Spinner from components/ui/spinner, or the pending prop on Button"
reuse 'toLocale(Date|Time)?String|Intl\.DateTimeFormat|Asia/Karachi' '^src/lib/(format|sessions)\.ts|^src/components/count-up\.tsx' "formatDate, formatDateTime or formatTime from lib/format"
reuse '<h1' '^src/(components/page-header\.tsx|app/(page|not-found|global-error)\.tsx|app/(login|forgot-password|change-password|two-step|no-access)/|components/status-panel\.tsx|app/\(app\)/(students/\[id\]|admissions/\[id\])/page\.tsx)' "PageHeader from components/page-header"
reuse '<table\b' '^src/components/(ui/table\.tsx|dashboard/money-chart\.tsx|admission/(statement-view|voucher-builder|admission-form-sheet)\.tsx|landing/)' "Table from components/ui/table"
reuse 'tabIndex=\{0\}' '^src/components/ui/(scroll-x|table)\.tsx|^src/components/(admission/admission-form-sheet|search/filter-chips)\.tsx' "ScrollX from components/ui/scroll-x"
reuse '<img\b' '^$' "Image from next/image (use unoptimized for private or signed files)"
reuse '<kbd\b' '^src/components/ui/kbd\.tsx' "Kbd from components/ui/kbd"
reuse '<details\b' '^src/components/ui/disclosure\.tsx' "Disclosure from components/ui/disclosure"
reuse '<label\b' '^src/components/(ui/|search/live-search\.tsx)' "Label or Field from components/ui"
reuse 'text-primary-text[^"]*underline-offset|underline-offset-[24][^"]*text-primary-text|font-medium text-foreground underline-offset' '^src/components/(ui/|landing/)|^src/app/page\.tsx' "TextLink from components/ui/text-link"

[ "$bad" -eq 0 ] && echo "Repository checks passed."
exit "$bad"
