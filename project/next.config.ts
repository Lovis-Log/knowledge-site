import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

// Keep the anonymous allowlist path-only. The same revision is embedded in
// the initial preload, responsive sources and subsequent theme switches.
const digest = createHash("sha256");
for (const name of readdirSync("public/images/landing").filter(n => n.endsWith(".webp")).sort()) {
  digest.update(name).update(readFileSync("public/images/landing/" + name));
}
const nextConfig: NextConfig = {
  env: { LANDING_REVISION: digest.digest("hex").slice(0, 12) },
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default function config(phase: string): NextConfig {
  return phase === PHASE_PRODUCTION_BUILD
    ? { ...nextConfig, env: { ...nextConfig.env, LOVISMIND_STATIC_EXPORT: "1" }, typescript: { tsconfigPath: "tsconfig.build.json" } }
    : nextConfig;
}
