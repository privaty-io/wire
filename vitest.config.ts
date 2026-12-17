import { defineConfig } from "vitest/config";

// Every TypeScript test in the workspace runs from this one config, in Node.
export default defineConfig({
  test: {
    expect: { requireAssertions: true },
    environment: "node",
    include: ["packages/*/src/**/*.test.ts", "scripts/*.test.ts"],
  },
});
