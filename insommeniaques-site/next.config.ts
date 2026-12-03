import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  // envoi de photos et vidéos depuis le back-office
  experimental: { serverActions: { bodySizeLimit: "55mb" } },
};

export default nextConfig;
