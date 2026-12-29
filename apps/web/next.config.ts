import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site is hosted on S3 and CloudFront: there is no Next.js server.
  output: "export",
  reactStrictMode: true,
  // @unorma/shared ships raw TypeScript; Next has to compile it.
  transpilePackages: ["@unorma/shared"],
};

export default nextConfig;
