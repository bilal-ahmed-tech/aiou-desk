# Testing the layout at every screen width

`pnpm sweep` opens every page at many screen widths and reports anything that breaks:
sideways scrolling, things sticking out past the screen, text cut off or squeezed into a thin
column, buttons drawn over each other, content spilling out of its box, broken images, console
errors and failed requests. It also saves a picture of every page at every width.

## Try it on a lot of made-up data

```bash
# 1. A stand-in for Supabase with 1,500 made-up students, thousands of payments and ledger rows,
#    very long names, unbroken strings and Urdu names (no real database is touched).
ROWS=1500 pnpm stand-in

# 2. The app, built against it (in another terminal).
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=stand_in
pnpm build && pnpm start -p 3111

# 3. The sweep (in a third terminal). Any email and password work on the stand-in.
pnpm sweep                      # quick: usual widths, each also 50px narrower and 50px wider
pnpm sweep --mode full          # also dark theme, the 2560 monitor, and 24 seeded random widths
pnpm sweep --widths 280,390     # only these widths, for a quick re-check after a fix
pnpm sweep --pages dashboard    # only pages whose name contains this
```

On the real app, set `SWEEP_EMAIL`, `SWEEP_PASSWORD` and `BASE_URL` instead.
If Playwright's own browser is not installed, point `SWEEP_CHROMIUM` at any Chrome or Chromium.

## What you get

Everything goes in `sweep-output/<time>/` (ignored by git):

- `report.md`: each problem once, with the page and the range of widths it happens at.
- `report.html`: a contact sheet of every picture, failing pages first. Hover a red tile for what is wrong.
- `shots/<theme>/<page>/<width>.jpg`: the pictures.
- `report.json`: the same data for scripts.

The command exits with 1 when anything fails, so it can run in CI. Random widths come from
`--seed` (default 1214), so a failing width repeats.

## What it does not do

It does not click through flows or check that numbers are right. The unit tests, `db/tests/*.sql`
and `e2e/` do that. The stand-in ignores most filters and ordering, so use it for layout, not for
checking that a search returns the right students.

## Enrolment drafts
- `db/tests/drafts.sql` checks privacy, secrets, size, the 20-draft limit and versions in the database. It rolls itself back.
- `pnpm drafts-e2e` clicks through autosave, refresh, offline retry, two-tab conflict, the list and delete in a real browser. Start the stand-in (`node scripts/stand-in/server.mjs`) and the app built against it first, as described at the top of `scripts/stand-in/server.mjs`. Set `SWEEP_CHROMIUM` if Playwright's browser is not the one installed.
- `tests/unit/drafts.test.ts`, `draft-saver.test.ts` and `draft-actions.test.ts` cover cleaning of saved data, the retry and conflict rules, and the server action.

## Full business-flow database test

`db/tests/full_flow.sql` checks discounts, pay-by dates, cancelling a payment, objections,
needs-a-check, refunds after cancelling, reopening, moving a payment, editing a fee, the dashboard
flags, and who may do what (owner and assistant). Paste it into the Supabase SQL editor after
putting in the owner's and an assistant's user ids. It always ends with a deliberate error
("ROLLBACK RESULT: all N checks passed"), so nothing is kept. Last run on the live project: 35 of
35 passed. It found and fixed three gaps in the needs-a-check flow (migration 0027).
