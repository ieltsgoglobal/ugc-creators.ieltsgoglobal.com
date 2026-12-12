import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: `${baseURL}/auth`,
    env: { JWT_SECRET: process.env.JWT_SECRET ?? randomBytes(32).toString("hex") },
  },
});
