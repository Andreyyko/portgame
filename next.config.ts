import os from "node:os";
import type { NextConfig } from "next";

/** Allow the current machine's LAN IPs so phones can load `/_next` in dev. */
function lanDevOrigins(): string[] {
  const hosts = new Set<string>(["192.168.31.196"]);
  for (const nets of Object.values(os.networkInterfaces())) {
    for (const net of nets ?? []) {
      if (net.family === "IPv4" && !net.internal) hosts.add(net.address);
    }
  }
  return [...hosts];
}

const nextConfig: NextConfig = {
  allowedDevOrigins: lanDevOrigins(),
  images: {
    unoptimized: true,
  },
  // Cache Components / partial prefetch are not stable on Cloudflare Workers yet
  // (Error 1101 / Worker threw exception). Re-enable when OpenNext supports them.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
