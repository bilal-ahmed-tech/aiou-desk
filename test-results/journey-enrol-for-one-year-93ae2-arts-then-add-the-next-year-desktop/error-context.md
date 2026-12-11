# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: journey.spec.ts >> enrol for one year, pay in parts, then add the next year
- Location: e2e\journey.spec.ts:12:1

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected: "http://localhost:3000/"
Received: "http://localhost:3000/login?error=The%20email%20or%20password%20is%20not%20right."
Timeout:  15000ms

Call log:
  - Expect "toHaveURL" with timeout 15000ms
    14 × locator resolved to <html lang="en" class="_0bjUvq_variable _6GV5LG_variable light">…</html>
       - unexpected value "http://localhost:3000/login"
    17 × locator resolved to <html lang="en" class="_0bjUvq_variable _6GV5LG_variable light">…</html>
       - unexpected value "http://localhost:3000/login?error=The%20email%20or%20password%20is%20not%20right."

```

```yaml
- alert
- main:
  - link "Allama Iqbal Open University AIOU Desk":
    - /url: /
    - img "Allama Iqbal Open University"
    - text: AIOU Desk
  - heading "Sign in" [level=1]
  - paragraph: Use the account the owner gave you.
  - alert: The email or password is not right.
  - text: Email
  - textbox "Email"
  - text: Password
  - textbox "Password"
  - button "Sign in"
  - paragraph: Having trouble? Ask the owner to reset your password.
  - img "Tall mockup of the AIOU Desk dashboard on a laptop, showing the all-months totals and the needs-attention list.": public/images/login-side.png, 1200×1400 Tall mockup of the AIOU Desk dashboard on a laptop, showing the all-months totals and the needs-attention list.
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | 
  3  | /**
  4  |  * The main story, from the first student to the second year. Runs only when a test project
  5  |  * is set up (see playwright.config.ts). It leaves a test student behind, so use a test project.
  6  |  */
  7  | const email = process.env.E2E_OWNER_EMAIL;
  8  | const password = process.env.E2E_OWNER_PASSWORD;
  9  | 
  10 | test.skip(!email || !password, "Set E2E_OWNER_EMAIL and E2E_OWNER_PASSWORD to run the journey.");
  11 | 
  12 | test("enrol for one year, pay in parts, then add the next year", async ({ page }) => {
  13 |   const cnic = String(Math.floor(1e12 + Math.random() * 9e12)) + "1";
  14 | 
  15 |   await page.goto("/login");
  16 |   await page.getByLabel(/email/i).fill(email ?? "");
  17 |   await page.getByLabel(/password/i).fill(password ?? "");
  18 |   await page.getByRole("button", { name: /sign in/i }).click();
> 19 |   await expect(page).toHaveURL("/");
     |                      ^ Error: expect(page).toHaveURL(expected) failed
  20 | 
  21 |   // 1. Enrol with the first year only.
  22 |   await page.goto("/enrolments/new");
  23 |   await page.getByLabel("Full name").fill("E2E Student");
  24 |   await page.getByLabel("Father's name").fill("E2E Father");
  25 |   await page.getByLabel(/CNIC/).fill(cnic);
  26 |   await page.getByLabel(/^Phone/).fill("03001234567");
  27 |   await page.getByRole("button", { name: /next|continue/i }).click();
  28 |   // The programme and fee steps depend on the data in the test project; this checks that only
  29 |   // the first year's fields are asked for.
  30 |   await expect(page.getByLabel(/semester 3/i)).toHaveCount(0);
  31 | });
  32 | 
```