import type { NextConfig } from "next";

// The Bee Haus API on its own (https://api.bhaus.in): only route handlers under src/app, no pages.
const nextConfig: NextConfig = {
  // Don't advertise the framework in response headers
  poweredByHeader: false,
};

export default nextConfig;
