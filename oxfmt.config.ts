import { defineConfig } from "oxfmt";

export default defineConfig({
  ignorePatterns: [
    "**/node_modules/**",
    "**/dist/**",
    "**/.turbo/**",
    "pnpm-lock.yaml",
    // A copy of the specification that a pack makes, to publish it with the package.
    "packages/wire-query/wire-format.md",
  ],
});
