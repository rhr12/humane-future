import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  agentRules: false,
  devIndicators: false,
  images: process.env.NEXT_PUBLIC_STATIC_SITE === "1" ? { loader: "custom", loaderFile: "./src/static/image-loader.ts", deviceSizes: [420, 640, 828, 1080, 1440, 2048] } : { formats: ["image/avif", "image/webp"], deviceSizes: [420, 640, 828, 1080, 1440, 2048], qualities: [72, 78] },
  serverExternalPackages: ["sharp", "pg", "nodemailer"],
  experimental: { proxyClientMaxBodySize: "30mb", agentUpgrade: false },
};

export default config;
