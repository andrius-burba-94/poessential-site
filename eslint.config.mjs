import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// eslint-config-next already ignores .next/, out/, build/ and next-env.d.ts.
export default defineConfig([
  // What a test run leaves behind.
  { ignores: ["playwright-report/", "test-results/"] },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Plain <img> on purpose: next/image writes inline style attributes, which the
      // Content-Security-Policy in docs/PLAN.md step 7 cannot hash, and its optimiser needs a
      // server. Pictures are resized ahead of time and served through srcset instead.
      "@next/next/no-img-element": "off",
      // Plain <a> between pages on purpose: see app/layout.tsx.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
]);
