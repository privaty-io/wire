import { defineConfig } from "oxlint";

interface ImportPattern {
  group: string[];
  message: string;
}

// Reaching into another package's files skips its public entry points.
const byPath: ImportPattern = {
  group: ["**/packages/**", "**/wire-*/src/**"],
  message: "Import other workspace packages by name (@privaty/…), never by path.",
};

export default defineConfig({
  plugins: ["typescript", "unicorn", "oxc"],
  categories: {
    correctness: "error",
    suspicious: "warn",
    pedantic: "warn",
    perf: "warn",
  },
  rules: {
    // Fires on parameters whose types come from valibot and from Node (a schema, a `URL`, an
    // entry of a folder) and cannot be made readonly, and on every value of the wire format,
    // which a project writes as a plain object.
    "typescript/prefer-readonly-parameter-types": "off",
    "no-restricted-imports": ["error", { patterns: [byPath] }],
  },
  overrides: [
    {
      // A test that passes what the types forbid, to see how the code takes it, needs an
      // assertion to do so.
      files: ["**/*.test.ts", "**/*.fixture.ts"],
      rules: { "typescript/no-unsafe-type-assertion": "off" },
    },
  ],
  options: {
    typeAware: true,
    typeCheck: true,
  },
  env: {
    builtin: true,
  },
  // `scripts/consumer` is a project that is installed outside the workspace, where
  // `packed.ts` type-checks and runs it. The package it imports is not found from here.
  ignorePatterns: ["**/dist/**", "scripts/consumer/**"],
});
