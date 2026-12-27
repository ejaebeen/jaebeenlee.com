import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["shiki", "rehype-pretty-code"],
};

export default nextConfig;
