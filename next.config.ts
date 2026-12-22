import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Addresses from the first version of the site.
  redirects: async () => [
    { source: "/events/create", destination: "/new", permanent: true },
    { source: "/events/:path*", destination: "/", permanent: true },
    { source: "/profile/:path*", destination: "/you", permanent: true },
    { source: "/orders", destination: "/you", permanent: true },
    { source: "/login", destination: "/sign-in", permanent: true },
    { source: "/signup", destination: "/sign-in", permanent: true },
  ],
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};

export default config;
