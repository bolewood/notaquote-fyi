import type { NextConfig } from "next"

/** Paths that answer with X-Robots-Tag: noindex on every host (see headers() below). */
const NOINDEX_PATHS = [
  "/api/:path*",
  "/llms-full.txt",
  // Social-card images stay fetchable (not in robots.txt) so Slack, X, and
  // Facebook can still draw a preview. noindex keeps them out of search.
  "/opengraph-image",
  "/guides/opengraph-image",
  "/compare/opengraph-image",
  "/states/:state/opengraph-image",
  "/cars/:slug/opengraph-image",
] as const

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  // No floating dev badge over the page (it gets in the way of screenshots).
  devIndicators: false,
  // Car photos are pre-sized (160, 320, 640 and 1200 pixels) by `npm run photos:download`; the loader picks one.
  images: {
    loader: "custom",
    loaderFile: "./src/lib/car-photo-loader.ts",
    deviceSizes: [640, 1200],
    imageSizes: [160, 320],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        has: [{ type: "header", key: "host", value: ".*\\.vercel\\.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      // Not pages for people: the API, the long llms text (which repeats /methodology),
      // and the social-card images. The images use a header, not robots.txt Disallow,
      // so Facebook, Slack, and X can still fetch the PNG.
      ...NOINDEX_PATHS.map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex" }] })),
    ]
  },
}

export default nextConfig
