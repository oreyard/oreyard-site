import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // React Bits components, kept as installed. They keep their latest props in a ref during render,
  // name a WebGL helper `use`, and seed random values once, which these newer rules flag.
  {
    files: ["components/*.tsx"],
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/purity": "off",
      "react-hooks/rules-of-hooks": "off",
      "@next/next/no-img-element": "off",
    },
  },
  // Share images are drawn from plain <img> tags into a PNG when the site is built.
  { files: ["app/og/**/*.tsx"], rules: { "@next/next/no-img-element": "off" } },
  // The site's pictures are pixel art and app photos, served as they are (the site is static files).
  {
    files: ["components/site/**/*.tsx", "components/admin/**/*.tsx"],
    rules: { "@next/next/no-img-element": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
