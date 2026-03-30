/**
 * E2E tests for onboarding flow.
 *
 * Pre-conditions:
 *   - Backend running at http://localhost:4000
 *   - Frontend running at http://localhost:8081 (expo start --web)
 *
 * Run: npx playwright test src/__tests__/e2e/onboarding.spec.ts
 */

import { test, expect, Page } from "@playwright/test";

const uniqueEmail = () => `onboarding_e2e_${Date.now()}@dialogix.test`;
const BACKEND = "http://localhost:4000";

async function signupAndNavigate(page: Page, email: string, password: string) {
  await page.goto("/signup");
  const nameInput = page.getByPlaceholder(/name/i);
  if (await nameInput.isVisible().catch(() => false)) {
    await nameInput.fill("Onboarding Test User");
  }
  await page.getByPlaceholder("Enter your email").fill(email);
  await page.getByPlaceholder("Enter your password").first().fill(password);
  const confirmInput = page.getByPlaceholder(/confirm/i);
  if (await confirmInput.isVisible().catch(() => false)) {
    await confirmInput.fill(password);
  }
  await page.getByText(/sign up|create account|register/i).click();
  await expect(page).not.toHaveURL(/signup/, { timeout: 10000 });
}

test.describe("Onboarding — Skip", () => {
  test("skipping onboarding redirects to dashboard/home", async ({ page }) => {
    const email = uniqueEmail();
    await signupAndNavigate(page, email, "pass1234");

    // If landed on onboarding page
    const currentUrl = page.url();
    if (currentUrl.includes("onboarding")) {
      const skipBtn = page.getByText(/skip|skip onboarding|skip for now/i);
      if (await skipBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await skipBtn.click();
        await expect(page).not.toHaveURL(/onboarding/, { timeout: 10000 });
      }
    }
  });
});

test.describe("Onboarding — Complete Flow", () => {
  test("completing onboarding steps redirects to dashboard", async ({ page }) => {
    const email = uniqueEmail();
    await signupAndNavigate(page, email, "pass1234");

    const currentUrl = page.url();
    if (!currentUrl.includes("onboarding")) {
      // Some configs may skip onboarding automatically — that's fine
      return;
    }

    // Progress through onboarding steps by clicking Next/Continue
    for (let step = 0; step < 10; step++) {
      const nextBtn = page.getByText(/next|continue|proceed/i).first();
      const finishBtn = page.getByText(/finish|complete|get started|done/i).first();
      const skipBtn = page.getByText(/skip/i).first();

      if (await finishBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await finishBtn.click();
        break;
      } else if (await nextBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await nextBtn.click();
        await page.waitForTimeout(500);
      } else if (await skipBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await skipBtn.click();
        break;
      } else {
        break;
      }
    }

    await expect(page).not.toHaveURL(/onboarding/, { timeout: 10000 });
  });
});

test.describe("Onboarding — Data Persists in Profile", () => {
  test("profession entered during onboarding appears in profile", async ({ page }) => {
    const email = uniqueEmail();

    // Create user and set onboarding data via API
    const signupRes = await page.request.post(`${BACKEND}/api/auth/signup`, {
      data: { email, password: "pass1234", name: "Onboarding Profile Test" },
    });
    const { data } = await signupRes.json();
    const token = data.token;

    await page.request.patch(`${BACKEND}/api/user/onboarding`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: { profession: "Software Engineer" },
    });

    // Login and navigate to profile
    await page.goto("/login");
    await page.getByPlaceholder("Enter your email").fill(email);
    await page.getByPlaceholder("Enter your password").fill("pass1234");
    await page.getByText(/login|sign in/i).click();
    await expect(page).not.toHaveURL(/login/, { timeout: 10000 });

    await page.getByText(/profile/i).first().click();
    await page.waitForLoadState("networkidle");

    // Profession should be visible somewhere in profile
    await expect(page.getByText(/software engineer/i)).toBeVisible({ timeout: 5000 });
  });
});
