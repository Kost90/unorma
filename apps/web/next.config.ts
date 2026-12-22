import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // @unorma/shared ships raw TypeScript; Next has to compile it.
  transpilePackages: ["@unorma/shared"],
};

export default nextConfig;
