import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A stray lockfile one directory up makes Next guess the wrong workspace
  // root. Pin it to this project.
  turbopack: {
    root: path.resolve(process.cwd()),
  },
  images: {
    // AVIF first (roughly a quarter smaller than WebP at the same quality),
    // WebP for browsers without it. Chosen per request from the Accept header.
    formats: ["image/avif", "image/webp"],
    // Keep optimised images on the CDN for 31 days (Vercel's maximum for
    // local images). A changed source file is re-optimised on its next
    // request, so this only saves repeat work.
    minimumCacheTTL: 2678400,
    // 75 = default grid quality; 90 = full-screen photography viewer.
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
    // Unsplash serves pre-optimized images via their own CDN query params
    // (w=, q=, auto=format). Next.js optimization is still active so local
    // and Cloudinary images are processed normally. If you see ECONNRESET
    // errors for specific Unsplash images, add `unoptimized` on that
    // individual <Image> component instead of disabling it globally.
  },
  async headers() {
    // Photos, posters and films in /public are otherwise served with
    // `max-age=0, must-revalidate`, so every visit re-checks every file
    // before showing it. These names are reused when a file is replaced, so
    // the browser keeps them for a day and then may show its copy while it
    // checks for a newer one in the background.
    const media = "public, max-age=86400, stale-while-revalidate=604800";
    return [
      { source: "/assets/:path*", headers: [{ key: "Cache-Control", value: media }] },
      { source: "/videos/:path*", headers: [{ key: "Cache-Control", value: media }] },
    ];
  },
  experimental: {
    serverActions: {
      // Contact form attachments (max 4 MB, see media-service.ts) plus the
      // form fields. Next's default is 1 MB; Vercel caps requests at 4.5 MB.
      bodySizeLimit: "4.5mb",
    },
  },
  allowedDevOrigins: ["*.trycloudflare.com", "192.168.29.112"],
};

export default nextConfig;
