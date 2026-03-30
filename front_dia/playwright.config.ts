import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./src/__tests__/e2e",
  use: {
    baseURL: "http://localhost:8081",
    headless: true,
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  timeout: 30000,
  retries: 1,
  reporter: "list",
});
