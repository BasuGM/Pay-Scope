import { defineConfig, devices } from "@playwright/test";
import { sitePath } from "./src/lib/paths";

const port = process.env.PAYSCOPE_PORT ?? "8080";
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  reporter: "list",
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run serve",
    url: `${baseURL}${sitePath("/")}`,
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
