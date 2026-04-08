import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  output: "standalone",
  allowedDevOrigins: ["preview-chat-3a696945-41b8-4aa3-a01f-bd55f74362a4.space.z.ai"],
};

export default nextConfig;
