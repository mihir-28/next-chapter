import type { NextConfig } from "next";

// The Android app carries the site as plain files: npm run build:android
const forAndroid = process.env.BUILD_FOR === "android";

const nextConfig: NextConfig = {
  reactCompiler: true,
  ...(forAndroid ? { output: "export" } : {
  // Old addresses, still saved in bookmarks and home screen shortcuts.
  redirects: async () => [
    { source: "/edit/:id", destination: "/book?id=:id", permanent: true },
    { source: "/kanban", destination: "/library?view=board", permanent: true },
  ],
  }),
};

export default nextConfig;
