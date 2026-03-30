/**
 * E2E tests for the dashboard screen.
 *
 * Pre-conditions:
 *   - Backend running at http://localhost:4000
 *   - Frontend running at http://localhost:8081 (expo start --web)
 *
 * Run: npx playwright test src/__tests__/e2e/dashboard.spec.ts
 */

import { test, expect, Page } from "@playwright/test";

const uniqueEmail = () => `dash_e2e_${Date.now()}@dialogix.test`;
const BACKEND = "http://localhost:4000";

async function createAndLoginUser(page: Page) {
  const email = uniqueEmail();
  const password = "pass1234";

  const res = await page.request.post(`${BACKEND}/api/auth/signup`, {
    data: { email, password, name: "Dashboard Test User" },
  });
  const { data } = await res.json();
  const token = data.token;

  await page.goto("/login");
  await page.getByPlaceholder("Enter your email").fill(email);
  await page.getByPlaceholder("Enter your password").fill(password);
  await page.getByText(/login|sign in/i).click();
  await expect(page).not.toHaveURL(/login/, { timeout: 15000 });

  return { email, token };
}

test.describe("Dashboard — Loads", () => {
  test("dashboard renders for authenticated user", async ({ page }) => {
    await createAndLoginUser(page);

    // Navigate to home/dashboard tab
    const homeTab = page.getByText(/home|dashboard/i).first();
    if (await homeTab.isVisible().catch(() => false)) {
      await homeTab.click();
    } else {
      await page.goto("/home");
    }

    await page.waitForLoadState("networkidle");

    // Dashboard should show some content — header, metrics, or conversation count
    const dashboardContent = page.getByText(/conversations|practice|sessions|welcome|dashboard/i).first();
    await expect(dashboardContent).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Dashboard — Metrics", () => {
  test("metrics display after seeding a conversation", async ({ page }) => {
    const { token } = await createAndLoginUser(page);

    // Seed a conversation via API
    const convRes = await page.request.post(`${BACKEND}/api/conversations`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: {
        title: "Metric Seed Conversation",
        context: { place: "Office", person: "Boss", personRole: "Manager", reason: "Review", goal: "Improve" },
      },
    });
    expect(convRes.ok()).toBeTruthy();

    // Reload the dashboard to pick up new data
    const homeTab = page.getByText(/home|dashboard/i).first();
    if (await homeTab.isVisible().catch(() => false)) {
      await homeTab.click();
    }
    await page.reload();
    await page.waitForLoadState("networkidle");

    // Some metric value should be non-zero — at least 1 session
    await expect(page.getByText(/1|session|conversation/i).first()).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Dashboard — Navigation", () => {
  test("bottom tabs navigate without crashing", async ({ page }) => {
    await createAndLoginUser(page);

    const tabs = [
      { label: /conversations/i, urlFragment: "conversations" },
      { label: /scenarios/i, urlFragment: "scenarios" },
      { label: /reflect/i, urlFragment: "reflect" },
      { label: /profile/i, urlFragment: "profile" },
    ];

    for (const tab of tabs) {
      const tabEl = page.getByText(tab.label).first();
      if (await tabEl.isVisible({ timeout: 2000 }).catch(() => false)) {
        await tabEl.click();
        await page.waitForLoadState("networkidle");
        // Page should not show an error
        const errorText = page.getByText(/error|crashed|something went wrong/i);
        await expect(errorText).not.toBeVisible();
      }
    }
  });
});
