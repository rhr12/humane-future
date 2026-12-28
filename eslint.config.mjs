import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [...next, ...ts, { ignores: ["out/**", "site/**", "test-results/**", ".wrangler/**", "deploy/**", ".next/**", "src/generated/**", "node_modules/**", "test-results/**", "playwright-report/**", "next-env.d.ts"] }];
export default config;
