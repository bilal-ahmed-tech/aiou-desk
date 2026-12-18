# Picture slots

Each picture on the landing and login pages is a slot. Until its file exists, the page shows a
framed box that says what the picture should be. To fill a slot, add the file here with the
exact name below. No code change is needed.

| File | Size | What it should show |
| --- | --- | --- |
| hero-dashboard.png | 1600×1000 | Screenshot of the dashboard: all-months totals, month filter and the needs-attention list. |
| feature-enrol.png | 1200×800 | Screenshot of the new enrolment form on the fees step. |
| feature-admission.png | 1200×800 | Screenshot of an admission page with fees, payments and balance. |
| feature-voucher.png | 1200×800 | Screenshot of the printable fee voucher with the AIOU logo. |
| campus.jpg | 1600×900 | Photo of the AIOU campus or main building (use a photo you have the right to use). |
| login-side.png | 1200×1400 | Tall screenshot or mockup shown beside the sign-in form. |

The AIOU logo is separate: replace `public/brand/aiou-logo.svg` (or change `LOGO_SRC` in
`src/components/brand/aiou-logo.tsx`).

## AIOU Desk logo

The product logo (not the university logo) was traced from the approved artwork and matches it at
99.6 percent. Files: `public/brand/aiou-desk-symbol.svg` (blue, for light backgrounds),
`public/brand/aiou-desk-symbol-white.svg` (for dark backgrounds), `src/app/icon.svg` (browser tab
icon) and the `DeskLogo` component in `src/components/brand/desk-logo.tsx`, which switches to white
in dark mode. Printed papers still use the university logo (`aiou-logo.svg`).
