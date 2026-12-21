# Picture slots

A picture on the landing page can be a slot. Until its file exists, the page shows a
framed box that says what the picture should be. To fill a slot, add the file here with the
exact name below. No code change is needed.

| File                | Size     | What it shows                                                                                                                                                                                                                 |
| ------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| feature-voucher.png | 876×1200 | The printable fee voucher with the real AIOU logo (a screenshot of the app, made-up student). Used in "A voucher you control".                                                                                                |
| campus.jpg          | 1600×900 | A university courtyard with students. A generated stock-style picture, not the real AIOU campus, so the page does not call it that. Shown above the last sign in block. Swap in a real photo you may use under the same name. |

The other landing and sign in pictures are animated sample cards built in code
(`src/components/landing/`), so they need no files. To use a real photo anywhere, add a `MockImage`
slot for it.

The AIOU logo is separate: replace `public/brand/aiou-logo.png` (or change `LOGO_SRC` in
`src/components/brand/aiou-logo.tsx`).

## AIOU Desk logo

The product logo (not the university logo) was traced from the approved artwork and matches it at
99.6 percent. Files: `public/brand/aiou-desk-symbol.svg` (blue, for light backgrounds),
`public/brand/aiou-desk-symbol-dark.svg` (the lighter blues, for dark backgrounds), `src/app/icon.svg` (browser tab
icon) and the `DeskLogo` component in `src/components/brand/desk-logo.tsx`, which switches to the
lighter blues in dark mode. Printed papers still use the university logo (`aiou-logo.png`).
