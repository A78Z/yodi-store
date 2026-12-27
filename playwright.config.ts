import { defineConfig, devices } from "@playwright/test";

const port = 3210;

// Le serveur de test démarre avec une base MongoDB temporaire en mémoire :
// aucune donnée réelle, aucun secret nécessaire. Prérequis : `npm run build`.
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", channel: process.env.CI ? undefined : "chrome" },
  projects: [
    { name: "ordinateur", use: { ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 667 } } },
  ],
  webServer: { command: `node e2e/server.mjs ${port}`, url: `http://localhost:${port}/api/categories`, timeout: 120_000, reuseExistingServer: false },
});
