import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: {
    include: ["src/**/*.test.{ts,tsx,js,jsx}"],
    environment: "jsdom",
    setupFiles: ["./src/setupTests.ts"],
  },
});
