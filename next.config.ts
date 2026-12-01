import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default function config(phase: string): NextConfig {
  if (
    (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_SERVER) &&
    process.env.DAYANA_COMPOSE_RUNTIME !== "1"
  ) {
    throw new Error("Start Dayana Tomyam through Docker Compose: npm run dev or npm run start.");
  }

  return nextConfig;
}
