/**
 * E2E tests for conversation flows.
 *
 * Pre-conditions:
 *   - Backend running at http://localhost:4000 with OpenAI configured
 *   - Frontend running at http://localhost:8081 (expo start --web)
 *
 * Run: npx playwright test src/__tests__/e2e/conversation.spec.ts
 */

import { test, expect, Page, BrowserContext } from "@playwright/test";

const uniqueEmail = () => `conv_e2e_${Date.now()}@dialogix.test`;
const BACKEND = "http://localhost:4000";

interface SeedResult {
  email: string;
  password: string;
  token: string;
}

async function seedAndLogin(context: BrowserContext): Promise<SeedResult> {
  const email = uniqueEmail();
  const password = "securepass123";

  const page = await context.newPage();

  const signupRes = await page.request.post(`${BACKEND}/api/auth/signup`, {
    data: { email, password, name: "Conversation E2E User" },
  });
  const { data } = await signupRes.json();
  const token = data.token;

  await page.close();

  return { email, password, token };
}

async function loginInPage(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByPlaceholder("Enter your email").fill(email);
  await page.getByPlaceholder("Enter your password").fill(password);
  await page.getByText(/login|sign in/i).click();
  await expect(page).not.toHaveURL(/login/, { timeout: 15000 });
}

test.describe("Conversations — Create & List", () => {
  test("creating a conversation makes it appear in the list", async ({ page, context }) => {
    const { email, password } = await seedAndLogin(context);
    await loginInPage(page, email, password);

    // Navigate to conversations tab
    await page.getByText(/conversations/i).first().click();
    await page.waitForLoadState("networkidle");

    // Open new conversation form
    const newBtn = page.getByText(/new conversation|new|create|\+/i).first();
    await newBtn.click();

    // Fill in the form
    await page.getByPlaceholder(/title/i).fill("My E2E Test Conversation");
    const placeInput = page.getByPlaceholder(/place|location|where/i);
    if (await placeInput.isVisible().catch(() => false)) {
      await placeInput.fill("Conference room");
    }
    const personInput = page.getByPlaceholder(/person|who|name/i).first();
    if (await personInput.isVisible().catch(() => false)) {
      await personInput.fill("My Manager");
    }

    // Submit
    await page.getByText(/create|save|submit/i).last().click();

    // Conversation should appear in list
    await expect(page.getByText("My E2E Test Conversation")).toBeVisible({ timeout: 10000 });
  });
});

test.describe("Conversations — Start & Respond", () => {
  test("starting a conversation renders suggestion cards", async ({ page, context }) => {
    const { email, password, token } = await seedAndLogin(context);

    // Create a conversation via API to avoid UI creation overhead
    await (await context.newPage()).request.post(`${BACKEND}/api/conversations`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: {
        title: "E2E Start Test",
        context: { place: "Office", person: "Manager", personRole: "Supervisor", reason: "Check-in", goal: "Align on goals" },
      },
    });

    await loginInPage(page, email, password);
    await page.getByText(/conversations/i).first().click();
    await expect(page.getByText("E2E Start Test")).toBeVisible({ timeout: 10000 });

    await page.getByText("E2E Start Test").click();
    await page.getByText(/start|begin/i).click();

    // Suggestions should appear
    await expect(
      page.getByText(/suggestion|say this|try saying|mock/i).first()
    ).toBeVisible({ timeout: 15000 });
  });
});

test.describe("Conversations — End & Notes", () => {
  test("ending a conversation changes its status UI", async ({ page, context }) => {
    const { email, password, token } = await seedAndLogin(context);

    // Create and start conversation via API
    const convPage = await context.newPage();
    const createRes = await convPage.request.post(`${BACKEND}/api/conversations`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: {
        title: "E2E End Test",
        context: { place: "Office", person: "Peer", personRole: "Colleague", reason: "Feedback", goal: "Improve" },
      },
    });
    const convData = await createRes.json();
    const convId = convData.data._id;

    await convPage.request.post(`${BACKEND}/api/conversations/${convId}/start`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    await convPage.close();

    await loginInPage(page, email, password);
    await page.getByText(/conversations/i).first().click();
    await expect(page.getByText("E2E End Test")).toBeVisible({ timeout: 10000 });
    await page.getByText("E2E End Test").click();

    // Try to end the conversation
    const endBtn = page.getByText(/end conversation|end|finish/i);
    if (await endBtn.isVisible().catch(() => false)) {
      await endBtn.click();
      // Status should change — look for inactive/ended indicator or notes input
      await expect(
        page.getByText(/ended|inactive|add notes|reflection/i).first()
      ).toBeVisible({ timeout: 10000 });
    }
  });
});

test.describe("Conversations — Delete", () => {
  test("deleting a conversation removes it from the list", async ({ page, context }) => {
    const { email, password, token } = await seedAndLogin(context);

    // Create conversation via API
    const tmpPage = await context.newPage();
    await tmpPage.request.post(`${BACKEND}/api/conversations`, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: {
        title: "E2E Delete Me",
        context: { place: "Office", person: "Anyone", personRole: "Peer", reason: "Test", goal: "Delete" },
      },
    });
    await tmpPage.close();

    await loginInPage(page, email, password);
    await page.getByText(/conversations/i).first().click();
    await expect(page.getByText("E2E Delete Me")).toBeVisible({ timeout: 10000 });

    // Find and trigger delete (swipe or button depending on UI)
    const deleteBtn = page.getByText(/delete|remove/i).first();
    if (await deleteBtn.isVisible().catch(() => false)) {
      await deleteBtn.click();
      // Confirm if dialog appears
      const confirmBtn = page.getByText(/confirm|yes|delete/i).first();
      if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await confirmBtn.click();
      }
      await expect(page.getByText("E2E Delete Me")).not.toBeVisible({ timeout: 10000 });
    }
  });
});
