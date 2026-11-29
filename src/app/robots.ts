import type { MetadataRoute } from "next"
import { SITE_ORIGIN } from "@/lib/copy"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // JSON endpoints aren't pages. This stops crawlers requesting
      // /api/v1/cars?q=…; X-Robots-Tag: noindex on the same paths is a backup.
      // Social-card images are not listed here: Facebook, Slack, and X still
      // need to fetch them. Those routes answer X-Robots-Tag: noindex instead.
      disallow: "/api/",
    },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  }
}
