import type { NextConfig } from "next";
import { compileLocales } from "./scripts/compile-locales.cjs";

compileLocales();

const isGitHubPages = process.env.GITHUB_PAGES === "1";

const nextConfig: NextConfig = {
  ...(isGitHubPages
    ? {
        output: "export",
        trailingSlash: true,
        typescript: {
          tsconfigPath: "tsconfig.github.json",
        },
      }
    : {}),
};

export default nextConfig;
