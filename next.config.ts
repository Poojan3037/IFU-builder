import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // PDF generation reads the embedded fonts from disk at runtime (src/server/services/pdf/fonts.ts).
  outputFileTracingIncludes: {
    "/ifu/[id]/export": ["./public/fonts/**/*"],
  },
};

export default nextConfig;
