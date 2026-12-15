import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173";

// Run after npm run build. Only the build includes the pages of each chapter.
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, locale: "en-US", timezoneId: "Europe/Madrid", reducedMotion: "reduce" },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: baseURL,
  },
});
