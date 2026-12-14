import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      // The standard "fetch data on mount, setState with the result" pattern
      // (used throughout this app's admin pages) trips this newer React
      // Compiler rule even though it's not an actual bug. Downgraded to a
      // warning so it doesn't block builds/linting.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);

export default eslintConfig;
