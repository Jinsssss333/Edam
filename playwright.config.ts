import { defineConfig } from "@playwright/test";

const preview = process.env.EDAM_PREVIEW;
const baseURL = preview || "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL, channel: "chrome", reducedMotion: "reduce", serviceWorkers:"block" },
  webServer: preview ? undefined : {
    command: "npm run preview",
    url: baseURL,
    env: { NO_UPDATE_CHECK: "1" },
    reuseExistingServer: false,
  },
});
