import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    // Each file gets an isolated module registry so spy/mock state doesn't bleed.
    isolate: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
    },
  },
});
