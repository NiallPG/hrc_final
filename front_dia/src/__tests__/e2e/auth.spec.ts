/**
 * E2E tests for authentication flows.
 *
 * Pre-conditions:
 *   - Backend running at http://localhost:4000
 *   - Frontend running at http://localhost:8081 (expo start --web)
 *   - MongoDB accessible at localhost:27017/dialogix_test (or production DB)
 *
 * Run: npx playwright test src/__tests__/e2e/auth.spec.ts
 */

import { test, expect, Page } from "@playwright/test";

const uniqueEmail = () => `e2e_${Date.now()}@dialogix.test`;

async function fillLoginForm(page: Page, email: string, password: string) {
  await page.getByPlaceholder("Enter your email").fill(email);
  await page.getByPlaceholder("Enter your password").fill(password);
}

async function fillSignupForm(page: Page, name: string, email: string, password: string) {
  await page.getByPlaceholder(/name/i).fill(name);
  await page.getByPlaceholder("Enter your email").fill(email);
  await page.getByPlaceholder("Enter your password").first().fill(password);
  // Confirm password field if present
  const confirmField = page.getByPlaceholder(/confirm/i);
  if (await confirmField.isVisible().catch(() => false)) {
    await confirmField.fill(password);
  }
}

test.describe("Auth — Signup", () => {
  test("successful signup redirects away from /signup", async ({ page }) => {
    await page.goto("/signup");
    await expect(page).toHaveURL(/signup/);

    const email = uniqueEmail();
    await fillSignupForm(page, "E2E User", email, "securepass123");
    await page.getByText(/sign up|create account|register/i).click();

    // After signup, should navigate to onboarding or home
    await expect(page).not.toHaveURL(/signup/, { timeout: 10000 });
  });

  test("signup validation shows errors for empty form submission", async ({ page }) => {
    await page.goto("/signup");
    await page.getByText(/sign up|create account|register/i).click();

    // Expect at least one error message to appear
    await expect(page.getByText(/required|please enter|invalid/i).first()).toBeVisible({
      timeout: 5000,
    });
  });
});

test.describe("Auth — Login", () => {
  let testEmail: string;
  const testPassword = "securepass123";

  test.beforeAll(async ({ browser }) => {
    // Seed a user via the API before running login tests
    testEmail = uniqueEmail();
    const context = await browser.newContext();
    const page = await context.newPage();

    const res = await page.request.post("http://localhost:4000/api/auth/signup", {
      data: { email: testEmail, password: testPassword, name: "Login Test User" },
    });
    expect(res.ok()).toBeTruthy();
    await context.close();
  });

  test("successful login redirects to home or tabs", async ({ page }) => {
    await page.goto("/login");
    await fillLoginForm(page, testEmail, testPassword);
    await page.getByText(/login|sign in/i).click();

    await expect(page).not.toHaveURL(/login/, { timeout: 10000 });
  });

  test("wrong password shows error", async ({ page }) => {
    await page.goto("/login");
    await fillLoginForm(page, testEmail, "wrongpassword");
    await page.getByText(/login|sign in/i).click();

    // Expect error text or alert
    await expect(
      page.getByText(/failed|invalid|incorrect|wrong/i).first()
    ).toBeVisible({ timeout: 5000 });
  });

  test("empty form submission shows validation errors", async ({ page }) => {
    await page.goto("/login");
    await page.getByText(/login|sign in/i).click();

    await expect(page.getByText(/required|enter/i).first()).toBeVisible({ timeout: 5000 });
  });
});

test.describe("Auth — Forgot Password", () => {
  test("submitting forgot password form shows success message", async ({ page }) => {
    await page.goto("/forgot-password");

    const emailInput = page.getByPlaceholder(/email/i);
    await emailInput.fill("anyuser@example.com");
    await page.getByText(/send|reset|submit/i).click();

    await expect(
      page.getByText(/if an account|sent|email.*sent|check your email/i).first()
    ).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Auth — Logout", () => {
  test("logout redirects back to login page", async ({ page }) => {
    // Login first
    const email = uniqueEmail();

    await page.request.post("http://localhost:4000/api/auth/signup", {
      data: { email, password: "pass1234", name: "Logout Test User" },
    });

    await page.goto("/login");
    await fillLoginForm(page, email, "pass1234");
    await page.getByText(/login|sign in/i).click();
    await expect(page).not.toHaveURL(/login/, { timeout: 10000 });

    // Navigate to profile and find logout
    await page.getByText(/profile/i).click();
    await page.getByText(/log out|logout|sign out/i).first().click();

    await expect(page).toHaveURL(/login/, { timeout: 10000 });
  });
});

test.describe("Auth — Persistence", () => {
  test("stays authenticated after page reload", async ({ page }) => {
    const email = uniqueEmail();
    await page.request.post("http://localhost:4000/api/auth/signup", {
      data: { email, password: "pass1234", name: "Persist Test" },
    });

    await page.goto("/login");
    await fillLoginForm(page, email, "pass1234");
    await page.getByText(/login|sign in/i).click();
    await expect(page).not.toHaveURL(/login/, { timeout: 10000 });

    const urlBeforeReload = page.url();
    await page.reload();
    await page.waitForLoadState("networkidle");

    // Should not have been redirected to login
    await expect(page).not.toHaveURL(/login/);
  });
});
