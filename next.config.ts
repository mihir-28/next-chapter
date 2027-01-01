import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Old addresses, still saved in bookmarks and home screen shortcuts.
  redirects: async () => [
    { source: "/edit/:id", destination: "/book?id=:id", permanent: true },
    { source: "/kanban", destination: "/library?view=board", permanent: true },
  ],
};

export default nextConfig;
